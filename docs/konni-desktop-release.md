# KonniBot desktop release

Tag `v*` (for example `v0.1.195`) to build macOS and Windows installers and
attach them to that tag's GitHub Release. The workflow does not create the
tag. Push the tag yourself when `package.json` version matches it.

```bash
git tag v0.1.195
git push origin v0.1.195
```

Assets use stable names the site can link, and the versioned files
electron-updater reads:

| File | Who it is for |
| --- | --- |
| `KonniBot-mac-arm64.dmg` | Mac, Apple silicon |
| `KonniBot-mac-x64.dmg` | Mac, Intel |
| `KonniBot-win-x64.exe` | Windows, 64-bit |
| `KonniBot-win-arm64.exe` | Windows, ARM |
| `KonniBot.dmg`, `KonniBot-intel.dmg`, `KonniBot-setup.exe` | The older README links, same bytes |
| `latest-mac.yml`, `latest.yml` and the `.zip` files | In-app update |

`latest-mac.yml` and `latest.yml` keep the versioned filenames. The stable
names are extra copies.

## Signing

Builds are unsigned when `CSC_LINK` is unset. macOS then skips the hardened
runtime and the disk image signature (`CSC_IDENTITY_AUTO_DISCOVERY=false`).
Windows shows SmartScreen's unknown-publisher warning. Auto-update still
reads the GitHub release. Do not set `publisherName` until the installer is
actually signed.

To sign, add repository secrets and push a new tag:

- `CSC_LINK`: base64 of the `.p12` (macOS) or the Windows certificate
- `CSC_KEY_PASSWORD`: that certificate's password
- `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID`: macOS notarization

Notarization stays off in `electron-builder.yml` (`notarize: false`) until you
set `mac.notarize` after those three Apple secrets exist. A stapled macOS
build is what Gatekeeper expects before auto-update replaces the app.

Windows ARM drops native helpers (browser, cloudflared, DuckDB, computer-use)
when that architecture's bundle is not in `dist-native/`. The installer still
builds. The x64 installer includes those helpers.

The desktop bundle id stays `com.openmausbot.app`. The computer-use driver
refuses a different host id, so the product name and the Apps folder are
KonniBot while that id stays put.
