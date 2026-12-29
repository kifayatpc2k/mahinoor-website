# GitHub Pages deployment guide

The ZIP contains only the two new experience folders. It does not contain replacements for the existing website's `index.html`, `collection.html`, `world.html`, or `CNAME`.

## 1. Extract the ZIP

Extract `SARHA-FINAL-WEBSITE-EXPORT.zip` on your computer. It contains:

- `mahinoor/`
- `petals-in-universe/`

Keep both folders together and do not rename them.

## 2. Add the folders to the existing repository

Open the existing GitHub repository for `sarha.world`. Copy the complete `mahinoor` folder and the complete `petals-in-universe` folder into the repository's top level, beside its existing files and folders.

Do not replace, rename, or delete the existing `index.html`, `collection.html`, `world.html`, `CNAME`, images, or other website files. This export does not include those files.

If either destination folder already exists in the repository, stop before copying over it. Compare its contents first so an existing page is not overwritten. The current public URLs `/mahinoor/`, `/petals-in-universe/`, and `/petals-in-universe/91225/` returned 404 when this package was prepared, but the repository's unpublished contents were not available for inspection.

## 3. Keep the existing publishing setup

Use the repository's current GitHub Pages publishing process. If it publishes the repository root, no deployment configuration change should be needed: the folders already contain their production `index.html` files and local runtime assets.

If the existing workflow publishes a separate output directory instead of the repository root, make sure that its published output includes both complete folders. Do not replace the workflow, edit the existing domain configuration, or change `CNAME` just to add these routes. The repository and its deployment workflow were not connected for this export, so check that setting in the repository before pushing.

## 4. Commit and publish

Use the repository's normal process to commit and push the two added folders. Wait for the existing GitHub Pages deployment to finish successfully.

## 5. Verify the three addresses

Open each address in a new browser tab, then refresh it directly:

- `https://sarha.world/petals-in-universe/`
- `https://sarha.world/mahinoor/`
- `https://sarha.world/petals-in-universe/91225/`

The main Petals page should show its story entry. MAHINOOR should show its player and artwork without first visiting Petals. Tideglass should open its own PIN screen without earlier chapters. Entering `2212` unlocks the frontend-only gate.

## 6. If a URL shows 404

1. Confirm the deployment finished and that the deployment source includes the two folders.
2. In GitHub's published output, check for `mahinoor/index.html`, `petals-in-universe/index.html`, and `petals-in-universe/91225/index.html` at exactly those paths.
3. Use the trailing slash shown above when opening a folder URL.
4. Check whether the existing publishing workflow copies from a separate folder; if so, the two complete folders must be in that published output.
5. Keep the existing root pages and `CNAME` in place. Do not add a catch-all rewrite as a substitute for the nested `index.html` files.

No dependency installation, local build, code edit, or individual asset upload is needed for the prebuilt ZIP. The source copy is optional and is not part of the publish step.
