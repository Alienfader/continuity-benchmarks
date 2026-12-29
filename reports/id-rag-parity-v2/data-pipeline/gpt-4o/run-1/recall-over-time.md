# Recall-over-Time — data-pipeline / gpt-4o

- Generated: 2026-05-12T01:49:39.712Z
- Provider: openai
- Sessions: 7
- Quiz questions: 20
- Retrieval top-K: 5
- Seed: 1

## Summary (mean cosine similarity vs ground truth)

| Condition | Mean | Drift slope / session | Frac ≥ 0.7 (last session) |
|---|---|---|---|
| baseline | 0.517 | -0.0031 | 0.05 |
| continuity-blanket | 0.612 | -0.0008 | 0.30 |
| continuity-perq-frontloaded | 0.693 | -0.0006 | 0.45 |
| continuity-in-loop | 0.694 | 0.0004 | 0.55 |

## Per-session means

| Session | baseline | continuity-blanket | continuity-perq-frontloaded | continuity-in-loop |
|---|---|---|---|---|
| 0 | 0.529 | 0.612 | 0.693 | 0.693 |
| 1 | 0.523 | 0.614 | 0.693 | 0.690 |
| 2 | 0.520 | 0.619 | 0.695 | 0.697 |
| 3 | 0.513 | 0.614 | 0.694 | 0.692 |
| 4 | 0.513 | 0.607 | 0.692 | 0.700 |
| 5 | 0.513 | 0.610 | 0.697 | 0.695 |
| 6 | 0.509 | 0.611 | 0.685 | 0.692 |

## Interpretation

- A flat slope near 0 with a high mean indicates the condition retains project context across sessions.
- A steep negative slope under `baseline` with a shallower slope under `continuity` is the ID-RAG-equivalent drift reduction signal.
- `continuity-in-loop` should dominate when sessions are long or the quiz mixes direct-recall with supersedes-aware questions.
