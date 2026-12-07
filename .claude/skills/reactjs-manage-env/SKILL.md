---
name: reactjs-manage-env
description: Create, add, or update environment variables for the ReactJS stack. Use whenever a task requires a new env key, modifying .env, or wiring env values into src/config/env.ts. Enforces VITE_ prefix convention and syncs .env with .env.example.
---

# ReactJS Manage Env Skill

Use this skill whenever you need to:

- Add a new env key to the project
- Create `.env` from scratch for a new app
- Sync `.env.example` after changes
- Wire env values into `src/config/env.ts`

---

## Step 1 — Locate the App Target

Identify which app under `apps/` is being worked on (e.g. `apps/web/`).

Env files live inside a dedicated **`env/`** subfolder at the app root — not at the app root directly:

```
apps/{app}/
├── env/
│   ├── .env                  ← development (gitignored)
│   ├── .env.example          ← placeholder, committed to git
│   ├── .env.staging          ← staging build (gitignored)
│   └── .env.production       ← production build (gitignored)
├── src/
│   └── config/
│       └── env.ts            ← typed interface & accessor (committed)
└── vite.config.ts            ← points envDir to ./env
```

**How Vite loads env:**

- Vite natively reads `.env` files — no `dotenv` call needed in config.
- Point Vite at the subfolder via `envDir` in `vite.config.ts`:
  ```ts
  export default defineConfig({
    envDir: "./env", // reads env/.env, env/.env.staging, etc.
  });
  ```
- **Dev** (`vite dev`): loads `env/.env`
- **Staging** (`vite build --mode staging`): loads `env/.env` then `env/.env.staging`
- **Production** (`vite build --mode production`): loads `env/.env` then `env/.env.production`

If `env/` folder, `.env.example`, or `src/config/env.ts` does not exist, create them in this step before adding any key.

---

## Step 2 — Naming Convention

All env keys for the ReactJS (Vite) stack **must** use the `VITE_` prefix.  
Vite only exposes variables prefixed with `VITE_` to the browser bundle — anything else is stripped.

| Type                | Pattern                  | Example                  |
| ------------------- | ------------------------ | ------------------------ |
| API endpoint        | `VITE_API_<SERVICE>_URL` | `VITE_API_BASE_URL`      |
| Auth / public token | `VITE_<SERVICE>_TOKEN`   | `VITE_MAPBOX_TOKEN`      |
| Feature flag        | `VITE_FEATURE_<NAME>`    | `VITE_FEATURE_DARK_MODE` |
| Third-party key     | `VITE_<SERVICE>_KEY`     | `VITE_SENTRY_DSN`        |
| App-level config    | `VITE_APP_<NAME>`        | `VITE_APP_NAME`          |

**Rules:**

- ALL_CAPS with underscores only — no camelCase, no hyphens
- Never store secrets that must stay server-side (private keys, DB passwords) in a Vite env file — they will be visible in the browser bundle
- Never commit `.env` — only `.env.example` with placeholder values

---

## Step 3 — Write to env/ Files

Always update **all relevant files** in the same unit of work. Files are located in `apps/{app}/env/`.

| File                  | Purpose                                 | Committed?    |
| --------------------- | --------------------------------------- | ------------- |
| `env/.env`            | Dev values (loaded by Vite in dev mode) | ❌ gitignored |
| `env/.env.example`    | Placeholder keys, no real values        | ✅ committed  |
| `env/.env.staging`    | Staging build values                    | ❌ gitignored |
| `env/.env.production` | Production build values                 | ❌ gitignored |

**Minimum required:** always update `.env` + `.env.example`. Add to `.env.staging` / `.env.production` if the key is needed in those environments.

**env/.env** — dev values:

```
# API
VITE_API_BASE_URL=https://dev-api.example.com

# Map
VITE_MAPBOX_TOKEN=pk.your_real_token_here
```

**env/.env.example** — placeholder (committed):

```
# API
VITE_API_BASE_URL=

# Map
VITE_MAPBOX_TOKEN=
```

**Grouping rule:** Group keys by service/domain, separated by a blank line with a `# Comment` header. Keep the same grouping order across all env files.

---

## Step 4 — Wire into src/config/env.ts

After adding keys, update `src/config/env.ts` to expose typed accessors.

**Template for env.ts:**

```ts
const env = {
  api: {
    baseUrl: import.meta.env.VITE_API_BASE_URL ?? "",
  },
  map: {
    mapboxToken: import.meta.env.VITE_MAPBOX_TOKEN ?? "",
  },
  app: {
    name: import.meta.env.VITE_APP_NAME ?? "App",
    env: import.meta.env.VITE_APP_ENV ?? "development",
  },
  feature: {
    darkMode: import.meta.env.VITE_FEATURE_DARK_MODE === "true",
  },
  monitoring: {
    sentryDsn: import.meta.env.VITE_SENTRY_DSN ?? "",
  },
} as const;

export default env;
```

**Rules for env.ts:**

- Use `import.meta.env.VITE_*` — Vite injects only `VITE_*` vars into `import.meta.env` at build time
- Always provide a fallback with `?? ''` or a safe default — never leave bare `import.meta.env.*`
- Group keys to mirror the `.env` grouping
- Export as a single default object `env` — consumers import `env.api.baseUrl`, not raw `import.meta.env`
- Never call `import.meta.env` directly in component files — always go through `src/config/env.ts`

---

## Step 5 — Verify Vite Env Loading

Vite exposes all `VITE_*` keys automatically via `import.meta.env` — no `DefinePlugin` or manual registration needed.

Two built-in keys are always available (do not put these in `.env`):

- `import.meta.env.MODE` — `'development'` | `'staging'` | `'production'` (matches `--mode` flag)
- `import.meta.env.DEV` — `true` during `vite dev`
- `import.meta.env.PROD` — `true` during `vite build`

Make sure `vite.config.ts` sets `envDir: './env'` so Vite reads from the subfolder instead of the app root.

---

## Step 6 — Validate Before Closing

Before completing the task, run this checklist:

- [ ] Key follows `VITE_` prefix and ALL_CAPS naming
- [ ] `.env` updated with real/dev value
- [ ] `.env.example` updated with placeholder (value empty or safe default)
- [ ] `src/config/env.ts` has a typed accessor for the new key
- [ ] No `import.meta.env.*` calls outside `src/config/env.ts`
- [ ] `.env` is in `.gitignore` (verify, do not add if already there)

---

## Anti-patterns

| ❌ Do NOT                                     | ✅ Do instead                                                                   |
| --------------------------------------------- | ------------------------------------------------------------------------------- |
| `REACT_API_URL`                               | `VITE_API_URL` — this stack uses Vite, not CRA/Rspack                           |
| `process.env.VITE_API_URL`                    | `import.meta.env.VITE_API_URL` — Vite uses `import.meta.env`, not `process.env` |
| `import.meta.env.VITE_API_URL` in a component | `import env from '@/config/env'` then `env.api.baseUrl`                         |
| Commit `.env` with real secrets               | Commit only `.env.example`                                                      |
| Skip `.env.example` update                    | Always sync both files together                                                 |
| Use camelCase key: `VITE_apiBaseUrl`          | Use ALL_CAPS: `VITE_API_BASE_URL`                                               |
| Store DB password or private key              | Server-side secrets never go in frontend env                                    |
| Env key without `VITE_` prefix                | Vite strips non-`VITE_*` keys from the browser bundle                           |
