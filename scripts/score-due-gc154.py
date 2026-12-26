"""Chấm MỘT lần các giả thuyết đã đến hạn hoặc đủ dữ liệu (phiếu gc154, 26/12/2026). Tiêu chí đăng ký trước trong NHAT-KY:
bóng 6 mô hình bản tuần (gf1b7, 27/11), hướng A bản tuần (g148e, 30/11), HM (g61ca, 12/12: chỉ đếm điều kiện).
Chỉ đọc kho, nhãn tới 26/12/2026. Chạy: python3 scripts/score-due-gc154.py"""
import json, glob, random, collections
D = 'data/observations'; END = '2026-12-26'
L = lambda p: json.load(open(p))
lab = {}
for fn in glob.glob(D + '/*-satellite.json'):
    for o in L(fn):
        if o['verdict'] not in ('BLOCKED_ABOVE', 'NO_DATA'): lab[o['key'], o['date']] = ('SAT', o['verdict'] in ('SEA_CONFIRMED', 'SEA_MARGINAL'))
for l in L('data/holdout/gc154-labels.json'): lab[l['key'], l['date']] = ('NGUOI', l['truth'] == 'SEA')
wk = collections.defaultdict(dict)
for fn in glob.glob(D + '/far/*-week.json'):
    for s in L(fn)['spots']:
        for d in s['days']: wk[s['key'], d['date']][d['lead']] = d
def boot(rows, f, n=2000, seed=154):
    r = random.Random(seed); by = collections.defaultdict(list)
    for x in rows: by[x[0]].append(x)
    days = sorted(by); v = []
    for _ in range(n):
        y = f([x for d in r.choices(days, k=len(days)) for x in by[d]])
        if y is not None: v.append(y)
    v.sort(); return (round(v[int(.05 * len(v))], 2), round(v[int(.95 * len(v)) - 1], 2)) if v else None
print('== Bóng 6 mô hình bản tuần, lead 1-5 (hàng: ngày, ✓ 3 mô hình, ✓ 6 mô hình, sự thật)')
def prec(rows, i):
    y = [x for x in rows if x[i]]; return sum(x[3] for x in y) / len(y) if y else None
for src in ('NGUOI', 'SAT'):
    rows = [(k[1], c['worthGoing'], c['shadow']['worthGoing'], lab[k][1]) for k, v in sorted(wk.items()) if k[1] <= END and k in lab and lab[k][0] == src
            for l, c in v.items() if l <= 5 and c.get('shadow') and c['shadow'].get('worthGoing') is not None]
    b3, b6 = (sum(x[i] and x[3] for x in rows) for i in (1, 2))
    p3, p6 = prec(rows, 1), prec(rows, 2)
    ok = p3 is not None and p6 is not None and p6 > p3 and b6 >= b3 * 2 / 3
    diff = lambda r: None if prec(r, 1) is None or prec(r, 2) is None else prec(r, 2) - prec(r, 1)
    print(src, 'ô', len(rows), 'ngày', len({x[0] for x in rows}), 'có', sum(x[3] for x in rows), '| báo ✓ 3mh', sum(x[1] for x in rows), 'trúng', b3, '| báo ✓ 6mh', sum(x[2] for x in rows), 'trúng', b6,
          '| độ chính xác', p3 and round(p3, 3), '->', p6 and round(p6, 3), 'khoảng 90% của hiệu', boot(rows, diff), '=>', 'ĐẠT' if ok else 'TRƯỢT', '| ô đổi', sum(x[1] != x[2] for x in rows), '(thêm ✓ %d, bớt ✓ %d)' % (sum(x[2] and not x[1] for x in rows), sum(x[1] and not x[2] for x in rows)))
print('== Hướng A: số lần chụp trước (lead 2-7) đã báo ✓, ngày đích từ 01/12')
for src in ('NGUOI', 'SAT'):
    rows = [(k[1], min(2, sum(c['worthGoing'] for l, c in v.items() if l >= 2)), lab[k][1]) for k, v in sorted(wk.items())
            if '2026-12-01' <= k[1] <= END and k in lab and lab[k][0] == src and any(l >= 2 for l in v)]
    rate = [(sum(x[2] for x in rows if x[1] == g), sum(x[1] == g for x in rows)) for g in (0, 1, 2)]
    def pe(r):
        p = [x[1] >= 1 for x in r if x[2]]; q = [x[1] >= 1 for x in r if not x[2]]; return sum(p) / len(p) - sum(q) / len(q) if p and q else None
    t = [a / b if b else None for a, b in rate]; mono = None not in t and t[0] < t[1] < t[2]
    print(src, 'cặp', len(rows), 'tỉ lệ có theo nhóm 0/1/>=2:', ' '.join(f'{a}/{b}' for a, b in rate), '| Peirce k>=1', round(pe(rows), 2), 'khoảng 90%', boot(rows, pe), '=>', 'tăng đơn điệu' if mono else 'KHÔNG tăng đơn điệu')
print('== HM: điều kiện chấm (>= 12 dòng, mỗi nhánh >= 4)')
hi = lo = 0; every = []
for fn in sorted(glob.glob(D + '/2026-12-*-forecast.json')):
    j = L(fn)
    if j['date'] > END: continue
    for s in j['spots']:
        r = s.get('rhMorn')
        if r is None or s['status'] != 'DISSIPATING': continue
        every.append(r)
        if lab.get((s['key'], j['date']), ('',))[0] == 'NGUOI':
            if r >= 75: hi += 1
            else: lo += 1
print('có nhãn: >= 75:', hi, '| < 75:', lo, '| mọi dòng DISSIPATING:', len(every), 'trong đó < 75:', sum(x < 75 for x in every), '=>', 'đủ' if min(hi, lo) >= 4 else 'CHƯA đủ, không chấm')
