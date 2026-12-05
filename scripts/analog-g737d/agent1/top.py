from analog import *
Zh={'925':0.78,'850':1.5,'700':3.1}
def top(p,d,h):
    r=[at(p,f'relative_humidity_{l}hPa',d,h) for l in ('925','850','700')]; z=[.78,1.5,3.1]
    if r[0]<85: return None
    for i in range(2):
        if r[i+1]<85: return z[i]+(r[i]-85)/(r[i]-r[i+1])*(z[i+1]-z[i])
    return 9
print('do cao dinh lop am RH>=85 (km, noi suy tuyen tinh, do cao muc ap xap xi) 05/12:')
for p in P:
    print(p,[ (h, None if top(p,'2026-12-05',h) is None else round(top(p,'2026-12-05',h),2)) for h in (0,3,6)])
o=[j for j in np.argsort(D1) if j!=t][:15]
print('\nTOP15 V1')
for n,j in enumerate(o,1):
    d=days[j];f=F[d]
    tops=[top(p,d,6) for p in ('MOC_CHAU','SAPA','HA_GIANG')]
    print(n,d,f"{D1[j]:.2f} V2={D2[j]:.2f} RH850={f['RH850']:.0f} RH700A={f['RH700']:.0f} RH700Sapa={m36('SAPA','relative_humidity_700hPa',d):.0f} low={f['low']:.0f} u700={f['u700']:.0f} dp24={f['dp24']:+.1f} surgeago={f['_surge_ago']:.1f} tops={[None if x is None else round(x,1) for x in tops]}")
