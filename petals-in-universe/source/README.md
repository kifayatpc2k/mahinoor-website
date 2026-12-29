# Source copy (optional)

This folder contains the maintainable React/TanStack source, editable Garden and Flower scenes, tests, configuration, and the dependency lockfile. It is included for future changes only; **the already-built website folders outside `source/` are the files to publish.** No dependency install or local build is needed for the requested deployment.

The large runtime assets are stored once in the parent `petals-in-universe/` folder and in the independent sibling `mahinoor/` folder. Before rebuilding, run `bun run prepare:static-assets`; that recreates this source project's `public/` folder and the editable Garden source atlases from the included files without downloading media.

For an optional future rebuild, install the locked source dependencies, then run `bun run build` with one target at a time:

```sh
STATIC_BASE=/petals-in-universe/ STATIC_PAGES="/,/91225" VITE_ROUTER_BASEPATH=/petals-in-universe VITE_SITE_VARIANT=petals VITE_MAHINOOR_PATH=/mahinoor/ VITE_TIDEGLASS_PATH=/petals-in-universe/91225/ bun run build
```

```sh
STATIC_BASE=/mahinoor/ STATIC_PAGES=/ VITE_ROUTER_BASEPATH=/mahinoor VITE_SITE_VARIANT=mahinoor VITE_TIDEGLASS_PATH=/petals-in-universe/91225/ bun run build
```

Each build writes its compiled output under `dist/client/`. The packaged, tested production files are already at the top of their respective deployment folders; rebuilding is optional and is not part of the publish instructions.
