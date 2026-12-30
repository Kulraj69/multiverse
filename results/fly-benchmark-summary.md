# Cloud deployment evidence — 31 December 2026 IST

[Successful GitHub Actions run](https://github.com/Kulraj69/multiverse/actions/runs/52837915202) · [Machine-readable summary](fly-benchmark-summary.json) · [Live lab](https://multiverse-lab-car5d.sprites.app/)

The deploy workflow confirmed the same release `834bdbeea5b6` on the controller and both forked workers, with real checkpoint ancestry `darwin-founding-v2`. The public endpoint returned a successful NASA-anchored 16-candidate experiment: **32.45×** held-out kernel speedup vs the full-sort reference (within-run bootstrap interval 32.15–32.90×). This is not a speedup over production vector databases.

## Controlled comparison
| Workload / seed | Execution | Evolution | Matched control | Evolution wall time | Control wall time |
|---|---|---:|---:|---:|---:|
| Clustered / 131 | Two Sprite forks | 19.98× | 16.97× | 1.143 s | 1.197 s |
| Clustered / 131 | Four threads | 19.66× | 19.33× | 0.859 s | 0.872 s |
| Uniform / 271 | Two Sprite forks | 6.25× | 5.39× | 1.210 s | 1.249 s |
| Uniform / 271 | Four threads | 5.79× | 5.41× | 0.883 s | 1.066 s |

Each run had 12 proposals and independently held-out timing pairs. The workflow saved complete reports in its `fly-benchmark` artifact. All four fork-mode reports contained both distinct worker identities. The new episodic memory policy then used **2 recalled candidate genomes** from prior, disjoint seeds on seed 919 and obtained a 20.58× held-out speedup using the local backend.

The sample size is deliberately small. The observed kernel speedups are relative to a simple full-sort baseline, not evidence that the search algorithm universally improves retrieval. The VM runs took longer end to end than local threads in this microbenchmark: RPC and scheduling overhead outweigh isolation benefits for tiny workloads. The architectural benefit is independent checkpoint-derived execution contexts, not guaranteed acceleration. The earlier 24 paired M4 trials found no clear winner between search policies. No LLM or Pinecone connection is active, per the decision to avoid new accounts and paid credits.
