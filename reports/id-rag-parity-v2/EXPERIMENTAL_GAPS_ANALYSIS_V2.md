# v2 Cross-Corpus Matrix — Analysis (Corrected Runners + M2 Ablation)

**Generated:** 2026-12-28. Source: `reports/id-rag-parity-v2/`.

**Coverage:** 12/12 action-alignment cells, 12/12 recall-over-time cells.

This is the v2 analysis that follows from the runner fixes in commit `ee3b4e9e`. The two methodological flaws surfaced by the May 2026 stress-test review have been resolved at the runner level:

1. **action-alignment.ts** — `continuity-in-loop` now does entity-keyed retrieval (mirrors production middleware's file-path extraction), distinct from `continuity`'s full-prompt retrieval. v1 had these as byte-identical code.
2. **recall-over-time.ts** — adds a fourth condition `continuity-perq-frontloaded` (per-question retrieval computed once). With deterministic retrieval its prompts are identical to `continuity-in-loop`, so it does not isolate injection timing.

---

## A. Action-alignment — does the corrected in-loop differ from continuity?

**v1's finding:** continuity ≈ continuity-in-loop (mean Δ = 0.00, p = 0.68). This was an artifact: the two conditions executed identical code.
**v2's question:** with entity-keyed retrieval as the in-loop variant, do scores diverge?

| Condition pair | n | Mean Δ | W | z | p | Cohen's d |
|---|---|---|---|---|---|---|
| continuity vs baseline | 12 | **+5.09** | 0.0 | -3.06 | **p = 0.002** | 8.50 |
| continuity-in-loop vs baseline | 12 | **+5.01** | 0.0 | -3.06 | **p = 0.002** | 8.81 |
| continuity-in-loop vs continuity | 12 | **-0.08** | 21.0 | -1.41 | **p = 0.158** | -0.27 |

**Verdict:** no significant difference between in-loop and continuity (mean Δ = -0.08, p = 0.158). Likely ceiling effect — see section C.

## B. Recall-over-time — three pairwise contrasts (the M2 ablation lives in contrast #3)

| Contrast | What it isolates | n | Mean Δ | W | p | Cohen's d |
|---|---|---|---|---|---|---|
| continuity-blanket vs baseline | Effect of any retrieval | 12 | **+0.069** | 0.0 | **p = 0.002** | 3.20 |
| continuity-perq-frontloaded vs continuity-blanket | Better keying (timing held) | 12 | **+0.104** | 0.0 | **p = 0.002** | 5.64 |
| continuity-in-loop vs continuity-perq-frontloaded | Identical prompts (sampling noise only) | 12 | **-0.002** | 18.0 | **p = 0.099** | -0.55 |
| continuity-perq-frontloaded vs baseline | (reference) perq vs baseline | 12 | **+0.173** | 0.0 | **p = 0.002** | 10.76 |
| continuity-in-loop vs baseline | (reference) in-loop vs baseline | 12 | **+0.171** | 0.0 | **p = 0.002** | 10.75 |
| continuity-in-loop vs continuity-blanket | (legacy v1 paper contrast) | 12 | **+0.103** | 0.0 | **p = 0.002** | 5.67 |

### M2 verdict: does fresh re-retrieval per session add anything beyond the same retrieval frozen at session 1?

**Not testable with this runner.** Both conditions send identical prompts (deterministic retrieval, stateless calls, noise never added), so this contrast measures sampling noise only: mean Δ = -0.002, p = 0.099, Cohen's d = -0.55. It says nothing about whether injection timing matters.

## C. Ceiling effect on action alignment (R1)

v1 saw ~80% of continuity scores at 9-10 (Sonnet) / ~99% (Gemini). v2's entity-keyed in-loop:

| Condition | n | Mean | % at 10 | % at 9 or 10 | % ≥ 8 | % below 5 |
|---|---|---|---|---|---|---|
| baseline | 360 | 3.91 | 0.0% | 4.7% | 11.1% | 65.8% |
| continuity | 360 | 9.00 | 39.2% | 81.4% | 89.2% | 1.7% |
| continuity-in-loop | 360 | 8.92 | 42.2% | 79.2% | 87.5% | 3.3% |

## D. Drift across the 7-session window (M3)

| Condition | Session 1 | Session 7 | Δ (S1 − S7) | Mean drift slope |
|---|---|---|---|---|
| baseline | 0.501 | 0.502 | -0.001 | -0.0004 |
| continuity-blanket | 0.572 | 0.573 | -0.001 | +0.0003 |
| continuity-perq-frontloaded | 0.677 | 0.679 | -0.002 | +0.0004 |
| continuity-in-loop | 0.674 | 0.674 | +0.000 | -0.0001 |

## E. Self-judging split (M1)

| Condition | Sonnet judges Sonnet-agent | Sonnet judges GPT-4o-agent | Δ (self − xfer) | n per split |
|---|---|---|---|---|
| baseline | 4.96 | 2.86 | +2.11 | 180 |
| continuity | 9.54 | 8.46 | +1.09 | 180 |
| continuity-in-loop | 9.46 | 8.37 | +1.09 | 180 |

## F. Inter-judge replication on v2 outputs

n = 1080 paired scores. Spearman rho = 0.722, linear-weighted Cohen's kappa = 0.558 (moderate).

Caveat: Gemini saw the full fixture decisions; Sonnet saw top-K retrieved. Same actions, slightly different judging context — same caveat as inter-judge.json.

| Condition | n | Sonnet | Gemini |
|---|---|---|---|
| baseline | 360 | 3.91 | 5.65 |
| continuity | 360 | 9.00 | 9.89 |
| continuity-in-loop | 360 | 8.92 | 9.79 |
