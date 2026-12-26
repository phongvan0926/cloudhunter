"""N (g2598) và H (g737d): đủ điều kiện chấm sớm thì chấm MỘT lần theo tiêu chí (a)(b) đã đăng ký. Phiếu gc154. 0 gọi mạng."""
import json, collections
R = json.load(open('data/observations/regional-days.json'))['days']; END = '2026-12-26'
lab = [l for l in json.load(open('data/holdout/gc154-labels.json')) if l['date'] <= END]
P = ('SAPA', 'MU_CANG_CHAI', 'MOC_CHAU', 'HA_GIANG'); mean = lambda v: sum(v) / len(v)
def N(d): return sum(R[d][p]['rh925'] >= 89 and R[d][p]['rh850'] >= 89 and R[d][p]['midNight'] <= 10 for p in P if p in R[d]) >= 2
HR = json.load(open('data/holdout/gc154-h-0206.json'))['days']   # đúng định nghĩa đăng ký: trung bình 02-06h của 4 ô
def H(d): return all(mean([x[i] for p in P for x in HR[d][p]]) >= 45 if i == 0 else mean([x[i] for p in P for x in HR[d][p]]) < 50 for i in (0, 1))
print('regional-days tới', max(R))
for name, f, a, need in (('N', N, '2026-12-03', 10), ('H', H, '2026-12-06', 8)):
    days = [d for d in sorted(HR if f is H else R) if a <= d <= END]; on = {d for d in days if f(d)}
    L = [l for l in lab if l['date'] in days]; wide = {d for d, n in collections.Counter(l['date'] for l in L if l['truth'] == 'SEA').items() if n >= 3}
    onl = {l['date'] for l in L} & on
    print(f'{name}: {len(days)} ngày, bật {len(on)}, bật có nhãn {len(onl)} (cần {need})', '=> chưa đủ' if len(onl) < need else '=> đủ, chấm')
    if len(onl) < need: continue
    off = set(days) - on; x, y = len(wide & on) / len(on), len(wide & off) / max(1, len(off))
    pon = [l['truth'] == 'SEA' for l in L if l['date'] in on]; pof = [l['truth'] == 'SEA' for l in L if l['date'] in off]
    A = x >= 2 * y and len(wide & on) >= 3; B = bool(pof) and mean(pon) - mean(pof) >= .15 and len(pon) >= 15
    print(f'  ngày diện rộng: bật {len(wide & on)}/{len(on)}, tắt {len(wide & off)}/{len(off)} -> (a)', 'ĐẠT' if A else 'TRƯỢT', f'| điểm-ngày có: bật {sum(pon)}/{len(pon)}, tắt {sum(pof)}/{len(pof)} -> (b)', 'ĐẠT' if B else 'TRƯỢT')
