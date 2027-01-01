# Reliability verification — 1 January 2027 IST

Code release `eeb880c01040`. [Fly deployment and benchmark run](https://github.com/Kulraj69/multiverse/actions/runs/53141702145) · [Pages deployment](https://github.com/Kulraj69/multiverse/actions/runs/53141700453).

## Automated checks

- 19/19 tests passed locally and in GitHub Actions.
- Both private workers returned the current release and checkpoint identity `darwin-founding-v2`.
- Eight controlled cloud trials completed, four using both Fly workers. The four digit trials checked 383 finalist and 383 pruned-baseline oracle cases each. All four recommended keeping the shortlist.
- The memory-guided benchmark used the local backend and reported zero recalls in that particular run. Earlier runs document actual recalls. LLM and Pinecone remain unconnected.

## Fresh interactive checks

| Mode (UCI digits, 131, three generations, evolution) | Finalist checks | Speedup vs pruned shortlist | Decision |
| --- | ---: | ---: | --- |
| Fly forks | 383/383 | 1.04× (1.02–1.04) | Keep shortlist |
| Browser workers | 383/383 | 1.23× (1.15–1.25) | Try finalist |
| Sequential browser | 383/383 | 1.15× (1.07–1.15) | Try finalist |

These are single runs, not cross-runtime performance comparisons. The browser worker initially timed out on the previous release. The startup handshake and sequential fallback were added, then both modes completed on the new release. The sequential mode uses one execution slot. A synthetic 128-row, four-feature CSV selected via the actual file picker completed locally with 30/30 checks and a Keep shortlist recommendation. This checks the normal small-file path, not a full privacy or browser compatibility audit.

The rejected Orion founder's inspector withheld its module download and showed that validation failed before timing on the previous release. The final release retained those safeguards. Raw JSON export remains available for research, including failed candidates.

The latest Fly UI reports cached NASA profiles. A prior workflow earlier on 1 January ([gateway verification](https://github.com/Kulraj69/multiverse/actions/runs/53141398298)) reported `source: gateway`, and the connector-backed workload completed. Neither the digit dataset nor local CSV requires the NASA connector.

## Known limitations

The timing intervals characterize within-run variation. Different devices, JIT state, VM scheduling and input distribution change outcomes. The full-sort baseline is deliberately simple; the pruned shortlist is the adoption control. No production-scale customer, OCR, security or cost claims are made.
