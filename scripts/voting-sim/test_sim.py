import numpy as np, itertools, budget as b, single_winner as s
def ref(P):
    m = P.shape[1]; R = [sorted(range(m), key=lambda c: -r[c]) for r in P]
    f = lambda al: [sum(next(c for c in r if c in al) == a for r in R) for a in range(m)]
    al = set(range(m))
    while len(al) > 1: t = f(al); al.remove(min(al, key=lambda c: (t[c], c)))
    d = lambda a, c: sum(r[c] > r[a] for r in P)-sum(r[a] > r[c] for r in P)
    return al.pop(), min(range(m), key=lambda a: max(d(a, c) for c in range(m) if c != a))
g = np.random.default_rng(0); P = g.normal(size=(300, 21, 5)); I, C, W = s.irv(P), s.minimax(P, np.ones((300, 5), bool)), s.cond_winner(P)
assert [(i, c) for i, c in zip(I, C)] == [ref(p) for p in P]; assert (W[W >= 0] == C[W >= 0]).all(); assert (s.irv_trunc(P, 5) == I).all()
mk = g.random((300, 5)) < .6; mk[:, 0] = True; assert mk[np.arange(300), s.minimax(P, mk)].all()
A = np.zeros((10, 6), bool); A[:6, :3] = True; A[6:, 3:] = True
w = b.mes(A, np.ones(6), 5.); assert sum(p < 3 for p in w) == 3 and sum(p >= 3 for p in w) == 2, w
for _ in range(200):
    A = g.random((20, 8)) < .4; c = g.uniform(1, 5, 8); assert c[b.mes(A, c, 9.)].sum() <= 9+1e-6
n, r = s.batch(('kalite onemsiz', 1, 100)); assert all(abs(r[('-', k)][0]-r[('panel', k)][0]) < 1e-12 for k in ('tek oy', 'Condorcet', 'IRV'))
s.SCEN['x'] = dict(beta=0., strat=0., L=99); n, r = s.batch(('x', 1, 300)); assert r[('-', 'Condorcet')][1] == 1.0
s.SCEN['y'] = dict(beta=0., strat=0., L=99, m=5, V=99); v = np.array([list(s.batch(('y', i, 500))[1][('-', k)][0] for k in ('tek oy', 'IRV', 'STAR', 'Condorcet')) for i in range(8)]).mean(0)
print('testler gecti; onceki betikle karsilastirma (86.5 96.7 99.5 99.6):', (100*v).round(1))
