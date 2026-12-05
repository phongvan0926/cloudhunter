import pickle
from datetime import date
rows=pickle.load(open('rows.pkl','rb'))
END=date(2026,12,5)
U=[r for r in rows if r[0]<END and (r[2]['W'] or r[3]['satVisible']>=25)]
RULES={
 'A: RH925_mtn>=92': lambda f: f['RH925_mtn']>=92,
 'B: cllow_mtn>=45': lambda f: f['cllow_mtn']>=45,
 'C: RH925_mtn>=92 & RH850-RH700>=15': lambda f: f['RH925_mtn']>=92 and f['RHdiff850_700_mtn']>=15,
 'D: RH925_mtn>=92 & p_hn>=1013.5': lambda f: f['RH925_mtn']>=92 and f['p_hn']>=1013.5,
 'E: cllow_mtn>=45 & RH700_mtn<75': lambda f: f['cllow_mtn']>=45 and f['RH700_mtn']<75,
}
def tab(S,fn):
    tp=sum(1 for r in S if fn(r[1]) and r[2]['W']); fp=sum(1 for r in S if fn(r[1]) and not r[2]['W'])
    fn_=sum(1 for r in S if not fn(r[1]) and r[2]['W']); tn=len(S)-tp-fp-fn_
    return tp,fp,fn_,tn
for name,fn in RULES.items():
    print(name)
    for lab,S in (('Sep',[r for r in U if r[0].month==9]),('Oct',[r for r in U if r[0].month==10]),('Nov-Dec',[r for r in U if r[0].month>=11]),('Oct-Dec',[r for r in U if r[0].month>=10])):
        tp,fp,fn_,tn=tab(S,fn)
        print(f"   {lab:8s} n={len(S):2d} on:{tp+fp:2d} W|on={tp}/{tp+fp} W|off={fn_}/{fn_+tn}  NEGstrict|on={sum(1 for r in S if fn(r[1]) and r[2]['NEG'])}")
# surge bins Oct-Dec
print('days since NE surge (Oct-Dec, U):')
S=[r for r in U if r[0].month>=10]
for lo,hi in ((0,1),(1,3),(3,6),(6,10),(10,99)):
    s=[r for r in S if lo<=r[1]['days_since_surge']<hi]; print(f"  {lo}-{hi-1}: W {sum(r[2]['W'] for r in s)}/{len(s)}")
# dp72
for lo,hi in ((-99,-2),(-2,0),(0,2),(2,99)):
    s=[r for r in S if lo<=r[1]['dp72_hn']<hi]; print(f"  dp72_hn [{lo},{hi}): W {sum(r[2]['W'] for r in s)}/{len(s)}")
print('--- rule F: RH850_mtn>=88 & RH700_mtn<50 (all truth days, not only U)')
P=[r for r in rows if r[0]<END]
for r in P:
    f=r[1]
    if f['RH850_mtn']>=88 and f['RH700_mtn']<50:
        t=r[3]; print('  ',r[0],'W' if r[2]['W'] else ('NEG' if r[2]['NEG'] else '-'),'H',t['nHumanFb'],'sat',t['nSat'],'/',t['satVisible'],'neg',t['humanNeg'])
