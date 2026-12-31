# Operations guide

## Deployment checks
- Open the [live lab](https://multiverse-lab-car5d.sprites.app/) and its /api/status endpoint. Confirm the expected release and both worker identities before choosing fork mode.
- Run clustered vectors, seed 131, three generations, Evolution. Export the report and confirm 12 candidates and a valid finalist.
- Repeat with Matched control on the same runtime. Compare holdouts, not search scores.

## Failure recovery
| Symptom | Action |
|---|---|
| Fork option absent | Check private grants, worker health and matching release in Actions. Use threads meanwhile. |
| NASA disabled | Check connector availability; use synthetic workloads. |
| HTTP 429 | Wait or switch to browser workers. |
| LLM disabled | Expected without a provider connector. |
| Stale UI | Reload without cache and verify the deployed revision. |

Keep worker services private. Never expose deployment tokens in frontend assets. Do not delete checkpoint siblings to troubleshoot without checking provenance and costs. Local memory is persisted on the coordinator; browser history is device-local. Rate limits reset on restart.

## Evidence retention
Download the workflow benchmark artifact before expiration and retain exported JSON with release, seed, runtime and raw timing pairs. See [cloud evidence](results/fly-benchmark-summary.md).
