#!/usr/bin/env bash
# Build and package the MCP server as an MCPB (.mcpb) bundle for Claude Desktop.
set -euo pipefail

# Ensure Node is available (source nvm if it isn't on PATH).
if ! command -v node >/dev/null 2>&1 && [ -s "$HOME/.nvm/nvm.sh" ]; then
  export NVM_DIR="$HOME/.nvm"
  # shellcheck disable=SC1091
  . "$NVM_DIR/nvm.sh" >/dev/null 2>&1
fi
command -v node >/dev/null 2>&1 || { echo "node not found" >&2; exit 1; }

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
SERVER="$ROOT/server"
STAGING="$SERVER/.mcpb-bundle"
OUT="$ROOT/posivio.mcpb"

echo "==> Building TypeScript..."
( cd "$SERVER" && npm run build )

echo "==> Staging bundle files..."
rm -rf "$STAGING"
mkdir -p "$STAGING/server" "$STAGING/data"
cp "$SERVER/build/"*.js "$STAGING/server/"
cp "$ROOT/data/opportunities.json" "$STAGING/data/"
cp "$ROOT/manifest.json" "$STAGING/manifest.json"

echo "==> Writing bundle package.json..."
cat > "$STAGING/package.json" <<'EOF'
{
  "name": "posivio",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "dependencies": {
    "@modelcontextprotocol/sdk": "^1.0.0",
    "zod": "^3.23.8"
  }
}
EOF

echo "==> Installing production dependencies..."
( cd "$STAGING" && npm install --omit=dev --no-audit --no-fund )

echo "==> Validating manifest..."
npx --yes @anthropic-ai/mcpb validate "$STAGING/manifest.json"

echo "==> Packing .mcpb..."
npx --yes @anthropic-ai/mcpb pack "$STAGING" "$OUT"

echo "==> Done. Bundle: $OUT"
