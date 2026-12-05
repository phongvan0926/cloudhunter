import pickle
from datetime import date
rows=pickle.load(open('rows.pkl','rb')); END=date(2026,12,5)
P=[r for r in rows if r[0]<END]
for name,fn in (('G: RH925_mtn>=92 & RH700_mtn<50',lambda f:f['RH925_mtn']>=92 and f['RH700_mtn']<50),
                ('H: cllow_mtn>=45 & RH700_mtn<50',lambda f:f['cllow_mtn']>=45 and f['RH700_mtn']<50)):
    print(name)
    for r in P:
        if fn(r[1]):
            t=r[3]; print('  ',r[0],'W' if r[2]['W'] else ('NEG' if r[2]['NEG'] else '-'),'H',t['nHumanFb'],'sat',t['nSat'],'/',t['satVisible'],'hi',t['nSatHi'],'neg',t['humanNeg'], f"RH925={r[1]['RH925_mtn']:.0f} RH850={r[1]['RH850_mtn']:.0f} RH700={r[1]['RH700_mtn']:.0f} cllow={r[1]['cllow_mtn']:.0f}")
    f5=[r for r in rows if r[0]==END][0][1]; print('  05/12 fires:',fn(f5))
