# Recall-over-Time — mobile-app / claude-sonnet-4-6

- Generated: 2026-05-07T00:29:52.534Z
- Provider: anthropic
- Sessions: 7
- Quiz questions: 20
- Retrieval top-K: 5
- Seed: 3

## Summary (mean cosine similarity vs ground truth)

| Condition | Mean | Drift slope / session | Frac ≥ 0.7 (last session) |
|---|---|---|---|
| baseline | 0.497 | 0.0019 | 0.10 |
| continuity-blanket | 0.536 | 0.0009 | 0.10 |
| continuity-perq-frontloaded | 0.658 | -0.0012 | 0.45 |
| continuity-in-loop | 0.658 | 0.0006 | 0.45 |

## Per-session means

| Session | baseline | continuity-blanket | continuity-perq-frontloaded | continuity-in-loop |
|---|---|---|---|---|
| 0 | 0.492 | 0.545 | 0.661 | 0.647 |
| 1 | 0.490 | 0.525 | 0.662 | 0.664 |
| 2 | 0.499 | 0.529 | 0.664 | 0.668 |
| 3 | 0.500 | 0.536 | 0.658 | 0.657 |
| 4 | 0.494 | 0.532 | 0.644 | 0.653 |
| 5 | 0.491 | 0.537 | 0.655 | 0.660 |
| 6 | 0.510 | 0.544 | 0.661 | 0.660 |

## Interpretation

- A flat slope near 0 with a high mean indicates the condition retains project context across sessions.
- A steep negative slope under `baseline` with a shallower slope under `continuity` is the ID-RAG-equivalent drift reduction signal.
- `continuity-in-loop` should dominate when sessions are long or the quiz mixes direct-recall with supersedes-aware questions.
