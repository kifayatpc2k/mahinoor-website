# SARHA Final Website Export

This package adds two independent static experiences without replacing the existing Sarha website root.

## Folder and URL structure

- `mahinoor/index.html` publishes at `https://sarha.world/mahinoor/`.
- `petals-in-universe/index.html` publishes at `https://sarha.world/petals-in-universe/`.
- `petals-in-universe/91225/index.html` publishes at `https://sarha.world/petals-in-universe/91225/`.

The folders are siblings. MAHINOOR does not load Petals files, and Petals does not load the existing root pages. The Petals story can open the top-level MAHINOOR page; after the genuine song ending, its frontend-only PIN flow opens Tideglass.

## What is included

- Petals in the Universe: Code Sakura, Her Garden, the moving rabbit and locator, butterfly and letter interactions, Love Words Flower, Sapovnela, final messages, sounds, and the original scene documents.
- MAHINOOR: the original music player, artwork, audio, synchronized lyrics, effects, and final invitation.
- Tideglass: the original scene engine and standalone `/91225/` route, with the PIN entry screen.
- `petals-in-universe/source/`: maintainable application code, editable Garden and Flower scene sources, source configuration, and dependency lockfile.
- Bundled local assets: media, fonts, built scene files, and Three.js modules. Runtime files do not use Lovable preview asset URLs, Google Fonts, or a Three.js CDN.

## Static operation

Both experiences are prebuilt. GitHub Pages serves their `index.html` files and local assets directly; no server functions, database, account system, dependency install, or build step is required to publish this ZIP. The `2212` PIN is frontend-only and is a decorative gate, not security.

The optional source is for future maintenance only. It is not needed to publish the already-built folders. Read `GITHUB_DEPLOYMENT_GUIDE.md` before copying anything into the existing repository.
