import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import type { PetSettings } from "../shared/ipc.js";

export const defaultSettings: PetSettings = {
  soundEnabled: true,
  volume: 0.72,
  scale: 1,
  roamingEnabled: true,
  windowInteractionEnabled: true,
  paused: false,
};

export class SettingsStore {
  constructor(private readonly filePath: string) {}

  async read(): Promise<PetSettings> {
    try {
      const parsed = JSON.parse(await readFile(this.filePath, "utf8")) as Partial<PetSettings>;
      return sanitizeSettings({ ...defaultSettings, ...parsed });
    } catch {
      return { ...defaultSettings };
    }
  }

  async write(settings: PetSettings): Promise<void> {
    await writeFile(this.filePath, `${JSON.stringify(sanitizeSettings(settings), null, 2)}\n`, "utf8");
  }
}

export function settingsPath(userData: string): string {
  return path.join(userData, "settings.json");
}

function sanitizeSettings(settings: PetSettings): PetSettings {
  return {
    soundEnabled: Boolean(settings.soundEnabled),
    volume: clamp(settings.volume, 0, 1),
    scale: clamp(settings.scale, 0.65, 1.5),
    roamingEnabled: Boolean(settings.roamingEnabled),
    windowInteractionEnabled: Boolean(settings.windowInteractionEnabled),
    paused: Boolean(settings.paused),
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(Number.isFinite(value) ? value : min, min), max);
}
