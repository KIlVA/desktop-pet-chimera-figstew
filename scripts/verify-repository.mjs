import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const paths = [...new Set(execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "-z"], { encoding: "utf8" }).split("\0"))].filter((file) => file && existsSync(file));
const rules = [
  ["private key", /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/],
  ["access token", /\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{40,}|AKIA[A-Z0-9]{16}|sk-[A-Za-z0-9_-]{24,})\b/],
  ["personal path", /\b[A-Z]:[\\/]Users[\\/][^\s"']+|\/(?:Users|home)\/[a-zA-Z0-9._-]+\//],
  ["internal host", /\b(?:[A-Z0-9-]+\.)+(?:internal|corp|intranet)\b/i],
  ["private email", /\b[A-Z0-9._%+-]+@(?!users\.noreply\.github\.com\b)[A-Z0-9.-]+\.[A-Z]{2,}\b/i],
];
const findings = [];
for (const file of paths) {
  if (/(?:^|\/)(?:node_modules|dist|release|work|tmp|outputs|research|\.artifact-runtime|\.playwright-cli)(?:\/|$)|(?:^|\/)\.env(?:\.|$)|\.(?:log|pem|key|p12|pfx|db|sqlite\d*)$/i.test(file)) findings.push(`${file}: temporary or sensitive file`);
  // The lockfile contains a public upstream maintainer contact, not a user secret.
  const rawContent = readFileSync(file).toString("utf8");
  const content = file === "pnpm-lock.yaml" ? rawContent.replace(/\bi@izs\.me\b/g, "") : rawContent;
  for (const [label, pattern] of rules) if (pattern.test(content)) findings.push(`${file}: ${label}`);
}
if (findings.length) {
  console.error(findings.join("\n"));
  process.exit(1);
}
console.log(`Repository hygiene: ${paths.length} files checked; no detected private references, credentials or temporary files.`);
