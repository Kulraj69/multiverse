# Multiverse · Agent Darwin

**Should your offline review app replace its nearest-neighbor search?**

Multiverse races small JavaScript programs, checks that they return the same eight matches in order and recommends whether to keep an optimized shortlist. Try 1,797 real handwritten digits or tune a private numeric CSV in a browser worker.

[Use case, data provenance and controlled study](USE_CASE.md) · [Raw digit trials](results/pruned.json)

On an Apple M4, evolution measured 11.99× against full sorting and 1.006× against a pruned shortlist across six seeds. The stronger comparison led to five recommendations to keep the shortlist. These are kernel timings. User time savings remain unmeasured.

[Run on Fly Sprites](https://multiverse-lab-car5d.sprites.app/) · [Browser-only lab](https://kulraj69.github.io/multiverse/) · [Research notes](RESEARCH.md) · [Raw paired results](results/matched.csv)

Four search agents generate JavaScript programs, compare their nearest-neighbor results with an independent reference and time the survivors. Select any node to inspect its lineage, source and raw timing pairs. Inspect every program; download the held-out validated candidate or the separately recommended kernel as an ES module. Export the whole experiment, including rejected candidates, as JSON. The lab remembers the last 15 runs on this device.

## A one-minute experiment

1. On Fly, choose **UCI · handwritten digits**, **Evolution**, three generations and seed **131**. Click **Run experiment**. The initial M4 sample is a saved run until you do this.
2. Select the rejected Orion founder. Skipping dimensions looks cheap but can change which vectors are nearest. Inspect the oracle failures.
3. Open the finalist. The graph shows its search score. The headline shows its fresh evaluation on twelve unseen queries. Compare the eight neighbors and check the recommendation against the pruned shortlist.
4. Keep the seed and workload. Change the policy to **Matched control** and run again. Compare the holdouts. The **Study** panel shows what happened across 24 pairs on an Apple M4.

The Fly controller can dispatch four logical agents to two checkpoint-derived, privately networked Sprite VMs, with four Node worker threads as the fallback. The standalone site runs module Web Workers. Each agent uses an explicit search policy over a bounded program grammar. The branches are **program ancestry**, not one VM per candidate. Host scheduling determines how much execution overlaps.

## Evidence

**Verified Fly release:** the latest code deployment (31 December, [Actions run](https://github.com/Kulraj69/multiverse/actions/runs/52983577433)) completed eight cloud runs, four on both private checkpoint forks. A 1 January live three-generation digit trial passed 383/383 checks and recommended keeping the pruned shortlist (1.04×, interval 1.03–1.04×). An earlier memory-guided run recalled two genomes; a later one recalled none. [Cloud benchmark results and evidence](results/fly-benchmark-summary.md).

| M4 workload | Median evolution speedup vs full sort | Matched random speedup | Evolution wins |
| --- | ---: | ---: | ---: |
| Clustered | 21.87× | 22.04× | 7/12 |
| Uniform | 6.71× | 6.64× | 5/12 |

Both strategies found much faster kernels than a full sort. The paired experiment found **no clear winner between search policies**. This is a small V8 microbenchmark. Results vary with machine load, input distribution and runtime. Read [what the comparison measures](RESEARCH.md) before quoting it.

## Reliability update (1 January 2027)

[Current release verification and live browser checks](results/reliability-2027-01-01.md).

The digit audit now separately checks the pruned baseline against all 365 held-out queries and 18 edge probes. The recommendation download is enabled only with explicit baseline evidence. Rejected and unvalidated search candidates are inspectable, but cannot be downloaded as validated modules. Matched history comparisons require the same report schema, release, compute mode, seed, workload, generation count and dataset anchors. Saved M4 samples and executed runs have separate infrastructure labels. Worker and network timeouts recover the interface instead of leaving it locked. Browser workers have a startup handshake and fall back to an explicitly labeled sequential execution mode; this runs four logical policies in one slot, discards partial timings and never claims VM or worker parallelism. Small local CSV files can also fall back sequentially (200 KB and 40,000 gallery values). Larger files require working browser workers. The deploy benchmark retries transient HTTP 429 responses.

## Architecture

| File | Role |
| --- | --- |
| [Engine](docs/engine.mjs) | Seeded workload generation, compiler, mutations, crossover, reference tests and paired timing |
| [Workers](docs/worker.mjs) and [pool](pool.mjs) | Four independent execution contexts, generation barriers and timeouts |
| [Server](server.mjs) | Bounded experiment endpoint, NDJSON event stream and NASA feature cache |
| [UI](docs/lab.mjs) | Lineage, leaderboard, field guide, comparisons and exports |
| [Deployment](ops/deploy.mjs) | Versioned tarball, Sprite registration and end-to-end smoke test |

The Fly Custom API connector queries [NASA NeoWs](https://api.nasa.gov/) through the Sprites gateway. Eight numerical features from up to 20 objects become normalized centers for **synthetic** benchmark points. The app caches the centers for six hours, reports data availability and disables the workload if no usable data exists. Browser-only mode runs real UCI handwritten digits and the two synthetic distributions. The NASA workload requires Fly and may report cached profiles. [Historical gateway smoke test](https://github.com/Kulraj69/multiverse/actions/runs/52595990641) logged `source: gateway` with 20 profiles. No claim of astronomical prediction is intended.

## Run locally

Node 22 or later, no npm installation required.

```sh
node --test
node server.mjs
# Open http://localhost:8080
```

The public runner accepts only enumerated workloads and policies, 3, 4 or 6 generations, and seeds 1–999999. It accepts no pasted code. It allows one server experiment at a time and at most 40 starts per rolling hour per process. Browser mode is independent. The server limits reset on process restart.

## Reproduce the experiments

```sh
node study.mjs       # Original 20 runs, overwrites results/study.json and docs/example.json
node control.mjs     # 24 new paired trials, overwrites results/matched.csv
python3 results/analyze.py   # Regenerate docs/pairs.json from matched.csv
```

Run on an idle machine. Seeds reproduce input data and proposal randomness. Measured timings influence selection, so a second run can follow a different lineage. The snapshot in [summary.csv](results/summary.csv) describes the original study.

## Deploy

For a separate installation, use a new Sprites 2 Sprite. Configure a Custom API connector for `https://api.nasa.gov/neo/rest/v1` with query parameter `api_key` and a NASA key. Scope it to the intended Sprite. Set `NEO_GATEWAY` to the gateway base URL shown inside that Sprite's dashboard. The checked-in deployment defaults identify this lab and are specific to it.

The manual **Deploy Multiverse** workflow uses a scoped, expiring `SPRITES_TOKEN` Actions secret. It checks the branch, runs the tests, installs the service, checks the deployed revision, and runs a real benchmark. New Sprites start private. The organization owner separately controls [HTTP visibility](https://docs.fly.io/sprites/concepts/services). Keep deployment credentials out of browser assets and the running service. See [the Fly quickstart](https://docs.fly.io/sprites/quickstart) and [connector guide](https://docs.fly.io/sprites/sprites-2/connectors).


## Multiverse v2: checkpointed research fabric

One seed, two isolated Fly Sprite forks, four logical researchers. The deploy script creates a named filesystem checkpoint and forks two siblings with the real Sprites API. An inherited marker proves that the child disk came from the founding checkpoint. The coordinator invokes the same bounded benchmark on two private HTTP compute services; each VM serializes its own queue. The public runner exposes no arbitrary commands or control-plane token. A root-only service grant is required before distributed mode appears.

The LLM policy chooses a constrained four-integer genome after observing measured results and retrieving episodic memory. A strict parser rejects out-of-space proposals; missing or invalid model output is labeled heuristic fallback. The model cannot write executable code. The exact oracle and fresh holdout remain the scoring authority. Optional Pinecone integrated-embedding memory reads and writes the `multiverse` namespace (index field mapping `text`); disk memory is the explicit fallback. Configure Fly connectors scoped to the coordinator: OpenRouter's OpenAI-compatible API and Pinecone's index data endpoint (integrated embedding), then deploy. Actual connectivity, proposal source and memory backend are shown in the UI and JSON rather than claimed by default.

### Judge's experiment
1. Choose **2 checkpoint forks · Fly** if available; run Evolution on clustered or NASA vectors.
2. Observe fork identity, lineage, oracle rejections and held-out paired timing.
3. Repeat the seed using Matched control, then LLM agents if configured. Export all runs. Same proposal budget, same candidate grammar; model latency is not included in kernel speedup.
4. Compare across seeds, not a single winning run. The published M4 ablation is a control, not evidence that VMs or LLMs outperform local search.

Deployment creates no more than two additional Sprites; the worker endpoint accepts only bounded benchmark jobs. Use the scoped deployment credential; private networking uses exact controller-to-worker grants configured through the dashboard. No org-admin credential is required in the workflow. See [Fly checkpoint fork API](https://docs.fly.io/sprites/api/2026-12-01/checkpoints/fork-a-sprite-from-a-checkpoint) and [private networking](https://docs.fly.io/sprites/sprites-2/internal-network). Model gateway and Pinecone are optional and must be verified separately. The default deployment uses persistent local memory and no external model. Memory-guided policy selects unseen exact genomes from other seeds after the shared founders; it is not an LLM. [Submission and demo script](SUBMISSION.md).
