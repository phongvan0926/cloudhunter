import json, numpy as np
D=json.load(open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'../../../data/analog-hourly-g737d.json')))['data']
P=list(D)
T=D['SAPA']['time']; idx={t:i for i,t in enumerate(T)}
def a(p,v): return np.array([np.nan if x is None else x for x in D[p][v]],float)
def win(p,v,day,h0,h1):  # hours h0..h1 inclusive on day
    i=idx[f'{day}T{h0:02d}:00']; return a(p,v)[i:i+h1-h0+1]
