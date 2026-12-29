# Codex CLI pilot: design (approved 2026-12-28)

**Why:** show that the benchmark works on real code changes, and replace the estimated Codex cost in the grant application (~$1,525 for 2,400 runs) with measured cost.

**Non-goals:** ranking the four conditions (10 tasks, one run each, is too small), testing injection timing, model-judged scoring.

## Design
- **Project:** runnable copy of `paydash-api` in `fixtures/paydash-runnable/`, outside services faked, no Docker. No decisions file, no `AGENTS.md`, and nothing in the repo that states a hidden decision.
- **Conditions:** `none`; `all` (every decision); `one-time` (BM25 top-5 from one fixed project-level query); `per-task` (BM25 top-5 from the task prompt). Every task is a fresh session, so the last two differ in the query, not in timing. Reports must say so.
- **Tasks:** 8 depend on a hidden decision, 2 are controls.
- **Fairness:** prompts never hint at the decision. Chosen and rejected libraries are both installed, and neither is listed in `package.json`.
- **Scoring:** `works` and `follows` are separate automated results. A check is usable only if it passes a correct solution and fails a violating one that still works. Checks are never visible to the agent.
- **Isolation:** each run gets its own workspace outside this repo and its own empty `CODEX_HOME`. The user's `~/.codex` is never read or written.
- **Runs:** 10 x 4 x 1 on `gpt-6.2-sol` with an OpenAI API key. Two first, to check isolation and cost, then the other 38.
- **Output:** diff, event log, tokens, wall time, computed cost and both scores per run.

## Approaches considered
1. **Independent sessions with automated checks (chosen).** Failures stay separate and scoring is reproducible.
2. One long session. Tests timing, but early mistakes affect later tasks.
3. Model judge only. Quicker, but repeats the judge bias disclosed in the README.
