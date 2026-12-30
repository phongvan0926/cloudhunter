"""g0896 ĐỢT 2: chấm một luật L3 trên nhãn mới, theo mục "đăng ký đợt 2" trong NHAT-KY 30/12/2026. Không gọi mạng.
  python3 scripts/g0896/tai.py 2026-12-31 2027-02-28 && npx vite-node scripts/g0896/xuat.ts 2026-12-31 2027-02-28 && python3 scripts/g0896/cham.py 2027-01-31
Tham số = ngày cuối nửa đầu. L1, L2 (đã bác) vẫn được tính nhưng KHÔNG dùng để quyết định. Kết quả đợt 1: data/g0896/dot1-ket-qua.txt."""
import json,os,sys,datetime,collections
import numpy as np
O=os.path.expanduser('~/.cache/ch-g0896/out/');MID=sys.argv[1];Rn=json.load(open(O+'run.json'));N=json.load(open(O+'nen.json'))
M=['gfs_seamless','icon_seamless','ukmo_seamless'];C=['HA_NOI','LANG_SON','HA_GIANG'];CHU='--nen-moi-ngay' in sys.argv   # nền gồm cả ngày có nhãn CÓ (đúng chữ đăng ký); mặc định bỏ, như holdout-core.ts
SEED=set()
D=lambda d,n:(datetime.date.fromisoformat(d)+datetime.timedelta(n)).isoformat()
def tb(q,v,ts):
    o=[]
    for c in C:
        h=q[c];ix={t:i for i,t in enumerate(h['time'])};x=[h[v][ix[t]] for t in ts if t in ix]
        if len(x)<len(ts) or any(a is None for a in x):return None
        o.append(np.mean(x))
    return float(np.mean(o))
sig={}
for d in sorted({f['date'] for f in N['fc']}):
    p=D(d,-1);ts=[f'{p}T{h}:00' for h in range(19,24)]+[f'{d}T00:00'];on=[];z=[];g=[]
    for m in M:
        q=Rn.get(p,{}).get(m);q0=Rn.get(D(d,-2),{}).get(m)
        if q:
            v=[tb(q,x,ts) for x in('temperature_850hPa','temperature_925hPa','relative_humidity_925hPa','relative_humidity_700hPa','geopotential_height_850hPa')]
            if None not in v:on.append((v[0]-v[1],v[2],v[3]));z.append(v[4])
        if q and q0:
            a,b=tb(q,'temperature_2m',[p+'T06:00']),tb(q0,'temperature_2m',[D(d,-2)+'T06:00'])
            if a is not None and b is not None:g.append(a-b)
    sig[d]=dict(nap=sum(a>=0 and b>=80 and c<50 for a,b,c in on)>=2 if len(on)>=2 else None,z=np.mean(z) if z else None,lanh=(np.mean(g)<=-2) if g else None,giam=float(np.mean(g)) if g else None,ct=[[round(float(y),1) for y in x] for x in on])
miss=[d for d in sig if sig[d]['nap'] is None or sig[d]['lanh'] is None]
print('ngày',len(sig),'thiếu số',miss);print('NẮP:',[d for d in sig if sig[d]['nap']]);print('LẠNH:',[d for d in sig if sig[d]['lanh']])
F={}
for f in N['fc']:
    s=sig[f['date']]
    if f['date'] in miss:continue
    ok=f['status'] not in('RAIN','CLEAR','UNKNOWN');v=sum(t is not None and t<f['obs']-100 for t in f['tops'])>=2
    F[f['date'],f['key']]=dict(old=f['old'],L1=f['old'] or bool(ok and v and s['nap']),L2=f['old'] or bool(ok and s['nap'] and f['obs']>=s['z']),L3=f['old'] or bool(ok and v and s['lanh']),st=f['status'],dH=f['dH'])
LB=[l for l in N['labels'] if (l['date'],l['key']) in F];pos={(l['date'],l['key']) for l in LB if l['y']}
lanhCo={d for d,_ in pos if sig[d]['lanh']}
if miss or len(lanhCo)<5 or len(LB)-len(pos)<10:print('CHƯA ĐỦ MẪU để quyết: ngày LẠNH có nhãn CÓ',len(lanhCo),'(cần 5), nhãn KHÔNG',len(LB)-len(pos),'(cần 10), ngày thiếu số',len(miss));sys.exit(3)
print('nhãn chấm được',len(LB),'có',len(pos),'ngày',len({l['date'] for l in LB}))
days=sorted({d for d,_ in F});di={d:i for i,d in enumerate(days)}
def stat(r,lab,fk,w=None):
    w=np.ones(len(days)) if w is None else w;co=kh=b=n=0;cs=collections.Counter()
    for l in lab:
        x=w[di[l['date']]];h=F[l['date'],l['key']][r]
        if l['y']:co+=x;b+=x*h;cs[l['key']]+=x
        else:kh+=x;n+=x*h
    s=W=0
    for k,c in cs.items():
        bg=fk.get(k)
        if bg is None or not c:continue
        ww=w[bg[0]];t=ww.sum()
        if t:s+=c*(ww*bg[1][r]).sum()/t;W+=c
    return co,kh,b,n,(b/co-s/W) if co and W else np.nan
def bgr(dd):
    o=collections.defaultdict(list)
    for (d,k),v in F.items():
        if d in dd and (CHU or (d,k) not in pos):o[k].append((di[d],v))
    return {k:(np.array([a for a,_ in v]),{r:np.array([x[r] for _,x in v],float) for r in('old','L1','L2','L3')}) for k,v in o.items()}
def tap(f):return [l for l in LB if f(l)],bgr({d for d in days if f({'date':d,'key':None})})
full=tap(lambda l:True);main=tap(lambda l:l['date'] not in SEED);h1=tap(lambda l:l['date']<=MID);h2=tap(lambda l:l['date']>MID and l['date'] not in SEED)
fan=[l for l in LB if l['key']=='FANSIPAN'];rg=np.random.default_rng(896);WT=[np.bincount(rg.integers(0,len(days),len(days)),minlength=len(days)).astype(float) for _ in range(2000)]
res={}
bo={r:[stat(r,*main,w) for w in WT] for r in('old','L1','L2','L3')}
for r in('old','L1','L2','L3'):
    a=stat(r,*full);m=stat(r,*main);x1,x2=stat(r,*h1),stat(r,*h2);fr=np.mean([v[r] for v in F.values()]);q=fr;fa=stat(r,fan,{})
    print(f"\n{r}: đủ kho bắt {a[2]:.0f}/{a[0]:.0f} nhầm {a[3]:.0f}/{a[1]:.0f}; bỏ ngày sinh luật {m[2]:.0f}/{m[0]:.0f} hơn nền {m[4]:+.3f}; khuyên đi {fr*100:.1f}%; Fansipan {fa[2]:.0f}/{fa[0]:.0f} nhầm {fa[3]:.0f}/{fa[1]:.0f}; nửa đầu {x1[2]:.0f}/{x1[0]:.0f} {x1[4]:+.3f}, nửa sau {x2[2]:.0f}/{x2[0]:.0f} {x2[4]:+.3f}")
    res[r]=dict(bat=a[2],co=a[0],nham=a[3],khong=a[1],batBo=m[2],coBo=m[0],honNen=m[4],khuyenDi=fr,nen=q)
    if r=='old':o=(a,m,x1,x2,q,fa);continue
    db=[(y[2]-x[2])/x[0] for x,y in zip(bo['old'],bo[r])];dn=[y[4]-x[4] for x,y in zip(bo['old'],bo[r])];lo=lambda v:float(np.nanpercentile(v,5 if r=='L3' else 1.67))
    doi=[l for l in LB if F[l['date'],l['key']][r]!=F[l['date'],l['key']]['old']];nd={l['date'] for l in doi if l['y'] and l['date'] not in SEED};oa,om,o1,o2,oq,of=o
    K={'K1':lo(db)>0,'K2':lo(dn)>0,'K3':a[3]<=oa[3]+1 and a[3]/a[1]<=.1,'K4':fa[2]/max(fa[0],1)-fa[3]/max(fa[1],1)>=of[2]/max(of[0],1)-of[3]/max(of[1],1),'K5':x1[4]>=o1[4] and x2[4]>=o2[4],'K6':len(nd)>=5,'K7':q-oq<=.05}
    print('  cận dưới bắt',round(lo(db),3),'hơn nền',round(lo(dn),3),'ngày cứu',sorted(nd),K,'=> ĐẠT' if all(K.values()) else '=> TRƯỢT');res[r]['K']={k:bool(v) for k,v in K.items()};res[r]['canDuoi']=[lo(db),lo(dn)]
    for l in doi:print('   ',l['date'],l['key'],'CÓ' if l['y'] else 'KHÔNG',l['src'],F[l['date'],l['key']]['st'],F[l['date'],l['key']]['dH'])
json.dump(dict(sig=sig,res=res),open(O+'ket-qua.json','w'),ensure_ascii=False,default=lambda x:x.item())
