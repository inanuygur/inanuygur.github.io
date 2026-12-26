"""Tek kazanan: panel (1), onayla eleme (2), Condorcet (3) ve bunların ablasyonu."""
import sys, numpy as np
from concurrent.futures import ProcessPoolExecutor
BASE = dict(V=101, m=10, D=2, beta=1.0, sigma=1.0, rho=.3, strat=.5, k=25, sigp=.5, rhop=0., lam=.5, kappa=0., agg='median', F=4, L=5)
SCEN = {
 'temel': {}, 'kalite onemsiz': dict(beta=0.), 'kalite az onemli': dict(beta=.5), 'kalite cok onemli': dict(beta=2.),
 'ortak hata yok': dict(rho=0.), 'ortak hata yuksek': dict(rho=.7),
 'taktik yok': dict(strat=0.), 'herkes taktik': dict(strat=1.),
 '5 aday': dict(m=5), '15 aday': dict(m=15), '1 boyut': dict(D=1), '4 boyut': dict(D=4),
 'panel siradan bilgili': dict(sigp=1.), 'panel halktan daha yanli': dict(sigp=1., rhop=.7), 'panele az guven': dict(lam=.2),
 'panel %20 ele gecmis': dict(kappa=.2), 'panel %40 ele gecmis': dict(kappa=.4), 'panel %60 ele gecmis': dict(kappa=.6),
 '%40 ele gecmis, ortalama': dict(kappa=.4, agg='mean'), 'tam siralama': dict(L=99),
}
# İlk sonuçlar görüldükten sonra eklenen ek denemeler
EK = {
 'panel=halk (ayni bilgi, ayni medya hatasi)': dict(sigp=1., rhop=.3), 'panel=halk, medya hatasi yuksek': dict(sigp=1., rho=.7, rhop=.7),
 'panele tam guven': dict(lam=1.), 'tam guven, %40 ele gecmis': dict(lam=1., kappa=.4),
 'b=0 tam siralama': dict(beta=0., L=99), 'b=0 taktiksiz': dict(beta=0., strat=0.), 'b=0 tam siralama, taktiksiz': dict(beta=0., strat=0., L=99),
 'b=0 5 aday': dict(beta=0., m=5), 'b=0 15 aday': dict(beta=0., m=15), 'b=0 herkes taktik': dict(beta=0., strat=1.),
 'b=0 7 finalist': dict(beta=0., F=7), 'b=0 2 finalist': dict(beta=0., F=2), 'b=0.1': dict(beta=.1), 'b=0.25': dict(beta=.25),
}
SCEN |= EK
def onehot_sum(idx, m): return (idx[..., None] == np.arange(m)).sum(1)
def top(P, mask): return np.where(mask[:, None], P, -np.inf).argmax(2)
def pairwise(P):
    m = P.shape[2]; M = np.zeros((P.shape[0], m, m), int)
    for a in range(m): M[:, a] = (P[:, :, a:a+1] > P).sum(1)
    return M
def minimax(P, mask):
    M = pairwise(P).astype(float); d = M.transpose(0, 2, 1) - M
    d = np.where(mask[:, None], d, -np.inf); m = P.shape[2]; d[:, range(m), range(m)] = -np.inf
    return np.where(mask, d.max(2), np.inf).argmin(1)
def cond_winner(P):
    M = pairwise(P); W = M > M.transpose(0, 2, 1); W[:, range(P.shape[2]), range(P.shape[2])] = True
    a = W.all(2); return np.where(a.any(1), a.argmax(1), -1)
def irv(P):
    B, V, m = P.shape; al = np.ones((B, m), bool)
    for _ in range(m-1):
        t = np.where(al, onehot_sum(top(P, al), m), 10**9); al[np.arange(B), t.argmin(1)] = False
    return al.argmax(1)
def top2(t): o = np.argsort(-t, 1, kind='stable'); return o[:, 0], o[:, 1]
def at(P, j): return np.take_along_axis(P, j[..., None] if j.ndim == 2 else np.broadcast_to(j[:, None, None], P.shape[:2]+(1,)), 2)
def tactic(P, st, a, b, bury):
    """Taktik seçmen: sevdiği favoriyi başa, (bury) öbür favoriyi sona koyar."""
    A = at(P, a)[..., 0] > at(P, b)[..., 0]; pref = np.where(A, a[:, None], b[:, None]); oth = np.where(A, b[:, None], a[:, None])
    J = np.arange(P.shape[2]); Q = np.where(st[..., None] & (J == pref[..., None]), 1e6, P)
    return (np.where(st[..., None] & (J == oth[..., None]), -1e6, Q) if bury else Q), pref
def truncate(P, L):
    r = np.argsort(np.argsort(-P, 2), 2); return np.where(r < L, P, -1e9)
def rules(P, st, F, L):
    B, V, m = P.shape; al = np.ones((B, m), bool); o = {}
    a, b = top2(onehot_sum(top(P, al), m)); Pc, pref = tactic(P, st, a, b, False); Pb, _ = tactic(P, st, a, b, True)
    t = onehot_sum(top(Pc, al), m); o['tek oy'] = t.argmax(1)
    c, d = top2(t); o['iki turlu'] = np.where((at(P, c) > at(P, d)).sum((1, 2))*2 > V, c, d)
    o['IRV'] = irv(truncate(Pc, L)) if L >= m else irv_trunc(Pc, L)
    ap = np.where(st[..., None], P >= at(P, pref), P > P.mean(2, keepdims=True)); ta = ap.sum(1); o['onay'] = ta.argmax(1)
    lo, hi = P.min(2, keepdims=True), P.max(2, keepdims=True)
    sc = np.where(st[..., None], ap*5., np.round((P-lo)/(hi-lo)*5)); e, f = top2(sc.sum(1))
    o['STAR'] = np.where((at(sc, e) > at(sc, f)).sum((1, 2)) >= (at(sc, f) > at(sc, e)).sum((1, 2)), e, f)
    o['Condorcet'] = minimax(truncate(Pb, L), al)
    short = np.argsort(np.argsort(-ta, 1, kind='stable'), 1) < F
    a, b = top2(ta); Pf, _ = tactic(np.where(short[:, None], P, -1e8), st, a, b, True)
    o['eleme+Condorcet'] = minimax(truncate(Pf, L), short)
    return o
def irv_trunc(P, L):
    B, V, m = P.shape; al = np.ones((B, m), bool); T = truncate(P, L)
    for _ in range(m-1):
        tp = top(T, al); live = at(T, tp)[..., 0] > -1e8
        t = ((tp[..., None] == np.arange(m)) & live[..., None]).sum(1); al[np.arange(B), np.where(al, t, 10**9).argmin(1)] = False
    return al.argmax(1)
def batch(a):
    name, seed, B = a; p = {**BASE, **SCEN[name]}; g = np.random.default_rng([seed, 7]); V, m, k = p['V'], p['m'], p['k']
    x = g.normal(size=(B, V, p['D'])); c = g.normal(size=(B, m, p['D'])); dist = np.linalg.norm(x[:, :, None]-c[:, None], axis=3)
    q = g.normal(size=(B, m)); z = g.normal(size=(B, m)); U = -dist + p['beta']*q[:, None]
    mix = lambda s, r, n: q[:, None] + s*(r**.5*z[:, None] + (1-r)**.5*g.normal(size=(B, n, m)))
    own = mix(p['sigma'], p['rho'], V)/(1+p['sigma']**2); sp = mix(p['sigp'], p['rhop'], k)
    o = np.argsort(-q, 1); fav = o[:, m//2]; J = np.arange(m); nk = int(round(p['kappa']*k))
    if nk:
        isf = (J == fav[:, None])[:, None]; ist = ((J == o[:, :1]) | (J == o[:, 1:2]))[:, None]
        sp[:, :nk] = np.where(isf, 3., np.where(ist, -3., sp[:, :nk]))
    est = np.median(sp, 1) if p['agg'] == 'median' else sp.mean(1)
    st = g.random((B, V)) < p['strat']; P0 = -dist + p['beta']*own; P1 = -dist + p['beta']*((1-p['lam'])*own + p['lam']*est[:, None])
    W = {('-', r): w for r, w in rules(P0, st, p['F'], p['L']).items()}; W |= {('panel', r): w for r, w in rules(P1, st, p['F'], p['L']).items()}
    Pk = -dist[:, :k] + p['beta']*est[:, None]
    if nk: Pk[:, :nk] = np.where(isf, 1e6, np.where(ist, -1e6, Pk[:, :nk]))
    W[('panel', 'karari panel verir')] = minimax(Pk, np.ones((B, m), bool))
    u = U.mean(1); cw = cond_winner(U); den = (u.max(1)-u.mean(1)).sum(); i = np.arange(B)
    return name, {r: (1-(u.max(1)-u[i, w]).sum()/den, (w == cw).sum()/max((cw >= 0).sum(), 1), (w == fav).mean()) for r, w in W.items()}
if __name__ == '__main__':
    NB, B, P = 20, 250, int(sys.argv[1]); R = {}; ek = len(sys.argv) > 2; todo = [n for n in SCEN if (n in EK) == ek]
    with ProcessPoolExecutor(P) as ex:
        for n, d in ex.map(batch, [(n, s, B) for n in todo for s in range(NB)], chunksize=4):
            for r, v in d.items(): R.setdefault(n, {}).setdefault(r, []).append(v)
    import json; json.dump({n: {'|'.join(r): v for r, v in d.items()} for n, d in R.items()}, open('single_ek.json' if ek else 'single.json', 'w'))
    print('secim/senaryo', NB*B)
    for n, d in R.items():
        print(f'\n[{n}]'); F = np.array(d[('panel', 'eleme+Condorcet')])[:, 0]
        for r, v in sorted(d.items(), key=lambda t: -np.mean([y[0] for y in t[1]])):
            v = np.array(v); df = F-v[:, 0]
            print(f'  {r[0]:6}{r[1]:20} fayda {100*v[:,0].mean():5.1f}  cond {100*v[:,1].mean():5.1f}  tasarim farki {100*df.mean():+5.1f} (sh {100*df.std(ddof=1)/NB**.5:.1f})' + (f'  kayirilan {100*v[:,2].mean():4.1f}' if 'gecmis' in n else ''))
