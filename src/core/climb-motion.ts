export interface ClimbMotion {
  y: number;
  velocityY: number;
}

export function stepClimb(current: ClimbMotion, dt: number, minY: number, maxY: number): ClimbMotion {
  const nextY = current.y + current.velocityY * dt;
  if (nextY <= minY) return { y: minY, velocityY: Math.abs(current.velocityY) };
  if (nextY >= maxY) return { y: maxY, velocityY: -Math.abs(current.velocityY) };
  return { y: nextY, velocityY: current.velocityY };
}
