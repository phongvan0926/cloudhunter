import React, { useEffect, useMemo, useState } from 'react';
import { friendlyError } from '../services/errorText';
import { freshnessLine } from '../services/freshness';
import { MOUNTAIN_DB } from '../constants/mountains';
import { computeSunTimes, vnTodayStr, addDaysStr } from '../services/weatherService';
import {
  planRoute, geocodeVN, DEFAULT_SPEED_KMH, SPEED_CHOICES, VEHICLE_LABEL, LEVEL_LABEL, TH,
  summarizeDay, type RoutePlan, type Vehicle, type Level, type GeoHit, type HazardKind,
  ROUTER_LABEL, dawnHours, saveUserRoute, loadUserRoutes, exportUserRoutesJson, USER_ROUTES_KEY, USER_ROUTES_MAX,
} from '../services/routeService';
import { fetchStability, assessStability, STAB_LABEL, STH, RUN_LABEL, STABILITY_MODEL_LABEL, type DayStability, type StabVerdict, type Indicator } from '../services/stabilityService';
import { fetchRouteStorm, stormSegments, worstStorm, capeClass, STORM_LABEL, STORM_MODEL_LABEL, STH_STORM, type PointStorm, type StormLevel } from '../services/stormService';
import { slideRiskQD18, fmtRange, SLIDE_SOURCE, SLIDE_SOURCE_URL, SLIDE_RAIN_EDGES, SLIDE_WET_DAY_MM } from '../services/slideService';
import { loadClimate, routeClimate, spotClimate, monthSentence, seaSentence, CTH, type ClimateFile, type RouteClimateRow } from '../services/climateService';
import { nextDawnDate } from '../services/dawn';

interface Props {
  /** Mở phân tích biển mây đầy đủ cho điểm đích (điểm thư viện). Nhúng trong trang kết quả thì không cần. */
  onPickSpot?: (name: string, elevation: number) => void;
  /** Đích cố định khi nhúng trong trang kết quả; key 'CUSTOM' = điểm ngoài thư viện. */
  dest?: { key: string; name: string; lat: number; lon: number; elevation: number; needsReview?: string };
}

interface Place { name: string; lat: number; lon: number }

const LEVEL_CLS: Record<Level, string> = {
  0: 'text-emerald-300 border-emerald-500/50 bg-emerald-950/40',
  1: 'text-amber-300 border-amber-500/50 bg-amber-950/30',
  2: 'text-orange-300 border-orange-500/60 bg-orange-950/40',
  3: 'text-rose-300 border-rose-500/60 bg-rose-950/50',
};
const LEVEL_FILL: Record<Level, string> = { 0: '#34d399', 1: '#fbbf24', 2: '#fb923c', 3: '#fb7185' };
const KIND_ICON: Record<HazardKind, string> = {
  storm: '⛈️', rain: '🌧️', fog: '🌫️', wind: '💨', cold: '🥶', ice: '🧊', landslide: '⛰️', dark: '🌙',
};

const fmtVN = (ms: number, withDate = true) => {
  const p = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date(ms));
  const g = (t: string) => p.find(x => x.type === t)?.value ?? '';
  return `${g('hour')}:${g('minute')}${withDate ? ` ${g('day')}/${g('month')}` : ''}`;
};
const fmtH = (h: number) => `${Math.floor(h)}h${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;

const SPOTS = Object.entries(MOUNTAIN_DB)
  .map(([key, m]) => ({ key, ...m }))
  .sort((a, b) => a.name.localeCompare(b.name, 'vi'));

/** Dự báo dọc tuyến chỉ có 7 ngày (hôm nay + 6); ngày xa hơn thì app hiện khí hậu tháng thay vì dự báo. */
const FORECAST_DAYS = 6;
const CLIMATE_MAX_DAYS = 366;
const vnDateOf = (ms: number) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(ms));

/** Nơi xuất phát gần nhất, chỉ lưu trong máy. */
const FROM_KEY = 'ch-route-from-v1';
const loadFrom = (): Place | null => {
  try {
    const p = JSON.parse(localStorage.getItem(FROM_KEY) || 'null');
    return p && typeof p.name === 'string' && Number.isFinite(p.lat) && Number.isFinite(p.lon) ? p : null;
  } catch { return null; }
};

export const RouteWeather: React.FC<Props> = ({ onPickSpot, dest: fixedDest }) => {
  const [fromQuery, setFromQuery] = useState('');
  const [fromHits, setFromHits] = useState<GeoHit[] | null>(null);
  const [from, setFrom] = useState<Place | null>(loadFrom);
  useEffect(() => { if (from) try { localStorage.setItem(FROM_KEY, JSON.stringify(from)); } catch { /* bỏ qua */ } }, [from]);
  const [destKey, setDestKey] = useState(fixedDest?.key ?? 'TA_XUA_SON_LA');
  const [vehicle, setVehicle] = useState<Vehicle>('motorbike');
  const [speed, setSpeed] = useState(DEFAULT_SPEED_KMH.motorbike);
  const [mode, setMode] = useState<'dawn' | 'now' | 'custom'>('dawn');
  const [customDate, setCustomDate] = useState(vnTodayStr());
  const [customTime, setCustomTime] = useState('05:00');
  const [plan, setPlan] = useState<RoutePlan | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [clim, setClim] = useState<ClimateFile | null | undefined>(undefined);
  const [savedCount, setSavedCount] = useState<number>(() => { try { return loadUserRoutes().length; } catch { return 0; } });

  const exportRoutes = () => {
    const blob = new Blob([exportUserRoutesJson(loadUserRoutes())], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `cloudhunter-tuyen-da-lap-${vnTodayStr()}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const clearRoutes = () => {
    if (!window.confirm(`Xoá ${savedCount} tuyến đã lập khỏi máy này? Không lấy lại được.`)) return;
    try { localStorage.removeItem(USER_ROUTES_KEY); } catch { /* bỏ qua */ }
    setSavedCount(0);
  };

  const dest = fixedDest ?? MOUNTAIN_DB[destKey];

  const searchFrom = async () => {
    if (!fromQuery.trim()) return;
    setError(null); setBusy('Đang tìm địa danh...');
    try {
      const hits = await geocodeVN(fromQuery);
      setFromHits(hits);
      if (hits.length === 0) setError(`Không tìm thấy "${fromQuery}". Thử tên tỉnh/huyện/xã khác hoặc dùng vị trí của bạn.`);
    } catch (e: any) { setError(friendlyError(e.message)?.text ?? e.message); } finally { setBusy(null); }
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) { setError('Trình duyệt không hỗ trợ lấy vị trí.'); return; }
    setError(null); setBusy('Đang lấy vị trí...');
    navigator.geolocation.getCurrentPosition(
      p => { setFrom({ name: 'Vị trí của bạn', lat: p.coords.latitude, lon: p.coords.longitude }); setFromHits(null); setBusy(null); },
      e => { setError(`Không lấy được vị trí (${e.message}). Gõ tên nơi xuất phát.`); setBusy(null); },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 },
    );
  };

  const run = async () => {
    if (!from || !dest) return;
    setError(null); setNote(null); setPlan(null);
    // Tiến độ theo bước + số giây đã chờ (phiếu gcc29 vòng 3): mỗi lần gọi mạng có hạn 30 s (FETCH_TIMEOUT_MS),
    // nên người dùng luôn thấy đang kẹt ở bước nào, không quay mãi.
    const t0 = Date.now();
    let step = 'Bước 1/3: Tìm đường';
    const show = () => setBusy(`${step}... ${Math.round((Date.now() - t0) / 1000)} giây`);
    show();
    const tick = setInterval(show, 1000);
    try {
      const now = Date.now();
      let depart: number | ((h: number) => number);
      let lateNote: string | null = null;
      if (mode === 'now') depart = now;
      else if (mode === 'custom') {
        const t = Date.parse(`${customDate}T${customTime}:00+07:00`);
        if (!Number.isFinite(t)) throw new Error('Giờ xuất phát không hợp lệ');
        depart = t;
      } else {
        const day = nextDawnDate();
        const sr = computeSunTimes(dest.lat, dest.lon, day).sunrise;
        const arrive = Date.parse(`${day}T${sr}:00+07:00`) - 30 * 60_000;
        depart = (h: number) => {
          const d = arrive - h * 3600_000;
          if (d < now) {
            lateNote = `Muốn tới trước bình minh (${sr}) sáng ${day.slice(8, 10)}/${day.slice(5, 7)} thì phải đi từ ${fmtVN(d)}, đã qua. App tính theo giờ hiện tại.`;
            return now;
          }
          lateNote = `Tính ngược để tới nơi ${fmtVN(arrive, false)}, 30 phút trước bình minh ước ${sr} (sáng ${day.slice(8, 10)}/${day.slice(5, 7)}).`;
          return d;
        };
      }
      const p = await planRoute({ lat: from.lat, lon: from.lon }, { lat: dest.lat, lon: dest.lon }, vehicle, speed, depart,
        (n, text) => { step = `Bước ${n}/3: ${text}`; show(); });
      setPlan(p); setNote(lateNote);
      try { saveUserRoute(p, from.name, destKey); setSavedCount(loadUserRoutes().length); } catch { /* đầy bộ nhớ: bỏ qua, không chặn kết quả */ }
    } catch (e: any) {
      setError(`Không lập được cung đường (${step.toLowerCase()}): ${friendlyError(e.message)?.text ?? e.message}`);
    } finally { clearInterval(tick); setBusy(null); }
  };

  const arriveMs = plan ? plan.departMs + plan.durationH * 3600_000 : 0;
  const s = plan?.summary;
  // Ngày xuất phát ngoài tầm dự báo -> phán quyết bằng khí hậu tháng (chỉ tải tệp tĩnh khi đã có tuyến)
  const far = !!plan && vnDateOf(plan.departMs) > addDaysStr(vnTodayStr(), FORECAST_DAYS);
  const tripMonth = plan ? +vnDateOf(arriveMs).slice(5, 7) : 0;
  useEffect(() => { if (plan && clim === undefined) loadClimate().then(setClim); }, [plan, clim]);

  return (
    <div className="max-w-xl mx-auto mt-4 bg-slate-800/50 backdrop-blur-md p-4 rounded-2xl border border-slate-700 shadow-xl animate-fade-in-up">
      <h3 className="text-base font-bold text-orange-300 flex items-center gap-2"><span>🛵</span><span>Cung đường tới điểm săn mây</span></h3>
      <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
        Thời tiết ĐÚNG GIỜ bạn đi qua từng đoạn (mưa, dông, sương mù, gió giật, lạnh ở cao độ mặt đường, mưa tích luỹ gây trơn/sạt), cao độ đèo và tổng leo dốc.
      </p>

      {/* --- Nhập --- */}
      <div className="mt-3 space-y-3">
        <div>
          <label htmlFor="rw-from" className="block text-[11px] font-bold text-slate-300 mb-1">Xuất phát</label>
          {from ? (
            <div className="flex items-center gap-2">
              <span className="flex-1 text-sm text-slate-100 bg-slate-900/60 border border-slate-700 rounded-xl px-3 py-2.5 truncate">📍 {from.name}</span>
              <button onClick={() => { setFrom(null); setPlan(null); }} aria-label="Đổi nơi xuất phát" className="min-h-11 px-3 rounded-xl bg-slate-800 border border-slate-700 text-xs text-slate-300 hover:bg-slate-700">Đổi</button>
            </div>
          ) : (
            <>
              <div className="flex gap-2">
                <input id="rw-from" value={fromQuery} onChange={e => setFromQuery(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') searchFrom(); }}
                  placeholder="VD: Hà Nội, Yên Bái, Mộc Châu..."
                  className="flex-1 min-h-11 bg-slate-900/60 border border-slate-700 rounded-xl px-3 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-orange-400" />
                <button onClick={searchFrom} disabled={!!busy} aria-label="Tìm nơi xuất phát" className="min-h-11 px-3 rounded-xl bg-orange-600/80 hover:bg-orange-500 text-white text-xs font-bold disabled:opacity-50">Tìm</button>
              </div>
              <button onClick={useMyLocation} disabled={!!busy} className="mt-2 min-h-11 w-full rounded-xl bg-slate-800 border border-slate-700 text-xs text-slate-300 hover:bg-slate-700 disabled:opacity-50">📍 Dùng vị trí của tôi</button>
              {fromHits && fromHits.length > 0 && (
                <ul className="mt-2 space-y-1" aria-label="Kết quả tìm địa danh">
                  {fromHits.map((h, i) => (
                    <li key={i}>
                      <button onClick={() => { setFrom({ name: h.detail ? `${h.name} (${h.detail})` : h.name, lat: h.lat, lon: h.lon }); setFromHits(null); }}
                        className="w-full min-h-11 text-left px-3 py-2 rounded-xl bg-slate-900/60 border border-slate-700 hover:border-orange-400 text-sm text-slate-100">
                        {h.name}<span className="block text-[11px] text-slate-400">{h.detail}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>

        {fixedDest ? (
          <p className="text-[11px] text-slate-300">Điểm đến: <b>{fixedDest.name}</b> - {fixedDest.elevation}m{fixedDest.needsReview ? ' (toạ độ chưa chắc)' : ''}</p>
        ) : (
          <div>
            <label htmlFor="rw-dest" className="block text-[11px] font-bold text-slate-300 mb-1">Điểm đến (thư viện điểm săn mây)</label>
            <select id="rw-dest" value={destKey} onChange={e => { setDestKey(e.target.value); setPlan(null); }}
              className="w-full min-h-11 bg-slate-900/60 border border-slate-700 rounded-xl px-3 text-sm text-slate-100 focus:outline-none focus:border-orange-400">
              {SPOTS.map(sp => <option key={sp.key} value={sp.key}>{sp.name} - {sp.elevation}m{sp.needsReview ? ' (toạ độ chưa chắc)' : ''}</option>)}
            </select>
            {dest?.needsReview && <p className="mt-1 text-[11px] text-amber-300">⚠️ Toạ độ điểm này chưa xác minh: {dest.needsReview}</p>}
          </div>
        )}

        <fieldset>
          <legend className="block text-[11px] font-bold text-slate-300 mb-1">Phương tiện và tốc độ trung bình</legend>
          <div className="flex flex-wrap gap-2">
            {(['motorbike', 'car'] as Vehicle[]).map(v => (
              <button key={v} onClick={() => { setVehicle(v); setSpeed(DEFAULT_SPEED_KMH[v]); setPlan(null); }} aria-pressed={vehicle === v}
                className={`min-h-11 px-3 rounded-xl border text-xs font-bold ${vehicle === v ? 'bg-orange-500/20 border-orange-400 text-orange-200' : 'bg-slate-800 border-slate-700 text-slate-300'}`}>
                {v === 'motorbike' ? '🛵' : '🚗'} {VEHICLE_LABEL[v]}
              </button>
            ))}
            {SPEED_CHOICES.map(k => (
              <button key={k} onClick={() => { setSpeed(k); setPlan(null); }} aria-pressed={speed === k} aria-label={`Tốc độ trung bình ${k} km/h`}
                className={`min-h-11 px-2.5 rounded-xl border text-xs font-mono ${speed === k ? 'bg-sky-500/20 border-sky-400 text-sky-200' : 'bg-slate-800 border-slate-700 text-slate-400'}`}>
                {k} km/h
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="block text-[11px] font-bold text-slate-300 mb-1">Giờ xuất phát</legend>
          <div className="flex flex-wrap gap-2">
            {([['dawn', '🌄 Tới trước bình minh sắp tới'], ['now', 'Đi ngay'], ['custom', 'Tự chọn giờ']] as const).map(([m, label]) => (
              <button key={m} onClick={() => { setMode(m); setPlan(null); }} aria-pressed={mode === m}
                className={`min-h-11 px-3 rounded-xl border text-xs font-bold ${mode === m ? 'bg-orange-500/20 border-orange-400 text-orange-200' : 'bg-slate-800 border-slate-700 text-slate-300'}`}>
                {label}
              </button>
            ))}
          </div>
          {mode === 'custom' && (
            <>
            <div className="mt-2 flex gap-2">
              <input type="date" aria-label="Ngày xuất phát" value={customDate} min={vnTodayStr()} max={addDaysStr(vnTodayStr(), CLIMATE_MAX_DAYS)} onChange={e => setCustomDate(e.target.value)}
                className="flex-1 min-h-11 bg-slate-900/60 border border-slate-700 rounded-xl px-3 text-sm text-slate-100" />
              <input type="time" aria-label="Giờ xuất phát" value={customTime} onChange={e => setCustomTime(e.target.value)}
                className="w-32 min-h-11 bg-slate-900/60 border border-slate-700 rounded-xl px-3 text-sm text-slate-100" />
            </div>
            {customDate > addDaysStr(vnTodayStr(), FORECAST_DAYS) && (
              <p className="mt-1 text-[11px] text-sky-200" data-testid="far-note">Ngày này quá {FORECAST_DAYS + 1} ngày dự báo: app sẽ cho biết tháng đó THƯỜNG thế nào dọc tuyến (khí hậu 10 năm), không phải dự báo.</p>
            )}
            </>
          )}
        </fieldset>

        <button onClick={run} disabled={!from || !!busy}
          className="w-full min-h-11 py-3 rounded-2xl font-bold text-sm bg-gradient-to-r from-orange-600 to-amber-600 text-white border border-orange-400/50 disabled:opacity-40">
          {from ? 'Xem thời tiết dọc cung đường' : 'Chọn nơi xuất phát trước'}
        </button>
      </div>

      {busy && <p className="mt-3 text-xs text-cyan-300" role="status">{busy}</p>}
      {error && <p className="mt-3 text-xs text-rose-300 bg-rose-950/50 border border-rose-700/50 rounded-xl p-3" role="alert">{error}</p>}

      {/* --- Kết quả: phán quyết trước --- */}
      {plan && s && (
        <div className="mt-4 space-y-3" data-testid="route-result">
          {far ? <RouteClimateBlock plan={plan} clim={clim} month={tripMonth} far /> : (
          <div className={`rounded-2xl border p-3 ${LEVEL_CLS[s.level]}`}>
            <p className="text-[11px] uppercase tracking-wider font-bold opacity-80">Thời tiết dọc đường</p>
            <p className="text-xl font-black" data-testid="route-level">{LEVEL_LABEL[s.level]}</p>
            {s.noDataCount > 0 && (
              <p className="text-xs text-slate-300 mt-1">⚠️ {s.noDataCount}/{plan.samples.length} điểm CHƯA có dự báo cho giờ đi qua (ngoài phạm vi 7 ngày). Mức trên chỉ tính các điểm có dữ liệu.</p>
            )}
            {s.worst.length > 0 ? (
              <ul className="mt-2 space-y-1">
                {s.worst.slice(0, 6).map(w => {
                  const smp = plan.samples.find(x => x.km === w.km);
                  return (
                    <li key={w.kind} className="text-xs text-slate-100 flex gap-1.5">
                      <span aria-hidden>{KIND_ICON[w.kind]}</span>
                      <span>{w.text} <span className="text-slate-400">- km {Math.round(w.km)}{smp ? `, ~${fmtVN(smp.etaMs, false)}` : ''}{smp?.elev != null ? `, ${Math.round(smp.elev)}m` : ''}</span></span>
                    </li>
                  );
                })}
              </ul>
            ) : s.noDataCount < plan.samples.length && <p className="text-xs text-slate-200 mt-1">Không thấy mưa, sương mù, gió giật hay lạnh đáng kể ở các điểm đã lấy mẫu.</p>}
          </div>
          )}

          {plan.fallbackNote && <p className="text-xs text-amber-100 bg-amber-950/40 border border-amber-500/40 rounded-xl p-2.5" data-testid="route-fallback">⚠️ {plan.fallbackNote}</p>}
          {plan.endNote && <p className="text-xs text-amber-100 bg-amber-950/40 border border-amber-500/40 rounded-xl p-2.5" data-testid="route-end-gap">📍 {plan.endNote}{plan.destElev !== null && plan.elevs[plan.elevs.length - 1] != null ? ` Điểm cuối tuyến cao khoảng ${Math.round(plan.elevs[plan.elevs.length - 1] as number)} m, điểm đến khoảng ${Math.round(plan.destElev)} m (DEM).` : ''}</p>}
          {plan.cautionNote && <p className="text-xs text-amber-100/90 bg-amber-950/30 border border-amber-500/30 rounded-xl p-2.5" data-testid="route-caution">🚧 {plan.cautionNote}</p>}
          <p className="text-[11px] text-slate-400 flex flex-wrap items-center gap-x-2" data-testid="route-router">
            <span>Đang dùng: <b className="text-slate-200">{ROUTER_LABEL[plan.router]}</b> · bản đồ ©</span>
            <a className="min-h-11 inline-flex items-center underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>
            <a className="min-h-11 inline-flex items-center underline" href="https://openstreetmap.org/fixthemap" target="_blank" rel="noopener noreferrer">sửa bản đồ</a>
          </p>

          {plan.fromSavedCopy && (
            <p role="status" data-testid="route-saved-copy" className="text-xs text-amber-200 bg-amber-950/40 border border-amber-500/50 rounded-xl p-2.5 leading-relaxed">
              ⚠️ {freshnessLine(plan.fetchedAt, true, Date.now()).text}
            </p>
          )}

          <p className="text-[11px] text-slate-400" data-testid="route-fetched">🕒 Dự báo tải lúc <b className="text-slate-200">{fmtHM(plan.fetchedAt)}</b> giờ VN, ngày {fmtVN(plan.fetchedAt).split(' ').pop()} (Open-Meteo, lưu tạm 30 phút; lập lại sau đó sẽ tải mới).</p>

          {note && <p className="text-[11px] text-sky-200 bg-sky-950/30 border border-sky-600/30 rounded-xl p-2.5">{note}</p>}

          <div className="grid grid-cols-2 gap-2 text-xs">
            <Fact label="Quãng đường" value={`${Math.round(plan.distanceKm)} km`} />
            <Fact label={`Thời gian (${plan.speedKmh} km/h TB)`} value={fmtH(plan.durationH)} sub={`${ROUTER_LABEL[plan.router]} ước: ${fmtH(plan.routerH)}`} />
            <Fact label="Xuất phát" value={fmtVN(plan.departMs)} />
            <Fact label="Tới nơi (ước)" value={fmtVN(arriveMs)} />
            <Fact label="Điểm cao nhất" value={plan.stats ? `${plan.stats.maxElev} m` : 'không đo được'} sub={plan.stats ? `km ${Math.round(plan.stats.maxKm)}` : undefined} />
            <Fact label="Tổng leo dốc" value={plan.stats ? `${plan.stats.climbM} m` : 'không đo được'} sub={plan.stats?.passes.length ? `${plan.stats.passes.length} đèo nổi bật` : undefined} />
            {s.tempRange && <Fact label="Nhiệt độ dọc đường" value={`${s.tempRange[0]}° - ${s.tempRange[1]}°C`} sub="ở cao độ mặt đường" />}
          </div>

          <ElevationProfile plan={plan} />

          <p className="text-[11px] text-slate-400" data-testid="fetched-at">Dự báo tải lúc {fmtVN(plan.fetchedAt)} (Open-Meteo cập nhật vài lần mỗi ngày; để quá nửa ngày thì nên bấm xem lại).</p>
          <DayBrief plan={plan} destName={dest.name} destKey={destKey} arriveMs={arriveMs} clim={clim} />
          {!far && <ForecastStability plan={plan} arriveMs={arriveMs} />}
          {!far && <StormSlide plan={plan} />}
          {!far && <RouteClimateBlock plan={plan} clim={clim} month={tripMonth} far={false} />}

          <div className="flex flex-col gap-2">
            {onPickSpot && (
              <button onClick={() => onPickSpot(dest.name, dest.elevation)}
                className="min-h-11 rounded-xl bg-cyan-700/80 hover:bg-cyan-600 text-white text-sm font-bold border border-cyan-400/50">
                ☁️ Xem biển mây tại {dest.name}
              </button>
            )}
            <a href={`https://www.google.com/maps/dir/?api=1&origin=${plan.from.lat},${plan.from.lon}&destination=${plan.to.lat},${plan.to.lon}&travelmode=driving`}
              target="_blank" rel="noopener noreferrer"
              className="min-h-11 flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700">
              🧭 Mở chỉ đường trên Google Maps
            </a>
          </div>

          <details className="rounded-xl border border-slate-700 bg-slate-900/40">
            <summary className="min-h-11 flex items-center px-3 text-xs font-bold text-slate-200 cursor-pointer">Từng điểm dọc đường ({plan.samples.length} điểm)</summary>
            <ul className="px-2 pb-2 space-y-1.5">
              {plan.samples.map((p, i) => (
                <li key={i} className={`rounded-lg border p-2 text-[11px] ${LEVEL_CLS[p.level]}`}>
                  <div className="flex justify-between gap-2 font-bold text-slate-100">
                    <span>km {Math.round(p.km)}{p.isPeak ? ' ▲ cao nhất' : ''}{i === 0 ? ' (xuất phát)' : i === plan.samples.length - 1 ? ' (đích)' : ''}</span>
                    <span className="font-mono">~{fmtVN(p.etaMs)} · {p.elev != null ? `${Math.round(p.elev)}m` : '?m'}</span>
                  </div>
                  {p.wx ? (
                    <p className="text-slate-300 mt-0.5 font-mono">
                      {p.wx.tempC ?? '?'}°C · mưa {p.wx.precipMm ?? '?'}mm ({p.wx.precipProb ?? '?'}%) · giật {p.wx.gustKmh != null ? Math.round(p.wx.gustKmh) : '?'}km/h · tầm nhìn {p.wx.visibilityM != null ? `${(p.wx.visibilityM / 1000).toFixed(1)}km` : '?'} · ẩm {p.wx.rh ?? '?'}% · mưa 24h {p.wx.rain24h ?? '?'}mm
                    </p>
                  ) : <p className="text-slate-400 mt-0.5">Chưa có dự báo cho giờ này.</p>}
                  {p.hazards.length > 0 && <p className="mt-0.5 text-slate-100">{p.hazards.map(h => `${KIND_ICON[h.kind]} ${h.text}`).join(' · ')}</p>}
                </li>
              ))}
            </ul>
          </details>

          <details className="rounded-xl border border-slate-700 bg-slate-900/40">
            <summary className="min-h-11 flex items-center px-3 text-xs font-bold text-slate-200 cursor-pointer">Cách tính và giới hạn</summary>
            <div className="px-3 pb-3 text-[11px] text-slate-400 leading-relaxed space-y-1.5">
              <p>Đường: xe máy dùng Valhalla (máy chủ FOSSGIS, hồ sơ xe máy, tránh cao tốc), hỏng thì rơi về OSRM hồ sơ ô tô và báo rõ; ô tô dùng OSRM. Cao độ: DEM Copernicus 90 m qua Open-Meteo, {plan.elevKms.length} điểm dọc tuyến. Dự báo: Open-Meteo (mô hình tốt nhất cho từng điểm), nhiệt độ hạ theo cao độ mặt đường.</p>
              <p>Giờ đi qua mỗi điểm = quãng đường / tốc độ trung bình bạn chọn, CHƯA tính dừng nghỉ. Đi chậm hơn thì giờ thực tế muộn hơn.</p>
              <p>Ngưỡng tham khảo: mưa {TH.RAIN_LIGHT}/{TH.RAIN_MOD}/{TH.RAIN_HEAVY} mm/h (nhẹ/vừa/to); sương mù tầm nhìn &lt; {TH.VIS_FOG} m, dày &lt; {TH.VIS_DENSE} m; đi trong mây khi ẩm ≥ {TH.INCLOUD_RH}% và mây thấp ≥ {TH.INCLOUD_LOW}% ở đoạn ≥ {TH.INCLOUD_MIN_ELEV} m; gió giật {TH.GUST_NOTE}/{TH.GUST_HARD}/{TH.GUST_DANGER} km/h (cấp 5/6/8); lạnh ≤ {TH.COLD_NOTE}°C, băng giá ≤ {TH.COLD_FROST}°C; ở đoạn ≥ {TH.SLIDE_MIN_ELEV} m: mưa to &gt; {TH.R24_HARD} mm/24h (trơn), sạt lở, lũ quét theo Điều 46 Quyết định 18/2021 (từ {TH.R24_DANGER} mm/24h kèm mưa những ngày trước; đủ điều kiện thì Nguy hiểm, chưa đủ ngày mưa trước thì Khó đi, cách ánh xạ là quy ước của app).</p>
              <p>Dữ liệu bản đồ © <a className="underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors (ODbL) · <a className="underline" href="https://openstreetmap.org/fixthemap" target="_blank" rel="noopener noreferrer">báo lỗi / sửa bản đồ</a> · tìm đường: <a className="underline" href="https://www.fossgis.de/" target="_blank" rel="noopener noreferrer">FOSSGIS Valhalla</a>, <a className="underline" href="https://project-osrm.org/" target="_blank" rel="noopener noreferrer">OSRM</a>.</p>
              <p>Tầm nhìn của mô hình hay đánh giá cao hơn thực tế trong mây trên đèo, nên app thêm cờ "có thể đi trong mây". Đây là dự báo, không thay được thông báo đóng đường, sạt lở của địa phương.</p>
            </div>
          </details>
        </div>
      )}

      {savedCount > 0 && (
        <details className="mt-3 rounded-xl bg-slate-900/40 border border-slate-700" data-testid="user-routes">
          <summary className="min-h-11 flex items-center px-3 text-xs font-bold text-slate-200 cursor-pointer">Tuyến bạn đã lập ({savedCount})</summary>
          <div className="px-3 pb-3 text-[11px] text-slate-400 leading-relaxed space-y-2">
            <p>App tự lưu {USER_ROUTES_MAX} tuyến gần nhất NGAY TRÊN MÁY NÀY (không gửi đi đâu), kèm phán quyết độ khó lúc lập. Đi xong, gửi tệp này cùng vài dòng tả đường thật (đoạn nào mưa, sương, trơn, sạt, lạnh) qua GitHub Issues để giúp chấm lại ngưỡng. Vị trí xuất phát đã làm tròn ~1 km.</p>
            <div className="flex gap-2">
              <button onClick={exportRoutes} aria-label="Tải tệp JSON các tuyến đã lập" className="min-h-11 flex-1 rounded-xl bg-slate-800 border border-slate-700 text-xs text-slate-200 hover:bg-slate-700">Tải JSON</button>
              <button onClick={clearRoutes} aria-label="Xoá các tuyến đã lập khỏi máy này" className="min-h-11 px-3 rounded-xl bg-slate-800 border border-rose-800/60 text-xs text-rose-300 hover:bg-slate-700">Xoá</button>
            </div>
          </div>
        </details>
      )}
    </div>
  );
};

const Fact: React.FC<{ label: string; value: string; sub?: string }> = ({ label, value, sub }) => (
  <div className="rounded-xl bg-slate-900/60 border border-slate-700 p-2">
    <p className="text-[10px] text-slate-400">{label}</p>
    <p className="text-sm font-bold text-slate-100">{value}</p>
    {sub && <p className="text-[10px] text-slate-500">{sub}</p>}
  </div>
);

/** Mặt cắt cao độ dọc tuyến, chấm màu = mức khó tại các điểm lấy dự báo. */
const ElevationProfile: React.FC<{ plan: RoutePlan }> = ({ plan }) => {
  const W = 600, H = 150, PAD = 12;
  const geo = useMemo(() => {
    const pts = plan.elevKms.map((k, i) => ({ k, e: plan.elevs[i] })).filter((p): p is { k: number; e: number } => p.e != null);
    if (pts.length < 2) return null;
    const total = plan.elevKms[plan.elevKms.length - 1] || 1;
    const min = Math.min(...pts.map(p => p.e)), max = Math.max(...pts.map(p => p.e));
    const span = Math.max(100, max - min);
    const x = (k: number) => PAD + (k / total) * (W - 2 * PAD);
    const y = (e: number) => H - PAD - ((e - min) / span) * (H - 2 * PAD - 10);
    const line = pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.k).toFixed(1)},${y(p.e).toFixed(1)}`).join(' ');
    const area = `${line} L${x(pts[pts.length - 1].k).toFixed(1)},${H - PAD} L${x(pts[0].k).toFixed(1)},${H - PAD} Z`;
    return { x, y, line, area, min, max };
  }, [plan]);
  if (!geo) return <p className="text-[11px] text-slate-400">Không đo được cao độ dọc tuyến.</p>;
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto rounded-xl bg-slate-900/60 border border-slate-700" role="img"
        aria-label={`Mặt cắt cao độ: thấp nhất ${Math.round(geo.min)} m, cao nhất ${Math.round(geo.max)} m`}>
        <path d={geo.area} fill="rgba(251,146,60,0.12)" />
        <path d={geo.line} fill="none" stroke="#fb923c" strokeWidth={2} />
        {plan.samples.map((s, i) => s.elev != null && (
          <circle key={i} cx={geo.x(s.km)} cy={geo.y(s.elev)} r={s.wx ? 6 : 4}
            fill={s.wx ? LEVEL_FILL[s.level] : 'none'} stroke={s.wx ? '#0f172a' : '#94a3b8'} strokeWidth={1.5} />
        ))}
        <text x={PAD} y={16} className="hidden md:block" fill="#94a3b8" fontSize={11}>{Math.round(geo.max)} m</text>
        <text x={PAD} y={H - 2} className="hidden md:block" fill="#94a3b8" fontSize={11}>{Math.round(geo.min)} m</text>
      </svg>
      <figcaption className="mt-1 text-[10px] text-slate-400 flex flex-wrap gap-x-3 gap-y-1">
        <span>Cao độ {Math.round(geo.min)} - {Math.round(geo.max)} m, trục ngang là km</span>
        {([0, 1, 2, 3] as Level[]).map(l => (
          <span key={l} className="inline-flex items-center gap-1"><span className="inline-block w-2.5 h-2.5 rounded-full" style={{ background: LEVEL_FILL[l] }} />{LEVEL_LABEL[l]}</span>
        ))}
        <span>○ chưa có dự báo</span>
      </figcaption>
    </figure>
  );
};

const PART_ICON: Record<string, string> = { 'quang': '☀️', 'ít mây': '🌤️', 'nhiều mây': '⛅', 'âm u': '☁️', 'không rõ': '❔' };

const fmtHM = (ms: number) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(ms));
const STAB_CLS: Record<StabVerdict, string> = {
  STABLE: 'text-emerald-300', SLIGHT: 'text-amber-300', SHIFTING: 'text-orange-300', NO_DATA: 'text-slate-500',
};
const StabCell: React.FC<{ ind: Indicator }> = ({ ind }) => (
  <td className="py-1.5 pr-2 align-top">
    <span className={`font-bold ${STAB_CLS[ind.verdict]}`}>{STAB_LABEL[ind.verdict]}</span>
    {ind.usable > 0 && <span className="block text-slate-500">{ind.changed}/{ind.usable} mô hình đổi lớp</span>}
  </td>
);

/**
 * Độ ổn định dự báo tại đích (phiếu gcc29 vòng 5): so lần chạy mới nhất với lần chạy cũ hơn ~1 và ~2 ngày của 4 mô hình.
 * Chỉ tải khi người dùng mở khối (1 lần gọi Previous Runs API, đệm 60 phút). Không tham gia điểm/trạng thái/đáng đi.
 */
const ForecastStability: React.FC<{ plan: RoutePlan; arriveMs: number }> = ({ plan, arriveMs }) => {
  const [res, setRes] = useState<{ days: DayStability[]; fetchedAt: number; missingModels: string[] } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const arriveDate = vnDateOf(arriveMs);
  const today = vnTodayStr();
  const dates = Array.from({ length: FORECAST_DAYS + 1 }, (_, i) => addDaysStr(today, i));
  const dm = (x: string) => `${x.slice(8, 10)}/${x.slice(5, 7)}`;
  useEffect(() => { setRes(null); setErr(null); }, [plan]);
  const load = () => {
    if (res || loading) return;
    setLoading(true); setErr(null);
    fetchStability(plan.to.lat, plan.to.lon, plan.destElev)
      .then(({ om, fetchedAt, missingModels }) => setRes({ days: assessStability(om, dates, fetchedAt), fetchedAt, missingModels }))
      .catch(e => setErr(`Không tải được các lần chạy cũ: ${e.message}`))
      .finally(() => setLoading(false));
  };
  const arr = res?.days.find(d => d.date === arriveDate);
  const fmtV = (v: number | null, unit: string) => (v === null ? '-' : `${String(v).replace('.', ',')}${unit}`);
  return (
    <details className="rounded-xl border border-slate-700 bg-slate-900/40" data-testid="forecast-stability"
      onToggle={e => { if ((e.currentTarget as HTMLDetailsElement).open) load(); }}>
      <summary className="min-h-11 flex items-center px-3 text-xs font-bold text-slate-200 cursor-pointer">🔁 Dự báo tại đích có đang đổi không? (so 3 lần chạy)</summary>
      <div className="px-3 pb-3 space-y-2 text-[11px] text-slate-300">
        {loading && <p className="text-cyan-300" role="status">Đang tải các lần chạy cũ (Open-Meteo Previous Runs)...</p>}
        {err && <p className="text-rose-300" role="alert">{err}</p>}
        {res && (
          <>
            {res.missingModels.length > 0 && <p className="text-amber-200">⚠️ Không tải được {res.missingModels.map(m => STABILITY_MODEL_LABEL[m]).join(', ')}; bảng dưới chỉ tính các mô hình còn lại.</p>}
            <table className="w-full text-left" data-testid="stability-table">
              <thead><tr className="text-slate-400"><th className="py-1 pr-2 font-normal">Ngày</th><th className="py-1 pr-2 font-normal">Mưa cả ngày</th><th className="py-1 font-normal">Tổng mây 5-7h</th></tr></thead>
              <tbody>
                {res.days.map(d => (
                  <tr key={d.date} className={`border-t border-slate-800 ${d.date === arriveDate ? 'bg-cyan-500/10' : ''}`}>
                    <td className="py-1.5 pr-2 align-top text-slate-200">{dm(d.date)}{d.date === arriveDate && <span className="block text-cyan-300">ngày đến</span>}</td>
                    <StabCell ind={d.rain} />
                    <StabCell ind={d.dawnCloud} />
                  </tr>
                ))}
              </tbody>
            </table>
            {arr && (arr.rain.usable > 0 || arr.dawnCloud.usable > 0) && (
              <div data-testid="stability-models">
                <p className="text-slate-400">Ngày đến {dm(arriveDate)}, từng mô hình ({RUN_LABEL.join(' / ')}):</p>
                <ul className="mt-1 space-y-0.5">
                  {arr.rain.models.map((m, i) => (
                    <li key={m.model}><b className="text-slate-200">{STABILITY_MODEL_LABEL[m.model]}</b>: mưa {m.values.map(v => fmtV(v, ' mm')).join(' / ')}; mây 5-7h {arr.dawnCloud.models[i].values.map(v => fmtV(v, '%')).join(' / ')}</li>
                  ))}
                </ul>
              </div>
            )}
            <p className="text-[11px] text-slate-500">Cách tính: với mỗi mô hình (ECMWF, GFS, ICON, UKMO) lấy lần chạy mới nhất và lần chạy cũ hơn khoảng 1 ngày, 2 ngày cho CÙNG giờ đó, xếp vào lớp. Mưa: dưới {STH.WET_DAY_MM} mm là khô (ngưỡng "ngày có mưa" WMO/ETCCDI), {STH.RAIN_EDGES[1]} và {STH.RAIN_EDGES[2]} mm theo thang mưa KTTV. Mây: tổng mây (không phải biển mây) theo okta WMO, ≤ 2 okta quang, ≥ 6 okta gần kín. Luật gộp là QUY ƯỚC CỦA APP: không mô hình nào đổi lớp thì ổn định; từ nửa số mô hình trở lên đổi lớp thì đang dao động; còn lại hơi dao động. Giá trị sát ranh giới lớp đổi chút ít cũng tính là đổi lớp. Ngày càng xa càng ít lần chạy cũ để so (Open-Meteo chỉ giữ tới 7 ngày trước giờ dự báo). Đang dao động nghĩa là nên chờ xem thêm trước khi chốt đi. Tải lúc {fmtHM(res.fetchedAt)} giờ VN.</p>
          </>
        )}
      </div>
    </details>
  );
};

const STORM_CLS: Record<StormLevel, string> = {
  NO_DATA: 'text-slate-400', NONE: 'text-emerald-300', LOW: 'text-amber-200', MED: 'text-orange-300', HIGH: 'text-rose-300',
};
const hm = (k: string) => k.slice(11, 16);

/**
 * Dông + sạt lở dọc tuyến (phiếu gcc29 vòng 6). Dông: 4 mô hình, chỉ tải khi mở khối (1 lần gọi, đệm 30 phút).
 * Sạt lở: tính từ mưa dọc tuyến đã tải (không gọi thêm), theo QĐ 18/2021. Không tham gia điểm/trạng thái/đáng đi.
 */
const StormSlide: React.FC<{ plan: RoutePlan }> = ({ plan }) => {
  const [res, setRes] = useState<{ points: PointStorm[]; fetchedAt: number; missingModels: string[] } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  useEffect(() => { setRes(null); setErr(null); }, [plan]);
  const load = () => {
    if (res || loading) return;
    setLoading(true); setErr(null);
    fetchRouteStorm(plan.samples).then(setRes).catch(e => setErr(`Không tải được dữ liệu dông: ${e.message}`)).finally(() => setLoading(false));
  };
  const slides = useMemo(() => plan.samples.map(s => ({ s, r: slideRiskQD18(s.wx, s.elev) })), [plan]);
  const hit = slides.filter(x => x.r.status === 'LEVEL');
  const nearly = slides.filter(x => x.r.status === 'NO_PRIOR');
  const checked = slides.filter(x => x.r.status !== 'LOWLAND' && x.r.status !== 'NO_DATA').length;
  const segs = res ? stormSegments(res.points) : [];
  const worst = res ? worstStorm(res.points) : null;
  return (
    <details className="rounded-xl border border-slate-700 bg-slate-900/40" data-testid="route-storm"
      onToggle={e => { if ((e.currentTarget as HTMLDetailsElement).open) load(); }}>
      <summary className="min-h-11 flex items-center px-3 text-xs font-bold text-slate-200 cursor-pointer">⛈️ Dông và sạt lở dọc đường (4 mô hình, QĐ 18/2021)</summary>
      <div className="px-3 pb-3 space-y-3 text-[11px] text-slate-300">
        <section>
          <h4 className="font-bold text-slate-200">Dông theo đoạn đường</h4>
          {loading && <p className="text-cyan-300" role="status">Đang tải CAPE và mã thời tiết của 4 mô hình...</p>}
          {err && <p className="text-rose-300" role="alert">{err}</p>}
          {res && (
            <>
              {res.missingModels.length > 0 && <p className="text-amber-200">⚠️ Không tải được {res.missingModels.map(m => STORM_MODEL_LABEL[m]).join(', ')}; chỉ tính các mô hình còn lại.</p>}
              <p className="mt-1">Nặng nhất cả tuyến: <b className={STORM_CLS[worst!]}>{STORM_LABEL[worst!]}</b></p>
              <ul className="mt-1 space-y-1" data-testid="storm-segments">
                {segs.map((g, i) => (
                  <li key={i} className="border-t border-slate-800 pt-1">
                    <span className="text-slate-200">km {Math.round(g.fromKm)}{g.toKm !== g.fromKm ? `-${Math.round(g.toKm)}` : ''}</span>
                    <span className="text-slate-500"> (qua lúc {hm(g.fromHour)}{g.toHour !== g.fromHour ? `-${hm(g.toHour)}` : ''})</span>:{' '}
                    <b className={STORM_CLS[g.level]}>{STORM_LABEL[g.level]}</b>
                    {g.level !== 'NO_DATA' && <span className="text-slate-400">; {g.maxThunder} mô hình báo dông; CAPE cao nhất {g.capeMax ?? '-'} J/kg{g.capeMax !== null ? ` (${capeClass(g.capeMax)})` : ''}</span>}
                  </li>
                ))}
              </ul>
              <details className="mt-1">
                <summary className="min-h-11 flex items-center cursor-pointer text-slate-400">Từng điểm, từng mô hình</summary>
                <ul className="space-y-0.5" data-testid="storm-points">
                  {res.points.map((p, i) => (
                    <li key={i}>km {Math.round(p.km)} {hm(p.hourKey)}: {p.models.map(m => `${STORM_MODEL_LABEL[m.model]} ${m.capeMax ?? '-'} J/kg${m.thunder ? ' ⚡' : ''}, mưa ${m.rainMax === null ? '-' : String(m.rainMax).replace('.', ',')} mm/h`).join('; ')}</li>
                  ))}
                </ul>
              </details>
              <p className="text-slate-500 mt-1">Cách tính: lấy giờ đi qua mỗi điểm cộng trừ {STH_STORM.WINDOW_H} giờ. Mỗi mô hình (ECMWF, GFS, ICON, UKMO) cho CAPE (năng lượng đối lưu), mã thời tiết 95-99 (WMO: dông, dông mưa đá) và mưa giờ. Thang CAPE theo NWS/SPC (Mỹ): dưới {STH_STORM.CAPE_EDGES[0]} J/kg yếu, {STH_STORM.CAPE_EDGES[0]}-{STH_STORM.CAPE_EDGES[1]} vừa, {STH_STORM.CAPE_EDGES[1]}-{STH_STORM.CAPE_EDGES[2]} mạnh; chính NWS ghi CAPE không phải con số quyết định, CAPE thấp vẫn có thể có dông. Luật gộp là QUY ƯỚC CỦA APP, chốt trước: từ 2 mô hình và từ nửa số mô hình trở lên báo dông thì nguy cơ cao; 1 mô hình báo dông, hoặc nửa số mô hình có CAPE từ {STH_STORM.CAPE_EDGES[0]} kèm mưa, thì có thể có dông; chỉ thấy CAPE từ {STH_STORM.CAPE_EDGES[0]} thì khí quyển bất ổn. Dông mùa hè ở núi thường nổ chiều tối và rất cục bộ, mô hình lưới 9-25 km khó bắt đúng chỗ. Tải lúc {fmtHM(res.fetchedAt)} giờ VN.</p>
            </>
          )}
        </section>
        <section data-testid="route-slide">
          <h4 className="font-bold text-slate-200">Sạt lở, lũ quét theo quy định nhà nước</h4>
          {hit.length > 0 ? (
            <ul className="mt-1 space-y-1">
              {hit.map(({ s, r }, i) => (
                <li key={i} className="text-rose-200">km {Math.round(s.km)} ({s.elev ?? '?'} m, qua lúc {hm(s.hourKey)}): mưa {String(r.r24).replace('.', ',')} mm/24h, trước đó mưa {r.wetDays}{r.wetExact ? '' : '+'} ngày. Theo {SLIDE_SOURCE}: tỉnh khu vực 1-2 {fmtRange(r.kv12)}, khu vực 3-4 {fmtRange(r.kv34)} (tuỳ vùng nguy cơ của từng sườn).{r.appRule ? ' Văn bản không có ô riêng cho tổ hợp này, đây là quy ước của app: lấy ít nhất bằng cấp của ô 100-200 mm.' : ''}</li>
              ))}
            </ul>
          ) : checked === 0
            ? <p className="mt-1">Không có điểm mẫu nào từ 300 m trở lên có số mưa để xét (tuyến thấp, hoặc thiếu dự báo).</p>
            : <p className="mt-1">Trong {checked} điểm từ 300 m trở lên có số mưa, không điểm nào tới mức được xếp cấp rủi ro (từ {SLIDE_RAIN_EDGES[0]} mm/24h kèm mưa những ngày trước).</p>}
          {nearly.length > 0 && <p className="text-amber-200 mt-1">⚠️ {nearly.length} điểm mưa từ {SLIDE_RAIN_EDGES[0]} mm/24h nhưng chưa đủ điều kiện mưa trước đó, nên văn bản chưa xếp cấp; mưa lớn như vậy vẫn nguy hiểm trên đường đèo.</p>}
          <p className="text-slate-500 mt-1">Cách tính: áp Điều 46 và Bảng 6 của <a className="underline" href={SLIDE_SOURCE_URL} target="_blank" rel="noreferrer">Quyết định 18/2021/QĐ-TTg</a>. Mưa 24 giờ tính tới giờ đi qua (có cả giờ đã qua, là số phân tích của mô hình chứ không phải đo trạm); 100-200 mm cần mưa 1-2 ngày trước, trên 200 mm cần mưa trên 2 ngày. Mưa nhiều hơn hoặc lâu hơn mà văn bản không có ô tương ứng thì app (quy ước riêng) không hạ mức, lấy ít nhất bằng ô 100-200 mm. App không có bản đồ vùng nguy cơ nên chỉ báo khoảng cấp. Quy ước của app: một ngày có mưa là từ {SLIDE_WET_DAY_MM} mm/24h (WMO), chỉ xét điểm từ 300 m trở lên. Khu vực 1: Lai Châu, Sơn La, Điện Biên, Hoà Bình, Lào Cai, Yên Bái, Hà Giang; khu vực 2: Tuyên Quang, Bắc Kạn, Lạng Sơn, Cao Bằng, Thanh Hoá, Nghệ An, Quảng Ngãi (tên tỉnh trước sáp nhập 2025). Đây không phải cảnh báo chính thức; theo dõi tin của cơ quan khí tượng thuỷ văn.</p>
        </section>
      </div>
    </details>
  );
};

/** Tóm tắt ngày tại điểm đến: dùng lại dự báo đã tải cho điểm đích (không gọi thêm API). */
const DayBrief: React.FC<{ plan: RoutePlan; destName: string; destKey: string; arriveMs: number; clim: ClimateFile | null | undefined }> = ({ plan, destName, destKey, arriveMs, clim }) => {
  const arriveDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(arriveMs));
  const dates = [0, 1, 2].map(n => addDaysStr(arriveDate, n));
  const [date, setDate] = useState(arriveDate);
  const d = useMemo(() => summarizeDay(plan.destOm, date), [plan, date]);
  const destElev = plan.destElev;
  const dh = useMemo(() => dawnHours(plan.destOm, date, destElev), [plan, date, destElev]);
  const dm = (x: string) => `${x.slice(8, 10)}/${x.slice(5, 7)}`;
  const headCls = d.headline === 'Nhiều mưa' ? 'text-orange-300' : d.headline === 'Có mưa' ? 'text-amber-300' : d.headline === 'Khô ráo' ? 'text-emerald-300' : 'text-slate-400';
  return (
    <details className="rounded-xl border border-slate-700 bg-slate-900/40" data-testid="day-brief">
      <summary className="min-h-11 flex flex-wrap items-center gap-x-1.5 px-3 py-2 text-xs font-bold text-slate-200 cursor-pointer">
        <span>📋 Tóm tắt ngày tại đích, {dm(date)}:</span>
        <span className={headCls}>{d.headline}</span>
        {d.tempMin !== null && <span className="text-slate-400 font-normal">{d.tempMin}° - {d.tempMax}°C</span>}
      </summary>
      <div className="px-3 pb-3 space-y-2 text-[11px] text-slate-300">
        <div className="flex gap-2" role="group" aria-label="Chọn ngày">
          {dates.map(x => (
            <button key={x} onClick={() => setDate(x)} aria-pressed={date === x}
              className={`min-h-11 px-3 rounded-xl border text-xs ${date === x ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200' : 'bg-slate-800 border-slate-700 text-slate-400'}`}>
              {x === arriveDate ? `Ngày đến nơi (${dm(x)})` : dm(x)}
            </button>
          ))}
        </div>
        <ClimateLine clim={clim} destKey={destKey} to={plan.to} month={+date.slice(5, 7)} />
        {d.hours === 0 ? <p className="text-slate-400">Chưa có dự báo cho ngày này.</p> : (
          <>
            <p className="text-slate-400">{destName}{d.sunrise ? ` · mặt trời mọc ${d.sunrise}, lặn ${d.sunset}` : ''}</p>
            <ul className="grid grid-cols-2 gap-1.5">
              {d.parts.map(p => (
                <li key={p.label} className="rounded-lg bg-slate-900/60 border border-slate-700 p-2">
                  <span className="block text-slate-400">{p.label} ({p.from}-{p.to}h)</span>
                  <span className="text-slate-100 font-bold">{PART_ICON[p.cloudText]} {p.cloudText}{p.cloud !== null ? ` ${p.cloud}%` : ''}</span>
                  {p.rainMm !== null && p.rainMm > 0 && <span className="block text-sky-300">mưa {p.rainMm} mm</span>}
                </li>
              ))}
            </ul>
            <div data-testid="dawn-hours">
              <p className="text-slate-400 mb-1">Rạng sáng theo giờ tại chỗ đứng:</p>
              <div className="overflow-x-auto">
                <table className="w-full text-[11px] font-mono">
                  <thead><tr className="text-slate-500 text-left"><th className="pr-2 font-normal">giờ</th><th className="pr-2 font-normal">°C</th><th className="pr-2 font-normal">ẩm</th><th className="pr-2 font-normal">mây thấp</th><th className="pr-2 font-normal">tầm nhìn</th><th className="font-normal">ghi chú</th></tr></thead>
                  <tbody>
                    {dh.map(h => (
                      <tr key={h.hour} className={h.level >= 2 ? 'text-orange-200' : h.level === 1 ? 'text-amber-100' : 'text-slate-200'}>
                        <td className="pr-2">{h.hour}h</td>
                        {h.wx ? <>
                          <td className="pr-2">{h.wx.tempC ?? '?'}</td>
                          <td className="pr-2">{h.wx.rh ?? '?'}%</td>
                          <td className="pr-2">{h.wx.cloudLow ?? '?'}%</td>
                          <td className="pr-2">{h.wx.visibilityM != null ? `${(h.wx.visibilityM / 1000).toFixed(1)}km` : '?'}</td>
                          <td className="font-sans">{h.hazards.map(z => KIND_ICON[z.kind]).join(' ') || '-'}</td>
                        </> : <td colSpan={5} className="text-slate-500 font-sans">chưa có dự báo</td>}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-[10px] text-slate-500 mt-1">Số thô của mô hình tại chỗ đứng (ẩm cao + mây thấp nhiều = có thể đang ở TRONG mây). Đây không phải điểm biển mây theo giờ: app chấm biển mây một lần cho cả khung 4-9h, bấm nút bên dưới để xem.</p>
            </div>
            <ul className="space-y-1">
              {d.storm && <li>⛈️ Có giờ dông trong ngày</li>}
              {d.rainWindows.length > 0
                ? <li>🌧️ Mưa: {d.rainWindows.map(r => `${r.from}-${r.to}h (${r.mm} mm)`).join(', ')}</li>
                : <li>🌂 Không có giờ mưa từ {TH.RAIN_LIGHT} mm trở lên</li>}
              {d.maxGust && d.maxGust.kmh >= TH.GUST_NOTE && <li>💨 Gió giật mạnh nhất {d.maxGust.kmh} km/h lúc {d.maxGust.hour}h</li>}
              {d.minVis && d.minVis.m < 3000 && <li>🌫️ Tầm nhìn kém nhất ~{d.minVis.m} m lúc {d.minVis.hour}h</li>}
            </ul>
            <p className="text-[10px] text-slate-500">Mây theo buổi là tổng mây của mô hình tại điểm đích, KHÔNG phải dự báo biển mây; xem biển mây bằng nút bên dưới.</p>
          </>
        )}
      </div>
    </details>
  );
};

/** "Tháng X ở đây thường..." trong Tóm tắt ngày: số khí hậu tại đích (đúng điểm, hoặc mốc gần nhất ghi rõ là xấp xỉ). */
const ClimateLine: React.FC<{ clim: ClimateFile | null | undefined; destKey: string; to: { lat: number; lon: number }; month: number }> = ({ clim, destKey, to, month }) => {
  if (clim === undefined) return <p className="text-slate-500">Đang tải số khí hậu tháng...</p>;
  if (clim === null) return <p className="text-slate-500">Không tải được số khí hậu tháng.</p>;
  const sc = spotClimate(clim, destKey, to);
  return (
    <div className="rounded-lg bg-slate-900/60 border border-slate-700 p-2 space-y-1" data-testid="climate-line">
      <p className="text-slate-200">{sc ? monthSentence(sc.loc.months[month - 1], month) : `Chưa có số khí hậu tháng ${month} gần điểm này (chưa tính hoặc không có mốc trong 30 km).`}</p>
      {sc && !sc.exact && <p className="text-slate-500">Xấp xỉ: lấy theo mốc khí hậu cách {sc.km.toFixed(0)} km ({sc.loc.elev} m).</p>}
      <p className="text-slate-300">{seaSentence(clim, destKey, month)}</p>
      <p className="text-[10px] text-slate-500">Khí hậu: ERA5 {clim.years.from}-{clim.years.to} (Open-Meteo), trung bình theo năm, không phải dự báo. ERA5 làm mượt mưa lớn ở vùng núi nên số ngày mưa to là cận dưới.</p>
    </div>
  );
};

const ClimateRow: React.FC<{ r: RouteClimateRow | null; icon: string; fmt?: (v: number) => string }> = ({ r, icon, fmt }) => r === null ? null : (
  <li className="flex gap-1.5">
    <span aria-hidden>{icon}</span>
    <span>{r.what}: <b className="text-slate-100">{fmt ? fmt(r.value) : r.value} {r.unit}</b> <span className="text-slate-400">- nặng nhất ở km {Math.round(r.km)}{r.elev != null ? `, ${Math.round(r.elev)}m` : ''}{r.locKm > 5 ? ` (mốc cách ${r.locKm.toFixed(0)} km)` : ''}</span></span>
  </li>
);

/** Khí hậu tháng dọc tuyến: phán quyết chính khi ngày đi ngoài tầm dự báo; còn lại để thu gọn sau Tóm tắt ngày. */
const RouteClimateBlock: React.FC<{ plan: RoutePlan; clim: ClimateFile | null | undefined; month: number; far: boolean }> = ({ plan, clim, month, far }) => {
  const rc = useMemo(() => (clim ? routeClimate(clim, plan.samples, month) : null), [clim, plan, month]);
  const nYears = clim ? clim.years.to - clim.years.from + 1 : 10;
  const body = clim === undefined ? <p className="text-slate-400">Đang tải số khí hậu tháng...</p>
    : clim === null || !rc ? <p className="text-rose-300">Không tải được số khí hậu tháng.</p>
    : rc.matched === 0 ? <p className="text-slate-300">Tuyến này chưa có mốc khí hậu nào trong 30 km (app mới tính sẵn cho 8 tuyến mẫu và các điểm săn mây).</p>
    : (
      <>
        <ul className="space-y-1">
          <ClimateRow r={rc.rainMax} icon="🌧️" />
          <ClimateRow r={rc.d50} icon="⛈️" />
          <ClimateRow r={rc.d100} icon="⛰️" />
          <ClimateRow r={rc.retDam} icon="🥶" />
          <ClimateRow r={rc.frost} icon="🧊" />
          <ClimateRow r={rc.humid} icon="🌫️" />
          <ClimateRow r={rc.coldest} icon="🌡️" />
        </ul>
        <p className="text-[11px] text-slate-400">Theo {rc.matched}/{rc.total} điểm dọc tuyến có mốc khí hậu trong 30 km{rc.maxLocKm > 5 ? `; mốc xa nhất cách ${rc.maxLocKm.toFixed(0)} km nên là XẤP XỈ` : ''}. Số ngày là trung bình mỗi năm trong tháng {month}, {clim.years.from}-{clim.years.to}.</p>
        <p className="text-[10px] text-slate-500">Nguồn ERA5/ERA5-Land qua Open-Meteo, hạ theo cao độ từng mốc. Ngưỡng: mưa to ≥ {CTH.R_HARD} mm/ngày, mưa ≥ {CTH.R_DANGER} mm/ngày là mức thấp nhất Quyết định 18/2021 xét cấp rủi ro sạt lở, lũ quét (còn cần mưa những ngày trước); rét đậm TB ngày ≤ {CTH.RET_DAM}°C (KTTV); đêm ≤ {CTH.FROST}°C có thể băng giá. "Ẩm suốt ngày" (độ ẩm thấp nhất ≥ {CTH.HUMID_ALLDAY}%) chỉ là chỉ báo thay cho sương mù, chưa kiểm với quan trắc. ERA5 làm mượt mưa lớn ở núi: số ngày mưa to là cận dưới.</p>
      </>
    );
  if (far) return (
    <div className="rounded-2xl border border-sky-500/50 bg-sky-950/30 p-3 text-xs text-slate-300 space-y-2" data-testid="route-climate">
      <p className="text-[11px] uppercase tracking-wider font-bold text-sky-200">Khí hậu tháng {month} dọc đường</p>
      <p className="text-sky-100">Ngày đi quá {FORECAST_DAYS + 1} ngày dự báo, nên đây là tháng {month} THƯỜNG thế nào, không phải dự báo cho hôm đó. Gần ngày đi hãy xem lại để có dự báo thật.</p>
      {body}
    </div>
  );
  return (
    <details className="rounded-xl border border-slate-700 bg-slate-900/40" data-testid="route-climate">
      <summary className="min-h-11 flex items-center px-3 text-xs font-bold text-slate-200 cursor-pointer">📅 Tháng {month} dọc tuyến này thường thế nào (khí hậu {nYears} năm)</summary>
      <div className="px-3 pb-3 space-y-2 text-[11px] text-slate-300">{body}</div>
    </details>
  );
};
