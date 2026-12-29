# Recall-over-Time — data-pipeline / claude-sonnet-4-6

- Generated: 2026-05-12T04:18:02.915Z
- Provider: anthropic
- Sessions: 7
- Quiz questions: 20
- Retrieval top-K: 5
- Seed: 1

## Summary (mean cosine similarity vs ground truth)

| Condition | Mean | Drift slope / session | Frac ≥ 0.7 (last session) |
|---|---|---|---|
| baseline | 0.565 | -0.0017 | 0.15 |
| continuity-blanket | 0.628 | 0.0039 | 0.20 |
| continuity-perq-frontloaded | 0.718 | 0.0003 | 0.70 |
| continuity-in-loop | 0.719 | -0.0004 | 0.60 |

## Per-session means

| Session | baseline | continuity-blanket | continuity-perq-frontloaded | continuity-in-loop |
|---|---|---|---|---|
| 0 | 0.570 | 0.614 | 0.725 | 0.721 |
| 1 | 0.570 | 0.626 | 0.704 | 0.717 |
| 2 | 0.567 | 0.622 | 0.720 | 0.716 |
| 3 | 0.562 | 0.622 | 0.725 | 0.721 |
| 4 | 0.557 | 0.634 | 0.715 | 0.723 |
| 5 | 0.565 | 0.638 | 0.723 | 0.717 |
| 6 | 0.561 | 0.639 | 0.716 | 0.716 |

## Interpretation

- A flat slope near 0 with a high mean indicates the condition retains project context across sessions.
- A steep negative slope under `baseline` with a shallower slope under `continuity` is the ID-RAG-equivalent drift reduction signal.
- `continuity-in-loop` should dominate when sessions are long or the quiz mixes direct-recall with supersedes-aware questions.
