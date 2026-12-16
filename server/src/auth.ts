import { randomBytes, randomUUID } from "node:crypto";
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
  resource?: URL;
  expiresAt: number;
}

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
 * registered through Dynamic Client Registration. State is in memory, which is fine
 * for a stateless read-only deployment: a restart simply makes clients re-authorize.
 */
export class PosivioAuthProvider implements OAuthServerProvider {
  private readonly clients = new Map<string, OAuthClientInformationFull>();
  private readonly codes = new Map<string, AuthorizationCodeRecord>();
  private readonly accessTokens = new Map<string, TokenRecord>();
  private readonly refreshTokens = new Map<string, TokenRecord>();

  readonly clientsStore: OAuthRegisteredClientsStore = {
    getClient: (clientId) => {
      this.pruneExpired();
      return this.clients.get(clientId);
    },
    registerClient: (client) => {
      this.pruneExpired();
      if (this.clients.size >= MAX_CLIENTS) {
        const oldest = this.clients.keys().next().value;
        if (oldest !== undefined) this.clients.delete(oldest);
      }
      const incoming = client as OAuthClientInformationFull;
      const registered: OAuthClientInformationFull = {
        ...incoming,
        client_id: incoming.client_id ?? randomUUID(),
        client_id_issued_at: incoming.client_id_issued_at ?? nowSeconds(),
      };
      this.clients.set(registered.client_id, registered);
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
    return this.issueTokens(record.clientId, record.scopes, resource ?? record.resource);
  }

  async exchangeRefreshToken(
    client: OAuthClientInformationFull,
    refreshToken: string,
    scopes?: string[],
    resource?: URL,
  ): Promise<OAuthTokens> {
    const record = this.refreshTokens.get(refreshToken);
    if (!record || record.expiresAt < nowSeconds() || record.clientId !== client.client_id) {
      throw new InvalidGrantError("Invalid or expired refresh token");
    }
    this.refreshTokens.delete(refreshToken);
    const grantedScopes = scopes && scopes.length > 0 ? selectScopes(scopes) : record.scopes;
    return this.issueTokens(record.clientId, grantedScopes, resource ?? record.resource);
  }

  async verifyAccessToken(token: string): Promise<AuthInfo> {
    const record = this.accessTokens.get(token);
    if (!record) {
      throw new InvalidTokenError("Unknown access token");
    }
    if (record.expiresAt < nowSeconds()) {
      this.accessTokens.delete(token);
      throw new InvalidTokenError("Access token has expired");
    }
    return {
      token,
      clientId: record.clientId,
      scopes: record.scopes,
      expiresAt: record.expiresAt,
      resource: record.resource,
    };
  }

  async revokeToken(client: OAuthClientInformationFull, request: OAuthTokenRevocationRequest): Promise<void> {
    const access = this.accessTokens.get(request.token);
    if (access && access.clientId === client.client_id) {
      this.accessTokens.delete(request.token);
    }
    const refresh = this.refreshTokens.get(request.token);
    if (refresh && refresh.clientId === client.client_id) {
      this.refreshTokens.delete(request.token);
    }
  }

  private issueTokens(clientId: string, scopes: string[], resource?: URL): OAuthTokens {
    const accessToken = newToken();
    const refreshToken = newToken();
    const now = nowSeconds();
    this.accessTokens.set(accessToken, {
      clientId,
      scopes,
      resource,
      expiresAt: now + ACCESS_TOKEN_TTL_SECONDS,
    });
    this.refreshTokens.set(refreshToken, {
      clientId,
      scopes,
      resource,
      expiresAt: now + REFRESH_TOKEN_TTL_SECONDS,
    });
    return {
      access_token: accessToken,
      token_type: "Bearer",
      expires_in: ACCESS_TOKEN_TTL_SECONDS,
      refresh_token: refreshToken,
      scope: scopes.join(" "),
    };
  }

  /** Drop expired authorization codes and tokens so the in-memory maps stay bounded. */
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
  }
}

export function createPosivioAuthProvider(): PosivioAuthProvider {
  const provider = new PosivioAuthProvider();
  const timer = setInterval(() => provider.pruneExpired(), 10 * 60 * 1000);
  timer.unref?.();
  return provider;
}
