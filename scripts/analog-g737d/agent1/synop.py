from load import *
import datetime as dt
days=[(dt.date(2026,11,27)+dt.timedelta(k)).isoformat() for k in range(9)]
for p in P:
  print('==',p)
  print('day        mslp06 dP24  T2  Td2 | T925 RH925 | T850 RH850 w850 d850 | T700 RH700 w700 d700| T500 RH500 | low mid high(00-06) | rain24 | sw_day | w10 d10')
  for d in days:
    i=idx[d+'T06:00']
    g=lambda v: a(p,v)[i]
    m=lambda v: np.nanmean(win(p,v,d,0,6))
    pr=np.nansum(a(p,'precipitation')[i-30:i-6]) if False else np.nansum(a(p,'precipitation')[i-24:i+1])
    sw=np.nansum(win(p,'shortwave_radiation',d,7,17))/1000
    print(f"{d} {g('pressure_msl'):6.1f} {g('pressure_msl')-a(p,'pressure_msl')[i-24]:+5.1f} {g('temperature_2m'):4.1f} {g('dew_point_2m'):4.1f} | {g('temperature_925hPa'):4.1f} {g('relative_humidity_925hPa'):3.0f} | {g('temperature_850hPa'):4.1f} {g('relative_humidity_850hPa'):3.0f} {g('wind_speed_850hPa'):4.0f} {g('wind_direction_850hPa'):3.0f} | {g('temperature_700hPa'):4.1f} {g('relative_humidity_700hPa'):3.0f} {g('wind_speed_700hPa'):4.0f} {g('wind_direction_700hPa'):3.0f} | {g('temperature_500hPa'):5.1f} {g('relative_humidity_500hPa'):3.0f} | {m('cloud_cover_low'):3.0f} {m('cloud_cover_mid'):3.0f} {m('cloud_cover_high'):3.0f} | {pr:4.1f} | {sw:4.2f} | {g('wind_speed_10m'):3.0f} {g('wind_direction_10m'):3.0f}")
