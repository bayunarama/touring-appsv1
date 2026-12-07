# Orchestra

## Before Loading Any Context

Classify task first:
- Micro (typo, rename, 1-line fix) → no context load, just do it
- Small (single file change) → load only relevant skill
- Medium (feature, multi-file) → load domain orchestra → skill → rules
- Large (new feature cross-platform) → full context load + parallelize agents

---

## Routing

| Task | Agent |
|------|-------|
| Web frontend | [web.md](web.md) |
| Backend API / DB | [backend.md](backend.md) |
| Mobile | [mobile.md](mobile.md) |
| Agent (Agno + FastMCP) | [agent.md](agent.md) |
| Code review | [review.md](review.md) |

---

## When to Parallelize

Parallelize when tasks are **independent** (no shared state, no sequential dependency):

- Web + Mobile + Backend changes for the same feature → spawn all 3 agents at once
- Multiple unrelated bug fixes on different files → parallel
- Read-only research across different domains → parallel

---

## Never

- Spawn subagent for Micro or Small tasks
- Parallelize tasks that are sequential (step B depends on step A output)
- Start implementation before the stack orchestra has been read
- Load more context after enough context to complete the task is already loaded

---

## Planning & Sprint

- Sprint planning is owned by the `sprint-builder` skill
- Brief building is owned by the `brief-builder` skill
- Review sprint / update backlog?
  → use `sprint-builder` skill
  → Read `sprint/01-sprint-planning.md`
  → Read `brief/00_OVERVIEW.md` (the project blueprint)
- Check active sprint?
  → Read: `sprint/active/`

---

## Efficiency Rules

- Read orchestra.md/index per domain BEFORE loading any detail file
- Load skills/rules ONLY when task matches
- Load docs (api-spec, db-schema) ONLY when task touches API or DB
- If task is small (1 file fix, typo, rename) → skip all context loading
- STOP loading more context once enough to complete the task
- NEVER load design/* unless task is UI-related
- NEVER load sprint/* or brief/* unless task is planning-related
