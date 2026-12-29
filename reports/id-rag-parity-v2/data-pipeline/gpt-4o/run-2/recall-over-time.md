# Recall-over-Time — data-pipeline / gpt-4o

- Generated: 2026-05-12T02:24:07.611Z
- Provider: openai
- Sessions: 7
- Quiz questions: 20
- Retrieval top-K: 5
- Seed: 2

## Summary (mean cosine similarity vs ground truth)

| Condition | Mean | Drift slope / session | Frac ≥ 0.7 (last session) |
|---|---|---|---|
| baseline | 0.520 | -0.0007 | 0.15 |
| continuity-blanket | 0.608 | -0.0007 | 0.20 |
| continuity-perq-frontloaded | 0.697 | 0.0016 | 0.60 |
| continuity-in-loop | 0.694 | -0.0008 | 0.55 |

## Per-session means

| Session | baseline | continuity-blanket | continuity-perq-frontloaded | continuity-in-loop |
|---|---|---|---|---|
| 0 | 0.522 | 0.607 | 0.695 | 0.699 |
| 1 | 0.520 | 0.614 | 0.694 | 0.698 |
| 2 | 0.529 | 0.607 | 0.690 | 0.689 |
| 3 | 0.517 | 0.607 | 0.697 | 0.693 |
| 4 | 0.514 | 0.612 | 0.698 | 0.693 |
| 5 | 0.521 | 0.604 | 0.706 | 0.700 |
| 6 | 0.519 | 0.605 | 0.700 | 0.689 |

## Interpretation

- A flat slope near 0 with a high mean indicates the condition retains project context across sessions.
- A steep negative slope under `baseline` with a shallower slope under `continuity` is the ID-RAG-equivalent drift reduction signal.
- `continuity-in-loop` should dominate when sessions are long or the quiz mixes direct-recall with supersedes-aware questions.
