from features import *
import sys
rows=[]
d=date(2026,8,20)
while d<=date(2026,12,5):
    k=d.isoformat()
    if k in T:
        f=feats(d); lab=label(T[k]); rows.append((d,f,lab,T[k]))
    d+=timedelta(1)
print('n days with truth',len(rows))
import collections
for L in ('WH','WS','W','NEG'):
    c=collections.Counter(r[0].month for r in rows if r[2][L] and r[0]!=date(2026,12,5)); print(L, sum(c.values()), dict(c))
OTH=[r for r in rows if not r[2]['W'] and not r[2]['NEG']]
print('OTHER',len(OTH))
keys=list(rows[0][1].keys())
ev=[r for r in rows if r[0]!=date(2026,12,5)]
def auc(pos,neg):
    s=0;n=0
    for a in pos:
        for b in neg: s+= 1 if a>b else 0.5 if a==b else 0; n+=1
    return s/n if n else None
res=[]
for k in keys:
    W=[r[1][k] for r in ev if r[2]['W'] and r[1][k] is not None]
    N=[r[1][k] for r in ev if r[2]['NEG'] and r[1][k] is not None]
    O=[r[1][k] for r in ev if not r[2]['W'] and r[1][k] is not None]
    a=auc(W,N); a2=auc(W,O)
    res.append((abs(a-0.5),k,a,a2,st.median(W),st.median(N),st.median(O)))
res.sort(reverse=True)
print(f"{'feat':22s} AUC_W_vs_NEG AUC_W_vs_notW medW medNEG mednotW")
for r in res: print(f"{r[1]:22s} {r[2]:.2f} {r[3]:.2f} {r[4]:8.1f} {r[5]:8.1f} {r[6]:8.1f}")
import pickle; pickle.dump(rows,open('rows.pkl','wb'))
