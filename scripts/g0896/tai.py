"""Phiếu g0896: tải lượt 06Z (Single Runs) của GFS, ICON, UKMO ở ba ô. python3 scripts/g0896/tai.py <ngày chấm đầu> <ngày chấm cuối> [số luồng=2]
Đệm ở ~/.cache/ch-g0896 (chạy lại là nối tiếp), ra ~/.cache/ch-g0896/out/run.json. ~13 lượt/phút; hết hạn mức ngày/giờ thì dừng, chạy lại sau."""
import json,os,sys,time,datetime,threading,urllib.request,urllib.error
from concurrent.futures import ThreadPoolExecutor
P={'HA_NOI':(21.03,105.85),'LANG_SON':(21.85,106.76),'HA_GIANG':(22.82,104.98)}   # đúng ba ô trong đăng ký
M=['gfs_seamless','icon_seamless','ukmo_seamless']
V=['temperature_2m','temperature_925hPa','temperature_850hPa','relative_humidity_925hPa','relative_humidity_700hPa','geopotential_height_850hPa']
O=os.path.expanduser('~/.cache/ch-g0896/');os.makedirs(O+'out',exist_ok=True);bad=[];stop=threading.Event()
def one(a):
    d,m=a;f=f'{O}{d}_{m}.json'
    if stop.is_set() or os.path.exists(f):return
    u=('https://single-runs-api.open-meteo.com/v1/forecast?latitude='+','.join(str(x[0]) for x in P.values())+'&longitude='+','.join(str(x[1]) for x in P.values())
       +'&elevation='+','.join(['nan']*len(P))+f'&hourly={",".join(V)}&models={m}&run={d}T06:00&forecast_days=2')
    for t in range(12):
        try:json.dump(json.loads(urllib.request.urlopen(u,timeout=60).read()),open(f,'w'));return
        except urllib.error.HTTPError as e:
            if e.code==429:
                b=e.read()[:200].decode(errors='ignore')
                if 'inute' in b and t<11:time.sleep(62);continue
                if 'concurrent' in b and t<11:time.sleep(2+t);continue   # quá nhiều kết nối cùng lúc: chờ rồi gọi lại, không phải hết hạn mức
                stop.set();bad.append((d,m,b));return
            err=str(e)
        except Exception as e:err=str(e)
        if t>=3:break
        time.sleep(1)
    bad.append((d,m,err))
if __name__=='__main__':
    a,b=(datetime.date.fromisoformat(x) for x in sys.argv[1:3]);a-=datetime.timedelta(2);ds=[(a+datetime.timedelta(i)).isoformat() for i in range((b-a).days)]   # ngày CHẠY: từ hôm kia của ngày đầu tới hôm trước ngày cuối
    t=time.time()
    with ThreadPoolExecutor(int(sys.argv[3]) if len(sys.argv)>3 else 2) as ex:list(ex.map(one,[(d,m) for d in ds for m in M]))
    out={}
    for d in ds:
        for m in M:
            f=f'{O}{d}_{m}.json'
            if os.path.exists(f):out.setdefault(d,{})[m]={k:x['hourly'] for k,x in zip(P,json.load(open(f)))}
    json.dump(out,open(O+'out/run.json','w'));print(len(out),'ngày',sum(len(v) for v in out.values()),'lượt, hỏng',bad,round(time.time()-t),'s')
    sys.exit(1 if bad or stop.is_set() else 0)
