import { cp, mkdir } from "node:fs/promises";
import path from "node:path";

const output = path.resolve("dist/renderer");
await mkdir(output, { recursive: true });
await cp(path.resolve("src/renderer/index.html"), path.join(output, "index.html"));
await cp(path.resolve("src/renderer/styles.css"), path.join(output, "styles.css"));
await mkdir(path.resolve("dist/main"), { recursive: true });
await cp(path.resolve("src/main/preload.cjs"), path.resolve("dist/main/preload.cjs"));
console.log("Copied renderer static files.");
