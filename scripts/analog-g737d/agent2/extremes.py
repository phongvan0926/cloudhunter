import pickle
from datetime import date
rows=pickle.load(open('rows.pkl','rb'))
END=date(2026,12,5)
P=[r for r in rows if r[0]<END]
for k,th,op in (('RHdiff850_700_mtn',40,'>='),('RH700_mtn',45,'<'),('dp24_hn',-3,'<='),('v925_hn',22,'>=')):
    s=[r for r in P if (r[1][k]>=th if op=='>=' else r[1][k]<th)]
    print(k,op,th,'n',len(s), 'rank of 05/12 among', len(P), sum(1 for r in P if r[1][k]>=[x for x in rows if x[0]==END][0][1][k]))
    for r in s: print('   ',r[0],f"{r[1][k]:.1f}",'W' if r[2]['W'] else ('NEG' if r[2]['NEG'] else '-'),'H',r[3]['nHumanFb'],'sat',r[3]['nSat'],'/',r[3]['satVisible'],'neg',r[3]['humanNeg'])
