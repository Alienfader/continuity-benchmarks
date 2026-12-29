# Recall-over-Time — data-pipeline / gpt-4o

- Generated: 2026-05-12T02:59:49.393Z
- Provider: openai
- Sessions: 7
- Quiz questions: 20
- Retrieval top-K: 5
- Seed: 3

## Summary (mean cosine similarity vs ground truth)

| Condition | Mean | Drift slope / session | Frac ≥ 0.7 (last session) |
|---|---|---|---|
| baseline | 0.519 | 0.0007 | 0.10 |
| continuity-blanket | 0.610 | -0.0004 | 0.25 |
| continuity-perq-frontloaded | 0.691 | 0.0009 | 0.50 |
| continuity-in-loop | 0.691 | -0.0009 | 0.45 |

## Per-session means

| Session | baseline | continuity-blanket | continuity-perq-frontloaded | continuity-in-loop |
|---|---|---|---|---|
| 0 | 0.512 | 0.618 | 0.693 | 0.693 |
| 1 | 0.514 | 0.611 | 0.688 | 0.693 |
| 2 | 0.524 | 0.601 | 0.689 | 0.693 |
| 3 | 0.526 | 0.610 | 0.682 | 0.695 |
| 4 | 0.519 | 0.610 | 0.694 | 0.689 |
| 5 | 0.516 | 0.608 | 0.699 | 0.684 |
| 6 | 0.520 | 0.613 | 0.693 | 0.692 |

## Interpretation

- A flat slope near 0 with a high mean indicates the condition retains project context across sessions.
- A steep negative slope under `baseline` with a shallower slope under `continuity` is the ID-RAG-equivalent drift reduction signal.
- `continuity-in-loop` should dominate when sessions are long or the quiz mixes direct-recall with supersedes-aware questions.
