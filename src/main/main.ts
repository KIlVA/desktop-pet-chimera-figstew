import { app, BrowserWindow, Menu, nativeImage, screen, Tray, ipcMain, type MenuItemConstructorOptions } from "electron";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { stepGravity } from "../core/physics.js";
import { stepClimb } from "../core/climb-motion.js";
import { PetStateMachine } from "../core/state-machine.js";
import { sleepPolicy } from "../core/sleep-policy.js";
import { attachmentPoint, findSnapPreviewForPet, findSnapSurfaceForPet, hasHostWindowMoved } from "../core/window-snap.js";
import { petContextMenuModel } from "./context-menu-model.js";
import { poseWindowScale } from "../renderer/pose-layout.js";
import type { PetSettings, PetSnapshot } from "../shared/ipc.js";
import { SettingsStore, defaultSettings, settingsPath } from "./settings-store.js";
import { listTrackableWindows } from "./window-tracker.js";

const dirname = path.dirname(fileURLToPath(import.meta.url));
const rendererDir = path.resolve(dirname, "../renderer");
const preloadPath = path.join(dirname, "preload.cjs");
const baseWindowSize = { width: 130, height: 130 };

let petWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let settings: PetSettings = { ...defaultSettings };
let store: SettingsStore;
const machine = new PetStateMachine();
let facing: "left" | "right" = "right";
let velocityY = 0;
let climbingVelocityY = -24;
let roamingVelocityX = 54;
let dragging = false;
let hostedWindowId: number | null = null;
let hostedOffset = { x: 0, y: 0 };
let hostedSurface: "top" | "left" | "right" | null = null;
let tickTimer: NodeJS.Timeout | null = null;
let roamDecisionAt = 0;
let turnUntil = 0;
let roaming = false;
let lastTick = performance.now();
let nextHostPollAt = 0;
let cachedHostBounds: Awaited<ReturnType<typeof listTrackableWindows>>[number] | null = null;
let lastUserInteractionAt = performance.now();
let sleepStartedAt = 0;
let snapPreview: "top" | "left" | "right" | "none" = "none";
let soundNonce = 0;

app.whenReady().then(async () => {
  store = new SettingsStore(settingsPath(app.getPath("userData")));
  settings = await store.read();
  machine.dispatch(settings.paused ? { type: "pause" } : { type: "fall-start" });
  createPetWindow();
  createTray();
  registerIpc();
  startMotionLoop();
});

app.on("window-all-closed", () => undefined);
app.on("before-quit", () => {
  if (tickTimer) clearInterval(tickTimer);
});

function createPetWindow(): void {
  const scale = settings.scale;
  const width = Math.round(baseWindowSize.width * scale);
  const height = Math.round(baseWindowSize.height * scale);
  const display = screen.getPrimaryDisplay();
  const x = display.workArea.x + Math.round((display.workArea.width - width) * 0.72);
  const y = display.workArea.y + display.workArea.height - height;

  petWindow = new BrowserWindow({
    width,
    height,
    x,
    y,
    transparent: true,
    frame: false,
    resizable: false,
    hasShadow: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    focusable: false,
    show: false,
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  petWindow.setAlwaysOnTop(true, "floating");
  petWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: false });
  void petWindow.loadFile(path.join(rendererDir, "index.html"));
  petWindow.once("ready-to-show", () => {
    petWindow?.showInactive();
    broadcastSnapshot();
  });
}

function createTray(): void {
  const icon = nativeImage.createFromPath(path.join(rendererDir, "assets/pet/standing.webp")).resize({ width: 24, height: 24 });
  tray = new Tray(icon);
  tray.setToolTip("奇美拉桌宠");
  rebuildTrayMenu();
  tray.on("double-click", recallPet);
}

function rebuildTrayMenu(): void {
  if (!tray) return;
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: settings.paused ? "继续活动" : "暂停活动", click: () => void setPaused(!settings.paused) },
    { label: "召回桌宠", click: recallPet },
    { type: "separator" },
    { label: "声音", type: "checkbox", checked: settings.soundEnabled, click: (item) => void patchSettings({ soundEnabled: item.checked }) },
    { label: "窗口互动", type: "checkbox", checked: settings.windowInteractionEnabled, click: (item) => void patchSettings({ windowInteractionEnabled: item.checked }) },
    { label: "自动漫游", type: "checkbox", checked: settings.roamingEnabled, click: (item) => void patchSettings({ roamingEnabled: item.checked }) },
    {
      label: "大小",
      submenu: [0.75, 1, 1.25, 1.5].map((scale) => ({
        label: `${Math.round(scale * 100)}%`,
        type: "radio" as const,
        checked: settings.scale === scale,
        click: () => void resizePet(scale),
      })),
    },
    { type: "separator" },
    { label: "退出", role: "quit" },
  ]));
}

function showPetContextMenu(): void {
  if (!petWindow) return;
  const template: MenuItemConstructorOptions[] = petContextMenuModel(settings).map((item): MenuItemConstructorOptions => {
    if (item.kind === "separator") return { type: "separator" };
    if (item.id === "paused") return { label: item.label, click: () => void setPaused(!settings.paused) };
    if (item.id === "recall") return { label: item.label, click: recallPet };
    if (item.id === "quit") return { label: item.label, role: "quit" };
    if (item.id === "scale") {
      return {
        label: item.label,
        submenu: [0.75, 1, 1.25, 1.5].map((scale) => ({
          label: `${Math.round(scale * 100)}%`,
          type: "radio" as const,
          checked: settings.scale === scale,
          click: () => void resizePet(scale),
        })),
      };
    }
    if (item.kind === "toggle") {
      return {
        label: item.label,
        type: "checkbox",
        checked: item.checked,
        click: (menuItem) => void patchSettings({ [item.id]: menuItem.checked }),
      };
    }
    throw new Error(`Unsupported menu item: ${item.id}`);
  });
  Menu.buildFromTemplate(template).popup({ window: petWindow });
}

function registerIpc(): void {
  ipcMain.handle("pet:snapshot", () => snapshot());
  ipcMain.handle("pet:windows", () => listTrackableWindows());
  ipcMain.handle("pet:click", () => {
    noteUserInteraction();
    soundNonce += 1;
    machine.dispatch({ type: "click" });
    broadcastSnapshot();
    if (machine.state === "clicked-happy") {
      setTimeout(() => {
        machine.dispatch({ type: "reaction-finished" });
        broadcastSnapshot();
      }, 950);
    }
  });
  ipcMain.handle("pet:show-context-menu", () => {
    noteUserInteraction();
    showPetContextMenu();
  });
  ipcMain.handle("pet:drag-start", () => {
    noteUserInteraction();
    dragging = true;
    roaming = false;
    hostedWindowId = null;
    hostedSurface = null;
    cachedHostBounds = null;
    snapPreview = "none";
    machine.dispatch({ type: "drag-start" });
    broadcastSnapshot();
  });
  ipcMain.handle("pet:drag-by", (_event, deltaX: number, deltaY: number) => {
    if (!dragging || !petWindow) return;
    const [x, y] = petWindow.getPosition();
    petWindow.setPosition(Math.round(x + deltaX), Math.round(y + deltaY), false);
  });
  ipcMain.handle("pet:preview-snap", async () => {
    if (!dragging || !settings.windowInteractionEnabled || !petWindow) return setSnapPreview({ surface: "none" });
    return setSnapPreview(findSnapPreviewForPet(petWindow.getBounds(), await listTrackableWindows()));
  });
  ipcMain.handle("pet:drag-end", async () => {
    dragging = false;
    const windows = settings.windowInteractionEnabled ? await listTrackableWindows() : [];
    const result = settings.windowInteractionEnabled && petWindow
      ? findSnapSurfaceForPet(petWindow.getBounds(), windows)
      : { surface: "none" as const };
    snapPreview = "none";
    if (result.surface !== "none") {
      hostedWindowId = result.windowId;
      const host = windows.find((window) => window.id === result.windowId);
      cachedHostBounds = host ?? null;
      hostedOffset = host ? { x: result.anchorX - host.x, y: result.anchorY - host.y } : { x: 0, y: 0 };
      hostedSurface = result.surface;
      if (result.surface === "left") facing = "right";
      if (result.surface === "right") facing = "left";
      climbingVelocityY = -24;
      placeOnSurface(result.surface, result.anchorX, result.anchorY);
      machine.dispatch({ type: "drop-on-surface", surface: result.surface, windowId: result.windowId });
    } else {
      hostedSurface = null;
      velocityY = 0;
      machine.dispatch({ type: "drop-on-surface", surface: "none" });
    }
    broadcastSnapshot();
    return result;
  });
  ipcMain.handle("pet:settings", (_event, patch: Partial<PetSettings>) => patchSettings(patch));
}

function startMotionLoop(): void {
  tickTimer = setInterval(() => void tick(), 16);
}

async function tick(): Promise<void> {
  if (!petWindow || petWindow.isDestroyed() || dragging || settings.paused) return;
  const now = performance.now();
  const dt = Math.min((now - lastTick) / 1000, 0.05);
  lastTick = now;
  const [x, y] = petWindow.getPosition();
  const [width, height] = petWindow.getSize();
  const display = screen.getDisplayNearestPoint({ x: x + width / 2, y: y + height / 2 });
  const floorY = display.workArea.y + display.workArea.height - height;

  if (machine.state === "falling" || machine.state === "airborne") {
    const next = stepGravity({ y, velocityY }, dt, floorY);
    velocityY = next.velocityY;
    petWindow.setPosition(x, Math.round(next.y), false);
    if (next.landed) {
      machine.dispatch({ type: "landed" });
      broadcastSnapshot();
      setTimeout(() => {
        machine.dispatch({ type: "reaction-finished" });
        broadcastSnapshot();
      }, 300);
    }
    return;
  }

  if (hostedWindowId !== null) {
    if (now >= nextHostPollAt) {
      nextHostPollAt = now + 250;
      const nextHostBounds = (await listTrackableWindows()).find((window) => window.id === hostedWindowId) ?? null;
      if (!nextHostBounds || (cachedHostBounds && hasHostWindowMoved(cachedHostBounds, nextHostBounds))) {
        detachFromHost();
        return;
      }
      cachedHostBounds = nextHostBounds;
    }
    const host = cachedHostBounds;
    if (!host) {
      detachFromHost();
      return;
    }
    if (hostedSurface === "left" || hostedSurface === "right") {
      const minY = host.y + height * 0.42;
      const maxY = host.y + host.height - height * 0.42;
      const next = stepClimb({ y: host.y + hostedOffset.y, velocityY: climbingVelocityY }, dt, minY, Math.max(minY, maxY));
      hostedOffset.y = next.y - host.y;
      climbingVelocityY = next.velocityY;
    }
    const anchor = attachmentPoint(host, hostedOffset);
    placeOnSurface(hostedSurface ?? "top", anchor.x, anchor.y);
    return;
  }

  if (machine.state === "sleeping") {
    if (!sleepPolicy.canFinish(now, sleepStartedAt)) {
      petWindow.setPosition(x, floorY, false);
      return;
    }
    machine.dispatch({ type: "sleep-finished" });
    lastUserInteractionAt = now;
    roamDecisionAt = now + 2500;
    broadcastSnapshot();
    return;
  }

  if (!settings.roamingEnabled || machine.state === "clicked-happy" || machine.state === "landing") return;
  if (machine.state === "turning") {
    if (now < turnUntil) return;
    machine.dispatch({ type: "turn-finished" });
    broadcastSnapshot();
    return;
  }
  if (now > roamDecisionAt) {
    if (machine.state === "walking") machine.dispatch({ type: "walk-finished" });
    roaming = false;
    roamDecisionAt = now + 2500 + Math.random() * 4500;
    if (sleepPolicy.canStart(now, lastUserInteractionAt)) {
      if (machine.state === "walking") machine.dispatch({ type: "walk-finished" });
      machine.dispatch({ type: "sleep-start" });
      sleepStartedAt = now;
      petWindow.setPosition(x, floorY, false);
      broadcastSnapshot();
      return;
    }
    if (Math.random() < 0.42) {
      broadcastSnapshot();
      return;
    }
    if (Math.random() < 0.25) {
      machine.dispatch({ type: "jump-start" });
      broadcastSnapshot();
      setTimeout(() => {
        machine.dispatch({ type: "takeoff-finished" });
        velocityY = -510;
        broadcastSnapshot();
      }, 250);
      return;
    }
    roamingVelocityX = (Math.random() < 0.5 ? -1 : 1) * (42 + Math.random() * 34);
    facing = roamingVelocityX < 0 ? "left" : "right";
    roaming = true;
  }

  if (!roaming) return;
  machine.dispatch({ type: "walk-start" });
  let nextX = x + roamingVelocityX * dt;
  const minX = display.workArea.x;
  const maxX = display.workArea.x + display.workArea.width - width;
  if (nextX <= minX || nextX >= maxX) {
    roamingVelocityX *= -1;
    facing = roamingVelocityX < 0 ? "left" : "right";
    nextX = Math.min(Math.max(nextX, minX), maxX);
    machine.dispatch({ type: "turn-start" });
    turnUntil = now + 260;
    petWindow.setPosition(Math.round(nextX), floorY, false);
    broadcastSnapshot();
    return;
  }
  petWindow.setPosition(Math.round(nextX), floorY, false);
  broadcastSnapshot();
}

function placeOnSurface(surface: "top" | "left" | "right", anchorX: number, anchorY: number): void {
  if (!petWindow) return;
  const [width, height] = petWindow.getSize();
  if (surface === "top") petWindow.setPosition(Math.round(anchorX - width / 2), Math.round(anchorY - height * 0.56), false);
  else if (surface === "left") petWindow.setPosition(Math.round(anchorX - width * 0.72), Math.round(anchorY - height / 2), false);
  else petWindow.setPosition(Math.round(anchorX - width * 0.28), Math.round(anchorY - height / 2), false);
}

function snapshot(): PetSnapshot {
  return { state: machine.state, facing, settings, snapPreview, soundNonce };
}

function detachFromHost(): void {
  hostedWindowId = null;
  hostedSurface = null;
  cachedHostBounds = null;
  velocityY = 0;
  machine.dispatch({ type: "host-window-lost" });
  broadcastSnapshot();
}

function setSnapPreview(result: ReturnType<typeof findSnapPreviewForPet>): ReturnType<typeof findSnapPreviewForPet> {
  if (snapPreview !== result.surface) {
    snapPreview = result.surface;
    broadcastSnapshot();
  }
  return result;
}

function broadcastSnapshot(): void {
  syncPoseWindowSize();
  petWindow?.webContents.send("pet:snapshot", snapshot());
}

function syncPoseWindowSize(): void {
  if (!petWindow || petWindow.isDestroyed()) return;
  const scale = settings.scale * poseWindowScale(machine.state);
  const width = Math.round(baseWindowSize.width * scale);
  const height = Math.round(baseWindowSize.height * scale);
  const [currentWidth, currentHeight] = petWindow.getSize();
  if (currentWidth === width && currentHeight === height) return;
  const [x, y] = petWindow.getPosition();
  petWindow.setBounds({
    x: Math.round(x + (currentWidth - width) / 2),
    y: Math.round(y + (currentHeight - height) / 2),
    width,
    height,
  });
}

function noteUserInteraction(): void {
  lastUserInteractionAt = performance.now();
  sleepStartedAt = 0;
}

async function patchSettings(patch: Partial<PetSettings>): Promise<PetSettings> {
  settings = { ...settings, ...patch };
  await store.write(settings);
  rebuildTrayMenu();
  broadcastSnapshot();
  return settings;
}

async function setPaused(paused: boolean): Promise<void> {
  await patchSettings({ paused });
  machine.dispatch(paused ? { type: "pause" } : { type: "resume" });
  broadcastSnapshot();
}

async function resizePet(scale: number): Promise<void> {
  await patchSettings({ scale });
  if (!petWindow) return;
  recallPet();
}

function recallPet(): void {
  if (!petWindow) return;
  const display = screen.getPrimaryDisplay();
  const [width, height] = petWindow.getSize();
  hostedWindowId = null;
  hostedSurface = null;
  cachedHostBounds = null;
  velocityY = 0;
  petWindow.setPosition(display.workArea.x + display.workArea.width - width - 48, display.workArea.y + display.workArea.height - height, false);
  if (settings.paused) void setPaused(false);
  else {
    machine.dispatch({ type: "fall-start" });
    broadcastSnapshot();
  }
}
