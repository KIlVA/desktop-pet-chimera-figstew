import type { PetSnapshot } from "../shared/ipc.js";
import { climbFrameFile } from "./climb-animation.js";
import { hasStartedDrag } from "./drag-intent.js";
import { poseScale } from "./pose-layout.js";
import { walkDirectionTransform, walkFrameFile } from "./walk-animation.js";

const pet = requiredElement<HTMLImageElement>("#pet");
const stage = requiredElement<HTMLElement>("#stage");

const assets: Record<PetSnapshot["state"], string> = {
  idle: "standing.webp",
  walking: "walk-frame-01.webp",
  turning: "turning-back.webp",
  sleeping: "sleep-curled.webp",
  "jump-takeoff": "jump-takeoff.webp",
  airborne: "airborne.webp",
  falling: "falling.webp",
  landing: "landing-squash.webp",
  "clicked-happy": "click-happy.webp",
  dragged: "stand-three-quarter-left.webp",
  "perched-lie": "perch-lie.webp",
  "climbing-limited": "climb-pull.webp",
  paused: "standing.webp",
};

const sounds = [
  "chirp-1.mp3",
  "chirp-2.mp3",
  "chirp-3.mp3",
  "chirp-4.mp3",
  "chirp-5.mp3",
].map((file) => new Audio(`./assets/audio/${file}`));

let snapshot = await window.chimera.getSnapshot();
let dragging = false;
let moved = false;
let lastPoint = { x: 0, y: 0 };
let pointerStart = { x: 0, y: 0 };
let dragStarted = false;
let lastSoundAt = 0;
let activeSound: HTMLAudioElement | null = null;
let walkFrame = 0;
let walkTimer: ReturnType<typeof setInterval> | null = null;
let climbFrame = 0;
let climbTimer: ReturnType<typeof setInterval> | null = null;
let previewTimer: ReturnType<typeof setTimeout> | null = null;
let previewRequestInFlight = false;
let previewDirty = false;

render(snapshot);
window.chimera.onSnapshot((next) => {
  const shouldPlaySound = next.soundNonce !== snapshot.soundNonce;
  snapshot = next;
  render(snapshot);
  if (shouldPlaySound) playRandomSound();
});

pet.addEventListener("pointerdown", async (event) => {
  if (event.button !== 0) return;
  pet.setPointerCapture(event.pointerId);
  dragging = true;
  moved = false;
  dragStarted = false;
  lastPoint = { x: event.screenX, y: event.screenY };
  pointerStart = lastPoint;
  document.body.classList.add("dragging");
});

pet.addEventListener("pointermove", (event) => {
  if (!dragging) return;
  const deltaX = event.screenX - lastPoint.x;
  const deltaY = event.screenY - lastPoint.y;
  lastPoint = { x: event.screenX, y: event.screenY };
  if (!dragStarted) {
    if (!hasStartedDrag(event.screenX - pointerStart.x, event.screenY - pointerStart.y)) return;
    dragStarted = true;
    moved = true;
    void window.chimera.beginDrag().then(() => {
      if (dragging && dragStarted) {
        void window.chimera.dragBy(deltaX, deltaY);
        scheduleSnapPreview();
      }
    });
    return;
  }
  void window.chimera.dragBy(deltaX, deltaY);
  scheduleSnapPreview();
});

pet.addEventListener("pointerup", async (event) => {
  if (!dragging) return;
  const wasDrag = dragStarted;
  dragging = false;
  dragStarted = false;
  clearSnapPreviewSchedule();
  document.body.classList.remove("dragging");
  if (wasDrag) await window.chimera.endDrag(event.screenX, event.screenY);
  else await window.chimera.clickPet();
});

pet.addEventListener("contextmenu", (event) => {
  event.preventDefault();
  void window.chimera.showContextMenu();
});

function render(next: PetSnapshot): void {
  syncWalkAnimation(next.state);
  syncClimbAnimation(next.state);
  if (next.state !== "walking" && next.state !== "climbing-limited") pet.src = `./assets/pet/${assets[next.state]}`;
  pet.style.transform = next.state === "walking" || next.state === "climbing-limited"
    ? walkDirectionTransform(next.facing)
    : "";
  pet.style.setProperty("--pose-scale", String(poseScale(next.state)));
  pet.className = `${next.state} facing-${next.facing}`;
  stage.className = `${next.state} snap-preview-${next.snapPreview}`;
  pet.setAttribute("aria-label", `奇美拉桌宠：${next.state}`);
}

function scheduleSnapPreview(): void {
  previewDirty = true;
  if (previewTimer || previewRequestInFlight) return;
  previewTimer = setTimeout(async () => {
    previewTimer = null;
    if (!dragging) return;
    previewDirty = false;
    previewRequestInFlight = true;
    try {
      await window.chimera.previewSnap();
    } finally {
      previewRequestInFlight = false;
      if (dragging && previewDirty) scheduleSnapPreview();
    }
  }, 70);
}

function clearSnapPreviewSchedule(): void {
  if (previewTimer) clearTimeout(previewTimer);
  previewTimer = null;
  previewDirty = false;
}

function syncClimbAnimation(state: PetSnapshot["state"]): void {
  if (state === "climbing-limited" && !climbTimer) {
    climbFrame = 0;
    pet.src = `./assets/pet/${climbFrameFile(climbFrame)}`;
    climbTimer = setInterval(() => {
      climbFrame += 1;
      pet.src = `./assets/pet/${climbFrameFile(climbFrame)}`;
    }, 360);
  }
  if (state !== "climbing-limited" && climbTimer) {
    clearInterval(climbTimer);
    climbTimer = null;
  }
}

function syncWalkAnimation(state: PetSnapshot["state"]): void {
  if (state === "walking" && !walkTimer) {
    walkFrame = 0;
    pet.src = `./assets/pet/${walkFrameFile(walkFrame)}`;
    walkTimer = setInterval(() => {
      walkFrame += 1;
      pet.src = `./assets/pet/${walkFrameFile(walkFrame)}`;
    }, 135);
  }
  if (state !== "walking" && walkTimer) {
    clearInterval(walkTimer);
    walkTimer = null;
  }
}

function playRandomSound(): void {
  if (!snapshot.settings.soundEnabled) return;
  const now = Date.now();
  if (now - lastSoundAt < 800) return;
  lastSoundAt = now;
  activeSound?.pause();
  const sound = sounds[Math.floor(Math.random() * sounds.length)];
  sound.currentTime = 0;
  sound.volume = snapshot.settings.volume;
  activeSound = sound;
  void sound.play().catch((error) => console.warn("Unable to play pet sound", error));
}

function requiredElement<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Required renderer element is missing: ${selector}`);
  return element;
}
