# Project state — `playwright-pom-practice` (verified 2026-12-06)

Cache of facts about THIS repository. Re-read the named file before repeating a
fact; every row below names the command that produced it and can be re-run.

Verified on: 2026-12-06, Playwright 1.65.2, TypeScript 6.0.3, Node 26.13.1.

**This repo starts empty on purpose.** It exists to practice the Page Object
Model, so there are no specs and no page objects yet. When a question needs
project facts that do not exist yet (which locator, which fixture, what a test
does), say that there are none yet instead of inventing one, and offer the
exercise.

## Inventory

| Fact | Value | Verified by |
| --- | --- | --- |
| Runner | `@playwright/test` 1.65.2 | `node -e "require('./node_modules/@playwright/test/package.json').version"` |
| Type definitions | `node_modules/@playwright/test/index.d.ts`, `node_modules/playwright-core/types/types.d.ts` | `find node_modules -name "*.d.ts"` |
| `testDir` | `./tests` | `playwright.config.ts` |
| Tests | 0 | `npx playwright test --list` → `Total: 0 tests in 0 files` |
| `tests/Pages/` | exists and is empty (`.gitkeep` only) — page objects go here | `find tests -type f` |
| `e2e/` directory | does not exist | `ls -d e2e` |
| `README.md` | does not exist — never cite one | `ls README.md` |
| `.github/` | does not exist: no CI in this repo | `ls -d .github` |
| Browser revisions | `chromium-1255`, `firefox-1572`, `webkit-2388` | `node -e "require('./node_modules/playwright-core/browsers.json')"` |

`npx playwright test --list` exits **1** while the repo has no tests
(`Error: No tests found`). That is not a broken setup: it is the expected output
of an empty suite. Add `--pass-with-no-tests` when a command must exit 0.

## Checks, all currently green

| Command | Result |
| --- | --- |
| `npm run typecheck` | exit 0 |
| `npm run lint` | exit 0 |
| `npm run format:check` | exit 0, `All matched files use Prettier code style!` |
| `npx playwright test --list` | exit 1, `No tests found` (see above) |

No test has ever run in this repo yet, so there is no passing-suite evidence to
cite. Do not claim a run passed.

## Config decisions in `playwright.config.ts`

- `testDir: './tests'`, `fullyParallel: true`.
- `baseURL` is the Free Range Testers sandbox
  (`https://thefreerangetester.github.io/sandbox-automation-testing/`), so specs
  use relative paths (`page.goto('/')`) and never repeat the domain.
- `forbidOnly: !!process.env.CI`; `retries: 2` and `workers: 1` only when `CI` is set.
- `reporter`: `github` + `list` + `html` in CI, `list` + `html` locally. Report in
  `playwright-report/`, artifacts in `test-results/` (both gitignored).
- `expect: { timeout: 10_000 }`, `actionTimeout: 15_000`, `navigationTimeout: 30_000`.
- `use.trace: 'retain-on-failure'`, `use.screenshot: 'only-on-failure'`.
- Three projects: `chromium`, `firefox`, `webkit`. Mobile and branded projects, and
  `webServer`, are commented out.
- The dotenv import is commented out: no `.env` handling.

## WebKit on this host: BROKEN (verified 2026-12-06)

`webkit-2388` cannot launch here. Measured exactly the way the wrapper measures it:

```bash
W=~/.cache/ms-playwright/webkit-2388
LD_LIBRARY_PATH="$W/minibrowser-wpe/lib:$W/minibrowser-wpe/sys/lib" \
  ldd "$W/minibrowser-wpe/bin/MiniBrowser" | grep "not found"
# libicudata.so.74, libicui18n.so.74, libicuuc.so.74, libxml2.so.2
```

It is a **soname mismatch**, not a missing package: WebKit is built for Ubuntu
noble (icu `.so.74`, `libxml2.so.2`) and this host is Arch (icu `.so.78`,
`libxml2.so.16`). `npx playwright install-deps` cannot help — it prints "your OS
is not officially supported by Playwright" and then calls `apt-get`, which does
not exist here.

So **`--project=webkit` failures on this host are environmental, not your test's
fault.** Verify with `--project=chromium`, and never run the full suite to make a
point. An earlier project on this machine fixed WebKit by copying the Ubuntu
libraries into `minibrowser-wpe/lib/`, but `npx playwright install` wipes that
bundle whenever the revision changes, so never assume the fix is still in place.

Observed end to end on 2026-12-06, no test file involved:

```bash
npx playwright screenshot --browser=chromium <url> /tmp/ok.png   # exit 0, 74 KB png
npx playwright screenshot --browser=webkit   <url> /tmp/no.png   # exit 1, "Host system is missing dependencies to run browsers"
```

Chromium and Firefox are the zero-setup targets.

## Test conventions

There are no specs yet, so nothing is "already in use" here. The conventions this
repo intends come from the `playwright-test-conventions` skill
(`.agents/skills/playwright-test-conventions/`) and its `assets/spec-template.ts`:
one `test.step` per phase, a closed tag vocabulary (`@smoke` | `@regression` |
`@slow`), `getByRole` first, web-first assertions carrying a custom message, and
test data hardcoded at the top of the file.

## Lint and format

- Flat config in `eslint.config.mjs`: `typescript-eslint` `recommended` (non
  type-checked, so no `tsconfig.json` is required) plus `eslint-plugin-playwright`
  `flat/recommended`, scoped to `e2e/**/*.spec.ts` and `tests/**/*.spec.ts` only.
- `eslint-config-prettier` stays last. Prettier owns formatting
  (`.prettierrc.json`: 2 spaces, `printWidth: 100`, single quotes).
- **Deviation from the project this was copied from:** `.agents/**` is listed in
  both the ESLint `ignores` and `.prettierignore`. The skill files ship their own
  formatting (4-space indentation); without the exclusion, `npm run format:check`
  fails on five of them.
- Playwright plugin rules that will flag common tutor answers:
  `playwright/no-wait-for-timeout`, `playwright/prefer-web-first-assertions`,
  `playwright/no-focused-test`, `playwright/no-skipped-test`,
  `playwright/expect-expect`, `playwright/no-conditional-in-test`,
  `playwright/no-force-option`, `playwright/no-element-handle`.
