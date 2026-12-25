import { createHash, randomBytes, randomUUID } from "node:crypto";
import type { Response } from "express";
import type { AuthorizationParams, OAuthServerProvider } from "@modelcontextprotocol/sdk/server/auth/provider.js";
import type { OAuthRegisteredClientsStore } from "@modelcontextprotocol/sdk/server/auth/clients.js";
import type { AuthInfo } from "@modelcontextprotocol/sdk/server/auth/types.js";
import type {
  OAuthClientInformationFull,
  OAuthTokenRevocationRequest,
  OAuthTokens,
} from "@modelcontextprotocol/sdk/shared/auth.js";
import { InvalidGrantError, InvalidTokenError } from "@modelcontextprotocol/sdk/server/auth/errors.js";
import { JsonFile } from "./store.js";

export const SUPPORTED_SCOPES = ["opportunities:read"] as const;
const DEFAULT_SCOPES = [...SUPPORTED_SCOPES];

const CODE_TTL_SECONDS = 5 * 60;
const ACCESS_TOKEN_TTL_SECONDS = 60 * 60;
const REFRESH_TOKEN_TTL_SECONDS = 30 * 24 * 60 * 60;
const MAX_CLIENTS = 5_000;

interface AuthorizationCodeRecord {
  clientId: string;
  codeChallenge: string;
  redirectUri: string;
  scopes: string[];
  resource?: URL;
  expiresAt: number;
}

interface TokenRecord {
  clientId: string;
  scopes: string[];
  resource?: string;
  expiresAt: number;
  /** Stays the same each time the tokens are renewed, so one assistant is counted once. */
  connection: string;
}

/** The days on which a connection first and last asked something, as YYYY-MM-DD. */
interface Use {
  first: string;
  last: string;
}

interface SignIns {
  clients: Record<string, OAuthClientInformationFull>;
  accessTokens: Record<string, TokenRecord>;
  refreshTokens: Record<string, TokenRecord>;
  uses: Record<string, Use>;
}

const KEEP_USES_DAYS = 60;
const day = (ago = 0) => new Date(Date.now() - ago * 86_400_000).toISOString().slice(0, 10);
/** Tokens are kept as fingerprints, so the saved file cannot be used to sign in. */
const keyOf = (token: string) => createHash("sha256").update(token).digest("base64url");
const toUrl = (address?: string) => (address ? new URL(address) : undefined);

function newToken(): string {
  return randomBytes(32).toString("base64url");
}

function nowSeconds(): number {
  return Math.floor(Date.now() / 1000);
}

function selectScopes(requested?: string[]): string[] {
  // Lenient: keep supported scopes; if the client asked for none/unknown, grant the default read scope.
  const granted = (requested ?? []).filter((s) => (SUPPORTED_SCOPES as readonly string[]).includes(s));
  return granted.length > 0 ? granted : DEFAULT_SCOPES;
}

/**
 * Self-contained OAuth 2.1 authorization server for Posivio's public, read-only dataset.
 *
 * There are no user accounts: every authorization request is approved immediately
 * (PKCE is still enforced by the SDK's /authorize and /token handlers). Clients are
 * registered through Dynamic Client Registration. With a folder to save in, a restart
 * keeps every assistant signed in. Without one, a restart makes clients re-authorize.
 */
export class PosivioAuthProvider implements OAuthServerProvider {
  private readonly file: JsonFile<SignIns>;
  private readonly clients: Map<string, OAuthClientInformationFull>;
  private readonly codes = new Map<string, AuthorizationCodeRecord>();
  private readonly accessTokens: Map<string, TokenRecord>;
  private readonly refreshTokens: Map<string, TokenRecord>;
  private readonly uses: Map<string, Use>;

  /** `connected` runs each time someone finishes connecting an assistant. */
  constructor(folder?: string, private readonly connected: (client: OAuthClientInformationFull) => void = () => {}) {
    this.file = new JsonFile<SignIns>(folder, "sign-ins.json", () => ({
      clients: Object.fromEntries(this.clients),
      accessTokens: Object.fromEntries(this.accessTokens),
      refreshTokens: Object.fromEntries(this.refreshTokens),
      uses: Object.fromEntries(this.uses),
    }));
    const { clients = {}, accessTokens = {}, refreshTokens = {}, uses = {} } = this.file.start ?? {};
    this.clients = new Map(Object.entries(clients));
    this.accessTokens = new Map(Object.entries(accessTokens));
    this.refreshTokens = new Map(Object.entries(refreshTokens));
    this.uses = new Map(Object.entries(uses));
  }

  save(): void {
    this.file.save();
  }

  /** Notes that a connection asked something. Says whether that is its first time, or its first time on a later day. */
  used(connection: string): "first" | "again" | undefined {
    const use = this.uses.get(connection), now = day();
    if (use?.last === now) return undefined;
    this.uses.set(connection, { first: use?.first ?? now, last: now });
    this.file.changed();
    return !use ? "first" : use.first === use.last ? "again" : undefined;
  }

  /** How many connections asked something in the last `days` days. The oldest are forgotten after 60 days. */
  inUse(days: number): number {
    const from = day(days - 1);
    return [...this.uses.values()].filter((use) => use.last >= from).length;
  }

  readonly clientsStore: OAuthRegisteredClientsStore = {
    getClient: (clientId) => {
      this.pruneExpired();
      return this.clients.get(clientId);
    },
    registerClient: (client) => {
      this.pruneExpired();
      if (this.clients.size >= MAX_CLIENTS) {
        // Make room by dropping the oldest one that nobody is signed in with.
        const busy = new Set([...this.refreshTokens.values()].map((record) => record.clientId));
        const ids = [...this.clients.keys()];
        this.clients.delete(ids.find((id) => !busy.has(id)) ?? ids[0]);
      }
      const incoming = client as OAuthClientInformationFull;
      const registered: OAuthClientInformationFull = {
        ...incoming,
        client_id: incoming.client_id ?? randomUUID(),
        client_id_issued_at: incoming.client_id_issued_at ?? nowSeconds(),
      };
      this.clients.set(registered.client_id, registered);
      this.file.changed();
      return registered;
    },
  };

  async authorize(client: OAuthClientInformationFull, params: AuthorizationParams, res: Response): Promise<void> {
    this.pruneExpired();
    const code = newToken();
    this.codes.set(code, {
      clientId: client.client_id,
      codeChallenge: params.codeChallenge,
      redirectUri: params.redirectUri,
      scopes: selectScopes(params.scopes),
      resource: params.resource,
      expiresAt: nowSeconds() + CODE_TTL_SECONDS,
    });
    const target = new URL(params.redirectUri);
    target.searchParams.set("code", code);
    if (params.state !== undefined) target.searchParams.set("state", params.state);
    res.redirect(302, target.href);
  }

  async challengeForAuthorizationCode(client: OAuthClientInformationFull, authorizationCode: string): Promise<string> {
    const record = this.codes.get(authorizationCode);
    if (!record || record.expiresAt < nowSeconds() || record.clientId !== client.client_id) {
      throw new InvalidGrantError("Invalid or expired authorization code");
    }
    return record.codeChallenge;
  }

  async exchangeAuthorizationCode(
    client: OAuthClientInformationFull,
    authorizationCode: string,
    _codeVerifier?: string,
    redirectUri?: string,
    resource?: URL,
  ): Promise<OAuthTokens> {
    const record = this.codes.get(authorizationCode);
    if (!record || record.expiresAt < nowSeconds() || record.clientId !== client.client_id) {
      throw new InvalidGrantError("Invalid or expired authorization code");
    }
    if (redirectUri !== undefined && redirectUri !== record.redirectUri) {
      throw new InvalidGrantError("redirect_uri does not match the authorization request");
    }
    this.codes.delete(authorizationCode);
    this.connected(client);
    return this.issueTokens(record.clientId, record.scopes, resource ?? record.resource, randomUUID());
  }

  async exchangeRefreshToken(
    client: OAuthClientInformationFull,
    refreshToken: string,
    scopes?: string[],
    resource?: URL,
  ): Promise<OAuthTokens> {
    const record = this.refreshTokens.get(keyOf(refreshToken));
    if (!record || record.expiresAt < nowSeconds() || record.clientId !== client.client_id) {
      throw new InvalidGrantError("Invalid or expired refresh token");
    }
    this.refreshTokens.delete(keyOf(refreshToken));
    const grantedScopes = scopes && scopes.length > 0 ? selectScopes(scopes) : record.scopes;
    return this.issueTokens(record.clientId, grantedScopes, resource ?? toUrl(record.resource), record.connection);
  }

  async verifyAccessToken(token: string): Promise<AuthInfo> {
    const record = this.accessTokens.get(keyOf(token));
    if (!record) {
      throw new InvalidTokenError("Unknown access token");
    }
    if (record.expiresAt < nowSeconds()) {
      this.accessTokens.delete(keyOf(token));
      throw new InvalidTokenError("Access token has expired");
    }
    return {
      token,
      clientId: record.clientId,
      scopes: record.scopes,
      expiresAt: record.expiresAt,
      resource: toUrl(record.resource),
      extra: { connection: record.connection },
    };
  }

  async revokeToken(client: OAuthClientInformationFull, request: OAuthTokenRevocationRequest): Promise<void> {
    const key = keyOf(request.token);
    for (const tokens of [this.accessTokens, this.refreshTokens]) {
      if (tokens.get(key)?.clientId === client.client_id) tokens.delete(key);
    }
    this.file.changed();
  }

  private issueTokens(clientId: string, scopes: string[], resource: URL | undefined, connection: string): OAuthTokens {
    const accessToken = newToken();
    const refreshToken = newToken();
    const now = nowSeconds();
    const record = { clientId, scopes, resource: resource?.href, connection };
    this.accessTokens.set(keyOf(accessToken), { ...record, expiresAt: now + ACCESS_TOKEN_TTL_SECONDS });
    this.refreshTokens.set(keyOf(refreshToken), { ...record, expiresAt: now + REFRESH_TOKEN_TTL_SECONDS });
    this.file.changed();
    return {
      access_token: accessToken,
      token_type: "Bearer",
      expires_in: ACCESS_TOKEN_TTL_SECONDS,
      refresh_token: refreshToken,
      scope: scopes.join(" "),
    };
  }

  /** Drop expired authorization codes, tokens and old uses, so the maps stay bounded. */
  pruneExpired(): void {
    const now = nowSeconds();
    for (const [code, record] of this.codes) {
      if (record.expiresAt < now) this.codes.delete(code);
    }
    for (const [token, record] of this.accessTokens) {
      if (record.expiresAt < now) this.accessTokens.delete(token);
    }
    for (const [token, record] of this.refreshTokens) {
      if (record.expiresAt < now) this.refreshTokens.delete(token);
    }
    for (const [connection, use] of this.uses) {
      if (use.last < day(KEEP_USES_DAYS)) this.uses.delete(connection);
    }
  }
}

export function createPosivioAuthProvider(...args: ConstructorParameters<typeof PosivioAuthProvider>): PosivioAuthProvider {
  const provider = new PosivioAuthProvider(...args);
  const timer = setInterval(() => provider.pruneExpired(), 10 * 60 * 1000);
  timer.unref?.();
  return provider;
}
