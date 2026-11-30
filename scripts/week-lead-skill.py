"""Kỹ năng bản chụp tuần theo lead 1..7 so với bản hằng ngày trên CÙNG cặp (điểm, ngày), tách người đi+FB với vệ tinh.
Phiếu g148e 30/11/2026 (agent đo độc lập). Chỉ đọc kho, 0 gọi mạng. Chạy: python3 scripts/week-lead-skill.py (từ gốc repo).
Kết quả đo 30/11: docs/ban-tuan-theo-lead.md."""
import json,glob,os,math,collections
D='data/observations'
def L(p): return json.load(open(p))
fc={}
for fn in glob.glob(D+'/*-forecast.json'):
    j=L(fn); fc[j['date']]={s['key']:s for s in j['spots']}
wk=collections.defaultdict(dict)  # (key,date)->lead->cell
caps={}
for fn in glob.glob(D+'/far/*-week.json'):
    j=L(fn)
    for s in j['spots']:
        for d in s['days']:
            wk[(s['key'],d['date'])][d['lead']]=dict(d,cap=j['capturedOn'])
# labels per calibrate
lab={}
for fn in glob.glob(D+'/*-satellite.json'):
    for o in L(fn):
        if o['verdict'] in ('BLOCKED_ABOVE','NO_DATA'): continue
        lab[(o['key'],o['date'])]=('SAT', o['verdict'] in ('SEA_CONFIRMED','SEA_MARGINAL'), o['verdict'])
for r in L(D+'/fb-auto-reports.json'):
    if r['seaLevel']=='UNKNOWN' or r.get('needsReview') or r['confidence']<0.6: continue
    if r.get('timeOfDay') and r['timeOfDay']!='DAWN': continue
    lab[(r['spotKey'],r['date'])]=('FB', r['seaLevel'] in ('BELOW','AT_EYE'), f"{r['seaLevel']} {r.get('thickness') or ''} tin {r['confidence']} \"{(r.get('evidence') or [{}])[0].get('text','')[:70]}\"")
for r in L(D+'/field-reports.json'):
    k=r.get('spotKey')
    if not k: continue
    pos=r['seaLevel'] in ('BELOW','AT_EYE')
    t=r.get('timeOfDay')
    if t and t!='DAWN' and not (pos and t!='NIGHT'): continue
    lab[(k,r['date'])]=('HUMAN', pos, f"{r['seaLevel']} [{r.get('source')}] {(r.get('note') or '')[:90]}")
def wilson(k,n,z=1.96):
    if n==0: return (float('nan'),)*2
    p=k/n; den=1+z*z/n; c=(p+z*z/(2*n))/den; h=z*math.sqrt(p*(1-p)/n+z*z/(4*n*n))/den
    return (max(0,c-h),min(1,c+h))
def stats(pairs):
    tp=sum(1 for p,t in pairs if p and t); fn=sum(1 for p,t in pairs if not p and t)
    fp=sum(1 for p,t in pairs if p and not t); tn=sum(1 for p,t in pairs if not p and not t)
    n=len(pairs); return n,tp,fn,fp,tn
def fmt(x):
    n,tp,fn,fp,tn=x
    if n==0: return '| 0 | | | | | | | | |'
    base=(tp+fp)/n
    sens=f"{tp}/{tp+fn}={tp/(tp+fn):.0%} [{wilson(tp,tp+fn)[0]:.0%}-{wilson(tp,tp+fn)[1]:.0%}]" if tp+fn else '-'
    prec=f"{tp}/{tp+fp}={tp/(tp+fp):.0%} [{wilson(tp,tp+fp)[0]:.0%}-{wilson(tp,tp+fp)[1]:.0%}]" if tp+fp else '-'
    fpr=f"{fp}/{fp+tn}={fp/(fp+tn):.0%}" if fp+tn else '-'
    acc=(tp+tn)/n
    return f"| {n} | {base:.0%} | {tp} | {fn} | {fp} | {tn} | {sens} | {prec} | {fpr} | {acc:.0%} |"
out=[]
H="| nguồn đọc | n | tỉ lệ báo đáng đi | trúng | bỏ sót | báo nhầm | từ chối đúng | độ nhạy [95% Wilson] | độ chính xác khi báo có | tỉ lệ báo nhầm/ngày không | đúng tổng |\n|---|---|---|---|---|---|---|---|---|---|---|"
for grp,srcs in (('NGƯỜI ĐI + FB đủ tin',('HUMAN','FB')),('VỆ TINH (không có nhãn người/FB)',('SAT',))):
    out.append(f"\n### {grp}\n")
    keys=[k for k,v in lab.items() if v[0] in srcs and k in wk]
    pos=sum(lab[k][1] for k in keys)
    out.append(f"Cặp (điểm, ngày) có nhãn và có ít nhất một ô bản tuần: {len(keys)} ({pos} có biển mây). Ngày: {min(k[1] for k in keys)} .. {max(k[1] for k in keys)}, số ngày khác nhau {len(set(k[1] for k in keys))}, số điểm {len(set(k[0] for k in keys))}.\n")
    out.append(H)
    for lead in range(1,8):
        S=[k for k in keys if lead in wk[k] and k[0] in fc.get(k[1],{}) and 'worthGoing' in fc[k[1]][k[0]] and fc[k[1]][k[0]].get('deltaH',0) is not None or (lead in wk[k] and k[0] in fc.get(k[1],{}) and 'worthGoing' in fc[k[1]][k[0]])]
        S=list(dict.fromkeys(S))
        w=[(wk[k][lead]['worthGoing'],lab[k][1]) for k in S]
        d=[(bool(fc[k[1]][k[0]]['worthGoing']),lab[k][1]) for k in S]
        out.append(f"| tuần lead {lead} "+fmt(stats(w)))
        out.append(f"| hằng ngày, cùng tập "+fmt(stats(d)))
    # common set all 7 leads
    C=[k for k in keys if all(l in wk[k] for l in range(1,8)) and k[0] in fc.get(k[1],{})]
    out.append(f"\nTập CHUNG (có đủ 7 lead + bản hằng ngày): n={len(C)}, có biển mây {sum(lab[k][1] for k in C)}\n")
    out.append(H)
    out.append("| hằng ngày "+fmt(stats([(bool(fc[k[1]][k[0]]['worthGoing']),lab[k][1]) for k in C])))
    for lead in range(1,8):
        out.append(f"| tuần lead {lead} "+fmt(stats([(wk[k][lead]['worthGoing'],lab[k][1]) for k in C])))
    out.append("| HOẶC bất kỳ lead 1-7 "+fmt(stats([(any(wk[k][l]['worthGoing'] for l in range(1,8)),lab[k][1]) for k in C])))
    out.append("| đa số >= 4/7 lead "+fmt(stats([(sum(wk[k][l]['worthGoing'] for l in range(1,8))>=4,lab[k][1]) for k in C])))
    out.append("| lead 1-3 có >= 2 "+fmt(stats([(sum(wk[k][l]['worthGoing'] for l in range(1,4))>=2,lab[k][1]) for k in C])))
    if srcs!=('SAT',):
        # ca list
        out.append("\n#### Ca có biển mây, hằng ngày BỎ SÓT nhưng bản tuần có lead báo đáng đi\n")
        for k in sorted(keys,key=lambda k:(k[1],k[0])):
            if not lab[k][1] or k[0] not in fc.get(k[1],{}): continue
            dd=fc[k[1]][k[0]]
            if dd['worthGoing']: continue
            ws={l:c for l,c in wk[k].items()}
            if any(c['worthGoing'] for c in ws.values()):
                cells=' '.join(f"L{l}:{c['status'][:4]}{c['score']}{'*' if c['worthGoing'] else ''}" for l,c in sorted(ws.items()))
                out.append(f"- {k[1]} {k[0]} [{lab[k][0]}] {lab[k][2]} | hằng ngày {dd['status']} {dd['score']} | tuần {cells}")
        out.append("\n#### Ca có biển mây, CẢ hằng ngày lẫn mọi lead tuần đều bỏ sót\n")
        for k in sorted(keys,key=lambda k:(k[1],k[0])):
            if not lab[k][1] or k[0] not in fc.get(k[1],{}): continue
            dd=fc[k[1]][k[0]]
            if dd['worthGoing'] or any(c['worthGoing'] for c in wk[k].values()): continue
            cells=' '.join(f"L{l}:{c['status'][:4]}{c['score']}" for l,c in sorted(wk[k].items()))
            out.append(f"- {k[1]} {k[0]} [{lab[k][0]}] {lab[k][2][:60]} | hằng ngày {dd['status']} {dd['score']} | tuần {cells}")
        out.append("\n#### Ca KHÔNG có biển mây mà bản tuần ở lead nào đó báo đáng đi (báo nhầm)\n")
        for k in sorted(keys,key=lambda k:(k[1],k[0])):
            if lab[k][1]: continue
            ws=wk[k]
            if any(c['worthGoing'] for c in ws.values()):
                dd=fc.get(k[1],{}).get(k[0])
                cells=' '.join(f"L{l}:{c['status'][:4]}{c['score']}{'*' if c['worthGoing'] else ''}" for l,c in sorted(ws.items()))
                out.append(f"- {k[1]} {k[0]} [{lab[k][0]}] {lab[k][2][:80]} | hằng ngày {dd['status']+' '+str(dd['score'])+(' *' if dd['worthGoing'] else '') if dd else 'không có'} | tuần {cells}")
        out.append("\n#### Ca có biển mây mà hằng ngày ĐÚNG (đáng đi)\n")
        for k in sorted(keys,key=lambda k:(k[1],k[0])):
            if not lab[k][1] or k[0] not in fc.get(k[1],{}): continue
            dd=fc[k[1]][k[0]]
            if not dd['worthGoing']: continue
            cells=' '.join(f"L{l}:{c['status'][:4]}{c['score']}{'*' if c['worthGoing'] else ''}" for l,c in sorted(wk[k].items()))
            out.append(f"- {k[1]} {k[0]} [{lab[k][0]}] | hằng ngày {dd['status']} {dd['score']} * | tuần {cells}")
# overall base rate of worthGoing by lead across ALL cells (no labels)
out.append("\n### Tỉ lệ ô 'đáng đi' theo lead trên TOÀN BỘ ô bản tuần (không cần nhãn)\n")
cnt=collections.defaultdict(lambda:[0,0])
for k,v in wk.items():
    for l,c in v.items(): cnt[l][0]+=c['worthGoing']; cnt[l][1]+=1
dn=[0,0]
for d,m in fc.items():
    if d<'2026-10-31': continue
    for s in m.values():
        if s['key'] in {k[0] for k in wk}: dn[0]+=bool(s.get('worthGoing')); dn[1]+=1
out.append("| lead | ô | đáng đi | tỉ lệ |\n|---|---|---|---|")
for l in sorted(cnt): out.append(f"| {l} | {cnt[l][1]} | {cnt[l][0]} | {cnt[l][0]/cnt[l][1]:.1%} |")
out.append(f"| hằng ngày (từ 31/10, điểm miền Bắc) | {dn[1]} | {dn[0]} | {dn[0]/dn[1]:.1%} |")
# Hang Kia
out.append("\n### Hang Kia (HANG_KIA_PA_CO) mọi ô 20/11-30/11\n")
for d in sorted({k[1] for k in wk if k[0]=='HANG_KIA_PA_CO' and '2026-11-20'<=k[1]<='2026-11-30'}):
    k=('HANG_KIA_PA_CO',d); dd=fc.get(d,{}).get(k[0])
    cells=' '.join(f"L{l}:{c['status'][:4]}{c['score']}/dH{c['deltaH']}/ag{c['agreement']}{'*' if c['worthGoing'] else ''}" for l,c in sorted(wk[k].items()))
    out.append(f"- {d} nhãn={lab.get(k,('-',None,''))[:2]} | hằng ngày {dd['status']+' '+str(dd['score'])+' dH'+str(dd.get('deltaH'))+(' *' if dd['worthGoing'] else '') if dd else '-'} | {cells}")
print('\n'.join(out))

# --- phần 2: Peirce (độ nhạy - tỉ lệ báo nhầm) + bootstrap theo NGÀY
import random
random.seed(1)
def pss(pairs):
    n,tp,fn,fp,tn=stats(pairs)
    if tp+fn==0 or fp+tn==0: return None
    return tp/(tp+fn)-fp/(fp+tn)
def boot(items, f, B=2000):
    byd=collections.defaultdict(list)
    for d,pr in items: byd[d].append(pr)
    days=list(byd); vals=[]
    for _ in range(B):
        s=[pr for d in random.choices(days,k=len(days)) for pr in byd[d]]
        v=f(s)
        if v is not None: vals.append(v)
    vals.sort(); return vals[int(.025*len(vals))], vals[int(.975*len(vals))]
print("\n### Điểm kỹ năng Peirce = độ nhạy - tỉ lệ báo nhầm (0 = không phân biệt được), CI bootstrap theo ngày, B=2000\n")
print("| nguồn | lead | n | PSS tuần [CI] | PSS hằng ngày cùng tập [CI] |\n|---|---|---|---|---|")
for grp,srcs in (('người đi+FB',('HUMAN','FB')),('vệ tinh',('SAT',))):
    keys=[k for k,v in lab.items() if v[0] in srcs and k in wk]
    for lead in range(1,8):
        S=[k for k in keys if lead in wk[k] and k[0] in fc.get(k[1],{})]
        w=[(k[1],(wk[k][lead]['worthGoing'],lab[k][1])) for k in S]
        d=[(k[1],(bool(fc[k[1]][k[0]]['worthGoing']),lab[k][1])) for k in S]
        pw=pss([x for _,x in w]); pd=pss([x for _,x in d])
        bw=boot(w,pss); bd=boot(d,pss)
        print(f"| {grp} | {lead} | {len(S)} | {pw:+.2f} [{bw[0]:+.2f}..{bw[1]:+.2f}] | {pd:+.2f} [{bd[0]:+.2f}..{bd[1]:+.2f}] |")
# lead1 vs daily identical
same=tot=0
for (k,d),v in wk.items():
    if 1 in v and k in fc.get(d,{}):
        tot+=1; same+= (v[1]['status']==fc[d][k]['status'] and v[1]['score']==fc[d][k]['score'])
print(f"\nLead 1 bản tuần trùng y hệt (status+score) bản hằng ngày: {same}/{tot}")
# flip rate across consecutive leads
fl=[0,0]
for v in wk.values():
    for l in range(1,7):
        if l in v and l+1 in v: fl[1]+=1; fl[0]+= v[l]['worthGoing']!=v[l+1]['worthGoing']
print(f"Ô đổi kết luận đáng đi giữa hai lead liền nhau: {fl[0]}/{fl[1]} = {fl[0]/fl[1]:.1%}")
# persistence of worthGoing true: among cells with lead>=5 worthGoing, how many still true at lead1
a=b=0
for v in wk.values():
    if 1 in v and any(v.get(l,{}).get('worthGoing') for l in (5,6,7)):
        a+=1; b+=v[1]['worthGoing']
print(f"Ô có lead 5-7 báo đáng đi: {a}; còn đáng đi ở lead 1: {b} ({b/a:.0%})")
