# Recall-over-Time — mobile-app / gpt-4o

- Generated: 2026-05-06T09:05:48.730Z
- Provider: openai
- Sessions: 7
- Quiz questions: 20
- Retrieval top-K: 5
- Seed: 2

## Summary (mean cosine similarity vs ground truth)

| Condition | Mean | Drift slope / session | Frac ≥ 0.7 (last session) |
|---|---|---|---|
| baseline | 0.430 | 0.0000 | 0.05 |
| continuity-blanket | 0.509 | 0.0007 | 0.10 |
| continuity-perq-frontloaded | 0.629 | -0.0001 | 0.30 |
| continuity-in-loop | 0.624 | -0.0031 | 0.25 |

## Per-session means

| Session | baseline | continuity-blanket | continuity-perq-frontloaded | continuity-in-loop |
|---|---|---|---|---|
| 0 | 0.424 | 0.501 | 0.636 | 0.642 |
| 1 | 0.439 | 0.512 | 0.629 | 0.625 |
| 2 | 0.428 | 0.510 | 0.625 | 0.625 |
| 3 | 0.423 | 0.512 | 0.621 | 0.620 |
| 4 | 0.440 | 0.513 | 0.631 | 0.611 |
| 5 | 0.424 | 0.508 | 0.625 | 0.623 |
| 6 | 0.430 | 0.509 | 0.635 | 0.619 |

## Interpretation

- A flat slope near 0 with a high mean indicates the condition retains project context across sessions.
- A steep negative slope under `baseline` with a shallower slope under `continuity` is the ID-RAG-equivalent drift reduction signal.
- `continuity-in-loop` should dominate when sessions are long or the quiz mixes direct-recall with supersedes-aware questions.
