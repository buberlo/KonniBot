# KonniBot site

Marketing site for KonniBot. It is a separate Next.js app and is not part of the desktop workspace, lint, or test run.

The pages are static. Browsing does not call GitHub. At build time the app reads the gallery the desktop app already generated from `template-gallery/pin.json` and refuses to build if the counts or commit SHAs disagree.

## Local

```bash
cd site
pnpm install
pnpm build
pnpm start
```

`site/pnpm-workspace.yaml` keeps this install out of the desktop app workspace. Vercel, with its root directory set to `site`, uses that file.

`pnpm test` checks the ranker, including the sample task against the pinned catalog.

## Vercel

Create the project from this repository and set:

| Setting | Value |
| --- | --- |
| Root Directory | `site` |
| Framework Preset | Next.js |
| Install Command | `pnpm install --frozen-lockfile` |
| Build Command | `pnpm build` |
| Output Directory | leave empty (Next.js default, `.next`) |
| Node.js | 22 |

`site/vercel.json` sets the framework, install command, and build command. Do not override the build command with a bare `next build` if you want the catalog check to run first; `pnpm build` runs it, and `next.config.ts` runs it again when the config loads.

The Root Directory has to stay `site` while the Git checkout stays the whole KonniBot repo. The build reads `../template-gallery/pin.json` and `../public/template-gallery`.

The desktop download links open the KonniBot GitHub releases page.

The trailer is `public/trailer.mp4`. Replacing that file is the whole swap. `public/poster.jpg` is the poster and stays until it is replaced on its own. The only code reference is `lib/trailer.ts`.
