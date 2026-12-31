# Should we replace the search code in an offline review tool?

A developer building a document review app wants to show eight labeled examples beside an ambiguous handwritten digit. Changing their order can change what a reviewer sees. The engineering question is whether a smaller JavaScript search loop can return the same eight row IDs, in the same order, with less work on the target device.

[Try the lab](https://multiverse-lab-car5d.sprites.app/) · [Run locally in a browser](https://kulraj69.github.io/multiverse/)

## Walk through a decision

1. Select **UCI · handwritten digits**, Evolution, three generations and seed 131. Choose Fly forks to inspect distributed execution or Browser workers to measure this device. The initial chart is a saved M4 run.
2. Run the experiment. Choose **Next digit** to step through unseen examples. Green marks the query. The eight neighbors show their known labels and gallery row numbers. Even the correct nearest neighbors can disagree with the query label.
3. Inspect Orion's first program. It skips alternate dimensions. A single wrong neighbor or tie order disqualifies it. The other agents can prune a row once its partial squared distance cannot beat the current eighth match. Remaining squared terms cannot decrease the sum, and later IDs lose ties.
4. Read the recommendation above the chart. The chart compares with sorting all rows. The decision compares with a four-way unrolled, early-stopping insertion shortlist. **Try finalist** requires a different exact kernel, all checks passing and the lower bound of the paired 95% interval above 1.05×. This 5% threshold is a product choice. Repeat on target hardware before replacing anything.
5. Download the experiment JSON. Inspect `final.queryIds`, `final.audit.control.pairs` and the candidate source. Pairs are baseline and candidate milliseconds per batch. A separate timing window measures each baseline.

## Use your own vectors

Expand **Tune on your own vectors**. Supply a plain numeric CSV, one row per vector, with no header, labels or identifiers. Use 128–5,000 rows, up to 512 columns, 500,000 values and 8 MB. Remove missing values and choose the same feature scaling used at inference. Put representative queries last. The worker reserves the preceding six queries for search and the final twelve for validation, using all earlier rows as the gallery. Keep duplicates and related records out of both sides when independence matters.

The file flows directly to a single browser worker. Its code makes no upload or storage request. This separate fixed-seed search screens out lossy proposals. It checks twelve held-out queries and 18 edge probes. The download contains the recommended function only. For sensitive data, review the code and serve a trusted local checkout. No production data is needed for the demo.

```js
import { nearest } from './nearest.mjs'
const gallery = Float64Array.from([1, 0, 0, 1, 2, 2])
const ids = nearest(gallery, Float64Array.from([0, 0]), 2)
// [0, 1] because ties favor the lower row ID
```

Use row-major finite features and k = 8 to match the experiment. Scaling, embedding generation, rendering, network latency and loading the dataset are outside the timer. If tuning costs 2 seconds and saves 0.2 ms per batch, break-even is 10,000 batches. If search already takes a fraction of a millisecond, profile the rest of the app first.

## Evidence and prior work

[Image similarity review in FiftyOne](https://docs.voxel51.com/user_guide/similarity.html) illustrates the underlying workflow. [Muja and Lowe, 2009](https://www.cs.ubc.ca/research/flann/uploads/FLANN/flann_visapp09.pdf) studied automatic configuration for approximate nearest neighbors. Multiverse explores a narrower problem. It joins checkpoint-derived Fly workers, visible program ancestry, exact ordered-output checks, a strong fallback and a portable JavaScript function. We claim no new nearest-neighbor algorithm.

[UCI Optical Recognition of Handwritten Digits](https://doi.org/10.24432/C50P49), E. Alpaydin and C. Kaynak (1998), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We repackage the [scikit-learn digits subset](https://scikit-learn.org/stable/modules/generated/sklearn.datasets.load_digits.html) as base64 gzip CSV in docs/digits.mjs, remove labels from search and render 8 × 8 cell intensities. [Source CSV](https://github.com/scikit-learn/scikit-learn/blob/main/sklearn/datasets/data/digits.csv.gz), Git blob e191a13019b607d4477d1031503ab46218e21040.

Our zero-based split uses rows 0–1399 as gallery, 1400–1431 for tuning and 1432–1796 as 365 held-out queries. Each generation times six queries from the tuning pool. The finalist is timed on twelve held-out queries and checked on all 365 plus 18 probes. Row separation prevents self-matches. Writer independence is unknown. This is a retrieval demonstration. No OCR accuracy improvement, reviewer time savings or customer adoption has been measured.

## What the experiment taught us

Apple M4, Node 26.3.0, four worker threads. Six seeds per policy with alternating policy order, three generations, four proposals per generation. The matched policy uses the same founders and then samples exact variants. Each finalist gets 21 randomized timing pairs per comparison. Intervals resample the paired ratios 1,500 times and describe within-run noise. Timing slices can overlap between seeds. Seeds are repeated experiments on one dataset and machine.

| Policy | Median vs full sort | Median vs pruned shortlist | Try finalist | Keep shortlist |
| --- | ---: | ---: | ---: | ---: |
| Evolution | 11.99× | 1.006× | 1/6 | 5/6 |
| Matched control | 14.23× | 1.067× | 3/6 | 3/6 |

All 12 finalists passed 383 checks each. Across the 365 queries, the first neighbor had the query label in 349 cases. The other 16 show why matching the reference and recognizing the digit are different questions.

The earlier [unpruned experiment](results/digits.json) gave evolution a median 5.45× advantage over insertion. A [post-hoc comparison](results/ablation.json) found eight of twelve winners were the pruned founder itself. We raised the bar and reran both policies. [Current raw results](results/pruned.json) include a large seed 131 latency swing. Compilation and runtime effects can dominate these tiny batches. The small study gives no reliable basis to prefer evolution. The next field test would measure end-to-end latency and reviewer decisions in an actual document queue.

```sh
node --test
node digit-study.mjs > replicate.json
node ablation.mjs > recheck.json
```

The second command repeats the current study. The third rechecks the earlier finalists against the pruned founder and records exact identity as 1× without timing it. The original experiment used [this revision](https://github.com/Kulraj69/multiverse/tree/782cb4ba38c4ce0fa63c42f60c5cca2694b051c9).
