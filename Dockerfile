# pf2e-assistant: headless Claude Code + bridge for the Foundry module.
# Build from the repo root:  docker build -t pf2e-assistant .
FROM node:22-bookworm-slim

# Map import: PDF extraction (poppler) and image analysis (numpy, Pillow,
# shapely) for container/maptools/map_grid.py.
RUN apt-get update \
 && apt-get install -y --no-install-recommends poppler-utils python3 python3-numpy \
      python3-pil python3-shapely fonts-dejavu-core \
 && rm -rf /var/lib/apt/lists/*

ARG CLAUDE_CODE_VERSION=latest
RUN npm install -g @anthropic-ai/claude-code@${CLAUDE_CODE_VERSION} \
 && npm cache clean --force

WORKDIR /app
COPY container/package.json container/package-lock.json* ./
RUN npm install --omit=dev && npm cache clean --force
COPY container/src ./src
COPY container/maptools ./maptools
COPY container/system-prompt.md ./

# Claude Code's working directory. Skills ship as project skills here.
COPY skills /workspace/.claude/skills
RUN mkdir -p /config && chown -R node:node /workspace /config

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
    NODE_ENV=production
VOLUME /config

USER node
EXPOSE 8765
HEALTHCHECK --interval=30s --timeout=5s \
  CMD node -e "fetch('http://127.0.0.1:8765/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "/app/src/server.js"]
