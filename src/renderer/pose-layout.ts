import type { PetState } from "../core/state-machine.js";

export function poseScale(state: PetState): number {
  if (state === "landing") return 0.8;
  return 1;
}

export function poseWindowScale(state: PetState): number {
  if (state === "sleeping") return 1.16;
  if (state === "climbing-limited") return 1.26;
  return 1;
}
