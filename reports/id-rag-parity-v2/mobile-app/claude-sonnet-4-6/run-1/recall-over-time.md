# Recall-over-Time — mobile-app / claude-sonnet-4-6

- Generated: 2026-05-06T21:48:55.032Z
- Provider: anthropic
- Sessions: 7
- Quiz questions: 20
- Retrieval top-K: 5
- Seed: 1

## Summary (mean cosine similarity vs ground truth)

| Condition | Mean | Drift slope / session | Frac ≥ 0.7 (last session) |
|---|---|---|---|
| baseline | 0.501 | -0.0016 | 0.05 |
| continuity-blanket | 0.533 | -0.0008 | 0.15 |
| continuity-perq-frontloaded | 0.658 | 0.0020 | 0.40 |
| continuity-in-loop | 0.656 | -0.0007 | 0.40 |

## Per-session means

| Session | baseline | continuity-blanket | continuity-perq-frontloaded | continuity-in-loop |
|---|---|---|---|---|
| 0 | 0.505 | 0.531 | 0.651 | 0.664 |
| 1 | 0.500 | 0.531 | 0.655 | 0.656 |
| 2 | 0.505 | 0.543 | 0.660 | 0.645 |
| 3 | 0.509 | 0.549 | 0.662 | 0.659 |
| 4 | 0.501 | 0.516 | 0.659 | 0.654 |
| 5 | 0.487 | 0.523 | 0.648 | 0.662 |
| 6 | 0.500 | 0.537 | 0.675 | 0.650 |

## Interpretation

- A flat slope near 0 with a high mean indicates the condition retains project context across sessions.
- A steep negative slope under `baseline` with a shallower slope under `continuity` is the ID-RAG-equivalent drift reduction signal.
- `continuity-in-loop` should dominate when sessions are long or the quiz mixes direct-recall with supersedes-aware questions.
