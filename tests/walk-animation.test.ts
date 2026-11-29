import { describe, expect, it } from "vitest";

import { walkDirectionTransform, walkFrameFile } from "../src/renderer/walk-animation.js";

describe("walkFrameFile", () => {
  it("keeps each walking pose facing the movement direction by leaving mirroring to the renderer", () => {
    expect(walkFrameFile(0)).toBe("walk-frame-01.webp");
    expect(walkFrameFile(11)).toBe("walk-frame-12.webp");
    expect(walkFrameFile(12)).toBe("walk-frame-01.webp");
  });

  it("keeps the left-facing source frames unmirrored for leftward movement", () => {
    expect(walkDirectionTransform("left")).toBe("scaleX(1)");
    expect(walkDirectionTransform("right")).toBe("scaleX(-1)");
  });
});
