// Runs the app with no accounts and no keys: an empty local Postgres in memory and made-up
// answers from a pretend assistant. For looking at the screens, never for a real result.
//
//   npm run demo        then open http://localhost:3182
import { spawn } from "node:child_process";
import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const ADDRESS = "http://localhost:3182";
const next = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const child = spawn(process.execPath, [next, "dev", "-p", "3182"], {
  stdio: ["inherit", "pipe", "pipe"],
  env: { ...process.env, MENTIONED_DEMO: "1" },
});
// Next.js says "Ready" before any page is, and the requests below are refused, as they should be.
// So what it says is held back until the pages are ready, and shown if it stops before that.
let isReady = false;
let held = "";
for (const stream of [child.stdout, child.stderr]) {
  stream.on("data", (text) => {
    if (isReady) process.stdout.write(text);
    else held += text;
  });
}
child.on("exit", (code) => {
  if (!isReady) process.stdout.write(held);
  process.exit(code ?? 0);
});

console.log("Preparing every page. This can take a minute the first time.");
while (!(await ask("/"))) await new Promise((resolve) => setTimeout(resolve, 500));
// The development server builds a page when it is first asked for. Asking for each one now means
// that nobody waits, or sees an error, on their first click.
for (const path of everyAddress()) await ask(path);
isReady = true;
console.log(`Ready. Open ${ADDRESS} and type tidemark.example`);

/** Whether the server answered at all. What it answered does not matter here. */
function ask(path) {
  return fetch(ADDRESS + path, { redirect: "manual" }).then(
    () => true,
    () => false,
  );
}

/** Every page and route, for a report that does not exist. Asking changes nothing in any of them. */
function everyAddress() {
  const app = fileURLToPath(new URL("../src/app", import.meta.url));
  return readdirSync(app, { recursive: true })
    .map((file) => `/${file.replaceAll("\\", "/")}`)
    .filter((file) => /\/(?:page\.tsx|route\.ts)$/.test(file))
    .map((file) => file.replace(/\/(?:page\.tsx|route\.ts)$/, "").replace("[publicId]", "none") || "/");
}
