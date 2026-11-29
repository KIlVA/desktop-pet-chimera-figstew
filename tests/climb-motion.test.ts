import { describe, expect, it } from "vitest";

import { stepClimb } from "../src/core/climb-motion.js";

describe("stepClimb", () => {
  it("moves upward while it has room on a window edge", () => {
    expect(stepClimb({ y: 200, velocityY: -24 }, 0.5, 100, 400)).toEqual({ y: 188, velocityY: -24 });
  });

  it("reverses direction at the climb boundary", () => {
    expect(stepClimb({ y: 104, velocityY: -24 }, 0.5, 100, 400)).toEqual({ y: 100, velocityY: 24 });
  });
});
