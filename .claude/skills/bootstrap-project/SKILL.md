---
name: bootstrap-project
description: Scaffold one or more app projects from stack boilerplates and orient on each. Resolves the project stage (PoC vs MVP) from `<cwd>/brief/00_OVERVIEW.md`, runs `scripts/init_boilerplate.sh` per required stack (POSTs to your scaffold service (`$SCAFFOLD_URL`), ZIP unzips into `<cwd>/apps/{web,backend,mobile,agent}/`), then dispatches an orientation sub-agent to read each project's AI_GUIDE.md + relevant skills + the project's brief + `<cwd>/design/`. Hands the planning step off to `sprint-builder`. **Scope: app development only** — agent and MCP development run in parallel under `agent/` / `mcp/` stack subfolders inside the shared `<cwd>/sprint/`, owned by `agent-builder` and `mcp-builder`. Use whenever the user asks to start, create, init, scaffold, or bootstrap a new project — phrases like "create a new dashboard", "init a project from web-reactjs", "buatkan project baru untuk klien X", "let's start the PoC for…", "bootstrap the MVP". Also use when the user names a project and an end-goal in the same sentence.
---

# Bootstrap Project

This skill scaffolds **app projects** (frontend, backend, mobile) from boilerplates and orients on them. Agent development (`<cwd>/apps/agents/<role>/`, scaffolded from the `agent-python/` boilerplate) and MCP development (`<cwd>/apps/mcp/<server>/`) are **separate streams** — they live as sibling subfolders inside `<cwd>/apps/`, get their own task subfolders under each shared `<cwd>/sprint/`, and have dedicated skills (`agent-builder`, `mcp-builder`).

Four steps. Don't skip them.

## Project root layout (canonical)

Every project lives at `<sandbox>/<cwd>/`. The folder name is fixed (`<cwd>/` — not slug-based). The project's slug is a logical identifier from `brief-builder`, used downstream as `MCP_HUB_GROUP=<slug>`. Inside `<cwd>/`, all paths are relative:

```
<cwd>/
├── brief/                  ← from brief-builder (00_OVERVIEW.md + NN_*.md)
├── design/                 ← from uiux + design-system (tokens + mockups)
├── sprint/                 ← from sprint-builder (per-stack subfolders inside each sprint)
└── apps/
    ├── web/                ← FE app (web-reactjs / web-nextjs)
    ├── backend/            ← BE app (be-python / be-rust) — INCLUDES agent_mgmt router
    ├── mobile/             ← Mobile app (mobile-flutter / mobile-react-native)
    ├── agent/              ← LLM specialist agent (default out for agent-python)
    └── mcp/                ← pure-tool MCP servers (no LLM; scaffolded via mcp-builder)
        └── <server>/
```

Sandbox-level shared resources (`.supabase/`) live above `<cwd>/`. **Single workspace per sandbox checkout** — multi-project = multi-clone of the sandbox repo.

## Step 1 — Determine the stage

The stage lives in `<cwd>/brief/00_OVERVIEW.md`'s `**Stage:**` field (set during brief-builder). Read it first.

| Stage | Stack(s) to scaffold        | When                                                                                                  |
| ----- | --------------------------- | ----------------------------------------------------------------------------------------------------- |
| PoC   | `web-reactjs`               | Clickable demo, mock data, no real backend                                                             |
| MVP   | `web-reactjs` + `be-python` | Real users, real data, production-ready first version                                                  |

If the brief's Stage is set, use it without asking. If it's missing or ambiguous, fall back to current conversation context, then **persist your decision back to `00_OVERVIEW.md`'s Stage field** before proceeding (so a later session has it).

Beyond PoC/MVP (e.g. mobile app, Rust service, agent) the same rules apply — pick the matching stack from the registry below, write it to the brief's Stage field, and continue.

| Stack            | Theme required? | Default `out` | Notes |
|------------------|-----------------|---------------|-------|
| `web-reactjs`    | yes (`-t fusion` / `-t tactical`) | `apps/web/`     | React 18 + Rspack + shadcn/ui |
| `be-python`      | no              | `apps/backend/` | FastAPI + Supabase + built-in `agent_mgmt` |
| `be-rust`        | no              | `apps/backend/` | Axum |
| `mobile-flutter` | no              | `apps/mobile/`  | Flutter MVVM + Provider |
| `agent-python`   | no              | `apps/agent/`   | Agno + FastMCP + `_runs.py` |

## Step 2 — Initialize the boilerplate(s)

Run `scripts/init_boilerplate.sh` (bundled inside this skill at [`scripts/init_boilerplate.sh`](scripts/init_boilerplate.sh)) from inside `<cwd>/` so the unzipped `apps/` lands under `<cwd>/apps/`. The script POSTs to your scaffold service (`$SCAFFOLD_URL`) and unzips the response in place.

```bash
cd <cwd>/

# web (theme required)
bash .claude/skills/bootstrap-project/scripts/init_boilerplate.sh -p my_app -s web-reactjs -t fusion

# backend / mobile / agent (no theme)
bash .claude/skills/bootstrap-project/scripts/init_boilerplate.sh -p my_api    -s be-python
bash .claude/skills/bootstrap-project/scripts/init_boilerplate.sh -p my_mobile -s mobile-flutter
bash .claude/skills/bootstrap-project/scripts/init_boilerplate.sh -p my_agent  -s agent-python
```

Flags:
- `-p <project_name>` — baked into manifest files (`pyproject.toml` / `package.json`).
- `-s <stack>` — `web-reactjs`, `be-python`, `be-rust`, `mobile-flutter`, or `agent-python`.
- `-t <theme>` — required for `web-*` stacks only. One of `fusion`, `tactical`.

Each invocation hits scaffold-service, downloads `<project_name>.zip`, unzips into the current directory, and removes the zip. The default `out` per stack lands in `apps/web/`, `apps/backend/`, `apps/mobile/`, or `apps/agent/`.

> **Pre-condition for any stack that talks to Supabase (`be-python`, `agent-python`):**
> verify `<sandbox>/.supabase/credentials.env` exists. If missing, **stop and run
> [`supabase-init`](../supabase-init/SKILL.md) first** — don't auto-run it from this
> skill, but tell the user one command brings the sandbox-level Supabase up:
> `python skills/supabase-init/scripts/init.py`. Once `credentials.env` exists,
> resume this step.

After scaffolding the BE: source the sandbox-level credentials into `<cwd>/apps/be/.env` (or copy the values verbatim) so the project picks up `SUPABASE_URL` etc.

Each scaffold produces `<target>/<project-name>/` with the boilerplate's own AI_GUIDE.md (when present), `skills/`, and a fresh git commit. The init script handles manifest rewrites (sets `name = "<project-name>"` in `package.json` / `pyproject.toml` / etc.) and excludes `node_modules`, `dist`, etc.

## Step 3 — Orient on the boilerplate(s) via a sub-agent

**Don't read the boilerplate yourself in the main thread.** Delegate to an Explore sub-agent — it preserves the main context window and forces a tight summary back.

Spawn one sub-agent per scaffolded project. Prompt template (substitute the absolute paths):

> "Orient on the project at `<absolute-path-to-<cwd>/apps/fe-or-be>/`. Steps:
> 1. Read `AI_GUIDE.md` end to end. Use its 'Skills Index' / 'Trigger Conditions' tables to pick the **3–5 SKILL.md files** most relevant to the brief at `<sandbox>/<cwd>/brief/00_OVERVIEW.md`. Read the brief (including per-feature `NN_*.md` files) and those skills.
> 2. Inventory the top-level project structure (folders, key config files, build/test commands).
> 3. If `<sandbox>/<cwd>/design/` exists (HTML/CSS mockups from design mode), inventory each file under `pages/` and read `flow.json` if present. Summarize what UI surfaces are covered. If no `design/` directory, say so and skip.
>
> Report back, in under 400 words: (a) tech stack and global forbidden patterns from AI_GUIDE.md, (b) the brief's stated goals and key capabilities (≤ 4 bullets), (c) each skill read with a one-line summary and the path, (d) build/test commands, (e) the design-mockup inventory keyed by screen (or 'no design/'), (f) any non-obvious gotchas. Do not propose code or tasks yet."

**Fallback for stacks without `AI_GUIDE.md` Skills-Index format** (currently `web-nextjs`, `be-rust`, `mobile-flutter`): replace step 1 with *"Inventory `skills/` (or `rules/` if that's the convention) — list every dir/file and pick by name + the brief's needs. If no `AI_GUIDE.md` exists at all, fall back to project inventory only and still read the brief."*

The sub-agent's report becomes the operating context for Step 4 and any subsequent app implementation work.

## Step 4 — Hand off to sprint-builder

App scaffolding is done. The next step belongs to [`sprint-builder`](../sprint-builder/SKILL.md), which owns the **shared** sprint tree at `<cwd>/sprint/`. Per the user's task instruction — which stacks are involved, what they need to ship — sprint-builder will:

- Initialize `<cwd>/sprint/` if it doesn't exist (creates `01-sprint-planning.md`, `backlog/`, `active/`, `archive/`).
- Draft sprints from the brief (termasuk **`## Workforce Manifest`** section yang lists workforce members + tools/MCP + skills) and the orientation report.
- For each sprint, create stack subfolders only for stacks that participate (e.g. `frontend/` for FE-only work; `frontend/` + `backend/` + `agent/` for a feature spanning all three).
- **Workforce-aware composition**: sprints touching data shared across workforce members (e.g. ingestion agent writes to DB → BE reads → FE renders) need **foundation tasks** (`backend/00-schema-<feature>.md`, `agent/00-mcp-contract-<role>.md`) `[x]` first — stacks do **not** run in parallel until the foundation is locked. Details in [sprint-builder Workforce-aware sprint composition](../sprint-builder/SKILL.md).
- **sprint-builder auto-includes `00-workforce-scaffold` as the first sprint** if the brief's Workforce Manifest contains any agent role (other than `pm`/`be_service`/`fe_shell`). This sprint applies migration `0008_agent_mgmt.sql`, verifies `/agent-mgmt/healthz`, registers PM orchestrator + ops triple, and locks the FE renderer foundation before any feature sprint runs.
- Promote the first sprint to `active/` only when the user says so.

### Mandatory pairing: be-python + agents always connected

> **Axiom:** be-python is the **service layer for the agents workforce** — not just an app-domain backend. The registry, runs, schedules, webhooks, and DLQ all live inside be-python as the mandatory `/agent-mgmt/*` router. Without be-python running, agents lose their backbone: they cannot register, log runs, be scheduled, or escalate.

**Bootstrap workflow consequences:**

1. **The be-python boilerplate ships with the mandatory `agent_mgmt` router** + migration `0008_agent_mgmt.sql`. It cannot be disabled.
2. **The first sprint of every project is `00-workforce-scaffold`** (when the brief Workforce contains agents); it includes the foundation task `backend/00-agent-mgmt-enabled.md` which verifies the migration is applied and `/agent-mgmt/healthz` returns OK.
3. **Dev-mode pairing**: whenever a developer runs the project locally, be-python (port 8020) + at least one agent must run together. The `00-agent-mgmt-enabled.md` task ends with a smoke-test pairing (register a dummy agent + `python agent.py "ping"` → assert the run row).
4. **`INTERNAL_API_TOKEN` propagation**: the token in `<cwd>/apps/be/.env` must be duplicated into every `<cwd>/apps/agents/<role>/.env` (used by `_runs.py` as the `X-Internal-Token` header). The bootstrap step must generate and populate it.

**There is no separate be-agent service.** Agent management lives inside be-python's `/agent-mgmt/*` router — no `apps/agents/be-agent/` directory. If you see one in a project, it's legacy — flag for migration.

Example: for an MVP with frontend + backend, the first auth sprint folder might end up as:

```
<cwd>/sprint/backlog/01-auth/
├── sprint.md
├── frontend/
│   ├── 01-login-page.md
│   └── 02-auth-store.md
└── backend/
    ├── 01-auth-routes.md
    └── 02-jwt-cookie.md
```

If the brief calls for an agent (e.g. "let users trigger a research crawler from the dashboard"), sprint-builder adds an `agent/` subfolder with tasks; the agent itself is built later via [`agent-builder`](../agent-builder/SKILL.md), and any custom MCP it depends on is built via [`mcp-builder`](../mcp-builder/SKILL.md). Those skills handle their own setup (including the project's MCPHub group). The agent management plane is **already** part of be-python (`/agent-mgmt/*` router); no separate management BE to scaffold.

## Multi-session resumption

A new session reading the sandbox can determine progress from the filesystem alone:
- `<cwd>/brief/` exists → brainstorming done.
- `<cwd>/design/` exists with `flow.json` → design done.
- `<cwd>/apps/fe/` or `<cwd>/apps/be/` exists → at least one app scaffolded.
- `<cwd>/sprint/01-sprint-planning.md` table → sprint state. Active sprint in `<cwd>/sprint/active/`.
- `<cwd>/apps/agents/` populated → at least one LLM specialist agent scaffolded. The agent management plane lives at `<cwd>/apps/be/router/agent_mgmt.py` (mandatory router) — no separate `apps/agents/be-agent/` directory.

No external state file is needed. If the sandbox is in an unexpected shape, ask the user to confirm before proceeding.

## What this skill does NOT do

- **No agent provisioning, no MCP setup, no MCPHub work.** Those are owned by `agent-builder` and `mcp-builder`. They run in parallel with app development on the same shared plan.
- **No sprint authoring.** Hand off to `sprint-builder` after Step 3.
- **No coding.** Coding happens against an active sprint — load the relevant skills referenced by each task file as you go.

## Rules

- **All app code lives in `<cwd>/apps/<role>/`** where `<role>` is `web`, `backend`, `mobile`, `agent`, or `mcp/<name>`.
- **Stage decision lives in `<cwd>/brief/00_OVERVIEW.md`'s Stage field.** Re-read if the user pivots (PoC → MVP) and update the field.
- **Always run the bundled script from inside `<cwd>/`** so the unzipped `apps/` lands at `<cwd>/apps/`. The path is `.claude/skills/bootstrap-project/scripts/init_boilerplate.sh`.
- **Never skip Step 3.** The orientation report is what prevents convention violations later. Run it once per scaffolded project.
- **Use absolute paths** when delegating to sub-agents — they don't share your cwd.
- **Don't run `npm install` / `pip install` / etc. unless the user asks** or a task requires it.
- **If `<cwd>/apps/<role>/` already exists**, the script will overwrite the contents (`unzip -o`). Back up first if you need to preserve local changes.

## Quick example end-to-end (MVP, web-reactjs + be-python)

User says: *"Let's start the MVP for the regional spending dashboard — they need login, a main dashboard, reports, and an agent that crawls tender data from a public procurement portal."*

(Pre-condition: `<cwd>/brief/` already exists from `brief-builder`.)

```bash
# Step 1 — stage resolved as MVP from "MVP" + "agent" + backend mentions.

# Step 2 — scaffold both apps from inside <cwd>/
cd <cwd>/
bash .claude/skills/bootstrap-project/scripts/init_boilerplate.sh -p fe -s web-reactjs -t fusion
bash .claude/skills/bootstrap-project/scripts/init_boilerplate.sh -p be -s be-python
```

```
# Step 3 — dispatch two Explore sub-agents in parallel
Agent 1: "Orient on /path/to/sandbox/<cwd>/apps/web/. ..."
Agent 2: "Orient on /path/to/sandbox/<cwd>/apps/backend/. ..."

# Step 4 — hand off to sprint-builder
# It drafts sprints in <cwd>/sprint/:
#   <cwd>/sprint/backlog/01-auth/             (web + backend)
#   <cwd>/sprint/backlog/02-dashboard/        (web + backend)
#   <cwd>/sprint/backlog/03-reports/          (web + backend)
#   <cwd>/sprint/backlog/04-tender-crawler/   (mcp + agent + backend + web trigger)
# User promotes 01-auth to active/ when ready to start.
```

Final layout:

```
<sandbox>/
├── .supabase/credentials.env                  ← sandbox-level (from supabase-init)
└── <cwd>/                                 ← project root (fixed name)
    ├── .claude/                               ← skills, rules, agents, commands (from fs-vibe-base)
    │   └── skills/bootstrap-project/scripts/init_boilerplate.sh
    ├── brief/                                 ← from brief-builder
    ├── design/                                ← from uiux + design-system
    ├── sprint/                                ← from sprint-builder
    │   ├── 01-sprint-planning.md
    │   ├── backlog/01-auth/
    │   ├── active/
    │   └── archive/
    └── apps/
        ├── web/                               ← FE chrome — consumes agent outputs via /apps/agent/*
        ├── backend/                           ← BE service layer for the agents workforce
        │   ├── router/agent_mgmt.py           ← MANDATORY /agent-mgmt/* (registry/runs/schedules/webhooks/DLQ)
        │   ├── service/agent_mgmt.py          ← scheduler tick loop + fire_agent + retry/escalation
        │   └── supabase/migrations/0008_agent_mgmt.sql
        ├── agent/                             ← single LLM specialist (script default for agent-python)
        └── mcp/                               ← pure-tool MCP servers (no LLM)
            └── tender-portal/
```

> **Multi-role agent workforce:** for projects whose Workforce Manifest has more than one agent, repeat the script with different `-p <role>` per role. Each call overwrites `apps/agent/`, so move the result to `apps/agents/<role>/` after each scaffold:
> ```bash
> bash .claude/skills/bootstrap-project/scripts/init_boilerplate.sh -p crawler -s agent-python
> mv apps/agent apps/agents/crawler
> bash .claude/skills/bootstrap-project/scripts/init_boilerplate.sh -p analyzer -s agent-python
> mv apps/agent apps/agents/analyzer
> ```
> See [`agent-builder`](../agent-builder/SKILL.md) for the role-by-role build flow.
