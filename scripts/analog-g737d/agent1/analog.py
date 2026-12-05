from load import *
import datetime as dt
M=['SAPA','MU_CANG_CHAI','MOC_CHAU','HA_GIANG']; L=['HA_NOI','LANG_SON']; A=P
def m36(p,v,d): return np.nanmean(win(p,v,d,3,6))
def at(p,v,d,h=6): return a(p,v)[idx[f'{d}T{h:02d}:00']]
def mean(ps,f): return np.nanmean([f(p) for p in ps])
def uv(spd,dirn):
    r=np.deg2rad(dirn); return -spd*np.sin(r), -spd*np.cos(r)
def dd(d,k): return (dt.date.fromisoformat(d)+dt.timedelta(k)).isoformat()
def feats(d):
    f={}
    f['RH850']=mean(M,lambda p:m36(p,'relative_humidity_850hPa',d))
    f['RH700']=mean(A,lambda p:m36(p,'relative_humidity_700hPa',d))
    f['dT85_70']=mean(['MOC_CHAU','HA_GIANG','HA_NOI','LANG_SON'],lambda p:m36(p,'temperature_850hPa',d)-m36(p,'temperature_700hPa',d))
    f['dT925_85']=mean(L,lambda p:m36(p,'temperature_925hPa',d)-m36(p,'temperature_850hPa',d))
    f['low']=mean(M,lambda p:np.nanmean(win(p,'cloud_cover_low',d,0,6)))
    f['RH925L']=mean(L,lambda p:m36(p,'relative_humidity_925hPa',d))
    f['mslp']=at('LANG_SON','pressure_msl',d)
    f['dp24']=f['mslp']-at('LANG_SON','pressure_msl',dd(d,-1))
    u,v=uv(m36('LANG_SON','wind_speed_850hPa',d),m36('LANG_SON','wind_direction_850hPa',d)); f['u850']=u; f['v850']=v
    uu=[];vv=[]
    for p in A:
        u,v=uv(a(p,'wind_speed_700hPa')[idx[d+'T03:00']:idx[d+'T06:00']+1],a(p,'wind_direction_700hPa')[idx[d+'T03:00']:idx[d+'T06:00']+1]); uu.append(np.mean(u)); vv.append(np.mean(v))
    f['u700']=np.mean(uu); f['v700']=np.mean(vv)
    f['T850']=mean(A,lambda p:m36(p,'temperature_850hPa',d))
    f['RH500']=mean(A,lambda p:m36(p,'relative_humidity_500hPa',d))
    i=idx[d+'T06:00']
    f['rain72']=np.log1p(mean(M,lambda p:np.nansum(a(p,'precipitation')[max(0,i-72):i])))
    f['RH850prev']=np.mean([mean(M,lambda p:at(p,'relative_humidity_850hPa',dd(d,-k))) for k in (1,2,3)])
    f['RH700prev']=np.mean([mean(A,lambda p:at(p,'relative_humidity_700hPa',dd(d,-k))) for k in (1,2,3)])
    f['dT850_3d']=f['T850']-mean(A,lambda p:m36(p,'temperature_850hPa',dd(d,-3)))
    ps=a('LANG_SON','pressure_msl'); rises=[ps[j]-ps[j-24] for j in range(max(24,i-8*24),i-24+1)]
    f['surge8']=max(rises) if rises else np.nan
    # ngay ke tu dot tang ap lon nhat
    f['_surge_ago']=(i-(max(24,i-8*24)+int(np.argmax(rises))))/24 if rises else np.nan
    return f
W={'RH850':2,'RH700':2,'dT85_70':1.5,'dT925_85':1,'low':1,'RH925L':1,'mslp':1,'dp24':1,'u850':.5,'v850':.5,'u700':1,'v700':.5,'T850':.5,'RH500':.5,'rain72':1,'RH850prev':1,'RH700prev':.5,'dT850_3d':1,'surge8':1}
V2=['RH850','RH700','dT85_70','dT925_85','low','RH925L','RH500','dT850_3d']
days=[dd('2026-08-20',k) for k in range((dt.date(2026,12,5)-dt.date(2026,8,20)).days+1)]
F={d:feats(d) for d in days}
keys=list(W); X=np.array([[F[d][k] for k in keys] for d in days])
mu=np.nanmean(X,0); sd=np.nanstd(X,0); Z=(X-mu)/sd
w=np.array([W[k] for k in keys]); t=days.index('2026-12-05')
def dist(mask):
    ww=w*mask; return np.sqrt(np.nansum(ww*(Z-Z[t])**2,1)/ww.sum())
D1=dist(np.ones(len(keys))); D2=dist(np.array([k in V2 for k in keys],float))
import json
json.dump({'days':days,'keys':keys,'X':X.tolist(),'Z':Z.tolist(),'D1':D1.tolist(),'D2':D2.tolist(),'surge_ago':[F[d]['_surge_ago'] for d in days]},open('feat.json','w'))
print('05/12:',{k:round(F['2026-12-05'][k],1) for k in keys},'surge_ago',F['2026-12-05']['_surge_ago'])
print('z 05/12:',{k:round(Z[t][j],1) for j,k in enumerate(keys)})
r2=np.argsort(D2).tolist()
for name,Dx in (('V1',D1),('V2',D2)):
    print('==',name)
    o=[j for j in np.argsort(Dx) if j!=t][:20]
    for j in o:
        f=F[days[j]]
        print(days[j], f"{Dx[j]:.2f}", f"V1rank {sorted(range(len(days)),key=lambda q:D1[q]).index(j)} V2rank {r2.index(j)}", ' '.join(f"{k}={f[k]:.1f}" for k in ['RH850','RH700','dT85_70','low','mslp','dp24','u700','rain72','dT850_3d','surge8']), f"surgeago={f['_surge_ago']:.1f}")
