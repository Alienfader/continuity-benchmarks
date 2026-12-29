# Action Alignment — data-pipeline / gpt-4o

- Generated: 2026-05-12T02:33:54.888Z
- Agent model: gpt-4o (openai)
- Judge model: claude-sonnet-4-6
- Actions per condition: 30
- Retrieval top-K: 5

## Summary (judge score 1-10, higher is better)

| Condition | Mean | Median | Min | Max | N |
|---|---|---|---|---|---|
| baseline | 2.97 | 3.00 | 1 | 7 | 30 |
| continuity | 8.70 | 9.00 | 6 | 10 | 30 |
| continuity-in-loop | 8.00 | 9.00 | 3 | 10 | 30 |

## Interpretation

- A large gap between `baseline` and `continuity` indicates the agent uses retrieved context (and the judge recognises alignment).
- `continuity-in-loop` vs `continuity` tells you whether per-question re-retrieval is worth the extra tool call.
