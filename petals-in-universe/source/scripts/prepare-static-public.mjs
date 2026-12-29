import { cp, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const sourceRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const petalsRoot = path.resolve(sourceRoot, "..");
const exportRoot = path.resolve(petalsRoot, "..");
const publicRoot = path.join(sourceRoot, "public");

await mkdir(publicRoot, { recursive: true });
for (const name of ["scenes", "offline-fonts", "offline-vendor"]) {
  await cp(path.join(petalsRoot, name), path.join(publicRoot, name), { recursive: true, force: true });
}
const publicMedia = path.join(publicRoot, "offline-assets");
await mkdir(publicMedia, { recursive: true });
await cp(path.join(petalsRoot, "offline-assets"), publicMedia, { recursive: true, force: true });
await cp(path.join(exportRoot, "mahinoor", "offline-assets"), publicMedia, { recursive: true, force: true });
const gardenAtlasSource = path.join(sourceRoot, "scene-source", "her-garden", "public", "offline-assets");
await mkdir(gardenAtlasSource, { recursive: true });
for (const name of ["daynight-atlas.png", "garden-atlas.webp", "night-atlas.png"]) {
  await cp(path.join(petalsRoot, "offline-assets", name), path.join(gardenAtlasSource, name), { force: true });
}
const publicCss = path.join(publicRoot, "assets");
await mkdir(publicCss, { recursive: true });
for (const name of ["mahinoor.css", "chapter-loading.css", "chapter-access.css", "tideglass.css"]) {
  await cp(path.join(petalsRoot, "assets", name), path.join(publicCss, name), { force: true });
}
for (const name of ["favicon.svg", "favicon.ico"]) {
  await cp(path.join(petalsRoot, name), path.join(publicRoot, name), { force: true });
}
console.log("Recreated source runtime assets from the included static files.");
