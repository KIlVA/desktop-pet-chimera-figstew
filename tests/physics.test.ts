import { describe, expect, it } from "vitest";

import { stepGravity } from "../src/core/physics.js";

describe("stepGravity", () => {
  it("accelerates a falling pet", () => {
    const next = stepGravity({ y: 10, velocityY: 0 }, 0.1, 500, 1000);
    expect(next.y).toBeGreaterThan(10);
    expect(next.velocityY).toBeGreaterThan(0);
    expect(next.landed).toBe(false);
  });

  it("clamps the pet to the floor", () => {
    const next = stepGravity({ y: 480, velocityY: 120 }, 0.1, 500, 1000);
    expect(next).toEqual({ y: 500, velocityY: 0, landed: true });
  });
});
