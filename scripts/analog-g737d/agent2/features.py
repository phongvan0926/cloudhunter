import json, math, statistics as st
from datetime import date, timedelta
import os; R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../data/')
H=json.load(open(R+'analog-hourly-g737d.json'))['data']
T=json.load(open(R+'analog-truth-g737d.json'))
MTN=['SAPA','MU_CANG_CHAI','MOC_CHAU','HA_GIANG']
idx={}
for p,d in H.items():
    for i,t in enumerate(d['time']): idx.setdefault(t,i)
def get(p,var,day,hours):
    d=H[p]; out=[]
    for h in hours:
        dd=day+timedelta(days=h//24 if h>=0 else -((-h+23)//24))
        hh=h%24
        t=f'{dd.isoformat()}T{hh:02d}:00'
        i=idx.get(t)
        if i is None: continue
        v=d[var][i]
        if v is not None: out.append(v)
    return out
def m(x): return sum(x)/len(x) if x else None
DAWN=range(2,7)
def dawn(p,var,day): return m(get(p,var,day,DAWN))
def mtn(var,day,pts=MTN):
    v=[dawn(p,var,day) for p in pts]; v=[x for x in v if x is not None]; return m(v)
def uv(spd,dirn):
    r=math.radians(dirn); return -spd*math.sin(r), -spd*math.cos(r)
def wind(p,lev,day):
    s=get(p,f'wind_speed_{lev}',day,DAWN); d=get(p,f'wind_direction_{lev}',day,DAWN)
    if not s or len(s)!=len(d): return None,None,None
    us=[uv(a,b) for a,b in zip(s,d)]; u=m([x[0] for x in us]); v=m([x[1] for x in us])
    return u,v,(math.degrees(math.atan2(-u,-v))%360)
def daily(p,var,day,agg=sum,hours=range(0,24)):
    x=get(p,var,day,hours); return agg(x) if len(x)>=len(hours)-2 else None
# NE monsoon surge at Lang Son: daily mean T2m drop >=3C vs prev day AND daily mean pmsl rise >=3 hPa vs prev day
start=date(2026,8,16); end=date(2026,12,5)
surge=set(); d=start
while d<=end:
    t0=daily('LANG_SON','temperature_2m',d-timedelta(1),agg=m); t1=daily('LANG_SON','temperature_2m',d,agg=m)
    p0=daily('LANG_SON','pressure_msl',d-timedelta(1),agg=m); p1=daily('LANG_SON','pressure_msl',d,agg=m)
    if None not in (t0,t1,p0,p1) and (p1-p0)>=3 and (t1-t0)<=-0.5: surge.add(d)
    d+=timedelta(1)
def feats(day):
    f={}
    D=lambda k: day-timedelta(k)
    for p,tag in [('HA_NOI','hn'),('LANG_SON','ls')]:
        p0=dawn(p,'pressure_msl',day); f[f'p_{tag}']=p0
        for k in (1,2,3):
            pk=dawn(p,'pressure_msl',D(k)); f[f'dp{24*k}_{tag}']=None if None in (p0,pk) else p0-pk
    for lev in ('850hPa','700hPa'):
        t0=mtn(f'temperature_{lev}',day); f[f'T{lev[:3]}']=t0
        for k in (1,3):
            tk=mtn(f'temperature_{lev}',D(k)); f[f'dT{lev[:3]}_{24*k}']=None if None in (t0,tk) else t0-tk
    for lev in ('925hPa','850hPa','700hPa','500hPa'):
        f[f'RH{lev[:3]}_mtn']=mtn(f'relative_humidity_{lev}',day)
        f[f'RH{lev[:3]}_hn']=dawn('HA_NOI',f'relative_humidity_{lev}',day)
    # inversion / stability at Hanoi column (925 real) and mountain mean
    t925=dawn('HA_NOI','temperature_925hPa',day); t850=dawn('HA_NOI','temperature_850hPa',day); t700=dawn('HA_NOI','temperature_700hPa',day)
    f['inv850_925_hn']=t850-t925; f['lapse700_850_hn']=t700-t850
    f['inv850_925_ls']=dawn('LANG_SON','temperature_850hPa',day)-dawn('LANG_SON','temperature_925hPa',day)
    f['lapse700_850_mtn']=mtn('temperature_700hPa',day)-mtn('temperature_850hPa',day)
    # RH contrast: moist low, dry above
    f['RHdiff850_700_mtn']=f['RH850_mtn']-f['RH700_mtn']
    for lev in ('925hPa','850hPa'):
        for p,tag in [('HA_NOI','hn'),('LANG_SON','ls'),('SAPA','sp')]:
            u,v,dr=wind(p,lev,day); f[f'u{lev[:3]}_{tag}']=u; f[f'v{lev[:3]}_{tag}']=v
            sp=m(get(p,f'wind_speed_{lev}',day,DAWN)); f[f'ws{lev[:3]}_{tag}']=sp
    f['ws850_mtn']=mtn('wind_speed_850hPa',day); f['ws700_mtn']=mtn('wind_speed_700hPa',day)
    # night clouds 22h d-1 .. 06h d
    night=list(range(-2,7))
    for c in ('low','mid','high'):
        f[f'cl{c}_mtn']=m([m(get(p,f'cloud_cover_{c}',day,night)) for p in MTN])
        f[f'cl{c}_hn']=m(get('HA_NOI',f'cloud_cover_{c}',day,night))
    f['clmh_mtn']=max(f['clmid_mtn'],f['clhigh_mtn'])
    # rain previous day (d-1 00-24) mountain mean, Hanoi; and 3-day
    f['rain1_mtn']=m([daily(p,'precipitation',D(1)) or 0 for p in MTN])
    f['rain3_mtn']=sum(m([daily(p,'precipitation',D(k)) or 0 for p in MTN]) for k in (1,2,3))
    f['rain1_hn']=daily('HA_NOI','precipitation',D(1))
    f['rainnight_mtn']=m([sum(get(p,'precipitation',day,range(-6,7))) for p in MTN])
    f['sw1_mtn']=m([daily(p,'shortwave_radiation',D(1),agg=m) for p in MTN])
    f['tdd2m_hn']=dawn('HA_NOI','temperature_2m',day)-dawn('HA_NOI','dew_point_2m',day)
    f['tdd2m_mtn']=mtn('temperature_2m',day)-mtn('dew_point_2m',day)
    # days since surge
    k=0
    while k<60 and (day-timedelta(k)) not in surge: k+=1
    f['days_since_surge']=k
    return f
def label(v):
    h=v['nHumanFb']; s=v['nSat']; vis=v['satVisible']; hi=v['nSatHi']
    lab={}
    lab['WH']= h>=3
    lab['WS']= vis>=20 and (s/vis>=0.15 or hi>=5)
    lab['W']= lab['WH'] or lab['WS']
    lab['NEG']= (not lab['W']) and h==0 and ((vis>=30 and s<=1) or len(v['humanNeg'])>=1)
    return lab
if __name__=='__main__':
    print('surge days', sorted(x.isoformat() for x in surge))
