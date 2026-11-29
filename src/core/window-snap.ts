export interface TrackedWindow {
  id: number;
  x: number;
  y: number;
  width: number;
  height: number;
  title: string;
}

export interface Point {
  x: number;
  y: number;
}

export interface PetBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type SnapResult =
  | { surface: "none" }
  | { surface: "top" | "left" | "right"; windowId: number; anchorX: number; anchorY: number };

export function attachmentPoint(window: TrackedWindow, offset: Point): Point {
  return { x: window.x + offset.x, y: window.y + offset.y };
}

export function hasHostWindowMoved(previous: TrackedWindow, current: TrackedWindow): boolean {
  return previous.x !== current.x || previous.y !== current.y;
}

export function findSnapSurface(point: Point, windows: TrackedWindow[], threshold = 28): SnapResult {
  let best: { distance: number; result: Exclude<SnapResult, { surface: "none" }> } | null = null;

  for (const window of windows) {
    const right = window.x + window.width;
    const bottom = window.y + window.height;
    const candidates: Array<{ distance: number; result: Exclude<SnapResult, { surface: "none" }> }> = [];

    if (point.x >= window.x - threshold && point.x <= right + threshold) {
      candidates.push({
        distance: Math.abs(point.y - window.y),
        result: { surface: "top", windowId: window.id, anchorX: clamp(point.x, window.x, right), anchorY: window.y },
      });
    }
    if (point.y >= window.y - threshold && point.y <= bottom + threshold) {
      candidates.push({
        distance: Math.abs(point.x - window.x),
        result: { surface: "left", windowId: window.id, anchorX: window.x, anchorY: clamp(point.y, window.y, bottom) },
      });
      candidates.push({
        distance: Math.abs(point.x - right),
        result: { surface: "right", windowId: window.id, anchorX: right, anchorY: clamp(point.y, window.y, bottom) },
      });
    }

    for (const candidate of candidates) {
      if (candidate.distance <= threshold && (!best || candidate.distance < best.distance)) best = candidate;
    }
  }

  return best?.result ?? { surface: "none" };
}

export function findSnapSurfaceForPet(pet: PetBounds, windows: TrackedWindow[], threshold = defaultSnapThreshold(pet)): SnapResult {
  let best: { distance: number; result: Exclude<SnapResult, { surface: "none" }> } | null = null;
  const bottomCentre = { x: pet.x + pet.width / 2, y: pet.y + pet.height };
  const leftCentre = { x: pet.x, y: pet.y + pet.height / 2 };
  const rightCentre = { x: pet.x + pet.width, y: pet.y + pet.height / 2 };

  for (const window of windows) {
    const right = window.x + window.width;
    const bottom = window.y + window.height;
    const candidates: Array<{ distance: number; result: Exclude<SnapResult, { surface: "none" }> }> = [];

    if (bottomCentre.x >= window.x && bottomCentre.x <= right) {
      candidates.push({
        distance: Math.abs(bottomCentre.y - window.y),
        result: { surface: "top", windowId: window.id, anchorX: bottomCentre.x, anchorY: window.y },
      });
    }
    if (rightCentre.y >= window.y && rightCentre.y <= bottom) {
      candidates.push({
        distance: Math.abs(rightCentre.x - window.x),
        result: { surface: "left", windowId: window.id, anchorX: window.x, anchorY: rightCentre.y },
      });
    }
    if (leftCentre.y >= window.y && leftCentre.y <= bottom) {
      candidates.push({
        distance: Math.abs(leftCentre.x - right),
        result: { surface: "right", windowId: window.id, anchorX: right, anchorY: leftCentre.y },
      });
    }

    for (const candidate of candidates) {
      if (candidate.distance <= threshold && (!best || candidate.distance < best.distance)) best = candidate;
    }
  }

  return best?.result ?? { surface: "none" };
}

export function findSnapPreviewForPet(pet: PetBounds, windows: TrackedWindow[]): SnapResult {
  return findSnapSurfaceForPet(pet, windows);
}

function defaultSnapThreshold(pet: PetBounds): number {
  return Math.max(48, Math.min(pet.width, pet.height) * 0.35);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
