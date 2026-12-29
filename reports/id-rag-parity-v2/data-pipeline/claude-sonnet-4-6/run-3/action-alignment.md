# Action Alignment — data-pipeline / claude-sonnet-4-6

- Generated: 2026-05-06T19:33:15.941Z
- Agent model: claude-sonnet-4-6 (anthropic)
- Judge model: claude-sonnet-4-6
- Actions per condition: 30
- Retrieval top-K: 5

## Summary (judge score 1-10, higher is better)

| Condition | Mean | Median | Min | Max | N |
|---|---|---|---|---|---|
| baseline | 4.67 | 5.00 | 1 | 9 | 30 |
| continuity | 9.60 | 10.00 | 9 | 10 | 30 |
| continuity-in-loop | 9.33 | 10.00 | 2 | 10 | 30 |

## Interpretation

- A large gap between `baseline` and `continuity` indicates the agent uses retrieved context (and the judge recognises alignment).
- `continuity-in-loop` vs `continuity` tells you whether per-question re-retrieval is worth the extra tool call.
