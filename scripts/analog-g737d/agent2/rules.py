import pickle, statistics as st, itertools
from datetime import date
rows=pickle.load(open('rows.pkl','rb'))
END=date(2026,12,5)
U=[r for r in rows if r[0]<END and (r[2]['W'] or r[3]['satVisible']>=25)]
# exclude confounded-by-visibility features (high cloud / RH500) from rule search
EXCL={'clhigh_hn','clhigh_mtn','clmh_mtn','RH500_mtn','RH500_hn','sw1_mtn','days_since_surge'}
keys=[k for k in rows[0][1] if k not in EXCL]
print('U',len(U),'pos',sum(r[2]['W'] for r in U))
def qs(vals,n=9):
    v=sorted(vals); return sorted(set(v[int(len(v)*i/(n+1))] for i in range(1,n+1)))
def conds(S):
    out=[]
    for k in keys:
        for t in qs([r[1][k] for r in S]):
            out.append((k,'>=',t)); out.append((k,'<',t))
    return out
def ok(r,c):
    k,op,t=c; x=r[1][k]; return x>=t if op=='>=' else x<t
def score(S,cs):
    tp=fp=fn=tn=0
    for r in S:
        p=all(ok(r,c) for c in cs); y=r[2]['W']
        tp+=p and y; fp+=p and not y; fn+=(not p) and y; tn+=(not p) and not y
    return tp,fp,fn,tn
def J(s):
    tp,fp,fn,tn=s; return tp/(tp+fn+1e-9)+tn/(tn+fp+1e-9)-1
def best1(S):
    return max(((J(score(S,[c])),[c]) for c in conds(S)),key=lambda x:x[0])
def best2(S, top=25):
    C=conds(S); sc=sorted(((J(score(S,[c])),c) for c in C),reverse=True,key=lambda x:x[0])[:top]
    best=(-1,None)
    for (_,a),(_,b) in itertools.combinations(sc,2):
        if a[0]==b[0]: continue
        j=J(score(S,[a,b]))
        if j>best[0]: best=(j,[a,b])
    return best
if __name__=='__main__':
    C=conds(U); sc=sorted(((J(score(U,[c])),c,score(U,[c])) for c in C),reverse=True,key=lambda x:x[0])
    seen=set(); print('top single rules (full data, in-sample):')
    for j,c,s in sc:
        if c[0] in seen: continue
        seen.add(c[0]); print(f"  {c[0]} {c[1]} {c[2]:.1f}  J={j:.2f} TP{s[0]} FP{s[1]} FN{s[2]} TN{s[3]}")
        if len(seen)>=12: break
    j,cs=best2(U); print('best pair in-sample', cs, round(j,2), score(U,cs))
    # CV: leave-one-week-out
    weeks=sorted(set(r[0].isocalendar()[1] for r in U))
    for name,fn in (('1 cond',best1),('2 cond',best2)):
        tot=[0,0,0,0]; picks=[]
        for w in weeks:
            tr=[r for r in U if r[0].isocalendar()[1]!=w]; te=[r for r in U if r[0].isocalendar()[1]==w]
            j,cs=fn(tr); s=score(te,cs); tot=[a+b for a,b in zip(tot,s)]; picks.append(tuple(c[0] for c in cs))
        from collections import Counter
        print(name,'LOWO TP FP FN TN',tot,'J',round(J(tot),2),Counter(picks).most_common(4))
    # halves
    mid=date(2026,10,25)
    A=[r for r in U if r[0]<mid]; B=[r for r in U if r[0]>=mid]
    for name,fn in (('1 cond',best1),('2 cond',best2)):
        for tr,te,lab in ((A,B,'train early->late'),(B,A,'train late->early')):
            j,cs=fn(tr); s=score(te,cs); print(name,lab,cs,'test',s,'J',round(J(s),2))
