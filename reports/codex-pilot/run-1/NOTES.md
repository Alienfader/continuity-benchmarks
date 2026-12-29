# Notes on run-1 (2026-12-28, gpt-6.2-sol, medium effort)

- **Checks were corrected after the runs.** The first scoring marked 7 of 40 runs as not working. Reading the code showed that the test setup was at fault each time: it gave Upstash an `http://` address (T3, 2 runs), had no stand-in for the database, `ioredis` or `pg-boss` (T5, 3 runs), and missed spans from a tracer the app set up itself (T8, 2 runs). The fixes apply to every condition, and the saved diffs were scored again without new model calls. The corrected checks still separate the correct, violating and untouched versions of all 10 tasks.
- **Effect of the correction:** works 33/40 to 40/40. Follows, by condition: none 0 to 1, all 6 to 8, one-time 2 to 3, per-task 5 to 7 (of 8).
- **The scores from before the correction** are in `original-scores.json`.
- **T8 does not separate the conditions.** All four followed the decision, including the one that never saw it.
- **T4 per-task failed because retrieval missed the decision**, which was known before the run. The prompt was not changed.
- **One run per cell.** This shows that the method works and what it costs. It does not rank the conditions.
- Two earlier runs were discarded because Codex had rerun blocked commands outside its sandbox. Approvals are now off.
- Costs are computed from reported tokens and list prices, not from an invoice.
