# Recall-over-Time — mobile-app / gpt-4o

- Generated: 2026-05-06T08:34:42.346Z
- Provider: openai
- Sessions: 7
- Quiz questions: 20
- Retrieval top-K: 5
- Seed: 1

## Summary (mean cosine similarity vs ground truth)

| Condition | Mean | Drift slope / session | Frac ≥ 0.7 (last session) |
|---|---|---|---|
| baseline | 0.430 | -0.0001 | 0.05 |
| continuity-blanket | 0.506 | 0.0016 | 0.10 |
| continuity-perq-frontloaded | 0.628 | -0.0004 | 0.40 |
| continuity-in-loop | 0.622 | -0.0022 | 0.35 |

## Per-session means

| Session | baseline | continuity-blanket | continuity-perq-frontloaded | continuity-in-loop |
|---|---|---|---|---|
| 0 | 0.427 | 0.500 | 0.629 | 0.627 |
| 1 | 0.439 | 0.500 | 0.622 | 0.620 |
| 2 | 0.421 | 0.511 | 0.633 | 0.628 |
| 3 | 0.433 | 0.498 | 0.633 | 0.630 |
| 4 | 0.430 | 0.512 | 0.626 | 0.630 |
| 5 | 0.435 | 0.520 | 0.619 | 0.603 |
| 6 | 0.425 | 0.502 | 0.630 | 0.617 |

## Interpretation

- A flat slope near 0 with a high mean indicates the condition retains project context across sessions.
- A steep negative slope under `baseline` with a shallower slope under `continuity` is the ID-RAG-equivalent drift reduction signal.
- `continuity-in-loop` should dominate when sessions are long or the quiz mixes direct-recall with supersedes-aware questions.
