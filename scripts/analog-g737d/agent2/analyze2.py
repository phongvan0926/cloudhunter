import pickle, statistics as st
from datetime import date
rows=pickle.load(open('rows.pkl','rb'))
def auc(pos,neg):
    s=n=0
    for a in pos:
        for b in neg: s+=1 if a>b else 0.5 if a==b else 0; n+=1
    return s/n if n else float('nan')
# visible set: satellite can judge (vis>=25), excluding 12-05
V=[r for r in rows if r[3]['satVisible']>=25 and r[0]<date(2026,12,5)]
print('visible days',len(V),'W',sum(r[2]['W'] for r in V))
for mo in (9,10,11,12):
    s=[r for r in V if r[0].month==mo]; print(mo,len(s),sum(r[2]['W'] for r in s))
keys=list(rows[0][1].keys())
res=[]
for k in keys:
    W=[r[1][k] for r in V if r[2]['W']]; N=[r[1][k] for r in V if not r[2]['W']]
    Vo=[r for r in V if r[0]>=date(2026,10,1)]
    W2=[r[1][k] for r in Vo if r[2]['W']]; N2=[r[1][k] for r in Vo if not r[2]['W']]
    res.append((abs(auc(W2,N2)-.5),k,auc(W,N),auc(W2,N2),st.median(W2),st.median(N2)))
res.sort(reverse=True)
print('feat AUC(all vis) AUC(vis,Oct+) medW medNot (Oct+)')
for r in res[:30]: print(f"{r[1]:22s} {r[2]:.2f} {r[3]:.2f} {r[4]:8.1f} {r[5]:8.1f}")
