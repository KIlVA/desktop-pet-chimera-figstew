import { describe, expect, it } from "vitest";

import { attachmentPoint, findSnapPreviewForPet, findSnapSurface, findSnapSurfaceForPet } from "../src/core/window-snap.js";

const windows = [
  { id: 7, x: 100, y: 100, width: 600, height: 500, title: "Editor" },
];

describe("findSnapSurface", () => {
  it("snaps to a nearby top edge", () => {
    expect(findSnapSurface({ x: 350, y: 95 }, windows, 24)).toEqual({
      surface: "top",
      windowId: 7,
      anchorX: 350,
      anchorY: 100,
    });
  });

  it("snaps to a nearby side edge", () => {
    expect(findSnapSurface({ x: 92, y: 320 }, windows, 24)).toEqual({
      surface: "left",
      windowId: 7,
      anchorX: 100,
      anchorY: 320,
    });
  });

  it("ignores distant windows", () => {
    expect(findSnapSurface({ x: 20, y: 20 }, windows, 24)).toEqual({ surface: "none" });
  });

  it("preserves the drop offset when the host window moves", () => {
    expect(attachmentPoint(windows[0], { x: 250, y: 0 })).toEqual({ x: 350, y: 100 });
    expect(attachmentPoint({ ...windows[0], x: 180, y: 140 }, { x: 250, y: 0 })).toEqual({ x: 430, y: 140 });
  });
});

describe("findSnapSurfaceForPet", () => {
  it("uses the pet's bottom centre to detect a window top edge", () => {
    expect(findSnapSurfaceForPet({ x: 240, y: 64, width: 220, height: 128 }, [
      { id: 9, x: 100, y: 200, width: 600, height: 500, title: "Editor" },
    ])).toEqual({
      surface: "top",
      windowId: 9,
      anchorX: 350,
      anchorY: 200,
    });
  });
});

describe("findSnapPreviewForPet", () => {
  it("previews a top perch before the pet reaches the window edge", () => {
    expect(findSnapPreviewForPet({ x: 240, y: 28, width: 220, height: 128 }, [
      { id: 9, x: 100, y: 200, width: 600, height: 500, title: "Editor" },
    ])).toMatchObject({ surface: "top", windowId: 9 });
  });

  it("previews a side climb before the pet reaches the window edge", () => {
    expect(findSnapPreviewForPet({ x: 12, y: 256, width: 128, height: 128 }, windows)).toMatchObject({
      surface: "left",
      windowId: 7,
    });
  });
});
