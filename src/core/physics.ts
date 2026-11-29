export interface FallingBody {
  y: number;
  velocityY: number;
}

export interface GravityStep extends FallingBody {
  landed: boolean;
}

export function stepGravity(
  body: FallingBody,
  deltaSeconds: number,
  floorY: number,
  gravity = 1800,
): GravityStep {
  const velocityY = Math.min(body.velocityY + gravity * deltaSeconds, 1600);
  const y = body.y + velocityY * deltaSeconds;
  if (y >= floorY) return { y: floorY, velocityY: 0, landed: true };
  return { y, velocityY, landed: false };
}
