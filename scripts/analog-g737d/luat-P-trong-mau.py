import json,datetime as dt
D=json.load(open('data/analog-hourly-g737d.json'))['data']; T=json.load(open('data/analog-truth-g737d.json'))
idx={t:i for i,t in enumerate(D['HA_NOI']['time'])}
def g(k,d,h,v): return D[k][v][idx[f'{d}T{h:02d}:00']]
def dd(d,n): return (dt.date.fromisoformat(d)+dt.timedelta(days=n)).isoformat()
rows=[]
for i in range(200):
  d=dd('2026-09-01',i)
  if d>'2026-12-05': break
  dm=g('LANG_SON',d,5,'pressure_msl')-g('LANG_SON',dd(d,-1),5,'pressure_msl')
  dT=g('HA_NOI',d,5,'temperature_850hPa')-g('HA_NOI',dd(d,-1),5,'temperature_850hPa')
  wd=g('MOC_CHAU',d,5,'wind_direction_850hPa'); r925=g('MOC_CHAU',d,5,'relative_humidity_925hPa'); r700=g('MOC_CHAU',d,5,'relative_humidity_700hPa')
  P = dm<=-2 and dT>=1 and 200<=wd<=310 and r925>=90 and r700<=75
  t=T.get(d,{}); rows.append((d,P,t.get('nHumanFb',0),t.get('nSat',0),t.get('satVisible',0),t.get('nAll',0)))
for on in (True,False):
  sel=[r for r in rows if r[1]==on]
  for lo,hi,name in (('2026-09-01','2026-09-30','T9'),('2026-10-01','2026-12-05','T10-12')):
    s=[r for r in sel if lo<=r[0]<=hi]
    w3=sum(r[2]>=3 for r in s); wall=sum(r[5]>=4 for r in s)
    print('P' if on else 'không P',name,'n',len(s),'người+FB>=3:',w3,'mọi nguồn>=4:',wall)
print([ (r[0][5:],r[2],r[3],r[4]) for r in rows if r[1]])
