import pickle
from datetime import date
rows=pickle.load(open('rows.pkl','rb'))
V=[r for r in rows if r[3]['satVisible']>=25 and r[0]<date(2026,12,5)]
def rank(x):
    o=sorted(range(len(x)),key=lambda i:x[i]); r=[0]*len(x)
    i=0
    while i<len(o):
        j=i
        while j+1<len(o) and x[o[j+1]]==x[o[i]]: j+=1
        for k in range(i,j+1): r[o[k]]=(i+j)/2
        i=j+1
    return r
def sp(a,b):
    ra,rb=rank(a),rank(b); n=len(a); ma=sum(ra)/n; mb=sum(rb)/n
    c=sum((x-ma)*(y-mb) for x,y in zip(ra,rb)); va=sum((x-ma)**2 for x in ra)**.5; vb=sum((y-mb)**2 for y in rb)**.5
    return c/(va*vb)
y=[r[3]['nSat']/r[3]['satVisible'] for r in V]
yo=[(r,yy) for r,yy in zip(V,y) if r[0].month>=10]
out=[]
for k in rows[0][1]:
    a=sp([r[1][k] for r in V],y); b=sp([r[1][k] for r,_ in yo],[yy for _,yy in yo])
    # per-month
    pm={m:round(sp([r[1][k] for r in V if r[0].month==m],[yy for r,yy in zip(V,y) if r[0].month==m]),2) for m in (9,10,11)}
    out.append((abs(b),k,a,b,pm))
out.sort(reverse=True)
print('n',len(V),'Oct+',len(yo))
for o in out[:22]: print(f"{o[1]:20s} all {o[2]:+.2f} Oct+ {o[3]:+.2f} bymonth {o[4]}")
