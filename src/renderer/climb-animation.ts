export function climbFrameFile(frame: number): string {
  return frame % 2 === 0 ? "climb-pull.webp" : "climb-reach.webp";
}
