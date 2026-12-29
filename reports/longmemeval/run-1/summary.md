# LongMemEval-S subsample — summary

## Overall accuracy by condition

| Condition | N | Accuracy | Judge parse-ok |
|---|---|---|---|
| baseline | 50 | 4.0% | 100.0% |
| continuity-blanket | 50 | 48.0% | 92.0% |
| continuity-in-loop | 50 | 30.0% | 98.0% |

## Δ vs baseline

- continuity-blanket_minus_baseline: +44.0 percentage points
- continuity-in-loop_minus_baseline: +26.0 percentage points

## Per-condition × per-question-type accuracy

| Question type | baseline | continuity-blanket | continuity-in-loop |
|---|---|---|---|
| knowledge-update | 0.0% (n=8) | 37.5% (n=8) | 0.0% (n=8) |
| multi-session | 22.2% (n=9) | 22.2% (n=9) | 22.2% (n=9) |
| single-session-assistant | 0.0% (n=8) | 87.5% (n=8) | 87.5% (n=8) |
| single-session-preference | 0.0% (n=8) | 50.0% (n=8) | 37.5% (n=8) |
| single-session-user | 0.0% (n=8) | 75.0% (n=8) | 0.0% (n=8) |
| temporal-reasoning | 0.0% (n=9) | 22.2% (n=9) | 33.3% (n=9) |