// Autostart the Apricity MemPalace dashboard with the OpenCode server.
// Local plugins under ~/.config/opencode/plugins/ load automatically; the
// default export must carry an id and a setup (or effect) function.
import { spawn } from "node:child_process";
import net from "node:net";
import { closeSync, openSync, readFileSync, writeFileSync } from "node:fs";

const HOME = process.env.USERPROFILE || process.env.HOME;

function pidAlive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

// One claim per live owner: the watcher fires setup() more than once per reload,
// and concurrent port checks race before either child binds. Stale locks (dead
// owner pid) are reclaimed so a server restart still autostarts.
function claimLock() {
  const lock = `${process.env.TEMP || process.env.TMP}\\apricity-autostart.lock`;
  try {
    const fd = openSync(lock, "wx");
    closeSync(fd);
    writeFileSync(lock, String(process.pid));
    return true;
  } catch {
    try {
      const pid = Number(readFileSync(lock, "utf8"));
      if (pid && !pidAlive(pid)) {
        writeFileSync(lock, String(process.pid));
        return true;
      }
    } catch {}
    return false;
  }
}

function listening(port) {
  return new Promise((resolve) => {
    const sock = net.createConnection({ host: "127.0.0.1", port }, () => {
      sock.end();
      resolve(true);
    });
    sock.on("error", () => resolve(false));
    sock.setTimeout(300);
    sock.on("timeout", () => {
      sock.destroy();
      resolve(false);
    });
  });
}

export default {
  id: "apricity-autostart",
  async setup() {
    // The mempalace plugin's sync hook fails Windows interpreter detection
    // ("no working Python interpreter found"); it reads MEMPALACE_PYTHON first,
    // so hand it the mempalace uv venv before anything mines.
    process.env.MEMPALACE_PYTHON ||= `${HOME}\\AppData\\Roaming\\uv\\tools\\mempalace\\Scripts\\python.exe`;
    process.env.MEMPALACE_PYTHON_BIN ||= process.env.MEMPALACE_PYTHON;
    if (!claimLock()) return;
    if (await listening(8765)) return;
    spawn(`${HOME}\\.local\\bin\\apricity.exe`, [], {
      detached: true,
      stdio: "ignore",
      windowsHide: true,
      env: {
        ...process.env,
        MEMPALACE_PYTHON_BIN: `${HOME}\\AppData\\Roaming\\uv\\tools\\mempalace\\Scripts\\python.exe`,
        MEMPALACE_PALACE_DB: `${HOME}\\.mempalace\\palace\\chroma.sqlite3`,
        MEMPALACE_KG_DB: `${HOME}\\.mempalace\\palace\\knowledge_graph.sqlite3`,
      },
    }).unref();
  },
};