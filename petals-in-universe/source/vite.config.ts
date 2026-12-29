import { defineConfig } from "@lovable.dev/vite-tanstack-config";

const staticPages = (process.env["STATIC_PAGES"] ?? "")
  .split(",")
  .map((path) => path.trim())
  .filter(Boolean)
  .map((path) => ({ path }));

export default defineConfig({
  vite: {
    base: process.env["STATIC_BASE"] ?? "/",
  },
  tanstackStart: {
    server: { entry: "server" },
    router: {
      basepath: process.env["VITE_ROUTER_BASEPATH"] ?? "/",
    },
    pages: staticPages,
    prerender: {
      enabled: staticPages.length > 0,
      autoStaticPathsDiscovery: false,
    },
  },
});
