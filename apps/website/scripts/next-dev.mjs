#!/usr/bin/env node
/**
 * Dev launcher that tolerates pnpm/turbo arg forwarding.
 * `pnpm --filter @growexa/website dev -- --port 3010` injects a bare `--`
 * between script defaults and extras; Next.js then fails to parse argv.
 */
import { spawn } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const nextBin = require.resolve("next/dist/bin/next");

const raw = process.argv.slice(2).filter((arg) => arg !== "--");
let port = process.env.PORT?.trim() || "3000";
const passthrough = [];

for (let i = 0; i < raw.length; i += 1) {
  const arg = raw[i];
  if (arg === "--port" || arg === "-p") {
    const value = raw[i + 1];
    if (value && !value.startsWith("-")) {
      port = value;
      i += 1;
    }
    continue;
  }
  if (arg.startsWith("--port=")) {
    port = arg.slice("--port=".length) || port;
    continue;
  }
  passthrough.push(arg);
}

const child = spawn(process.execPath, [nextBin, "dev", "--port", port, ...passthrough], {
  stdio: "inherit",
  env: process.env,
});

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 1);
});
