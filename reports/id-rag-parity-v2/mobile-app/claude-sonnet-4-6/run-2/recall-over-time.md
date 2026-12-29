# Recall-over-Time — mobile-app / claude-sonnet-4-6

- Generated: 2026-05-06T23:09:23.617Z
- Provider: anthropic
- Sessions: 7
- Quiz questions: 20
- Retrieval top-K: 5
- Seed: 2

## Summary (mean cosine similarity vs ground truth)

| Condition | Mean | Drift slope / session | Frac ≥ 0.7 (last session) |
|---|---|---|---|
| baseline | 0.497 | -0.0028 | 0.05 |
| continuity-blanket | 0.536 | 0.0008 | 0.15 |
| continuity-perq-frontloaded | 0.660 | 0.0004 | 0.40 |
| continuity-in-loop | 0.657 | 0.0012 | 0.40 |

## Per-session means

| Session | baseline | continuity-blanket | continuity-perq-frontloaded | continuity-in-loop |
|---|---|---|---|---|
| 0 | 0.498 | 0.544 | 0.665 | 0.647 |
| 1 | 0.503 | 0.525 | 0.656 | 0.654 |
| 2 | 0.508 | 0.527 | 0.656 | 0.661 |
| 3 | 0.506 | 0.543 | 0.657 | 0.659 |
| 4 | 0.486 | 0.538 | 0.657 | 0.669 |
| 5 | 0.495 | 0.529 | 0.661 | 0.654 |
| 6 | 0.485 | 0.545 | 0.666 | 0.656 |

## Interpretation

- A flat slope near 0 with a high mean indicates the condition retains project context across sessions.
- A steep negative slope under `baseline` with a shallower slope under `continuity` is the ID-RAG-equivalent drift reduction signal.
- `continuity-in-loop` should dominate when sessions are long or the quiz mixes direct-recall with supersedes-aware questions.
