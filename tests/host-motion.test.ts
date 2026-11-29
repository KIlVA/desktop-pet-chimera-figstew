import { describe, expect, it } from "vitest";

import { hasHostWindowMoved } from "../src/core/window-snap.js";

const host = { id: 7, x: 100, y: 100, width: 600, height: 500, title: "Editor" };

describe("hasHostWindowMoved", () => {
  it("drops the pet when its host window changes screen position", () => {
    expect(hasHostWindowMoved(host, { ...host, x: 101 })).toBe(true);
    expect(hasHostWindowMoved(host, { ...host, y: 101 })).toBe(true);
  });

  it("does not drop the pet when the host only changes size", () => {
    expect(hasHostWindowMoved(host, { ...host, width: 640, height: 540 })).toBe(false);
  });
});
