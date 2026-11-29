const frameCount = 12;

export type WalkDirection = "left" | "right";

export function walkFrameFile(frame: number): string {
  const normalized = ((frame % frameCount) + frameCount) % frameCount;
  return `walk-frame-${String(normalized + 1).padStart(2, "0")}.webp`;
}

export function walkDirectionTransform(direction: WalkDirection): string {
  return direction === "left" ? "scaleX(1)" : "scaleX(-1)";
}
