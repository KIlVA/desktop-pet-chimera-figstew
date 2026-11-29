import { describe, expect, it } from "vitest";

import { hasStartedDrag } from "../src/renderer/drag-intent.js";

describe("hasStartedDrag", () => {
  it("keeps a still pointer press as a click", () => {
    expect(hasStartedDrag(0, 0)).toBe(false);
    expect(hasStartedDrag(1, 1)).toBe(false);
  });

  it("starts a drag only after leaving the click slop", () => {
    expect(hasStartedDrag(3, 0)).toBe(true);
    expect(hasStartedDrag(1, 2)).toBe(true);
  });
});
