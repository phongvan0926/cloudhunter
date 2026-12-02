"""Phiếu g2598 (02/12/2026): giả thuyết M "mưa cả ngày hôm trước => sáng sau biển mây diện rộng".
Đăng ký trước trong NHAT-KY-HIEU-CHINH.md (02/12, commit be056f6) TRƯỚC khi tải số mưa và đếm.
Số mưa: data/rain-hourly-g2598.json (Open-Meteo historical-forecast ecmwf_ifs025, tải một lần).
Chạy: python3 scripts/rain-day-before-study.py
"""
import json, glob, collections, datetime as dt

R = json.load(open('data/rain-hourly-g2598.json'))['points']
CUM = ['SAPA', 'MU_CANG_CHAI', 'MOC_CHAU', 'HA_GIANG']
EXCLUDE = {'2026-12-02'}  # ca nghĩ ra

def day_hours(k):
    """giờ có mưa >= 0,1mm trong 07-18h theo ngày"""
    out = collections.Counter(); seen = collections.Counter()
    for t, p in zip(R[k]['time'], R[k]['precipitation']):
        d, h = t[:10], int(t[11:13])
        if 7 <= h <= 18 and p is not None:
            seen[d] += 1
            if p >= 0.1: out[d] += 1
    return {d: out[d] for d in seen if seen[d] == 12}

H = {k: day_hours(k) for k in R}
def prev(d): return (dt.date.fromisoformat(d) - dt.timedelta(days=1)).isoformat()
def M(d):
    p = prev(d); vals = [H[k].get(p) for k in CUM]
    if any(v is None for v in vals): return None
    return sum(v >= 6 for v in vals) >= 2, vals
def MHN(d):
    v = H['HA_NOI'].get(prev(d)); return None if v is None else (v >= 6, v)

# sự thật
spots_below = collections.defaultdict(set); labeled = []
for x in json.load(open('data/observations/field-reports.json')):
    k = x.get('spotKey') or x['locationName']; sl = x.get('seaLevel')
    if sl in ('BELOW', 'AT_EYE'): spots_below[x['date']].add(k)
    if sl in ('BELOW', 'AT_EYE', 'ABOVE', 'NONE', 'MIXED'): labeled.append((x['date'], k, sl in ('BELOW', 'AT_EYE'), 'nguoi'))
for x in json.load(open('data/observations/fb-auto-reports.json')):
    if (x.get('confidence') or 0) < 0.6 or x.get('needsReview'): continue
    sl = x.get('seaLevel')
    if sl in ('BELOW', 'AT_EYE'): spots_below[x['date']].add(x['spotKey'])
    if sl in ('BELOW', 'AT_EYE', 'ABOVE', 'NONE', 'MIXED'): labeled.append((x['date'], x['spotKey'], sl in ('BELOW', 'AT_EYE'), 'fb'))
# một điểm-ngày một nhãn: người đi thắng FB
lab = {}
for d, k, pos, src in labeled:
    if (d, k) not in lab or src == 'nguoi': lab[(d, k)] = pos
sat = {}
for f in glob.glob('data/observations/*-satellite.json'):
    v = collections.Counter(x['verdict'] for x in json.load(open(f)))
    vis = sum(n for kk, n in v.items() if kk != 'BLOCKED_ABOVE')
    if vis: sat[f.split('/')[-1][:10]] = (v['SEA_CONFIRMED'] + v['SEA_MARGINAL']) / vis

def score(name, fn, lo, hi):
    days = [d for d in sorted({k[:10] for k in R['SAPA']['time']}) if lo <= d <= hi and d not in EXCLUDE]
    on, off = [], []
    for d in days:
        r = fn(d)
        if r is None: continue
        (on if r[0] else off).append(d)
    def wide(ds): return [d for d in ds if len(spots_below.get(d, ())) >= 3]
    def pb(ds):
        s = set(ds); v = [p for (d, k), p in lab.items() if d in s]; return sum(v), len(v)
    def sm(ds):
        v = [sat[d] for d in ds if d in sat]; return (sum(v) / len(v), len(v)) if v else (float('nan'), 0)
    print(f"\n== {name}  {lo}..{hi}: bật {len(on)} ngày, tắt {len(off)} ngày")
    for lbl, ds in (('BẬT', on), ('TẮT', off)):
        w = wide(ds); b, n = pb(ds); s, ns = sm(ds)
        print(f"  {lbl}: ngày diện rộng (>=3 điểm) {len(w)}/{len(ds)} = {len(w)/max(1,len(ds)):.0%}"
              f" | điểm-ngày có biển mây {b}/{n} = {b/max(1,n):.0%} | vệ tinh SEA tb {s:.1%} ({ns} ngày)")
    print("  ngày bật:", ', '.join(f"{d[5:]}({len(spots_below.get(d, ()))})" for d in on))
    print("  ngày diện rộng khi tắt:", ', '.join(f"{d[5:]}({len(spots_below[d])})" for d in wide(off)))

for name, fn in (('M (>=2/4 cụm mưa >=6h ban ngày d-1)', M), ('M-HN (Hà Nội mưa >=6h ban ngày d-1)', MHN)):
    score(name, fn, '2026-10-01', '2026-12-01')
    score(name, fn, '2026-08-21', '2026-09-30')
print('\n02/12 (ca nghĩ ra): M =', M('2026-12-02'), '| M-HN =', MHN('2026-12-02'), '| điểm có biển mây:', sorted(spots_below.get('2026-12-02', ())))
print('Giờ mưa ban ngày 4 cụm + HN, 25/11..02/12:')
for d in [(dt.date(2026, 11, 25) + dt.timedelta(days=i)).isoformat() for i in range(8)]:
    print(' ', d, [H[k].get(d) for k in CUM + ['HA_NOI']], 'điểm biển mây:', len(spots_below.get(d, ())))
