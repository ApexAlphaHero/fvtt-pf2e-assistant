#!/bin/sh
# Installs Claude Code into the /config volume, then starts the bridge.
#
# Claude Code is not part of the image: it is Anthropic's software and is
# downloaded from npm by each install. It lives in /config/claude-code, so it
# survives image updates.
#   CLAUDE_CODE_VERSION=latest  (default) update to the newest on every start
#   CLAUDE_CODE_VERSION=2.1.0   install exactly that version
set -eu

PREFIX="${CLAUDE_CODE_PREFIX:-/config/claude-code}"
WANT="${CLAUDE_CODE_VERSION:-latest}"
BIN="$PREFIX/bin/claude"
export PATH="$PREFIX/bin:$PATH"

installed() {
  node -p "require('$PREFIX/lib/node_modules/@anthropic-ai/claude-code/package.json').version" 2>/dev/null || true
}

HAVE="$(installed)"
if [ -z "$HAVE" ] || [ "$WANT" = "latest" ] || [ "$HAVE" != "$WANT" ]; then
  echo "Installing Claude Code ($WANT) into $PREFIX..."
  mkdir -p "$PREFIX"
  if npm install -g --prefix "$PREFIX" --no-fund --no-audit "@anthropic-ai/claude-code@$WANT"; then
    npm cache clean --force >/dev/null 2>&1 || true
  elif [ -x "$BIN" ]; then
    echo "Install failed; keeping Claude Code $HAVE." >&2
  else
    echo "Could not install Claude Code and none is installed. Check the network and CLAUDE_CODE_VERSION." >&2
    exit 1
  fi
fi
echo "Claude Code $(installed)"

exec node /app/src/server.js
