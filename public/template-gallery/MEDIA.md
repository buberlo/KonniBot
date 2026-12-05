# Template gallery media

Generated cards live next to this file. The update script writes one SVG placeholder per template, `media/<id>.svg`, from that template's first example.

To use a real screenshot, add `media/<id>.webp` (or `.png`, `.jpg`, `.jpeg`). The next update keeps that file and points the gallery at it instead of the SVG. The SVG is left in place only when no raster image exists.

To use a real video, add `media/<id>.mp4` or `media/<id>.webm`. A template that targets Grok-style or Hermes bots can also show the platform walkthrough from `buberlo/agent-templates-web` (`lib/content/walkthrough-videos.ts`). That clip is a platform walkthrough, not a recording of the template.

Pose sprites for the KonniBot portrait are separate. Add a still WebP (and an optional animated WebP) under `src/assets/konnibot/` and name it in `src/components/konni-poses.ts`.
