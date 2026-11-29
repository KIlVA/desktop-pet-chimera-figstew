import { describe, expect, it } from "vitest";

import { petContextMenuModel } from "../src/main/context-menu-model.js";

describe("petContextMenuModel", () => {
  it("provides the concise direct controls used by the pet right-click menu", () => {
    expect(petContextMenuModel({
      paused: false,
      soundEnabled: true,
      volume: 0.72,
      scale: 0.75,
      roamingEnabled: true,
      windowInteractionEnabled: true,
    }).map((item) => item.id)).toEqual([
      "paused",
      "recall",
      "separator",
      "soundEnabled",
      "windowInteractionEnabled",
      "roamingEnabled",
      "scale",
      "separator",
      "quit",
    ]);
  });
});
