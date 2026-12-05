from analog import *
print('\n== loc co che: RH850 M>=85, RH700 SAPA<=50, RH700 A<=50, may thap M>=50')
for d in days:
    f=F[d]; r7s=m36('SAPA','relative_humidity_700hPa',d)
    if f['RH850']>=85 and r7s<=50 and f['RH700']<=50 and f['low']>=50:
        print(d, f"D1={D1[days.index(d)]:.2f} D2={D2[days.index(d)]:.2f} RH850={f['RH850']:.0f} RH700A={f['RH700']:.0f} RH700Sapa={r7s:.0f} RH850MC={m36('MOC_CHAU','relative_humidity_850hPa',d):.0f} RH925MC={m36('MOC_CHAU','relative_humidity_925hPa',d):.0f} low={f['low']:.0f} dT85_70={f['dT85_70']:.1f} u700={f['u700']:.0f} mslp={f['mslp']:.0f} dp24={f['dp24']:+.1f} surgeago={f['_surge_ago']:.1f}")
# cluster
from numpy.random import default_rng
Zw=np.nan_to_num(Z)*np.sqrt(w)
best=None
for seed in range(30):
    rng=default_rng(seed); C=Zw[rng.choice(len(days),6,replace=False)]
    for it in range(100):
        lab=np.argmin(((Zw[:,None]-C[None])**2).sum(2),1)
        C=np.array([Zw[lab==k].mean(0) if (lab==k).any() else C[k] for k in range(6)])
    J=((Zw-C[lab])**2).sum()
    if best is None or J<best[0]: best=(J,lab.copy())
lab=best[1]
for k in range(6):
    ids=np.where(lab==k)[0]
    print(f'\n-- cum {k} n={len(ids)} tb:', ' '.join(f"{kk}={np.nanmean(X[ids,j]):.1f}" for j,kk in enumerate(keys)))
    print('  ', ' '.join(days[i][5:] for i in ids))
print('05/12 cum', lab[t])
