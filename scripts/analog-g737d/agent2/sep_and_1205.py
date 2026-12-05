import pickle, statistics as st, math
from datetime import date
rows=pickle.load(open('rows.pkl','rb'))
END=date(2026,12,5)
U=[r for r in rows if r[0]<END and (r[2]['W'] or r[3]['satVisible']>=25)]
B=lambda f: f['cllow_mtn']>=45
ks=['T850','T700','RH700_mtn','RH500_mtn','clmid_mtn','clhigh_mtn','lapse700_850_mtn','inv850_925_hn','rain1_mtn','ws850_mtn','tdd2m_mtn','RH925_mtn']
g={'Sep B-on':[r for r in U if r[0].month==9 and B(r[1])],'Oct-Dec B-on W':[r for r in U if r[0].month>=10 and B(r[1]) and r[2]['W']],'Oct-Dec B-on notW':[r for r in U if r[0].month>=10 and B(r[1]) and not r[2]['W']]}
print('group'.ljust(20),' '.join(k[:9].rjust(9) for k in ks))
for n,s in g.items(): print(f"{n:17s}{len(s):3d}",' '.join(f"{st.median([r[1][k] for r in s]):9.1f}" for k in ks))
print('Oct-Dec B-on notW days:',[ (r[0].isoformat(),r[3]['nSat'],r[3]['satVisible'],r[3]['nHumanFb']) for r in g['Oct-Dec B-on notW']])
# 12-05
r5=[r for r in rows if r[0]==END][0]; f5=r5[1]
show=['p_hn','dp24_hn','dp72_hn','p_ls','dp24_ls','T850','dT850_24','dT850_72','T700','RH925_mtn','RH850_mtn','RH700_mtn','RH500_mtn','RHdiff850_700_mtn','cllow_mtn','clmid_mtn','clhigh_mtn','inv850_925_hn','lapse700_850_mtn','v925_hn','u925_hn','ws925_hn','ws850_mtn','rain1_mtn','rain3_mtn','sw1_mtn','tdd2m_mtn','days_since_surge']
for k in show: print(f"  {k:18s} 05/12={f5[k]:8.1f}  median Oct-Dec W={st.median([r[1][k] for r in U if r[0].month>=10 and r[2]['W']]):8.1f}  notW={st.median([r[1][k] for r in U if r[0].month>=10 and not r[2]['W']]):8.1f}")
print('rule A',f5['RH925_mtn']>=92,'rule B',B(f5))
# analogs: z-scored distance on key features over all truth days 20/08-04/12
AK=['RH925_mtn','RH850_mtn','RHdiff850_700_mtn','cllow_mtn','inv850_925_hn','p_hn','dp72_hn','T850','rain1_mtn','sw1_mtn','v925_hn','clmh_mtn']
P=[r for r in rows if r[0]<END]
mu={k:st.mean([r[1][k] for r in P]) for k in AK}; sd={k:st.pstdev([r[1][k] for r in P]) for k in AK}
dist=sorted(((math.sqrt(sum(((r[1][k]-f5[k])/sd[k])**2 for k in AK)/len(AK)),r) for r in P),key=lambda x:x[0])
print('analogs:')
for d,r in dist[:10]:
    t=r[3]; print(f"  {r[0]} d={d:.2f} W={r[2]['W']} NEG={r[2]['NEG']} human={t['nHumanFb']} {','.join(x[:12] for x in t['humanFb'])} neg={','.join(t['humanNeg'])} sat={t['nSat']}/{t['satVisible']}vis hi={t['nSatHi']} | RH925={r[1]['RH925_mtn']:.0f} cllow={r[1]['cllow_mtn']:.0f} p={r[1]['p_hn']:.1f} dp72={r[1]['dp72_hn']:+.1f} clmh={r[1]['clmh_mtn']:.0f}")
