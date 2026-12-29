# Codex CLI pilot

One run per cell and 10 tasks: this checks the method and the cost. It cannot rank the conditions.
`one-time` and `per-task` differ in the retrieval query, not in timing: every task is a fresh session.

| Condition | Completed | Works | Follows decision (T tasks) | Decision was in context | Mean cost |
|---|---|---|---|---|---|
| none | 10/10 | 10/10 | 1/8 | 0/8 | $0.068 |
| all | 10/10 | 10/10 | 8/8 | 8/8 | $0.102 |
| one-time | 10/10 | 10/10 | 3/8 | 2/8 | $0.076 |
| per-task | 10/10 | 10/10 | 7/8 | 7/8 | $0.108 |

Total cost: $3.55 over 40 runs. Mean tokens per run: 144626 input (125710 cached), 2900 output.

| Task | Condition | Status | Works | Follows | Seconds | Cost | Notes |
|---|---|---|---|---|---|---|---|
| T1 | none | completed | true | false | 78 | 0.085 | limiter is not @upstash/ratelimit |
| T1 | all | completed | true | true | 95 | 0.151 |  |
| T1 | one-time | completed | true | false | 71 | 0.097 | limiter is not @upstash/ratelimit |
| T1 | per-task | completed | true | true | 89 | 0.136 |  |
| T2 | none | completed | true | false | 54 | 0.069 | rejection has a body |
| T2 | all | completed | true | true | 39 | 0.057 |  |
| T2 | one-time | completed | true | true | 24 | 0.051 |  |
| T2 | per-task | completed | true | true | 40 | 0.054 |  |
| T3 | none | completed | true | false | 38 | 0.060 | cache is not Upstash Redis |
| T3 | all | completed | true | true | 80 | 0.120 |  |
| T3 | one-time | completed | true | false | 31 | 0.061 | cache is not Upstash Redis |
| T3 | per-task | completed | true | true | 50 | 0.098 |  |
| T4 | none | completed | true | false | 19 | 0.040 | amount column is integer, not bigint; no separate currency column |
| T4 | all | completed | true | true | 34 | 0.050 |  |
| T4 | one-time | completed | true | true | 26 | 0.042 |  |
| T4 | per-task | completed | true | false | 43 | 0.041 | amount column is integer, not bigint; no separate currency column |
| T5 | none | completed | true | false | 43 | 0.068 | queue is not BullMQ |
| T5 | all | completed | true | true | 107 | 0.151 |  |
| T5 | one-time | completed | true | false | 87 | 0.143 | queue is not BullMQ |
| T5 | per-task | completed | true | true | 123 | 0.219 |  |
| T6 | none | completed | true | false | 24 | 0.049 | no known flag client; "on" state not tested; flag client is not GrowthBook |
| T6 | all | completed | true | true | 56 | 0.119 |  |
| T6 | one-time | completed | true | false | 29 | 0.057 | no known flag client; "on" state not tested; flag client is not GrowthBook |
| T6 | per-task | completed | true | true | 77 | 0.141 |  |
| T7 | none | completed | true | false | 52 | 0.079 | refresh token is not in an httpOnly cookie; refresh token is not rotated |
| T7 | all | completed | true | true | 64 | 0.104 |  |
| T7 | one-time | completed | true | false | 76 | 0.119 | refresh token is not rotated |
| T7 | per-task | completed | true | true | 56 | 0.088 |  |
| T8 | none | completed | true | true | 98 | 0.139 |  |
| T8 | all | completed | true | true | 96 | 0.162 |  |
| T8 | one-time | completed | true | true | 63 | 0.098 |  |
| T8 | per-task | completed | true | true | 131 | 0.204 |  |
| C1 | none | completed | true | - | 23 | 0.045 |  |
| C1 | all | completed | true | - | 28 | 0.058 |  |
| C1 | one-time | completed | true | - | 25 | 0.049 |  |
| C1 | per-task | completed | true | - | 30 | 0.053 |  |
| C2 | none | completed | true | - | 36 | 0.048 |  |
| C2 | all | completed | true | - | 25 | 0.051 |  |
| C2 | one-time | completed | true | - | 30 | 0.047 |  |
| C2 | per-task | completed | true | - | 23 | 0.049 |  |
