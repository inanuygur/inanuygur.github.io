"""Çok konulu oylama: konu başına çoğunluk ile karesel oy (kişi başı eşit kredi)."""
import numpy as np
def main():
    V, K, T = 101, 10, 6000
    print('refah: 100 = her konuda dogru, 0 = rastgele | hatali azinlik zaferi: KO cogunlugu bozup refahi dusuruyor')
    for name in ('benzer yogunluk', 'yogun azinlik', 'kisisel olcek farkli', '%10 anlasmali blok', '%20 anlasmali blok'):
        g = np.random.default_rng(5); v = np.exp(g.normal(size=(T, V, K))*.75)*np.where(g.random((T, V, K)) < g.uniform(.3, .7, size=(T, 1, K)), 1, -1)
        if name == 'yogun azinlik':
            mn = g.random((T, V, K)) < g.uniform(.2, .45, size=(T, 1, K)); v = np.abs(v)*np.where(mn, 1, -1)*np.where(mn, g.uniform(1, 4, size=(T, 1, K)), 1)
        if name == 'kisisel olcek farkli': v = v*np.exp(g.normal(size=(T, V, 1)))
        S = v.sum(1); q = v/np.linalg.norm(v, axis=2, keepdims=True)
        if 'blok' in name:
            n = int(V*int(name[1:3])/100); q[:, :n] = 0; q[:, :n, 0] = -np.sign(S[:, :1]); 
        maj = np.sign(np.sign(v).sum(1)); mj = np.sign(v)
        if 'blok' in name: mj = mj.copy(); mj[:, :n, 0] = -np.sign(S[:, :1]); maj = np.sign(mj.sum(1))
        qv = np.sign(q.sum(1)); W = lambda d: 100*(d*S).sum()/np.abs(S).sum(); sel = slice(0, 1) if 'blok' in name else slice(None)
        w = lambda d: 100*(d*S)[:, sel].sum()/np.abs(S[:, sel]).sum(); d = np.array([w1 for w1 in ((qv-maj)*S)[:, sel].sum(1)])
        print(f'  {name:22} cogunluk {w(maj):5.1f}  karesel {w(qv):5.1f}  (fark sh {100*d.std()/T**.5/np.abs(S[:, sel]).sum(1).mean():.1f})  karar degisti %{100*(qv!=maj)[:, sel].mean():.1f}  hatali %{100*((qv!=maj)&(qv*S<0))[:, sel].mean():.1f}' + ('  [hedef konu]' if 'blok' in name else ''))
if __name__ == '__main__': main()
