# Hack-mas 2026 submission — Multiverse / Agent Darwin

## One-sentence pitch
Multiverse helps developers decide whether to replace search code in an offline review app. Two checkpoint-derived Fly Sprites race candidate programs, and a correctness check protects the exact order of the eight examples a reviewer sees.

## What makes it different
Show the handwritten query, the eight real neighbors and the program that retrieved them. A tempting shortcut fails. A fast finalist still has to beat a pruned shortlist. In five of six local evolutionary trials, the evidence favored keeping that shortlist. Teams can repeat the decision on private numeric vectors inside their browser.

[Study, prior work and limitations](USE_CASE.md)

## Links
- Source: https://github.com/Kulraj69/multiverse
- Live research lab: https://multiverse-lab-car5d.sprites.app/
- Browser-only fallback: https://kulraj69.github.io/multiverse/
- Original controlled study: https://github.com/Kulraj69/multiverse/blob/main/RESEARCH.md
- Deployment evidence: https://github.com/Kulraj69/multiverse/actions

## Demo sequence (60–75 seconds)
1. **0–10 s:** open the live lab. Point to the coordinator and two checkpoint-derived compute Sprites. Explain that the worker services are private and that only the coordinator has permission to call them.
2. **10–30 s:** choose UCI handwritten digits, three generations, seed 131, Fly forks and Evolution. Run. Watch the population lineage grow as candidates return with their worker identities.
3. **30–45 s:** click an incorrect candidate, show its failed oracle checks, then click Next digit and check the ordered matches.
4. **45–60 s:** compare the full-sort headline with the pruned control. Show the decision and the local CSV option.
5. **60–75 s:** show the paired baseline study and Actions results. State the limits: bounded program grammar, microbenchmark, no proof of a universal speedup or superiority.

## Verified evidence (1 January 2027 IST)

The latest Fly deployment passed 15 tests and eight benchmark runs ([Actions](https://github.com/Kulraj69/multiverse/actions/runs/52983577433)). On 1 January, a new live UCI experiment (seed 131, three generations) completed on both private workers, passed 383/383 finalist checks, rejected the lossy Orion founder (6/24), and recommended keeping the pruned shortlist at 1.04× (interval 1.03–1.04×). This live result is one trial. The initial visual is a saved sample until a new run completes.

For the connector requirement, show the NASA workload in Fly mode, its source label and the [historical gateway run](https://github.com/Kulraj69/multiverse/actions/runs/52595990641) that returned 20 profiles with `source: gateway`. Current profiles may be cached. UCI digit mode itself uses bundled data, and no LLM or Pinecone provider is connected.
An earlier release executed both real fork VMs and returned 32.45× held-out kernel speedup on the NASA-anchored workload (compared with full sorting). Eight exploratory paired cloud runs and two actual memory recalls are documented in [the evidence report](results/fly-benchmark-summary.md). The small benchmark is descriptive; forked execution was slower end-to-end than threads.

## Technical contribution
- Actual Sprite checkpoint and fork API, verified by inherited filesystem marker and per-worker identity.
- Coordinator-to-worker service grants, exact Sprite names in the default cluster.
- Four logical researchers over two independent VM queues.
- Seeded workloads, exact top-8 oracle, matched search budgets, independent held-out timing pairs and percentile bootstrap intervals.
- NASA NeoWs via a Fly Custom API connector; real orbital feature anchors with synthetic perturbations (not an astronomical prediction).
- Persistent local episodic memory; optional authenticated LLM and Pinecone integrations are **not enabled** in the no-new-accounts deployment.

## Social post draft
Would you ship a 12× speedup? I built Multiverse for @flydotio Hack-mas to find out. Two Fly Sprite forks test search programs on real handwritten digits. In six local trials, evolution looked 12× faster than full sorting. Against a pruned shortlist it barely moved the median. Try it with your own vectors in your browser.

Code: https://github.com/Kulraj69/multiverse
Demo: https://multiverse-lab-car5d.sprites.app/

## Before submitting
- Check both worker identities on /api/status and run a live experiment.
- Show the NASA connector-backed workload and source label, including the historical gateway evidence if the live data is cached.
- Share a short demo on a supported social platform and tag @flydotio, as requested by the official hackathon instructions.
- Use verified current benchmark numbers only; don't claim LLM or Pinecone activation.
- Record the demo from an actual live run; add the video link.
- Submit via https://fly.io/hackmas/ before 2 January 2027, 1:30 PM IST.
