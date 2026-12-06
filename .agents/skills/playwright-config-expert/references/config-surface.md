# `playwright.config.ts` — decision knowledge

Companion to `SKILL.md`. Everything here was verified on **2026-12-06** against
**Playwright 1.64.1** installed in this repo. Line citations point to
`node_modules/playwright/types/test.d.ts` (`test.d.ts`) and
`node_modules/playwright/types/testReporter.d.ts` (`testReporter.d.ts`).
Never forward a default from this file: re-check it in the installed types.

## 1. Two zones, three scopes

| Zone      | Configures                                           | Examples                                                           |
| --------- | ---------------------------------------------------- | ------------------------------------------------------------------ |
| Top level | the runner: discovery, splitting, retries, reporting | `testDir`, `retries`, `workers`, `reporter`, `projects`, `timeout` |
| `use: {}` | the browser and the context: the world the test sees | `baseURL`, `viewport`, `headless`, `trace`, `storageState`         |

Runner options are **top level**. A runner option inside `use` is ignored without warning (no
type error either, since `use` is an open options object).

Scopes, weakest to strongest: config `use` → `projects[].use` → `test.use()` in a spec or a
`describe`. `test.use({ option: undefined })` resets to the config value.

## 2. Three clocks

| Option                                        | Scope                                        | Default      |
| --------------------------------------------- | -------------------------------------------- | ------------ |
| `timeout`                                     | one test, fixtures and `beforeEach` included | 30 s         |
| `expect.timeout`                              | one web-first assertion                      | 5 s          |
| `use.actionTimeout` / `use.navigationTimeout` | one action / one `goto`                      | 0 = no limit |

Raising the test timeout does not fix an assertion that runs out of time.

## 3. Evidence: trace, screenshot, video

All three are off by default. Modes (same enum for `trace` and `video`): `off`, `on`,
`retain-on-failure`, `retain-on-first-failure`, `retain-on-failure-and-retries`,
`on-first-retry`, `on-all-retries`. `screenshot`: `off`, `on`, `only-on-failure`,
`on-first-failure`.

| If the config has                | Use                          | Why                                                         |
| -------------------------------- | ---------------------------- | ----------------------------------------------------------- |
| `retries: 0` (this repo locally) | `trace: 'retain-on-failure'` | `on-first-retry` records **nothing** when there is no retry |
| retries in CI                    | `trace: 'on-first-retry'`    | the first attempt is noise; the retry is the evidence       |
| debugging by hand                | `trace: 'on'`                | everything, at a time and disk cost: never in CI            |

Prefer trace over video: it carries a timeline, per-action DOM snapshots and requests, and
opens as a local PWA.

## 4. Reporters

`reporter` is a **list of pairs** `[name, options?]` — type `ReporterDescription`
(`test.d.ts:42`):

```ts
reporter: 'html'; // one, no options
reporter: [['html', { open: 'never' }]]; // one, with options → the pair → double bracket
reporter: [['list'], ['blob'], ['github']]; // three at once
```

One bracket short means _two entries_: the runner destructures each entry as `[id, arg]`
(`node_modules/playwright/lib/common/index.js:625`) and a string is iterable, so `'html'`
becomes `id = 'h'`. The failure is `Cannot find module 'h'`. Verify with `--reporter=line`.

Built-ins: `list`, `line`, `dot`, `html`, `json`, `junit`, `blob`, `github`, `null`,
`perfetto`. `html` takes `open: 'always' | 'never' | 'on-failure'` (`test.d.ts:31`).

| Where it runs                 | `reporter`                                           | Why                                |
| ----------------------------- | ---------------------------------------------------- | ---------------------------------- |
| Local, watching the terminal  | `[['list'], ['html', { open: 'never' }]]`            | live progress + the HTML for later |
| Local debug loop              | `'line'`                                             | one rewritten line                 |
| CI, single job                | `[['list'], ['html', { open: 'never' }]]` + artifact | the HTML is the report of the run  |
| CI with shards                | `[['blob']]` + `merge-reports`                       | one merged HTML                    |
| CI on GitHub Actions          | `[['blob'], ['github']]`                             | the PR annotates itself            |
| Another tool consumes results | `[['json'], ['junit']]`                              | machine format                     |

`blob` is not readable: it is the intermediate format for
`npx playwright merge-reports --reporter=html ./blob-report`. One `html` per shard cannot be
merged. `reporter` is top level: there is no per-project reporter.

A reporter is an object with optional callbacks (`testReporter.d.ts`: interface `Reporter`
147, `onBegin` 167, `onTestBegin` 221, `onEnd` 160, `printsToStdio` 126) and is referenced by
path inside the `reporter` array. It does not decide whether a test passes.

## 5. Projects

**A project multiplies; it does not filter.** All projects run by default: 12 tests × 3
projects = 36 runs, each shown as `[chromium] › test title`. To _select_ tests use
`testMatch` / `testIgnore` (files), `grep` / `tag` (labels) or `--project` (run environment).

Three independent axes: **browser** (which engine), **device** (which screen), **environment**
(which host). Keep them in separate projects: a name that mixes all three hides the cause of a
failure.

A project accepts the `TestProject` fields (`test.d.ts:111`): `testDir`, `testMatch`,
`testIgnore`, `timeout`, `retries`, `repeatEach`, `expect`, `fullyParallel`, `workers`,
`metadata`, `use`, `dependencies`, `teardown`, `grep`, `grepInvert`, `outputDir`,
`snapshotDir`, `snapshotPathTemplate`, `ignoreSnapshots`, `respectGitIgnore`.

It does **not** accept `forbidOnly`, `globalTimeout`, `reporter`, `globalSetup` /
`globalTeardown`. In this case TypeScript does report the unknown key.

`dependencies` is an **ordering barrier**: the dependency runs first and the rest start only
if it passes. That is the standard way to authenticate once per run into a `storageState`
(a credential → gitignored, never committed).

## 6. `devices`

`devices` is a registry of **plain objects** with `use` options — 207 entries in 1.64.1:

```json
{
  "userAgent": "…",
  "viewport": { "width": 393, "height": 727 },
  "screen": { "width": 393, "height": 851 },
  "deviceScaleFactor": 2.75,
  "isMobile": true,
  "hasTouch": true,
  "defaultBrowserType": "chromium"
}
```

That is `devices['Pixel 5']`. So `...devices['Pixel 5']` is a literal spread, equivalent to
writing those fields by hand.

`deviceScaleFactor`, `isMobile` and `hasTouch` are **emulation**, not hardware.
`defaultBrowserType` is the hinge with the browser: `Pixel 5` → `chromium`, `iPhone 12` →
`webkit`. A mobile project therefore also picks the engine; declaring `browserName` next to a
device overrides it.

Dump any entry with:

```bash
node --input-type=commonjs -e "const d=require('playwright-core').devices;process.stdout.write(JSON.stringify(d['Pixel 5'],null,2))"
```

## 7. Environments

There is no native environment concept: no `env` key. The environment is a project name or a
variable of yours, and the validation is yours too.

- **`use.baseURL` is the axis.** It enables relative routes (`page.goto('/login')` resolves
  against it, and so does `toHaveURL`), so changing environment touches no test.
- **Native pattern**: one project per environment, generated with `map` over an environment
  map, plus `metadata: { ambiente: '<name>' }` so the report records which host ran. Without
  that metadata, a red run cannot be audited.
- **Never** leave a production URL as a silent default: a stray `npx playwright test` would
  write to the real backend.
- **Variables are for secrets**, not for the URL. If the environment comes from a variable, a
  missing variable must throw early — never fall back to a default environment.
- **Sessions are per environment**: one `setup` project per environment writing its own
  `state.<env>.json`, with the rest depending on it.
- **`webServer` is for local only.** Against a remote environment it must not be declared (or
  be conditional). Forgetting that is the worst symptom: `baseURL` points at staging while
  `webServer` boots the local app, and the test passes for the wrong reason.
- **`defineConfig(a, b, …)` merges** several configs; `use`, `expect` and `build` merge key by
  key, `webServer` concatenates, and `projects` merge **by name**
  (`node_modules/playwright/lib/common/index.js:1224-1275`).

What the config cannot do: interpolate inside `use`; declare an ad-hoc `use` from the CLI;
give `reporter`, `forbidOnly` or `globalTimeout` a per-project version.

## 8. Runner discipline

- `forbidOnly: !!process.env.CI` — a committed `test.only` fails the run instead of silently
  skipping the rest.
- `failOnFlakyTests: !!process.env.CI` — a test that passed only on retry fails the run: it is
  not a test that passes.
- `fullyParallel: true` is safe only if tests are isolated. `workers: 1` in CI is a bandage:
  if one worker passes and several fail, the bug is isolation, not the worker count.
- `globalTimeout` bounds the whole run; unset means a hung run never ends. Cheaper in CI than
  a job that runs until the timeout of the platform.
- Shards: `--shard=1/3` in each machine, `reporter: [['blob']]`, then
  `npx playwright merge-reports --reporter=html ./blob-report`.

## 9. Facts of this repo

- The live config (`playwright.config.ts`) today: `testDir: './tests'`, `fullyParallel: true`,
  `forbidOnly: !!process.env.CI`, `retries: process.env.CI ? 2 : 0`, `workers: process.env.CI ? 1 : undefined`,
  `reporter` is `github` + `list` + `html` in CI and `list` + `html` locally,
  `use: { baseURL, actionTimeout: 15_000, navigationTimeout: 30_000, trace: 'retain-on-failure', screenshot: 'only-on-failure' }`,
  `expect: { timeout: 10_000 }`, three projects (`chromium`, `firefox`, `webkit`), mobile/branded
  projects and `webServer` commented out. Read the file, never this summary: it is a cache.
- Known `revisar` item: `workers: 1` in CI serializes the suite.
- Scripts: `npm run test`, `npm run lint`, `npm run typecheck`, `npm run format` /
  `format:check`.
- **No CI workflow here**: `.github/` does not exist in this repo, so nothing runs `lint` or
  `typecheck` for you. Run them yourself before claiming a change is clean.
- Prettier is configured for **2 spaces** and `printWidth: 100` (`.prettierrc.json`).
