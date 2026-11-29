import type { PetSettings } from "../shared/ipc.js";

export type PetContextMenuItem =
  | { id: "paused" | "recall" | "quit"; label: string; kind: "action" }
  | { id: "soundEnabled" | "windowInteractionEnabled" | "roamingEnabled"; label: string; kind: "toggle"; checked: boolean }
  | { id: "scale"; label: string; kind: "scale"; value: number }
  | { id: "separator"; kind: "separator" };

export function petContextMenuModel(settings: PetSettings): PetContextMenuItem[] {
  return [
    { id: "paused", label: settings.paused ? "恢复活动" : "暂停活动", kind: "action" },
    { id: "recall", label: "召回桌宠", kind: "action" },
    { id: "separator", kind: "separator" },
    { id: "soundEnabled", label: "声音", kind: "toggle", checked: settings.soundEnabled },
    { id: "windowInteractionEnabled", label: "窗口互动", kind: "toggle", checked: settings.windowInteractionEnabled },
    { id: "roamingEnabled", label: "自动漫游", kind: "toggle", checked: settings.roamingEnabled },
    { id: "scale", label: "大小", kind: "scale", value: settings.scale },
    { id: "separator", kind: "separator" },
    { id: "quit", label: "退出", kind: "action" },
  ];
}
