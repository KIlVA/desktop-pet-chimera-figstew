import { copyFile, mkdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const rawDir = path.resolve("assets/pet/raw");
const rawAudioDir = path.resolve("assets/audio/raw");
const processedDir = path.resolve("dist/renderer/assets/pet");
const audioDir = path.resolve("dist/renderer/assets/audio");

const petFiles = [
  { source: "stand.png", output: "standing.webp" },
  { source: "stand-three-quarter-left.png", output: "stand-three-quarter-left.webp" },
  { source: "click-happy.png", output: "click-happy.webp" },
  { source: "jump-takeoff.png", output: "jump-takeoff.webp" },
  { source: "airborne.png", output: "airborne.webp" },
  { source: "falling.png", output: "falling.webp" },
  { source: "perch-lie.png", output: "perch-lie.webp" },
  { source: "sleep-curled.png", output: "sleep-curled.webp" },
  { source: "landing-squash.png", output: "landing-squash.webp" },
  { source: "climb-pull.png", output: "climb-pull.webp" },
  { source: "climb-reach.png", output: "climb-reach.webp" },
];

const audioFiles = [
  "chirp-1.mp3",
  "chirp-2.mp3",
  "chirp-3.mp3",
  "chirp-4.mp3",
  "chirp-5.mp3",
];

await Promise.all([mkdir(rawDir, { recursive: true }), mkdir(processedDir, { recursive: true }), mkdir(audioDir, { recursive: true })]);

for (const file of petFiles) {
  const source = path.join(rawDir, file.source);
  await removeGrayBackdrop(source, path.join(processedDir, file.output));
}

const walkSheet = path.join(rawDir, "walk-passing.png");
for (let frame = 0; frame < 12; frame += 1) {
  const column = frame % 4;
  const row = Math.floor(frame / 4);
  const top = Math.floor((row * 1024) / 3);
  const nextTop = Math.floor(((row + 1) * 1024) / 3);
  const frameImage = await sharp(walkSheet)
    .extract({ left: column * 256, top, width: 256, height: nextTop - top })
    .toBuffer();
  await removeGrayBackdrop(frameImage, path.join(processedDir, `walk-frame-${String(frame + 1).padStart(2, "0")}.webp`));
}

const threeView = path.join(rawDir, "3 view.png");
const turningBack = await sharp(threeView)
  .extract({ left: 1415, top: 0, width: 633, height: 1152 })
  .toBuffer();
await removeGrayBackdrop(turningBack, path.join(processedDir, "turning-back.webp"));

for (const file of audioFiles) {
  await copyFile(path.join(rawAudioDir, file), path.join(audioDir, file));
}

console.log(`Processed ${petFiles.length} pose images, 12 walk frames, a turning pose, and ${audioFiles.length} audio files.`);

async function removeGrayBackdrop(input: string | Buffer, output: string): Promise<void> {
  const { data, info } = await sharp(input)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i] / 255;
    const g = data[i + 1] / 255;
    const b = data[i + 2] / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const saturation = max === 0 ? 0 : (max - min) / max;
    const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;

    // The supplied renders use a neutral charcoal backdrop. Character pixels
    // are either chromatic (orange/red/brown/pink) or substantially brighter.
    const chromaSignal = smoothstep(0.085, 0.22, saturation);
    const lightSignal = smoothstep(0.39, 0.58, luminance);
    let alpha = Math.max(chromaSignal, lightSignal);

    // Neutral low-luminance pixels are background/drop shadow. A soft edge
    // keeps antialiasing while eliminating the studio floor and halo.
    if (saturation < 0.07 && luminance < 0.43) alpha = 0;
    if (alpha < 0.18) alpha = 0;
    data[i + 3] = Math.round(255 * alpha);
  }

  keepLargestConnectedRegion(data, info.width, info.height);

  await sharp(data, { raw: info })
    .trim({ background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .resize({ width: 512, height: 512, fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 88, effort: 5, alphaQuality: 100 })
    .toFile(output);
}

function keepLargestConnectedRegion(data: Buffer, width: number, height: number): void {
  const visited = new Uint8Array(width * height);
  let largest: number[] = [];
  const neighbors = [-1, 1, -width, width];

  for (let start = 0; start < width * height; start += 1) {
    if (visited[start] || data[start * 4 + 3] < 24) continue;
    const component: number[] = [];
    const queue = [start];
    visited[start] = 1;
    for (let head = 0; head < queue.length; head += 1) {
      const index = queue[head];
      component.push(index);
      const x = index % width;
      for (const delta of neighbors) {
        const next = index + delta;
        if (next < 0 || next >= width * height || visited[next]) continue;
        if ((delta === -1 && x === 0) || (delta === 1 && x === width - 1)) continue;
        if (data[next * 4 + 3] < 24) continue;
        visited[next] = 1;
        queue.push(next);
      }
    }
    if (component.length > largest.length) largest = component;
  }

  const keep = new Uint8Array(width * height);
  for (const index of largest) keep[index] = 1;
  for (let index = 0; index < width * height; index += 1) {
    if (!keep[index]) data[index * 4 + 3] = 0;
  }
}

function smoothstep(edge0: number, edge1: number, value: number): number {
  const x = Math.min(Math.max((value - edge0) / (edge1 - edge0), 0), 1);
  return x * x * (3 - 2 * x);
}
