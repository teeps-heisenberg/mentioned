// Runs the app with no accounts and no keys: an empty local Postgres in memory and made-up
// answers from a pretend assistant. For looking at the screens, never for a real result.
//
//   npm run demo        then open http://localhost:3182
import { spawn } from "node:child_process";

const next = new URL("../node_modules/next/dist/bin/next", import.meta.url);
const child = spawn(
  process.execPath,
  [decodeURIComponent(next.pathname).replace(/^\/([A-Za-z]:)/, "$1"), "dev", "-p", "3182"],
  { stdio: "inherit", env: { ...process.env, MENTIONED_DEMO: "1" } },
);
child.on("exit", (code) => process.exit(code ?? 0));
