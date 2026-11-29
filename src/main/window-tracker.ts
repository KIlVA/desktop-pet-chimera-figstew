import { openWindows } from "get-windows";

import type { TrackedWindow } from "../core/window-snap.js";

export async function listTrackableWindows(ownProcessId = process.pid): Promise<TrackedWindow[]> {
  try {
    const windows = await openWindows({
      accessibilityPermission: false,
      screenRecordingPermission: false,
    });
    return windows.flatMap((window): TrackedWindow[] => {
      const { x, y, width, height } = window.bounds;
      if (window.owner.processId === ownProcessId || width < 160 || height < 90) return [];
      if (x < -20_000 || y < -20_000) return [];
      return [{ id: window.id, x, y, width, height, title: window.title || window.owner.name }];
    });
  } catch (error) {
    console.warn("Window tracking unavailable; using desktop-only roaming.", error);
    return [];
  }
}
