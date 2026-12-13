---
name: playwright-test-conventions
description: "Trigger: escribir un test, spec.ts, nuevo test, test.step, tag, annotation, locator, aserción, POM, page object. Write or extend Playwright specs in this project's conventions."
license: Apache-2.0
metadata:
  author: "ronal"
  version: "1.1"
---

# Skill: playwright-test-conventions

## Activation Contract

Load when writing or extending a Playwright spec in this repo: a new test, a new
file under `tests/`, or a case added to a spec you are already touching. Do NOT
load to migrate an untouched old spec, to review or debug someone else's test
(that is `playwright-ts-tutor`), or to change config, CI or `package.json`.

## Hard Rules

1. **The scope is the developer's call.** Before writing, ask what the test must
   do. Never invent the behavior or widen it. One behavior or a whole flow is
   decided by that answer, not by you.
2. **Title: free Spanish, no Gherkin.** `test('deberia elegir Fútbol y ver el
   valor en el dropdown', ...)`. Gherkin lives only in step names.
3. **`test.step` always.** Every action and every assertion sits inside a step.
   Step names use Gherkin Spanish: `Dado que …`, `Cuando …`, `Entonces …`, `Y …`
   for continuations.
4. **Tags are mandatory.** Closed vocabulary: `@smoke`, `@regression`, `@slow`.
   At least one per test, an array when there are more. Add
   `annotation: { type: 'issue', description: 'JIRA-123' }` when the test
   documents a bug.
5. **Locators: `getByRole` first.** CSS only when the element exposes no useful
   role, with a comment stating why. XPath is forbidden.
6. **Assertions: web-first and always with a message.**
   `await expect(locator, 'mensaje de contexto').toX()`. Never read a value with
   `await` and compare it by hand.
7. **File structure.** One `test.describe` per feature, and it only holds
   group config (`test.describe.configure`: mode, retries, timeout). Tests go
   after it, at root level, never nested inside it. `const` data and helpers
   go above, never inside; no `beforeEach` or other hooks — each test
   navigates by itself.
8. **Test data is hardcoded in the spec**, at the top (`const HOME`, expected
   values). No external fixtures.
9. **Markers.** `test.fail` only for a tracked bug, together with its
   `annotation`. `test.skip`, `test.fixme` and `test.only` are forbidden.
10. **Comments explain why** (DOM quirks, traps, plan B), never the obvious.
    Identifiers in English; titles, step names and comments in Spanish.
11. **Formatting: 4 spaces, single quotes.** Never run `prettier --write`:
    Prettier is configured for 2 spaces and would rewrite the whole file.
12. **New specs only.** An old spec you edit gets the convention on what you add;
    do not rewrite the rest.
13. **Locators and URLs live in the page object; assertions stay in the test.**
    The spec never calls `page.getByRole(...)` or `page.goto(...)` on a page you
    already modelled. Route it through a page method (`sandbox.goto()`) or a
    public locator field (`sandbox.pizzaCheckbox`). See *POM Boundary* below.

## POM Boundary

The page object owns *how*; the test owns *what* and *whether it is right*.

- **Ownership decides placement.** Ask who can own the fact: the `'./'` route
  and its relation to `use.baseURL`, an accessible-name quirk, an action
  sequence. If exactly one answer exists, it belongs in the page object. A URL
  or locator repeated in the spec is duplicated knowledge — it does not fail
  today, it fails the day the route changes.
- **One method per intent, not per call.** `checkPizza()` is intent;
  `clickPizzaCheckbox()` / `getPizzaCheckbox()` / `isPizzaChecked()` are
  indirection with nothing inside. Expose the locator
  (`readonly pizzaCheckbox`) and let the test assert on it.
- **The page object's `page` stays `private`.** Encapsulation is deliberate:
  TypeScript rejects `sandbox.page.goto(...)` at compile time. Nothing at
  runtime blocks a raw `page.goto(...)` in a spec, so this is a design rule,
  not a lint rule — enforce it in review.
- **A raw `page.goto()` in the test is correct when the test owns the data:**
  a navigation whose `Response` you need (status, redirect), or one that
  belongs to no modelled page. Everything else goes in the page object.

## Decision Gates

| Situation | Action |
| --- | --- |
| The test's behavior is unclear | Ask the developer first; do not guess |
| Element exposes no useful role | CSS locator + comment with the reason |
| Documenting a known bug | `test.fail` + `annotation` with the issue |
| Slow test by nature | `test.slow()`, plus the `@slow` tag |
| Test must be filterable | tag from the closed list |
| Editing an existing spec | Apply the convention only to the new code |
| Writing a second test in a file | Root level, after the `describe`; never nested in it |
| Locator or URL already lives in the page object | Call the page method/field; never repeat it in the spec |
| The test needs the navigation `Response` (status, redirect) | `page.goto()` in the test is correct — the test owns that data |

## Execution Steps

1. Ask what the test must do: the behavior, and whether it is one case or a flow.
2. Start from `assets/spec-template.ts`.
3. Write one step per phase, named in Gherkin Spanish.
4. Walk the Hard Rules against the finished file.
5. Verify, in this order:
   `npx eslint tests/<file>.spec.ts` (0 errors, 0 warnings), then
   `npx playwright test tests/<file>.spec.ts --project=chromium`.
6. Report the commands you ran and their real result.

## Output Contract

Deliver the spec path, the tags used, the commands run with their exit status,
and any rule you could not satisfy and why. Never claim a run passed unless you
observed it. A `test.fail` marker reports as `✘` and still counts as passed.

## References

- `assets/spec-template.ts` — starting skeleton with every convention applied.
- `playwright-ts-tutor` (sibling skill) — concepts, mental model and debugging.
