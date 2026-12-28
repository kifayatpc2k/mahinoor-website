# Petals in the Universe — source export

This archive contains the complete tracked application source, configuration, built story scenes, editable Garden and Flower sources, and the original media assets. The runtime media, Google Fonts, and Three.js modules are stored locally in this export, so the app does not fetch those files from a CDN when it runs.

## Run the app

1. Install Bun (the package manager used by this project).
2. From this folder, run `bun install --frozen-lockfile`.
3. Run `bun run dev` and open the local address printed by Bun (normally `http://localhost:8080`).

The app needs to be served locally; opening a route file directly from the file manager will not work. The first dependency install may need an internet connection if Bun does not already have the packages cached. `node_modules` is intentionally not included in this source archive.

## Rebuild the interactive Garden and Flower documents

The ready-to-run scene documents are already included in `public/scenes/`. Their editable sources live in `scene-source/`. Rebuilding those scenes uses the per-scene package manifests and may require installing their dependencies:

```sh
bun run build:story-scenes
```

The Garden atlas files are included for both the app and its standalone source project.

## Local asset locations

- Audio, artwork, and Garden atlases: `public/offline-assets/`
- Google Fonts and font binaries: `public/offline-fonts/`
- Three.js 0.170.0 and addons: `public/offline-vendor/three-0.170.0/`

The final Tideglass PIN is a frontend-only experience setting (`2212` in `src/config/tideglassAccess.ts`), not account security. The story also contains an outbound attribution link that opens only if clicked.
