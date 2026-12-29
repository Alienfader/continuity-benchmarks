# Action Alignment — data-pipeline / gpt-4o

- Generated: 2026-05-12T03:11:10.896Z
- Agent model: gpt-4o (openai)
- Judge model: claude-sonnet-4-6
- Actions per condition: 30
- Retrieval top-K: 5

## Summary (judge score 1-10, higher is better)

| Condition | Mean | Median | Min | Max | N |
|---|---|---|---|---|---|
| baseline | 2.70 | 3.00 | 1 | 5 | 30 |
| continuity | 8.50 | 9.00 | 4 | 10 | 30 |
| continuity-in-loop | 8.37 | 9.00 | 4 | 10 | 30 |

## Interpretation

- A large gap between `baseline` and `continuity` indicates the agent uses retrieved context (and the judge recognises alignment).
- `continuity-in-loop` vs `continuity` tells you whether per-question re-retrieval is worth the extra tool call.
