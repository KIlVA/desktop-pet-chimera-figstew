import { describe, expect, it } from "vitest";

import { climbFrameFile } from "../src/renderer/climb-animation.js";

describe("climbFrameFile", () => {
  it("alternates pull and reach climbing poses", () => {
    expect(climbFrameFile(0)).toBe("climb-pull.webp");
    expect(climbFrameFile(1)).toBe("climb-reach.webp");
    expect(climbFrameFile(2)).toBe("climb-pull.webp");
  });
});
