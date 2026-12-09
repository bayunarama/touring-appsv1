import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

const isWindows = process.platform === "win32";
const root = process.cwd();

const backendPython = isWindows
  ? resolve(root, "apps/backend/.venv/Scripts/python.exe")
  : resolve(root, "apps/backend/.venv/bin/python");

const backendCmd = existsSync(backendPython)
  ? backendPython
  : isWindows
    ? "python"
    : "python3.10";

const services = [
  {
    name: "backend",
    command: backendCmd,
    args: ["api.py", "--port", "39197"],
    cwd: resolve(root, "apps/backend"),
    env: { ...process.env, LOGURU_LEVEL: "WARNING" },
    readyPattern: /Uvicorn running on/,
    readyMessage: "Backend ready  http://127.0.0.1:39197",
  },
  {
    name: "web",
    command: isWindows ? "npm.cmd" : "npm",
    args: ["run", "dev"],
    cwd: resolve(root, "apps/web"),
    env: (() => {
      const e = { ...process.env };
      delete e.NO_COLOR;
      return e;
    })(),
    readyPattern: /Ready in|ready\s+built in|Local:\s+http:\/\/localhost:54729/,
    readyMessage: "Web ready      http://localhost:54729",
  },
];

const importantPatterns = [
  /address already in use/i,
  /EADDRINUSE/i,
  /failed/i,
  /error/i,
  /traceback/i,
  /ModuleNotFoundError/i,
];

const noisyErrorPatterns = [/^at /, /^NX\s+/];

const stripAnsi = (value) => value.replace(/\[[0-9;?]*[A-Za-z]/g, "");

const printInfo = () => {
  console.log("");
  console.log("Dev servers");
  console.log("Web      http://localhost:54729");
  console.log("Backend  http://127.0.0.1:39197");
  console.log("Swagger  http://127.0.0.1:39197/docs");
  console.log("");
  console.log("Starting. Press Ctrl+C to stop.");
  console.log("");
};

const children = [];
const readyServices = new Set();

const handleOutput = (service, chunk) => {
  for (const rawLine of chunk.toString().split(/\r?\n/)) {
    const line = stripAnsi(rawLine).trim();
    if (!line) continue;
    if (noisyErrorPatterns.some((p) => p.test(line))) continue;

    if (service.readyPattern.test(line) && !readyServices.has(service.name)) {
      readyServices.add(service.name);
      console.log(service.readyMessage);
      continue;
    }

    // show all backend output; only filter web to reduce dev-server noise
    if (service.name === "backend") {
      console.log(`[backend] ${line}`);
    } else if (importantPatterns.some((p) => p.test(line))) {
      console.log(`[${service.name}] ${line}`);
    }
  }
};

let stopping = false;

// Windows needs the whole process tree killed, not just the direct child.
//
// With `shell: true` (below) each service is launched as
//   node -> cmd.exe -> python api.py -> python (uvicorn worker)
// and Windows has no POSIX signal delivery: child.kill() just calls
// TerminateProcess on the ONE process it was given — the cmd.exe wrapper.
// python kept running, kept holding port 39197, and kept serving Swagger long
// after Ctrl+C. `taskkill /T` walks the descendants; `/F` is required because a
// console child without a window cannot be asked to close politely.
//
// On POSIX every service is started in its own process group. Uvicorn's reload
// process and Vite/npm descendants therefore receive the same shutdown signal
// as their direct parent instead of being orphaned with the port still open.
const killTree = (child, signal = "SIGINT") => {
  if (!child.pid) return;

  if (isWindows) {
    if (child.exitCode !== null || child.signalCode !== null) return;
    spawnSync("taskkill", ["/PID", String(child.pid), "/T", "/F"], {
      stdio: "ignore",
    });
  } else {
    try {
      process.kill(-child.pid, signal);
    } catch (error) {
      if (error.code !== "ESRCH") throw error;
    }
  }
};

const stopAll = (signal = "SIGINT") => {
  if (stopping) return; // Ctrl+C pressed repeatedly, or a crash racing the signal
  stopping = true;
  for (const child of children) killTree(child, signal);
};

const spawnService = (service) => {
  // On Windows, quote commands with spaces so cmd.exe resolves them correctly
  const cmd =
    isWindows && service.command.includes(" ")
      ? `"${service.command}"`
      : service.command;
  const child = spawn(cmd, service.args, {
    cwd: service.cwd,
    env: service.env,
    shell: isWindows,
    detached: !isWindows,
    stdio: ["inherit", "pipe", "pipe"],
  });

  children.push(child);

  child.stdout.on("data", (chunk) => handleOutput(service, chunk));
  child.stderr.on("data", (chunk) => handleOutput(service, chunk));

  child.on("error", (err) => {
    console.log(`[${service.name}] Failed to start: ${err.message}`);
    stopAll();
  });

  child.on("exit", (code, signal) => {
    // We killed it ourselves — taskkill /F makes the child report a non-zero
    // code, which would otherwise be logged as a crash mid-shutdown.
    if (stopping) return;
    if (signal === "SIGINT") return;
    if (code === 130) return;
    if (code && code !== 0) {
      console.log(`[${service.name}] exited with code ${code}`);
      stopAll();
    }
  });
};

printInfo();

for (const service of services) {
  spawnService(service);
}

const shutdown = () => {
  if (stopping) return;
  console.log("\nStopping dev servers...");
  stopAll();

  // Give Uvicorn a chance to finish its application shutdown. Escalate only
  // when a descendant ignores SIGINT, so the next `npm run dev` never races a
  // process that still owns one of the ports.
  const forceTimer = setTimeout(() => {
    for (const child of children) killTree(child, "SIGTERM");
  }, 3000);
  forceTimer.unref();

  const exitTimer = setTimeout(() => {
    for (const child of children) killTree(child, "SIGKILL");
    process.exit(0);
  }, 5000);
  exitTimer.unref();
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
