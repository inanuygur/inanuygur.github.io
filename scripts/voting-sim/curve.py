"""Kalite ağırlığına göre fayda eğrisi. Çıktı: results/curve.json"""
import json, sys, numpy as np, single_winner as s
from concurrent.futures import ProcessPoolExecutor
BETAS = [0, .05, .1, .15, .2, .25, .3, .4, .5, .6, .8, 1]
s.SCEN.update({f'egri {b}': dict(beta=float(b)) for b in BETAS})
KEYS = {'plurality': ('-', 'tek oy'), 'staged': ('-', 'eleme+Condorcet'), 'panelPlurality': ('panel', 'tek oy'), 'panelStaged': ('panel', 'eleme+Condorcet')}
if __name__ == '__main__':
    NB, B = 20, 250; R = {}
    with ProcessPoolExecutor(int(sys.argv[1])) as ex:
        for n, d in ex.map(s.batch, [(f'egri {b}', i, B) for b in BETAS for i in range(NB)], chunksize=4):
            for k, r in KEYS.items(): R.setdefault((n, k), []).append(100*d[r][0])
    out = {'beta': BETAS} | {k: [round(float(np.mean(R[f'egri {b}', k])), 1) for b in BETAS] for k in KEYS}
    json.dump(out, open('results/curve.json', 'w')); print(out)
    print('en buyuk standart hata', round(max(float(np.std(v, ddof=1))/NB**.5 for v in R.values()), 2))
