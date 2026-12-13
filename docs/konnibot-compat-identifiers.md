# KonniBot compatibility identifiers

KonniBot uses the following inherited identifiers so existing installations,
automations, and data continue to work.

| Identifier | Why it remains |
| --- | --- |
| `com.openmausbot.app`, `com.openmausbot.app.desktop` | Computer-use driver identity, OS permissions, installed desktop entry and application upgrades. |
| `openmausbot` executable, package and service names, `@openmausbot/*`, `pnpm omb`, `pnpm control:omb` | Existing command scripts, container entry points, Linux packages, workspace imports and verification tooling. Source checkouts also expose `pnpm konnibot`. |
| `openmausbot:`, `_openmausbot._tcp`, `/.well-known/openmausbot/*` | Existing pairing links, desktop launchers, LAN discovery and server discovery. |
| `app: "openmausbot"`, `X-OpenMausBot-*`, `x-openmausbot-*`, `omb_*`, `OMB_*`, `OPENMAUSBOT_*` | Health and identity checks, desktop authentication, capabilities and environment overrides shared by existing clients and servers. |
| `window.mausbot`, `mausbot-app-host`, `mausbot-app:`, `mausbot_*`, chat-app host values | Existing generated chat apps, the phone bridge, and tool and MCP contracts. |
| `openmaus.package` and `.mausbot-theme.json` | Existing template and theme exports still round-trip. |
| `~/.openmausbot`, `Documents/MausBot`, `/opt/openmausbot`, `/run/openmausbot`, `/run/mausbot`, `/etc/mausbot`, `/var/lib/mausbot`, `/var/log/mausbot` | Existing workspace data, synced files, and installed host and container layouts. |
| `openmausbot-*`, `mausbot-*`, `com.mausbot.*`, `.mausbot-*` in host tooling | Service, updater, sandbox profile, container, backup and launcher identifiers used to find previously installed resources. |
| `mausbot` / `mausBot` / `openmausbot` in config, local storage, IPC, localization keys, source filenames and exported symbols | Persisted values, wire contracts, existing imports and translation lookups. |
| `MausBot` as a legacy default bot name | The server recognizes older starter bots during adoption and moves. People keep their existing bot names and transcripts. |
| Legacy user-agent tokens and platform directory spellings | Recognize installed clients and protect or find existing data across platforms. |
| Upstream repository, registry and service URLs containing `OpenMausBot`, `openmausbot` or `mausbot` | Identify actual upstream downloads, credits, hosted services or trust boundaries. They must resolve to the original integration endpoints. |
| Legacy server update feeds, container image references and `npm install -g openmausbot` | Existing server packaging tracks the published package or image it can install. KonniBot source checkouts and desktop releases use the KonniBot repository. |
| Inherited deployment installer messages and external CLI examples | The published server installers still identify the upstream server image they install. The KonniBot source CLI has its own command and banner. |
| `mausbot-mobile`, `mausbot-notch`, historical paths and verification evidence | Identify external projects, historical engineering records and existing screenshots. |

Licensing and trademark attribution is in [Third-party notices](../THIRD_PARTY_NOTICES.md)
and [NOTICE](../NOTICE).
