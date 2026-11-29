import { describe, expect, it } from "vitest";

import { poseScale, poseWindowScale } from "../src/renderer/pose-layout.js";

describe("poseScale", () => {
  it("keeps the sleeping pose uncropped inside an enlarged window", () => {
    expect(poseScale("sleeping")).toBe(1);
    expect(poseWindowScale("sleeping")).toBe(1.16);
  });

  it("enlarges the narrow climbing poses through their window rather than image cropping", () => {
    expect(poseScale("climbing-limited")).toBe(1);
    expect(poseWindowScale("climbing-limited")).toBe(1.26);
  });

  it("reduces the full-canvas landing pose to the standing visual width", () => {
    expect(poseScale("landing")).toBe(0.8);
  });

  it("preserves the default scale for the standard standing pose", () => {
    expect(poseScale("idle")).toBe(1);
  });
});
