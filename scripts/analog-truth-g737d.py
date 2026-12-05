"""Phiếu g737d (05/12/2026): bảng SỰ THẬT theo ngày cho việc tìm ngày biển mây diện rộng tương tự 05/12.
Nguồn: người đi (field-reports, BELOW/AT_EYE), FB tự động tin >= 0,6 không needsReview, vệ tinh
(SEA_CONFIRMED/SEA_MARGINAL, luật cũ mọi cao độ như ngày diện rộng A-D, kèm đếm riêng >= 2400 m).
Ghi data/analog-truth-g737d.json. Chạy: python3 scripts/analog-truth-g737d.py
"""
import json, glob, collections
day = collections.defaultdict(lambda: {'human': set(), 'fb': set(), 'humanNeg': set(), 'sat': set(), 'satHi': set(), 'satVisible': 0, 'satBlocked': 0, 'satTotal': 0})
for x in json.load(open('data/observations/field-reports.json')):
    k = x.get('spotKey') or x['locationName']; sl = x.get('seaLevel')
    if sl in ('BELOW', 'AT_EYE'): day[x['date']]['human'].add(k)
    elif sl in ('ABOVE', 'NONE'): day[x['date']]['humanNeg'].add(k)
for x in json.load(open('data/observations/fb-auto-reports.json')):
    if (x.get('confidence') or 0) < 0.6 or x.get('needsReview'): continue
    if x.get('seaLevel') in ('BELOW', 'AT_EYE'): day[x['date']]['fb'].add(x['spotKey'])
for f in sorted(glob.glob('data/observations/*-satellite.json')):
    d = f.split('/')[-1][:10]
    for x in json.load(open(f)):
        v = x['verdict']; day[d]['satTotal'] += 1
        if v in ('BLOCKED_ABOVE', 'BLOCKED_HIGH'): day[d]['satBlocked'] += 1; continue
        day[d]['satVisible'] += 1
        if v in ('SEA_CONFIRMED', 'SEA_MARGINAL'):
            day[d]['sat'].add(x['key'])
            top = x.get('cloudTopMedian_m'); alt = x.get('observerAlt') or 0
            if alt >= 2400 and (v == 'SEA_CONFIRMED' or (top is not None and top <= alt)): day[d]['satHi'].add(x['key'])
out = {}
for d in sorted(day):
    t = day[d]; hf = t['human'] | t['fb']
    out[d] = {'humanFb': sorted(hf), 'nHumanFb': len(hf), 'humanNeg': sorted(t['humanNeg'] - hf), 'sat': sorted(t['sat']), 'nSat': len(t['sat']),
              'nSatHi': len(t['satHi']), 'satVisible': t['satVisible'], 'satBlocked': t['satBlocked'], 'satTotal': t['satTotal'],
              'nAll': len(hf | t['sat']), 'all': sorted(hf | t['sat'])}
json.dump(out, open('data/analog-truth-g737d.json', 'w'), ensure_ascii=False, indent=1)
for d, t in out.items():
    if d >= '2026-08-15' and (t['nAll'] >= 3 or t['nHumanFb'] >= 2):
        print(d, f"người+FB {t['nHumanFb']:2d} vệ tinh {t['nSat']:2d}/{t['satVisible']:2d} nhìn được (che {t['satBlocked']:2d}) >=2400 {t['nSatHi']}  tổng {t['nAll']:2d}", ','.join(t['humanFb']))
