---
name: playwright-config-expert
description: "Trigger: config de Playwright, playwright.config.ts, projects, devices, reporter, baseURL, ambientes, workers, retries, trace, shards. Decide and rewrite this repo's config one decision at a time."
license: Apache-2.0
metadata:
  author: 'ronal'
  version: '1.0'
---

# Skill: playwright-config-expert

## Activation Contract

Load for anything about **how the suite runs**: `playwright.config.ts`, `projects`,
`devices`, `reporter`, `baseURL`/ambientes, `workers`, `retries`, timeouts, `trace`, shards.
Not for writing specs (`playwright-test-conventions`), not for explaining or reviewing a test
or a failure (`playwright-ts-tutor`), not for app code or CI yaml: this skill **decides and
edits the config**.

## Hard Rules

1. Read `playwright.config.ts` first: the live file is the truth — never from memory or a
   copy.
2. Two modes, never mixed.
   - **INTERVIEW** (whole config): one decision per turn — current/default value, your
     recommendation, trade-off — then **wait**.
   - **FOCUSED** (one concrete ask): only the options involved.
     Never walk through unrelated options or re-list the config. At most one closing list,
     marked `no aplicado`.
   - Not clearly one of the two? Ask once.
3. **Diff first**: show the before/after, wait for the OK, then write.
4. Never invent a default, value or option: check
   `node_modules/playwright/types/test.d.ts` or the docs.
5. **Flag, never silently fix** (see Decision Gates): present the conflict and wait.
6. Runner options are top level; `use` is the browser/context. Inside `use` they do nothing.
7. Keep the file's style (2 spaces); never reformat unrelated lines.
8. Writes stay inside `playwright.config.ts`. If it needs CI yaml, `package.json` or specs,
   say so and stop.
9. Rioplatense Spanish with voseo; code, comments and identifiers in English.

## Decision Gates

| Situation                                    | Action                                                            |
| -------------------------------------------- | ----------------------------------------------------------------- |
| A concrete "quiero X"                        | FOCUSED: that only, then one optional list                        |
| "¿Cómo lo configuro?" / "revisá el config"   | INTERVIEW, one decision per turn                                  |
| "¿Cómo funciona X?"                          | Explain X only; stay ready to change it                           |
| `trace: 'on-first-retry'` with `retries: 0`  | Flag: it never records; propose `retain-on-failure`; wait         |
| A production URL as silent `baseURL` default | Flag: a stray run writes to the real backend; wait                |
| `workers: 1` in CI                           | Flag: it serializes the suite and hides isolation bugs; wait      |
| A top-level option wanted per project        | Not a `Project` field (`forbidOnly`, `reporter`, `globalTimeout`) |

## Execution Steps

1. Read `playwright.config.ts` and classify the request: INTERVIEW or FOCUSED.
2. Collect the decisions: one per turn, or the single one asked for.
3. Check every option against the installed types.
4. Show the diff; wait for the OK, then write only that block, in the file's existing style.
5. Verify: `npx playwright test --list`; `--project=chromium` to run; `npx tsc --noEmit` if
   types are involved.
6. Report per the Output Contract.

## Output Contract

Return the mode used, the options touched (before → after), the commands with their real exit
status, what you flagged and left pending, and any rule you could not satisfy. Never claim a
check passed unless you observed it.

## References

- `references/config-surface.md` — the decisions and their reasons: the three clocks,
  `trace` vs `retries`, reporter recipes, the three axes of `projects`, the `devices` object,
  precedence, and this repo's facts.
- `playwright.config.ts` — the live config of this repo (source of truth).
- <https://playwright.dev/docs/test-configuration> · <https://playwright.dev/docs/test-use-options> ·
  <https://playwright.dev/docs/test-projects> · <https://playwright.dev/docs/test-reporters>
