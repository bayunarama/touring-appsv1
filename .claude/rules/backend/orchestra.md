# Orchestra — Rules › backend

> Read this file FIRST before opening any backend rule file.
> Discover the installed `{ttype}` folder, then load only what the task needs.

## Discover Installed Template

List subfolders in `.claude/rules/backend/` to find the active template type:

| Template | Folder | Populated by |
|----------|--------|--------------|
| Python FastAPI | `python/` | `python .ai init --template=be-python` |
| Rust Axum | `rust/` | `python .ai init --template=be-rust` |

Once the folder exists, open its orchestra first:
- `python/` → [`python/orchestra.md`](python/orchestra.md)
- `rust/` → [`rust/orchestra.md`](rust/orchestra.md)

> If no subfolder exists (only `.gitkeep`), fall back to global rules — no web-specific rules are loaded.
