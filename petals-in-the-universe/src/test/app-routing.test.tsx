import { rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { getRouter } from "@/router";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = getRouter();

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("matches MAHINOOR independently with or without its bookmark-friendly trailing slash", () => {
    const router = getRouter();

    expect(router.matchRoutes("/mahinoor").at(-1)?.routeId).toBe("/mahinoor");
    expect(router.matchRoutes("/mahinoor/").at(-1)?.routeId).toBe("/mahinoor");
  });

  it("matches Tideglass directly, with or without its bookmark-friendly trailing slash", () => {
    const router = getRouter();

    expect(router.matchRoutes("/91225").at(-1)?.routeId).toBe("/91225");
    expect(router.matchRoutes("/91225/").at(-1)?.routeId).toBe("/91225");
    expect(router.buildLocation({ to: "/91225/" }).pathname).toBe("/91225/");
  });

  it("generates the canonical trailing-slash URL for MAHINOOR", () => {
    const router = getRouter();

    expect(router.buildLocation({ to: "/mahinoor/" }).pathname).toBe("/mahinoor/");
    expect(router.buildLocation({ to: "/" }).pathname).toBe("/");
  });
});
