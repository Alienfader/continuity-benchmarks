# Recall-over-Time — mobile-app / gpt-4o

- Generated: 2026-05-06T09:29:31.049Z
- Provider: openai
- Sessions: 7
- Quiz questions: 20
- Retrieval top-K: 5
- Seed: 3

## Summary (mean cosine similarity vs ground truth)

| Condition | Mean | Drift slope / session | Frac ≥ 0.7 (last session) |
|---|---|---|---|
| baseline | 0.433 | 0.0001 | 0.00 |
| continuity-blanket | 0.509 | -0.0016 | 0.10 |
| continuity-perq-frontloaded | 0.626 | 0.0013 | 0.35 |
| continuity-in-loop | 0.630 | 0.0024 | 0.40 |

## Per-session means

| Session | baseline | continuity-blanket | continuity-perq-frontloaded | continuity-in-loop |
|---|---|---|---|---|
| 0 | 0.428 | 0.517 | 0.630 | 0.627 |
| 1 | 0.440 | 0.510 | 0.611 | 0.622 |
| 2 | 0.438 | 0.510 | 0.631 | 0.626 |
| 3 | 0.433 | 0.503 | 0.627 | 0.632 |
| 4 | 0.415 | 0.512 | 0.617 | 0.635 |
| 5 | 0.437 | 0.513 | 0.633 | 0.616 |
| 6 | 0.438 | 0.499 | 0.632 | 0.651 |

## Interpretation

- A flat slope near 0 with a high mean indicates the condition retains project context across sessions.
- A steep negative slope under `baseline` with a shallower slope under `continuity` is the ID-RAG-equivalent drift reduction signal.
- `continuity-in-loop` should dominate when sessions are long or the quiz mixes direct-recall with supersedes-aware questions.
