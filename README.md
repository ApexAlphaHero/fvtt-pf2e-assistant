# PF2E Assistant (Claude Code) for Foundry VTT

A GM-only chat tab in Foundry VTT's sidebar that talks to **Claude** through
[Claude Code](https://docs.claude.com/en/docs/claude-code/overview), running
headless in a container you host yourself. It is built around Claude Code
(its skills, MCP tools and sessions) and does not work with other chat bots.

Claude can:

- answer Pathfinder 2e rules questions from the pf2e compendiums;
- look up and change actors, items, scenes, journals and combat, and roll checks;
- drive 30+ popular modules (Monk's, Item Piles, Sequencer, PF2e Toolbelt,
  Dungeon Draw…) through reviewed commands;
- turn an uploaded gridded map (PDF page or image) into a Dungeon Draw scene
  with walls, doors, secret doors and stairs.

Every change to the world shows an Allow/Deny dialog first, unless you turn
that off in the module's settings.

> Unofficial project. It is not made by, endorsed by or affiliated with
> Anthropic. Using it needs your own Claude subscription (Pro or Max) and is
> subject to Anthropic's terms.

## How it fits together

```
GM's browser (Foundry + module)  ──WebSocket──▶  container: bridge + Claude Code
        ▲   runs tool calls in the world                 │
        └────────────── tool requests ◀──────────────────┘
```

The module runs only in the GM's browser. The container never connects to
Foundry itself: Claude's tool calls go over the GM's WebSocket and run with the
GM's permissions. Players never see the tab or the token.

## Install

### 1. The container

Image: `ghcr.io/apexalphahero/fvtt-pf2e-assistant:latest`

The image holds the bridge only. On first start it installs Claude Code from
npm into `/config`, so the first start takes a minute and needs internet.

**Unraid:** copy `unraid/fvtt-pf2e-assistant.xml` to
`/boot/config/plugins/dockerMan/templates-user/my-fvtt-pf2e-assistant.xml`,
then *Docker → Add Container* and pick the template.

**Docker:**

```sh
docker run -d --name fvtt-pf2e-assistant \
  -p 8765:8765 \
  -e CLAUDE_CODE_OAUTH_TOKEN=... \
  -e BRIDGE_TOKEN=... \
  -v /path/to/appdata/fvtt-pf2e-assistant:/config \
  -v /path/to/FoundryVTT/Data:/foundry-data:ro \
  ghcr.io/apexalphahero/fvtt-pf2e-assistant:latest
```

| Variable | Needed | What it is |
| --- | --- | --- |
| `CLAUDE_CODE_OAUTH_TOKEN` | yes | Run `claude setup-token` on any computer where you are signed in to Claude and paste the result. |
| `BRIDGE_TOKEN` | yes | A long random secret. The module's settings can generate one. |
| `CLAUDE_MODEL` | no | `sonnet`, `opus`, or a model id. Blank uses your account's default. |
| `CLAUDE_CODE_VERSION` | no | `latest` (default, updates on each start) or a pinned version. |
| `WORLD_MEMORY_DAYS` | no | Days before the assistant forgets a world's module list if that world is not used (default 60; `0` keeps it forever). |

| Volume | What it holds |
| --- | --- |
| `/config` | Claude Code, its settings and chat history, map-import working files. Keep it across updates. |
| `/foundry-data` (read-only, optional) | Foundry's `Data` folder, so Claude can read maps you upload. |

### 2. A route from Foundry's address to the container

The module connects to `wss://<your Foundry address>/fvtt-pf2e-assistant/ws`
by default. Add that path to your reverse proxy, pointing at the container's
`/ws`. A ready-to-paste block (SWAG and plain nginx) is in
[`swag/fvtt-pf2e-assistant.location.conf`](swag/fvtt-pf2e-assistant.location.conf). For SWAG, inside Foundry's `server` block:

```nginx
location = /fvtt-pf2e-assistant/ws {
    include /config/nginx/proxy.conf;
    include /config/nginx/resolver.conf;
    set $upstream_app 192.168.1.10;   # the container's host
    set $upstream_port 8765;
    set $upstream_proto http;
    proxy_pass $upstream_proto://$upstream_app:$upstream_port/ws;
}
```

You can instead give a full `ws://` or `wss://` URL in the module's settings.

### 3. The Foundry module

In Foundry: *Add-on Modules → Install Module*, and paste this manifest URL:

```
https://github.com/ApexAlphaHero/fvtt-pf2e-assistant/releases/latest/download/module.json
```

Enable it in your world. Then, as the GM, open *Configure Settings → PF2E
Assistant (Claude Code)*. Paste the container's bridge token (or click
**Generate**, then copy that value into the container) and save.

Needs Foundry v13 or v14 and the pf2e system. Map import also needs the
Dungeon Draw module.

## Security notes

- The bridge token is the only thing guarding the container. Keep it long and
  private, and don't expose port 8765 to the internet; go through your HTTPS
  proxy.
- Claude acts with the GM's permissions. Keep *Ask before changes* on: text in
  journals, compendiums or uploaded files could try to steer Claude.
- Everything Claude runs uses your Claude subscription's usage.

## Development

```
module/fvtt-pf2e-assistant/   Foundry module (no build step)
container/                    bridge (Node), MCP tools, map tools (Python)
skills/                       Claude Code skills shipped in the image
unraid/                       Unraid template
swag/                         reverse-proxy example
```

Releases: bump `version` in `module/fvtt-pf2e-assistant/module.json`, commit,
then push a matching tag (`v0.6.1`). GitHub Actions publishes the module
release and the `0.6.1` image; every push to `main` also updates `latest`.
