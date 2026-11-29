export type PetState =
  | "idle"
  | "walking"
  | "turning"
  | "sleeping"
  | "jump-takeoff"
  | "airborne"
  | "falling"
  | "landing"
  | "clicked-happy"
  | "dragged"
  | "perched-lie"
  | "climbing-limited"
  | "paused";

export type SnapSurface = "top" | "left" | "right" | "none";

export type PetEvent =
  | { type: "click" }
  | { type: "reaction-finished" }
  | { type: "drag-start" }
  | { type: "drop-on-surface"; surface: SnapSurface; windowId?: number }
  | { type: "host-window-lost" }
  | { type: "landed" }
  | { type: "walk-start" }
  | { type: "walk-finished" }
  | { type: "turn-start" }
  | { type: "turn-finished" }
  | { type: "sleep-start" }
  | { type: "sleep-finished" }
  | { type: "jump-start" }
  | { type: "takeoff-finished" }
  | { type: "fall-start" }
  | { type: "pause" }
  | { type: "resume" };

export class PetStateMachine {
  state: PetState = "idle";
  hostWindowId: number | null = null;

  dispatch(event: PetEvent): PetState {
    switch (event.type) {
      case "click":
        if (["idle", "walking", "turning", "sleeping"].includes(this.state)) this.state = "clicked-happy";
        break;
      case "reaction-finished":
        if (this.state === "clicked-happy" || this.state === "landing") this.state = "idle";
        break;
      case "drag-start":
        this.hostWindowId = null;
        this.state = "dragged";
        break;
      case "drop-on-surface":
        this.hostWindowId = event.windowId ?? null;
        this.state = event.surface === "top"
          ? "perched-lie"
          : event.surface === "left" || event.surface === "right"
            ? "climbing-limited"
            : "falling";
        break;
      case "host-window-lost":
      case "fall-start":
        this.hostWindowId = null;
        this.state = "falling";
        break;
      case "landed":
        this.state = "landing";
        break;
      case "walk-start":
        if (this.state === "idle") this.state = "walking";
        break;
      case "walk-finished":
        if (this.state === "walking") this.state = "idle";
        break;
      case "turn-start":
        if (this.state === "walking") this.state = "turning";
        break;
      case "turn-finished":
        if (this.state === "turning") this.state = "walking";
        break;
      case "sleep-start":
        if (this.state === "idle") this.state = "sleeping";
        break;
      case "sleep-finished":
        if (this.state === "sleeping") this.state = "idle";
        break;
      case "jump-start":
        if (this.state === "idle" || this.state === "walking") this.state = "jump-takeoff";
        break;
      case "takeoff-finished":
        if (this.state === "jump-takeoff") this.state = "airborne";
        break;
      case "pause":
        this.state = "paused";
        break;
      case "resume":
        if (this.state === "paused") this.state = "falling";
        break;
    }
    return this.state;
  }
}
