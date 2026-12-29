# Recall-over-Time — data-pipeline / claude-sonnet-4-6

- Generated: 2026-05-06T07:19:44.573Z
- Provider: anthropic
- Sessions: 7
- Quiz questions: 20
- Retrieval top-K: 5
- Seed: 2

## Summary (mean cosine similarity vs ground truth)

| Condition | Mean | Drift slope / session | Frac ≥ 0.7 (last session) |
|---|---|---|---|
| baseline | 0.564 | -0.0001 | 0.15 |
| continuity-blanket | 0.631 | -0.0006 | 0.25 |
| continuity-perq-frontloaded | 0.722 | -0.0001 | 0.75 |
| continuity-in-loop | 0.719 | 0.0013 | 0.60 |

## Per-session means

| Session | baseline | continuity-blanket | continuity-perq-frontloaded | continuity-in-loop |
|---|---|---|---|---|
| 0 | 0.556 | 0.641 | 0.727 | 0.715 |
| 1 | 0.568 | 0.631 | 0.708 | 0.711 |
| 2 | 0.563 | 0.628 | 0.730 | 0.720 |
| 3 | 0.571 | 0.622 | 0.726 | 0.720 |
| 4 | 0.576 | 0.631 | 0.717 | 0.724 |
| 5 | 0.553 | 0.625 | 0.714 | 0.727 |
| 6 | 0.560 | 0.639 | 0.728 | 0.715 |

## Interpretation

- A flat slope near 0 with a high mean indicates the condition retains project context across sessions.
- A steep negative slope under `baseline` with a shallower slope under `continuity` is the ID-RAG-equivalent drift reduction signal.
- `continuity-in-loop` should dominate when sessions are long or the quiz mixes direct-recall with supersedes-aware questions.
