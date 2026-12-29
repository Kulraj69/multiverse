# Does selection improve exact retrieval kernels?

An exploratory, single-machine experiment in constrained evolutionary program synthesis.

## 1. How to read the lab

Imagine a search engine with 3,072 candidate documents. Each has a numerical vector. A query asks for only eight results. Sorting all 3,072 computes many ranks the user will never see. A **bounded shortlist** keeps only today's best eight. A **max-heap** exposes the worst of those eight at its root. Either structure lets us stop a distance calculation early once the accumulated squared differences are already too large to win.

Squared Euclidean distance is a sum of nonnegative terms. If a partial sum reaches the current eighth distance, a later row cannot outrank that incumbent under our tie rule. A shortcut that simply drops every other dimension lacks this guarantee. The rejected founder is a deliberate negative control for the oracle.

### Research vocabulary

| Term | Meaning in this experiment |
| --- | --- |
| Genotype | Four choices that describe a candidate program |
| Phenotype | The actual runnable JavaScript emitted by the compiler |
| Fitness | The median paired speedup among programs passing every oracle check |
| Mutation | Change a gene inherited from a previous candidate |
| Crossover | Recombine alternating genes from two parents, then mutate |
| Elitism | Retain the best observed candidate across generations for the final test |
| Ablation | Remove a component to test what it contributes. Our matched control replaces the whole adaptive proposal policy, so it cannot identify the contribution of crossover alone. |
| Winner's curse | Picking the largest noisy speedup also favors measurement luck. The winner is timed again on fresh data. |
| Bootstrap | Repeatedly resample observations with replacement to estimate uncertainty. The unit of resampling matters. |

## 2. Operational definition

For finite inputs in the benchmark's numerical range, return the ordered IDs of the eight closest rows, breaking ties by ascending ID. Use no index or preprocessing across calls. The baseline accumulates squared differences, stores every pair and sorts by distance then ID.

The grammar has 3 selection algorithms × 4 loop widths × 2 early-exit states × 2 stride states = **48 encodings**. Twenty-four use all dimensions. Some encodings are functionally redundant, e.g. early exit with full sorting has no finite threshold. Search draws may repeat. All compiler values come from the enumerated grammar.

Atlas modifies the global elite. Vega usually exploits its own best result. Lyra can mix a high-ranking parent with a second one. Orion explores broader mutations including strided approximations. Agents share the accumulated archive after each generation. A program can draw parents from earlier generations, so lines can cross multiple columns.

Each run uses four agents and four generations in the published studies. Every contender gets 6 query checks on 2,048 rows and 18 smaller oracle cases. Each eligible program gets four warmup pairs and seven randomized-order timing pairs. Batches include allocations and selection, and exclude data generation, compilation, validation, worker startup and network overhead. Holdout uses a different seed, 3,072 rows, 12 queries, 30 checks and 21 pairs with other workers idle. A program passing these cases is not formally verified.

The headline score is median over pairs of (baseline elapsed / candidate elapsed). This can differ from dividing the two displayed median latencies. Browser timers use extra candidate repetitions to reduce rounding noise. The in-app 95% interval resamples timing pairs 1,500 times. It summarizes within-run variability only. Thermal drift and serial dependence can make intervals optimistic.

## 3. First experiment and its confound

The [original 20 runs](results/study.json) used five paired seeds for each of two 48-dimensional synthetic workloads. Evolution won 7 of 10 pairs against unrestricted random draws. The random policy spent roughly half of its proposals skipping dimensions. Evolution started with three valid founders and one invalid example. That asymmetry makes the headline count a weak test of selection.

## 4. Matched control

We ran 48 more searches on the same Apple M4 with Node v26.3.0. Both policies started with identical founders. The control then sampled only full-dimension candidates, uniformly over algorithm, width and early exit, with replacement. Evolution used its adaptive rules and could still make invalid proposals. Both received 16 proposals. This matches the initial population and proposal budget. Wall time and the number of distinct or valid genomes can differ.

For each distribution we used 12 fresh seeds, 5243 + 101i for i from 0 through 11. Execution order alternated. Each seed's effect is the ratio of the two holdout speedups minus one. The interval resamples **seeds**, 10,000 draws with replacement, separately for each distribution.

| Distribution | Evolution wins | Median paired change | 95% seed bootstrap interval |
| --- | ---: | ---: | ---: |
| Clustered | 7/12 | +0.50% | −4.44% to +4.61% |
| Uniform | 5/12 | −0.74% | −3.56% to +6.02% |

**Interpretation.** The strongest result is algorithmic. Avoiding full sorting and exploiting clustered inputs worked well here. Both policy intervals include zero. The study demonstrates neither reliable superiority nor equivalence of search policies. [Raw data](results/matched.csv) and [analysis](results/analyze.py) are available.

## 5. Live Fly example

A public run with seed 609 on the NASA-derived workload tested 16 candidates. Fifteen qualified. The selected candidate passed 30/30 holdout checks. The single-run paired speedup was 30.70× (within-run 95% interval 30.44–31.04×). The displayed medians were 9.18 ms baseline and 0.30 ms candidate per batch. This observation is separate from the controlled M4 experiment. The remote dataset can change. Use Export JSON to preserve the feature matrix of a new run.

The NASA workload scales absolute magnitude, eccentricity, inclination, semimajor axis, perihelion distance, aphelion distance, orbital period and minimum orbit intersection distance to each sample's range. Synthetic points are generated by adding uniform noise of ±0.075 to each coordinate. The 20 centers are shared between search and holdout. The experiment tests new samples near known centers, not generalization to unseen astronomical populations.

## 6. What would change our minds?

Predefine the smallest useful improvement, increase the number of seeds, run on multiple CPUs and compare against a tuned exact baseline as well as exhaustive search. The present search space is small enough for exhaustive enumeration. Separate experiments could disable crossover, match the count of distinct valid evaluations or optimize under a fixed wall-clock budget. Keep the final evaluation sealed until after candidate selection.

For further reading, [Regularized Evolution for Image Classifier Architecture Search](https://arxiv.org/abs/1802.01548) and [Random Search for Hyper-Parameter Optimization](https://www.jmlr.org/papers/v13/bergstra12a.html) provide context for population search and random controls. The lab implements its own small program search. It does not reproduce those papers.

