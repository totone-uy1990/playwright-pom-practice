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

All three browsers launch on this host (see the WebKit section). No test file has
ever run in this repo yet, so there is no passing-suite evidence to cite from
here. Do not claim a run passed.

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

## WebKit on this host: WORKS — fixed with system packages (2026-12-06)

All three browsers launch here. Verified end to end, no test file involved:

```bash
npx playwright screenshot --browser=chromium <url> /tmp/a.png   # exit 0
npx playwright screenshot --browser=webkit   <url> /tmp/b.png   # exit 0, ~80 KB png
```

The fix is **three system packages**, not files copied into the browser bundle.
That distinction matters: `npx playwright install` deletes and re-extracts bundles
whenever the browser revision changes, so an in-bundle fix is lost at the next
revision bump. Exactly that happened on this machine once.

| Missing library | Package | Provides |
| --- | --- | --- |
| `libxml2.so.2` | `libxml2-legacy` (official `extra`) | `libxml2.so=2-64` |
| `libicu{data,i18n,uc}.so.74` | `icu74` (AUR) | `libicu*.so=74` |
| 6 × `libflite_cmu_*.so.1` | `flite-voices-extra` (AUR) | `cmu_grapheme_lang`, `cmu_grapheme_lex`, `cmu_time_awb`, `cmu_us_awb`, `cmu_us_kal`, `cmu_us_rms` |

**Do not use `playwright-webkit-flite-deps`** (also AUR). Its PKGBUILD copies only
`libflite_cmu_grapheme*` — 2 of the 6 flite libraries the binary lists as
`DT_NEEDED` — so WebKit still refuses to start after installing it.

Why system libraries reach the process at all, given the wrapper looks hermetic:
the bundle wrapper does
`export LD_LIBRARY_PATH="${MYDIR}/lib:${MYDIR}/sys/lib"`, a plain assignment with
no `$LD_LIBRARY_PATH:` prefix, so any inherited `LD_LIBRARY_PATH` is discarded.
But the binary carries no `RPATH`/`RUNPATH` (`objdump -p` shows none), so the
loader falls through to `/etc/ld.so.cache`, where `/usr/lib` already is.

It is a **soname mismatch**, not a missing package: the WebKit bundle is built for
Ubuntu noble (icu `.so.74`, `libxml2.so.2`) while this host is Arch (icu `.so.78`,
`libxml2.so.16`). `npx playwright install-deps` cannot help — it prints "your OS is
not officially supported by Playwright" and then calls `apt-get`, which does not
exist here. And never symlink a `.so.78` as `.so.74`: a soname is an ABI promise,
not a label.

Check the whole thing in one line, using the wrapper's own `LD_LIBRARY_PATH`:

```bash
W=~/.cache/ms-playwright/webkit-2388
LD_LIBRARY_PATH="$W/minibrowser-wpe/lib:$W/minibrowser-wpe/sys/lib" \
  ldd "$W/minibrowser-wpe/bin/MiniBrowser" | grep "not found"   # empty = it will load
```

`icu74` is built with `--enable-renaming`, so its symbols are version-suffixed and
ICU 74 coexists with the system ICU 78 with no ABI clash. Chromium and Firefox
never needed any of this.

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
