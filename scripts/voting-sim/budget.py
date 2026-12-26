"""Bütçe: eşit paylar (MES) ile oy sırasına göre fonlama."""
import numpy as np
def mes(A, cost, budget):
    n, m = A.shape; b = np.full(n, budget/n); W = []; left = set(range(m))
    while True:
        best = (np.inf, None)
        for p in left:
            s = np.flatnonzero(A[:, p])
            if not len(s) or b[s].sum() < cost[p]-1e-9: continue
            o = np.sort(b[s]); rest = cost[p]
            for j, y in enumerate(o):
                r = rest/(len(o)-j)
                if r <= y+1e-12: break
                rest -= y
            if r < best[0]-1e-12: best = (r, p)
        if best[1] is None: return W
        r, p = best; s = A[:, p]; b[s] -= np.minimum(b[s], r); W.append(p); left.discard(p)
def greedy(key, cost, budget, W=()):
    W = list(W); c = cost[W].sum() if W else 0.
    for p in np.argsort(-key, kind='stable'):
        if p not in W and c+cost[p] <= budget+1e-9: W.append(p); c += cost[p]
    return W
def main():
    G = np.repeat([0, 1, 2], [60, 25, 15])
    for name, inn, out in (('kutuplasmis', .6, .05), ('karisik', .5, .25)):
        g = np.random.default_rng(3); R = {}
        for _ in range(600):
            pg = g.integers(0, 3, 30); cost = g.uniform(1, 10, 30); B = .25*cost.sum()
            A = g.random((100, 30)) < np.where(G[:, None] == pg, inn, out); v = A.sum(0)
            M = mes(A, cost, B)
            for k, W in {'en cok oy': greedy(v, cost, B), 'oy/maliyet': greedy(v/cost, cost, B), 'esit paylar': greedy(v, cost, B, M)}.items():
                s = A[:, W].sum(1); R.setdefault(k, []).append([s.mean(), (s == 0).mean()*100, s[G == 0].mean(), s[G == 1].mean(), s[G == 2].mean()])
        print(f'\n[{name}] ort. memnuniyet | hicbir projesi secilmeyen % | grup60 grup25 grup15')
        for k, v in R.items(): v = np.array(v); print(f'  {k:12}', ' '.join(f'{a:6.2f}' for a in v.mean(0)), ' sh', ' '.join(f'{a:.2f}' for a in v.std(0)/len(v)**.5))
if __name__ == '__main__': main()
