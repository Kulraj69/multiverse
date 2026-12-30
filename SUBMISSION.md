# Hack-mas 2026 submission — Multiverse / Agent Darwin

## One-sentence pitch
Multiverse is an evolutionary research agent that forks one Fly Sprite checkpoint into isolated research worlds, races candidate retrieval kernels against an independent correctness oracle, remembers what worked, and exports the surviving program with its measured evidence.

## What makes it different
Most agent demos measure the model's narrative. Multiverse measures its artifacts: every candidate is a constrained program, every action has a lineage, and every speed claim is evaluated on a fresh holdout. Unsafe or incorrect shortcuts are rejected rather than rewarded.

## Links
- Source: https://github.com/Kulraj69/multiverse
- Live research lab: https://multiverse-lab-car5d.sprites.app/
- Browser-only fallback: https://kulraj69.github.io/multiverse/
- Original controlled study: https://github.com/Kulraj69/multiverse/blob/main/RESEARCH.md
- Deployment evidence: https://github.com/Kulraj69/multiverse/actions

## Demo sequence (60–75 seconds)
1. **0–10 s:** open the live lab. Point to the coordinator and two checkpoint-derived compute Sprites. Explain that the worker services are private and that only the coordinator has permission to call them.
2. **10–30 s:** choose clustered workload, three generations, seed 131, Fly forks and Evolution. Run. Watch the population lineage grow as candidates return with their worker identities.
3. **30–45 s:** click an incorrect candidate, show its failed oracle checks, then inspect the finalist's generated program, raw latency pairs and independent holdout.
4. **45–60 s:** choose a new seed and Memory-guided policy; inspect an episodic recall if one is actually emitted. Export the JSON containing all results.
5. **60–75 s:** show the paired baseline study and Actions results. State the limits: bounded program grammar, microbenchmark, no proof of a universal speedup or superiority.

## Verified evidence (31 December 2026 IST)
The live release executed both real fork VMs and returned 32.45× held-out kernel speedup on the NASA-anchored workload (compared with full sorting). Eight exploratory paired cloud runs and two actual memory recalls are documented in [the evidence report](results/fly-benchmark-summary.md). The small benchmark is descriptive; forked execution was slower end-to-end than threads.

## Technical contribution
- Actual Sprite checkpoint and fork API, verified by inherited filesystem marker and per-worker identity.
- Coordinator-to-worker service grants, exact Sprite names in the default cluster.
- Four logical researchers over two independent VM queues.
- Seeded workloads, exact top-8 oracle, matched search budgets, independent held-out timing pairs and percentile bootstrap intervals.
- NASA NeoWs via a Fly Custom API connector; real orbital feature anchors with synthetic perturbations (not an astronomical prediction).
- Persistent local episodic memory; optional authenticated LLM and Pinecone integrations are **not enabled** in the no-new-accounts deployment.

## Social post draft
I built Multiverse for @flydotio Hack-mas: an evolutionary agent that explores alternative programs across actual checkpoint-derived Sprite VMs. Rather than trust a model's answer, it tests correctness, measures latency, records ancestry, and exports the surviving kernel. The lab shows what failed, too.

Code: https://github.com/Kulraj69/multiverse
Demo: https://multiverse-lab-car5d.sprites.app/

## Before submitting
- Check both worker identities on /api/status and run a live experiment.
- Use verified current benchmark numbers only; don't claim LLM or Pinecone activation.
- Record the demo from an actual live run; add the video link.
- Submit via https://fly.io/hackmas/ before 2 January 2027, 1:30 PM IST.
