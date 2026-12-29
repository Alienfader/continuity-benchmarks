# continuity-benchmarks

Reproducible benchmarks for **structured-knowledge retrieval in long-horizon AI coding agents**.

The repo asks a single question:

> Does retrieval keyed on what the agent is *about to do* improve the correctness of its actions, more than retrieval keyed on the user's prompt?

**So far, no.** Searching with only the entities in a request, our stand-in for what the agent is about to do, scored about the same as searching with the full prompt on action alignment (-0.08 points out of 10, p = 0.16), and worse on a 50-question LongMemEval-S sample (32% against 66%). Both beat no retrieval. Neither test searched from a real tool call, so that version of the question is still open.

Three runners measure this against fictional codebases with hand-authored architectural decisions, plus the public LongMemEval dataset for an external cross-check. Everything is bring-your-own-API-keys and reproducible from `npm` / `python` scripts.

---

## Quickstart

```bash
# 1. Clone + install
git clone https://github.com/Alienfader/continuity-benchmarks.git
cd continuity-benchmarks
npm install

# 2. Set API keys (pick whichever benchmarks you want to run)
cp .env.example .env
# edit .env:
#   ANTHROPIC_API_KEY=sk-ant-...   # required for Sonnet judge / agent
#   OPENAI_API_KEY=sk-proj-...     # required for GPT-4o / GPT-6 agents, GPT-4o judge
#   GOOGLE_API_KEY=AIzaSy-...      # required for Gemini Flash / inter-judge

# 3. Run a smoke test (no API calls, uses mock client)
npm run test:smoke

# 4. Run the smallest real benchmark (~$0.10, ~13 min, Gemini Flash)
#    See LongMemEval section below for setup.
```

---

## Benchmarks

| Runner | Question it answers | Output | Cost |
|---|---|---|---|
| `runners/action-alignment.ts` | Does the agent obey architectural constraints when proposing an action? | LLM-judge 1–10 across 30 prompts × 3 conditions per cell | ~$1 / cell |
| `runners/recall-over-time.ts` | Does retrieved context improve answers about project decisions? (7 repeated trials) | Cosine similarity vs ground truth × 4 conditions per cell | ~$1 / cell |
| `runners/longmemeval.ts` | Does it work on the public LongMemEval-S benchmark? | Per-question accuracy (Gemini autoeval, optional GPT-4o re-judge) | ~$0.10 / 50 questions |

### ID-RAG matrix (fixtures + recall + alignment)

```bash
# Single-cell smoke test (mock model, no API calls)
npm run test:smoke-v2

# Full v2 cross-corpus matrix: 2 fixtures × 2 models × 3 runs × 2 runners = 24 cells
# Wall: ~14h. Cost: ~$25-30. Set ANTHROPIC_API_KEY + OPENAI_API_KEY.
npm run bench:matrix-v2

# After the matrix completes, run the analysis script
npm run analyze:v2

# Optional: inter-judge replication with Gemini-2.5-flash (~2h, ~$2)
npm run rejudge:cross-corpus-v2
```

The matrix runners have **overwrite guards** — re-running against a populated `reports/id-rag-parity-v2/` is a no-op by default. The May 2026 outputs are checked in there, so set `FORCE=1` to run the matrix yourself. That overwrites them locally.

### LongMemEval-S subsample (Gemini Flash, free-tier-friendly)

```bash
# 1. Download the raw dataset (280 MB) from HuggingFace
curl -sSLo fixtures/longmemeval/longmemeval_s_cleaned.json \
  https://huggingface.co/datasets/xiaowu0162/longmemeval-cleaned/resolve/main/longmemeval_s_cleaned.json

# 2. Generate a deterministic 50-question stratified subsample
python3 scripts/longmemeval-subsample.py

# 3. Run the benchmark (~13 min wall, free tier on Gemini Flash)
npm run bench:longmemeval -- \
  --sample fixtures/longmemeval/sample-50.json \
  --output reports/longmemeval/run-1

# 4. Optional: re-judge with GPT-4o for leaderboard-comparable numbers (~4 min, ~$1)
npm run rejudge:longmemeval -- --run-dir reports/longmemeval/run-1
```

See `fixtures/longmemeval/README.md` for the data setup details + caveats versus the official LongMemEval leaderboard.

### Current OpenAI models

The recall and alignment runners accept `gpt-6.2-sol` and `gpt-6.3-astra`:

```bash
npm run bench:alignment -- --fixture paydash-api --model gpt-6.2-sol
```

Set `OPENAI_REASONING_EFFORT` (`low`, `medium`, `high`, `xhigh`, `max`) to fix the reasoning effort. Reasoning tokens are billed as output, and visible answers are not held to the short cap used for GPT-4o, so don't compare scores across the two without checking answer length. No recall or alignment results for these models are published yet. The Codex CLI pilot below has GPT-6.2 Sol results.

### Codex CLI pilot (code changes, not plans)

Codex CLI gets 10 small tasks in a runnable copy of `paydash-api`, each in a fresh session. Eight depend on a decision the code does not show, and two are controls. Automated checks score two things separately: does the change work, and does it follow the decision?

```bash
npm run setup:codex-pilot
npm run test:codex-pilot                 # no API calls
npm run bench:codex-pilot -- --dry-run   # shows what each condition retrieves
npm run bench:codex-pilot                # paid: 40 runs, needs OPENAI_API_KEY and codex; resumes if interrupted
```

The conditions are `none`, `all`, `one-time` (one fixed project-level query) and `per-task` (the task prompt as the query). The last two differ in the query, not in timing. With one run per cell, the pilot tests the method and the cost and cannot rank the conditions.

First run (GPT-6.2 Sol, December 2026, $3.55 in total). All 40 changes worked. Of the 8 tasks with a hidden decision, the change followed it in:

| No decisions | All 19 decisions | One-time retrieval | Per-task retrieval |
|---|---|---|---|
| 1 | 8 | 3 | 7 |

Showing every decision did best here, and it is practical with only 19 of them. Per-task retrieval failed on the one task where search missed the decision.

The pilot mostly measures whether the decision reached the agent. Leaving out T8, where every condition followed the decision, agents followed it in all 15 runs that showed it and in none of the 13 that did not. Larger decision sets, and outdated or conflicting decisions, are the harder test and have not been run.

Some checks were corrected after the runs: see `reports/codex-pilot/run-1/NOTES.md`.

### Custom retrieval system (bring your own)

The `systems/` directory accepts adapters that plug into the same fixtures + scoring scripts. Drop an adapter at `systems/<name>/index.ts` exporting a `RetrievalSystem` (one `init(decisions) → Retriever` function), then:

```bash
npm run bench:custom -- --runner=recall --system=my-adapter --fixture=data-pipeline --model=gpt-4o-mini
npm run bench:compare    # produces side-by-side comparison report
```

See `systems/README.md` for the adapter contract and an example BM25 implementation.

---

## What the benchmarks have found

From the v2 cross-corpus matrix (n=12 cells, paired Wilcoxon). Read these with the limitations below:

- **Retrieval >> no retrieval.** Action alignment Cohen's d = 8.50. Recall d = 10.76.
- **Per-question targeted retrieval >> blanket retrieval.** Recall d = 5.64.
- **Entity-keyed retrieval did not beat full-prompt retrieval.** Action alignment differed by -0.08 points out of 10 (p = 0.16).
- **Cross-judge robustness.** Sonnet ↔ Gemini-2.5-flash on n=1,080 paired scores: ρ = 0.722, κ = 0.558 (moderate agreement). Direction preserved across judges.

From the LongMemEval-S subsample (n=50, GPT-4o re-judged):

- **Baseline (no context): 14% accuracy. BM25 top-5, searched with the full question: 66%.** +52 pp lift. The original judge, Gemini Flash, was stricter: 4% and 48%, a +44 pp lift.
- **BM25 top-5, searched with extracted entities only (`continuity-in-loop`): 32%** (30% with Gemini Flash). Entity extraction retrieved nothing for 20 of the 50 questions. On the other 30 it got 13 right, against 22 for full-question search.
- Inter-judge (Gemini Flash vs GPT-4o) agreement 90%, κ = 0.774.
- The baseline gets no context at all. This shows that retrieval beats nothing, not that it beats giving the model the full chat history.

### Limitations

- **Recall does not test memory over time.** The runner generates noise between sessions but never adds it to the prompt, and each question is a separate call. The 7 "sessions" are repeated trials.
- **Injection timing is untested.** Earlier versions of this README said timing does not matter. The two conditions compared send identical prompts, so that result came from the design and has been withdrawn.
- **Alignment scoring favors the retrieval conditions.** The judge scores each plan against the same decisions the agent was shown. The baseline agent never sees any.
- **Alignment scores written plans, not code changes.**
- **Effect sizes were corrected in December 2026.** Some cells were re-run after the original analysis, so the figures first published here (d = 8.94, 11.38 and 5.83) did not match the final raw data. The current ones do.

Raw outputs: `reports/id-rag-parity-v2/` and `reports/longmemeval/run-1/`. `npm run analyze:v2` recomputes the matrix statistics from them without API calls. Protocol details: `docs/methodology.md`.

---

## Repository layout

```
fixtures/                Hand-authored fictional projects + LongMemEval data
  paydash-api/             v1 baseline (Express + Postgres + Redis)
  data-pipeline/           v2 (Kafka + Snowflake + Dagster)
  mobile-app/              v2 (React Native + iOS/Android)
  ml-platform/             v2 (training infra) — fixtures only, no benchmarks yet
  infra-platform/          v2 (cloud infra) — fixtures only, no benchmarks yet
  longmemeval/             External: xiaowu0162/longmemeval-cleaned subsamples

prompts/quizzes/         20-question recall quizzes per fixture
runners/                 TypeScript + Python benchmark runners
  shared/                  BM25 retriever, LLM clients, fixture loader
scripts/                 Bash drivers + Python subsampling
systems/                 Bring-your-own retrieval adapters
reports/                 May 2026 raw outputs; new files here are gitignored
docs/methodology.md      Protocol details for each runner
docs/reproducibility.md  End-to-end re-run instructions
```

---

## Citing this work

```bibtex
@misc{continuity-benchmarks-2026,
  author = {Continuity contributors},
  title  = {Continuity Benchmarks: Execution-Intent Memory Evaluation for AI Coding Agents},
  year   = {2026},
  url    = {https://github.com/Alienfader/continuity-benchmarks}
}
```

## License

MIT. Fixtures, runners, and scripts are all freely usable for academic and commercial work.

LongMemEval fixture data is downloaded at runtime from [xiaowu0162/longmemeval-cleaned](https://huggingface.co/datasets/xiaowu0162/longmemeval-cleaned) (MIT licensed, separate from this repo).
