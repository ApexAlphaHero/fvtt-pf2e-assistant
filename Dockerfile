# fvtt-pf2e-assistant: bridge between the Foundry module and a headless Claude Code.
# Build from the repo root:  docker build -t fvtt-pf2e-assistant .
# Claude Code itself is not in the image; entrypoint.sh installs it from npm
# into the /config volume on first start.
FROM node:22-bookworm-slim
LABEL org.opencontainers.image.source="https://github.com/ApexAlphaHero/fvtt-pf2e-assistant" \
      org.opencontainers.image.description="Bridge between the PF2E Assistant Foundry VTT module and Claude Code (installed at first start)"

# Map import: PDF extraction (poppler) and image analysis (numpy, Pillow,
# shapely) for container/maptools/map_grid.py.
RUN apt-get update \
 && apt-get install -y --no-install-recommends poppler-utils python3 python3-numpy \
      python3-pil python3-shapely fonts-dejavu-core \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY container/package.json container/package-lock.json* ./
RUN npm install --omit=dev && npm cache clean --force
COPY container/src ./src
COPY container/maptools ./maptools
COPY container/system-prompt.md ./
COPY container/entrypoint.sh ./

# Skills ship in /app/skills. At start the bridge copies them into Claude
# Code's working directory (/workspace/.claude/skills) with the lessons the GM
# approved appended, so that copy must be writable by any uid.
COPY skills /app/skills
RUN mkdir -p /config /workspace/.claude/skills \
 && chown -R node:node /workspace /config \
 && chmod -R a+rwX /workspace

# Login, settings and conversation history all live in /config (a volume),
# so updating the image keeps them. HOME points there too, so the container
# can run as any uid (Unraid: --user 99:100) and still write its state.
ENV CLAUDE_CONFIG_DIR=/config \
    HOME=/config \
    WORKDIR=/workspace \
    PORT=8765 \
    MCP_TOOL_TIMEOUT=330000 \
    FOUNDRY_DATA=/foundry-data \
    MAPS_DIR=/config/maps \
    SKILLS_SRC=/app/skills \
    CLAUDE_CODE_VERSION=latest \
    DISABLE_AUTOUPDATER=1 \
    npm_config_update_notifier=false \
    PATH=/config/claude-code/bin:$PATH \
    NODE_ENV=production
VOLUME /config

USER node
EXPOSE 8765
HEALTHCHECK --interval=30s --timeout=5s --start-period=120s \
  CMD node -e "fetch('http://127.0.0.1:8765/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["/app/entrypoint.sh"]
