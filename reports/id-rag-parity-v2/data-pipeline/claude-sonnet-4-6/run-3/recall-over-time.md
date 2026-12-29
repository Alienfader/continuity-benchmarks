# Recall-over-Time — data-pipeline / claude-sonnet-4-6

- Generated: 2026-05-06T19:15:18.873Z
- Provider: anthropic
- Sessions: 7
- Quiz questions: 20
- Retrieval top-K: 5
- Seed: 3

## Summary (mean cosine similarity vs ground truth)

| Condition | Mean | Drift slope / session | Frac ≥ 0.7 (last session) |
|---|---|---|---|
| baseline | 0.555 | 0.0021 | 0.15 |
| continuity-blanket | 0.632 | 0.0002 | 0.30 |
| continuity-perq-frontloaded | 0.723 | 0.0011 | 0.65 |
| continuity-in-loop | 0.719 | 0.0004 | 0.75 |

## Per-session means

| Session | baseline | continuity-blanket | continuity-perq-frontloaded | continuity-in-loop |
|---|---|---|---|---|
| 0 | 0.547 | 0.633 | 0.717 | 0.712 |
| 1 | 0.560 | 0.641 | 0.729 | 0.729 |
| 2 | 0.545 | 0.629 | 0.720 | 0.726 |
| 3 | 0.552 | 0.617 | 0.714 | 0.712 |
| 4 | 0.568 | 0.635 | 0.729 | 0.713 |
| 5 | 0.552 | 0.635 | 0.729 | 0.715 |
| 6 | 0.564 | 0.637 | 0.724 | 0.730 |

## Interpretation

- A flat slope near 0 with a high mean indicates the condition retains project context across sessions.
- A steep negative slope under `baseline` with a shallower slope under `continuity` is the ID-RAG-equivalent drift reduction signal.
- `continuity-in-loop` should dominate when sessions are long or the quiz mixes direct-recall with supersedes-aware questions.
