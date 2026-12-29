"""Seed-level paired bootstrap for the matched-control study, standard library only."""
import csv
import json
import random
import statistics as stats
from pathlib import Path

root = Path(__file__).resolve().parent.parent
rng = random.Random(19)
sets = []
for kind in ['clusters', 'uniform']:
    pairs = {}
    with (root / 'results/matched.csv').open() as f:
        for row in csv.DictReader(f):
            if row['kind'] == kind:
                pairs.setdefault(int(row['seed']), {})[row['method']] = float(row['speedup'])
    values = [{'seed': k, 'ratio': v['evolve']/v['matched']} for k, v in pairs.items()]
    ratios = [p['ratio'] for p in values]
    assert len(ratios) == 12
    boot = sorted(stats.median(rng.choices(ratios,k=len(ratios))) for _ in range(10000))
    sets.append(dict(label='Clustered' if kind=='clusters' else 'Uniform',
                     values=values, interval=[stats.median(ratios),boot[250],boot[9749]]))
(root/'docs/pairs.json').write_text(json.dumps(sets, indent=2)+'\n')
