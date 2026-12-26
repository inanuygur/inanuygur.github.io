import numpy as np
from statistics import NormalDist as ND
g=np.random.default_rng(2); d=ND().inv_cdf(.6); T=40000
for rho in (0,.1,.3):
    row=[]
    for n in (1,11,101,1001):
        z=g.normal(size=T); p=np.array([ND().cdf((d+rho**.5*a)/(1-rho)**.5) for a in z]); row.append(f'n={n}: {100*(g.binomial(n,p)*2>n).mean():.1f}')
    print('korelasyon',rho,row,'sinir',round(100*ND().cdf(d/rho**.5),1) if rho else 100)
ok=0
for _ in range(T):
    L=0
    for a in g.random(101):
        L+= 1 if L>=2 else -1 if L<=-2 else (1 if a<.6 else -1)
        if abs(L)>=2: break
    ok+=L>0
print('ardisik/suru etkisi, n=101:',100*ok/T,'analitik',100*.36/.52)
