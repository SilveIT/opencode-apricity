# opencode-apricity

OpenCode plugin that autostarts the [Apricity](https://github.com/milla-jovovich/mempalace) MemPalace dashboard together with the OpenCode server, and wires the memory stack correctly on Windows.

## What it does

1. **Dashboard autostart** — spawns `apricity.exe` (the Apricity dashboard, default port `8765`) detached when the OpenCode server starts, so the memory browser is always up without manual launches.
2. **Single instance** — a PID-based lock (`%TEMP%\apricity-autostart.lock`) plus a `127.0.0.1:8765` port check: the watcher can fire `setup()` more than once per reload, concurrent checks race before either child binds, and stale locks (dead owner PID) are reclaimed so a server restart still autostarts. An already-running dashboard (manual or otherwise) is never duplicated.
3. **Windows Python handoff** — the `opencode-mempalace-persistence` plugin's sync hook fails Windows interpreter detection ("no working Python interpreter found"); it reads `MEMPALACE_PYTHON` first, so the plugin hands it the mempalace uv venv (`~\AppData\Roaming\uv\tools\mempalace\Scripts\python.exe`) before anything mines.
4. **Dashboard env** — the spawned dashboard receives `MEMPALACE_PYTHON_BIN`, `MEMPALACE_PALACE_DB` (`~\.mempalace\palace\chroma.sqlite3`) and `MEMPALACE_KG_DB` (`~\.mempalace\palace\knowledge_graph.sqlite3`), and is spawned with `windowsHide: true`, `stdio: "ignore"` — no console windows.

## Install

Copy `apricity.js` into `~/.config/opencode/plugins/` (files there load automatically) and restart OpenCode.

Requirements:

- Apricity installed: `uv tool install apricity` (puts `apricity.exe` in `~/.local/bin`).
- A MemPalace palace initialized at `~/.mempalace/palace`.
- Optional but recommended: our [opencode-mempalace-persistence](https://github.com/SilveIT/opencode-mempalace-persistence) fork — install with `opencode plugin add github:SilveIT/opencode-mempalace-persistence` (this plugin's Python handoff exists for it).

No `opencode.json` entry needed — local plugins under `~/.config/opencode/plugins/` are picked up by directory scan.

## Local patches to the Apricity server

The dashboard itself is the `apricity` PyPI package; two patches are applied to its installed `server.py` (in the uv tool site-packages) and are **overwritten by `uv tool upgrade apricity`** — re-apply after updates:

- `read_json` body cap raised 20 KB → 64 MB (`67108864`) so bulk `/api/seen` map posts (14k+ drawers) don't get truncated.
- `read_drawers` embedding filter widened from `drawer_%` to `drawer_%` OR `diary_%`, so diary drawers appear in exports/browsing.

## Files

| File | Purpose |
|---|---|
| `apricity.js` | The plugin (copy verbatim into `~/.config/opencode/plugins/`) |

## License

MIT