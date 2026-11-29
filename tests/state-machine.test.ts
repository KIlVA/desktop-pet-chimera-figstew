import { describe, expect, it } from "vitest";

import { PetStateMachine } from "../src/core/state-machine.js";

describe("PetStateMachine", () => {
  it("starts idle and returns idle after a click reaction", () => {
    const machine = new PetStateMachine();

    expect(machine.state).toBe("idle");
    machine.dispatch({ type: "click" });
    expect(machine.state).toBe("clicked-happy");
    machine.dispatch({ type: "reaction-finished" });
    expect(machine.state).toBe("idle");
  });

  it("falls when a host window disappears", () => {
    const machine = new PetStateMachine();

    machine.dispatch({ type: "drop-on-surface", surface: "top", windowId: 42 });
    expect(machine.state).toBe("perched-lie");
    expect(machine.hostWindowId).toBe(42);

    machine.dispatch({ type: "host-window-lost" });
    expect(machine.state).toBe("falling");
    expect(machine.hostWindowId).toBeNull();
  });

  it("uses the dragged pose until release", () => {
    const machine = new PetStateMachine();
    machine.dispatch({ type: "drag-start" });
    expect(machine.state).toBe("dragged");

    machine.dispatch({ type: "drop-on-surface", surface: "none" });
    expect(machine.state).toBe("falling");
  });

  it("returns to idle when a walking interval finishes", () => {
    const machine = new PetStateMachine();
    machine.dispatch({ type: "walk-start" });
    expect(machine.state).toBe("walking");
    machine.dispatch({ type: "walk-finished" });
    expect(machine.state).toBe("idle");
  });

  it("enters and exits the curled sleeping state", () => {
    const machine = new PetStateMachine();

    machine.dispatch({ type: "sleep-start" });
    expect(machine.state).toBe("sleeping");
    machine.dispatch({ type: "sleep-finished" });
    expect(machine.state).toBe("idle");
  });

  it("uses a brief turning pose before continuing to walk", () => {
    const machine = new PetStateMachine();

    machine.dispatch({ type: "walk-start" });
    machine.dispatch({ type: "turn-start" });
    expect(machine.state).toBe("turning");
    machine.dispatch({ type: "turn-finished" });
    expect(machine.state).toBe("walking");
  });

  it("wakes from sleep when the pet is clicked", () => {
    const machine = new PetStateMachine();

    machine.dispatch({ type: "sleep-start" });
    machine.dispatch({ type: "click" });
    expect(machine.state).toBe("clicked-happy");
  });

  it("keeps a perched or climbing pose when clicked", () => {
    const machine = new PetStateMachine();

    machine.dispatch({ type: "drop-on-surface", surface: "top", windowId: 42 });
    machine.dispatch({ type: "click" });
    expect(machine.state).toBe("perched-lie");

    machine.dispatch({ type: "drop-on-surface", surface: "left", windowId: 42 });
    machine.dispatch({ type: "click" });
    expect(machine.state).toBe("climbing-limited");
  });
});
