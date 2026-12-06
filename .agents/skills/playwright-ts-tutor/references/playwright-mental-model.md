# Playwright + TypeScript — teaching mental model

Ordered layers. Teach from the bottom up: a learner who understands layer 2
stops writing `waitForTimeout` forever. Every API claim here is checkable in
`node_modules/playwright/types/test.d.ts` and
`node_modules/playwright-core/types/types.d.ts`; quote the signature instead of
paraphrasing from memory.

Verified against Playwright 1.64.1.

## 1. Execution model: browser → context → page

- `browser` is the process. `context` is an isolated incognito-like profile:
  own cookies, storage, cache. `page` is one tab.
- Each **test** gets a fresh `page` and `context` by default → tests cannot leak
  state into each other, which is why the suite can be `fullyParallel: true`.
- Workers are OS processes running test files in parallel. Fixtures are either
  test-scoped (recreated per test) or worker-scoped
  (`test.extend({ db: [async ({}, use) => {...}, { scope: 'worker' }] })`).
- Teaching hook: "¿Por qué un test no ve las cookies que dejó otro?"

## 2. Locators are lazy queries, not element handles

This is the single highest-value concept.

- `page.locator(sel)` / `page.getByRole(...)` **describe how to find** an element.
  They do not resolve, touch the DOM, or go stale.
- The element is resolved **at action time**, and before acting Playwright runs
  **actionability checks**: attached, visible, stable (not animating), receives
  events (not covered), enabled, and editable for `fill`/`type`/`clear`.
- Therefore every waiting problem is usually a bad locator, not a missing wait.
  The correct "wait" is almost always a web-first assertion
  (`await expect(locator).toBeVisible()`), which retries.
- Deprecated/legacy and worth rejecting in review: `page.$`/`page.$$`
  (ElementHandle — resolved once, can go stale, flagged by
  `playwright/no-element-handle`), `page.waitForSelector` as a pre-action wait,
  and `page.waitForTimeout` (fixed sleep, flagged by
  `playwright/no-wait-for-timeout`).
- Defaults verified in the types: action `timeout` defaults to `0` (no timeout),
  overridable with `actionTimeout`; async expect matchers default to `5000` ms;
  the test timeout is documented as `30000` ms. The test timeout always applies
  as the outer bound, so an infinite action never hangs forever.

## 3. Locator priority ladder

Teach this as a ranked list; it is also how reviews should argue.

1. `getByRole(role, { name })` — accessibility tree, resilient to markup churn,
   and it enforces accessible UI. Prefer `exact: true` when the name is a prefix
   of other labels.
2. `getByLabel` / `getByPlaceholder` — forms.
3. `getByText` — content-bearing elements; use regex or `exact: true` carefully.
4. `getByTestId` — explicit contract; attribute name configurable via
   `testIdAttribute` (default `data-testid`).
5. `page.locator('#id .css > xpath')` — last resort. Legitimate as a **scope**,
   which is exactly the house style in `tests/navegacion.spec.ts`
   (`page.locator('#page_header').getByRole('link', {...})`).
- Never: DOM structure chains, `.nth()` as a substitute for identity, or XPath
  text matching when a role exists.
- Teaching hook: "Si el diseñador cambia el HTML, ¿cuál de estos locators se
  rompe y por qué?"

## 4. Strict mode and resolution

- A locator resolving to **more than one** element fails the action with a strict
  mode violation. That is a feature: it prevents "asserted on the wrong element".
- `toHaveCount()` is the assertion that *expects* many.
- Escape hatches `.first()`, `.nth(i)`, `.last()` and `{ exact: true }` on role
  names are how you disambiguate; each of them should be justified in review.
- `locator.filter({ hasText, has })` narrows by descendant or text.

## 5. Web-first assertions vs manual polling

- `expect(locator)` returns an async matcher that **retries** until it passes or
  the expect timeout expires. `expect(value)` (a plain value) does not retry.
- Canonical anti-pattern:
  `expect(await page.getByRole('alert').isVisible()).toBe(true)`
  → correct form: `await expect(page.getByRole('alert')).toBeVisible()`.
  Flagged by `playwright/prefer-web-first-assertions`, so lint catches it here.
- Useful matchers: `toBeVisible`, `toBeHidden`, `toBeEnabled`, `toBeDisabled`,
  `toBeChecked`, `toHaveText`, `toContainText`, `toHaveValue`, `toHaveAttribute`,
  `toHaveClass`, `toHaveURL`, `toHaveTitle`, `toHaveCount`, `toHaveScreenshot`.
- Negation: `await expect(locator).not.toBeVisible()` — prefer it over testing
  `isHidden()` booleans.
- `expect.soft(...)` records a failure and keeps going (use for multiple
  independent checks); `expect.poll(fn)` retries an arbitrary async value;
  `expect(fn).toPass()` retries a whole block.
- Teaching hook: "¿Por qué el segundo `expect` reintenta y el primero no?"

## 6. Fixtures

- Built-ins: `page`, `context`, `browser`, `browserName`, `request`, `testInfo`.
- Destructure only what you use: `async ({ page }) => {}`.
- `test.beforeEach` / `afterEach` / `beforeAll` / `afterAll` for hooks; a hook
  that throws still runs `afterEach`.
- Custom fixtures with `test.extend` compose — that is where a real suite puts
  auth, seeded data, or a page object. Export as
  `export const test = base.extend<{ login: () => Promise<void> }>({...})`.
- Page Object Model: `class LoginPage { constructor(private readonly page: Page) {} }`
  — pass `page` in, keep locators as fields or methods, assert in the test, not
  in the page object.

## 7. Test structure and TypeScript

- `test.describe` groups; `test.step` documents intent inside a test and appears
  in traces/reports (the existing spec uses this with Spanish Gherkin titles).
- Annotations: `test.skip`, `test.fixme`, `test.slow`, `test.fail`,
  `test.describe.configure({ mode: 'serial' })`, and `test('...', { tag: '@smoke' }, ...)`.
- Import types explicitly:
  `import { test, expect, type Page, type Locator } from '@playwright/test';`
  `type Locator` and `type Page` keep helper signatures honest.
- Strict TS note for this repo: `typescript-eslint` runs **without** type-aware
  rules because there is no `tsconfig.json`; so no type errors are caught by
  lint, only by `npx tsc --noEmit` (which is not wired in). Say so instead of
  claiming the type system is enforced.

## 8. Debugging workflow (the part that turns theory into skill)

1. `--ui` mode: watch, time travel, DOM snapshots, locator picker. Best authoring
   tool available.
2. `--debug`: opens the Inspector, steps action by action (`PWDEBUG=1`).
3. A failure writes `error-context.md` in `test-results/` with the ARIA snapshot
   of the page at failure time — read it before theorising.
4. `trace: 'on-first-retry'` means traces exist only after a retry; use
   `npx playwright test --trace on` when you need one on the first run, then
   `npx playwright show-trace`.
5. `npx playwright codegen <url>` records real interactions into TS — good for
   discovering the right locator, bad as final test code (produces brittle
   selectors and no assertions).
6. Root-cause order for a red test: (1) is the environment broken (see
   `project-state.md`, webkit on this host), (2) is the locator resolving to
   something else, (3) is the assertion not web-first, (4) is the app genuinely
   broken.

## 9. Network and auth

- `page.route('**/api/**', route => route.fulfill({ status: 200, json: {...} }))`
  to stub; `route.abort()` to simulate failure. Always assert the UI reaction,
  not just that the route was called.
- `route.continue()`, `route.fallback()`, and `route.request()` for inspection.
- Auth: template with `storageState`, or a `setup` project with
  `dependencies: ['setup']` so the session is produced once and reused.
- Avoid `waitUntil: 'networkidle'` strategies (flagged by
  `playwright/no-networkidle`) — assert on a concrete UI signal instead.

## Common learner misconceptions to correct

| Belief | Correction |
| --- | --- |
| "Hay que esperar con `waitForTimeout`." | Los locators ya reintentan; se asserta con web-first assertions. |
| "`page.click('...')` resuelve el elemento una vez." | Se resuelve en cada acción, con actionability checks. |
| "`expect` no reintenta." | `expect(locator)` sí; `expect(valor)` no. |
| "`getByText` es más robusto que `getByRole`." | Es lo contrario: `getByRole` ata al contrato de accesibilidad. |
| "El test falla, hay que arreglar el test." | Primero descartar entorno (webkit acá) y locator. |
