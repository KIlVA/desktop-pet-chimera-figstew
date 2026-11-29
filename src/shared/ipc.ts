import type { PetState, SnapSurface } from "../core/state-machine.js";
import type { TrackedWindow } from "../core/window-snap.js";

export interface PetSettings {
  soundEnabled: boolean;
  volume: number;
  scale: number;
  roamingEnabled: boolean;
  windowInteractionEnabled: boolean;
  paused: boolean;
}

export interface PetSnapshot {
  state: PetState;
  facing: "left" | "right";
  settings: PetSettings;
  snapPreview: SnapSurface;
  soundNonce: number;
}

export interface DragReleaseResult {
  surface: SnapSurface;
  windowId?: number;
}

export interface ChimeraApi {
  beginDrag(): Promise<void>;
  dragBy(deltaX: number, deltaY: number): Promise<void>;
  previewSnap(): Promise<DragReleaseResult>;
  endDrag(cursorX: number, cursorY: number): Promise<DragReleaseResult>;
  clickPet(): Promise<void>;
  showContextMenu(): Promise<void>;
  getSnapshot(): Promise<PetSnapshot>;
  updateSettings(patch: Partial<PetSettings>): Promise<PetSettings>;
  listWindows(): Promise<TrackedWindow[]>;
  onSnapshot(callback: (snapshot: PetSnapshot) => void): () => void;
}

declare global {
  interface Window {
    chimera: ChimeraApi;
  }
}
