import json,datetime as dt
D=json.load(open('data/analog-hourly-g737d.json'))['data']; T=json.load(open('data/analog-truth-g737d.json'))
idx={t:i for i,t in enumerate(D['HA_NOI']['time'])}
def g(k,d,h,v): return D[k][v][idx[f'{d}T{h:02d}:00']]
def dd(d,n): return (dt.date.fromisoformat(d)+dt.timedelta(days=n)).isoformat()
def rain(k,d): return sum(D[k]['precipitation'][idx[f'{d}T{h:02d}:00']] or 0 for h in range(24))
# đợt gió mùa: Lạng Sơn msl 05h tăng >=3 hPa/24h và T2 05h giảm >=2
surge=[d for d in (dd('2026-08-18',i) for i in range(110)) if d<='2026-12-05' and g('LANG_SON',d,5,'pressure_msl')-g('LANG_SON',dd(d,-1),5,'pressure_msl')>=3 and g('LANG_SON',d,5,'temperature_2m')-g('LANG_SON',dd(d,-1),5,'temperature_2m')<=-2]
print('surge days',surge)
print('ngày  | n người+FB vt(nhìn) | LS msl Δ24 | HN T850 Δ24 dir850 | MC rh925 rh850 rh700 w850 dir | SP rh850 rh700 | MC low mid high | mưa MC d-1 | ngày từ GM')
for i in range(105):
  d=dd('2026-08-22',i)
  if d>'2026-12-05': break
  t=T.get(d,{}); last=[s for s in surge if s<=d]; since=(dt.date.fromisoformat(d)-dt.date.fromisoformat(last[-1])).days if last else None
  mark='***' if t.get('nHumanFb',0)>=2 and ('FANSIPAN' in t.get('humanFb',[])) and ('TA_XUA_SON_LA' in t.get('humanFb',[])) else ''
  print(d[5:],'|',t.get('nHumanFb',0),f"{t.get('nSat',0)}({t.get('satVisible',0)})",'|',round(g('LANG_SON',d,5,'pressure_msl')),round(g('LANG_SON',d,5,'pressure_msl')-g('LANG_SON',dd(d,-1),5,'pressure_msl'),1),'|',
    g('HA_NOI',d,5,'temperature_850hPa'),round(g('HA_NOI',d,5,'temperature_850hPa')-g('HA_NOI',dd(d,-1),5,'temperature_850hPa'),1),g('HA_NOI',d,5,'wind_direction_850hPa'),'|',
    g('MOC_CHAU',d,5,'relative_humidity_925hPa'),g('MOC_CHAU',d,5,'relative_humidity_850hPa'),g('MOC_CHAU',d,5,'relative_humidity_700hPa'),round(g('MOC_CHAU',d,5,'wind_speed_850hPa')),g('MOC_CHAU',d,5,'wind_direction_850hPa'),'|',
    g('SAPA',d,5,'relative_humidity_850hPa'),g('SAPA',d,5,'relative_humidity_700hPa'),'|',g('MOC_CHAU',d,5,'cloud_cover_low'),g('MOC_CHAU',d,5,'cloud_cover_mid'),g('MOC_CHAU',d,5,'cloud_cover_high'),'|',round(rain('MOC_CHAU',dd(d,-1)),1),'|',since,mark)
