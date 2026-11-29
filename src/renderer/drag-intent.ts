export function hasStartedDrag(totalDeltaX: number, totalDeltaY: number): boolean {
  return Math.abs(totalDeltaX) + Math.abs(totalDeltaY) > 2;
}
