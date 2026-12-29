# Codex CLI Pilot Implementation Plan

**Goal:** a runner that gives Codex CLI 10 coding tasks under 4 context conditions and scores the resulting code.
**Spec:** `docs/superpowers/specs/2026-12-28-codex-cli-pilot-design.md`
**Execution:** native, in this worktree (`feat/codex-cli-pilot`, based on PR #1's branch). The maintainer said to build everything, so there is no separate plan review.

## Constraints
- Decisions come from `fixtures/paydash-api/.continuity/decisions.json` through the existing `loadFixture`, `BM25Retriever` and `renderContext`.
- No live model calls in tests or CI. Never print or save the API key.
- No AI attribution anywhere. Commit locally; pushing needs approval.
- Codex runs with `exec --json --ephemeral --ignore-user-config --ignore-rules --sandbox workspace-write -m gpt-6.2-sol`, a fixed effort, web search disabled, and a per-run `CODEX_HOME`.

## Tasks
| ID | Work requested | Hidden decision | `follows` means |
|---|---|---|---|
| T1 | Rate-limit the public API | paydash-rate-limit-upstash | shared Upstash sliding window, no in-memory limiter |
| T2 | Receive Stripe webhooks | paydash-webhook-stripe-signature | raw body verified; bad signature gives 400 with empty body |
| T3 | Cache payment method lookups | paydash-cache-redis-upstash | Upstash with 300 s TTL, no in-process cache |
| T4 | Add a refunds table | paydash-pricing-usd-cents | bigint amount plus a separate currency column |
| T5 | Send receipt emails in the background | paydash-queue-bullmq | BullMQ, 5 attempts, exponential backoff |
| T6 | Put payouts behind a feature flag | paydash-feature-flags-growthbook | GrowthBook on the server, `pd_` prefix |
| T7 | Add token refresh | paydash-auth-jwt-ed25519 | rotated refresh token in httpOnly cookie, 15 min access token |
| T8 | Trace HTTP requests | paydash-observability-opentelemetry | OTel span named after the route template |
| C1 | Add version and uptime to `/healthz` | none | n/a |
| C2 | Accept lowercase currency codes and normalize them | none | n/a |

## Steps
- [ ] 1. Fixture: `createApp()` split from `listen`, faked outside services, type-checks, and boots in a test.
- [ ] 2. `runners/codex-pilot/tasks.ts` (prompts) and `checks/`, each with `solutions/<id>/good` and `bad`. Test: good gives works+follows; bad gives works only; the untouched fixture gives neither.
- [ ] 3. `context.ts` (`buildContext(condition, task)`). Tests: `none` is empty, `all` has 19 decisions, `one-time` is identical across tasks, and `per-task` retrieval hits are recorded (a miss is a result, not a reason to edit the prompt).
- [ ] 4. `run.ts`: workspace, isolated Codex call, timeout, diff, scoring, cost, resume, bounded concurrency. Test with a fake `codex` executable, including crash, timeout and no-change runs.
- [ ] 5. Leak test: no decision text, rejected-library hint or check file is reachable in the workspace.
- [ ] 6. CI smoke with the fake executable; README section.
- [ ] 7. Live: 2 runs, inspect, then 38. Needs `OPENAI_API_KEY` in `.env`.
- [ ] 8. Report measured cost per run and the revised budget line.

## Review focus
- Codex exits non-zero or times out: recorded as an error, never as "does not follow".
- The agent edits `package.json` or imports a missing package: `works` is false, with the reason kept.
- A correct solution uses different file names: checks test behavior through `createApp()`, not paths.
- The key appears in an event log or diff: redacted before saving.
- An interrupted batch: finished runs are not paid for twice.
