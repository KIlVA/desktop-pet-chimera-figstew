import { describe, expect, it } from "vitest";

import { sleepPolicy } from "../src/core/sleep-policy.js";

describe("sleepPolicy", () => {
  it("requires one minute without user interaction before sleep can start", () => {
    expect(sleepPolicy.canStart(60_000, 0)).toBe(true);
    expect(sleepPolicy.canStart(59_999, 0)).toBe(false);
  });

  it("keeps sleep active for at least five minutes", () => {
    expect(sleepPolicy.canFinish(359_999, 60_000)).toBe(false);
    expect(sleepPolicy.canFinish(360_000, 60_000)).toBe(true);
  });
});
