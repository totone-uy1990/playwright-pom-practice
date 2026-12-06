---
name: playwright-test-conventions
description: "Trigger: escribir un test, spec.ts, nuevo test, test.step, tag, annotation, locator, aserción. Write or extend Playwright specs in this project's conventions."
license: Apache-2.0
metadata:
  author: "ronal"
  version: "1.0"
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
