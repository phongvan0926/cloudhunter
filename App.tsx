import React, { useState } from 'react';
import { Header } from './components/Header';
import { InputForm } from './components/InputForm';
import { LocationConfirm } from './components/LocationConfirm';
import { ApiKeyModal } from './components/ApiKeyModal';
import { TonightRanking } from './components/TonightRanking';
import { WeekRanking } from './components/WeekRanking';
import { SnapshotHistory } from './components/SnapshotHistory';
import { VerificationPanel } from './components/VerificationPanel';
import { ErrorBoundary } from './components/ErrorBoundary';
import { UpdateBanner } from './components/UpdateBanner';
import { LoadingToast } from './components/LoadingToast';
import { friendlyError } from './services/errorText';
import { CloudAnalysis, WeatherInput, LocationAnalysis } from './types';
import { listRuns, loadRun, saveRun } from './services/historyService';
import { vnTodayStr, addDaysStr } from './services/weatherService';
import { nextDawnDate } from './services/dawn';

// Code-split: màn kết quả (nặng nhất) + SDK Gemini chỉ tải khi cần → trang đầu nhẹ hơn hẳn
const AnalysisResult = React.lazy(() =>
  import('./components/AnalysisResult').then(m => ({ default: m.AnalysisResult }))
);
// Cung đường (19/11/2026, phiếu gcc29): chỉ tải khi người dùng mở.
const RouteWeather = React.lazy(() =>
  import('./components/RouteWeather').then(m => ({ default: m.RouteWeather }))
);

/**
 * Permalink: ?spot=Tà+Xùa&from=2026-08-20&to=2026-08-22&alt=1600 — chia sẻ đúng kết quả
 * cho bạn đồng hành mà không phải mô tả lại thao tác. Chỉ chứa tham số tra cứu, không key.
 */
function readPermalink(): WeatherInput | null {
  try {
    const q = new URLSearchParams(window.location.search);
    const spot = q.get('spot');
    if (!spot) return null;
    const today = vnTodayStr();
    const from = q.get('from') || today;
    const to = q.get('to') || addDaysStr(from, 2);
    const alt = Number(q.get('alt'));
    return {
      locationName: spot, startDate: from, endDate: to,
      observerAlt: Number.isFinite(alt) && alt > 0 ? alt : undefined,
      model: undefined,
    };
  } catch { return null; }
}

const App: React.FC = () => {
  const [analysis, setAnalysis] = useState<CloudAnalysis | null>(null);
  const [locationAnalysis, setLocationAnalysis] = useState<LocationAnalysis | null>(null);
  const [pendingInput, setPendingInput] = useState<WeatherInput | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingSpot, setLoadingSpot] = useState('');
  const retryRef = React.useRef<(() => void) | null>(null);
  const errorRef = React.useRef<HTMLDivElement>(null);
  const autoRetryRef = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined); // hẹn tự thử lại khi 429 theo phút
  const [error, setError] = useState<string | null>(null);
  const [errorNeedsKey, setErrorNeedsKey] = useState(false); // chỉ hiện nút "Cấu hình Key" khi ĐÚNG là lỗi key
  const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState(false);
  const [historyList, setHistoryList] = useState(() => listRuns());
  const [showTonight, setShowTonight] = useState(false);
  const [showWeek, setShowWeek] = useState(false);
  const [showSnaps, setShowSnaps] = useState(false);
  const [showRoute, setShowRoute] = useState(false);
  const [verifyTarget, setVerifyTarget] = useState<CloudAnalysis | null>(null);

  // Lỗi hiện ở đầu trang: người đang cuộn giữa bảng xếp hạng phải thấy nó
  React.useEffect(() => { if (error) errorRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, [error]);

  // Mở app bằng link chia sẻ → chạy thẳng phân tích điểm đó
  React.useEffect(() => {
    const link = readPermalink();
    if (link) handleInputSubmit(link, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLoadHistory = (id: string) => {
    const saved = loadRun(id);
    if (saved) setAnalysis(saved);
  };

  const handleInputSubmit = async (data: WeatherInput, autoConfirm = false) => {
    clearTimeout(autoRetryRef.current);
    setLoadingSpot(data.locationName);
    retryRef.current = () => { handleInputSubmit(data, autoConfirm); };
    setIsLoading(true);
    setError(null);
    try {
      const { analyzeLocation } = await import('./services/geminiService');
      const locAnalysis = await analyzeLocation(data.locationName, data.model);
      // Kẹp độ cao đứng theo núi THẬT: slider mặc định 2200m từng cao hơn cả đỉnh
      // (vd Bà Đen 986m) → ΔH sai toàn bộ. Vượt đỉnh thì hạ về vị trí gợi ý/đỉnh.
      const peak = locAnalysis.estimated_elevation;
      let obsAlt = data.observerAlt;
      if (typeof obsAlt === 'number' && typeof peak === 'number' && peak > 0 && obsAlt > peak) {
        const suggested = locAnalysis.suggested_observer_alt;
        obsAlt = typeof suggested === 'number' && suggested > 0 && suggested <= peak ? suggested : peak;
      }
      const confirmed = { ...data, observerAlt: obsAlt, lat: locAnalysis.lat, lon: locAnalysis.lon };
      setPendingInput(confirmed);
      // Điểm chọn từ THƯ VIỆN ĐÃ XÁC THỰC (vd bấm từ bảng xếp hạng): tọa độ đã chắc chắn,
      // màn "Xác nhận địa điểm" chỉ là thuế 1 chạm → chạy thẳng phân tích
      if (autoConfirm && locAnalysis.source === 'DB') {
        // PHẢI await: thiếu thì `finally` bên dưới tắt cờ đang tải ngay, màn hình đứng im 7-9 giây (g988e)
        await runAnalysis(confirmed);
        return;
      }
      setLocationAnalysis(locAnalysis);
    } catch (err: any) {
      const msg = err?.message || String(err);
      if (msg.includes('403') || msg.includes('leaked') || msg.includes('Xác thực thất bại')) {
        setError("⚠️ API Key Gemini không hợp lệ hoặc đã bị vô hiệu hóa. Nhấp nút bên dưới để nhập API Key cá nhân.");
        setErrorNeedsKey(true);
      } else if (msg.includes('Không nhận diện được địa điểm')) {
        setError(msg); // lỗi trung thực từ bộ phân giải địa danh — hiển thị nguyên văn
        setErrorNeedsKey(false);
      } else {
        setError(`Không thể nhận diện địa điểm: ${friendlyError(msg)?.text ?? msg}`);
        setErrorNeedsKey(false);
      }
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const runAnalysis = async (input: WeatherInput, isRetry = false) => {
    clearTimeout(autoRetryRef.current); // người dùng bấm sớm thì bỏ lượt hẹn
    setLoadingSpot(input.locationName);
    retryRef.current = () => { runAnalysis(input); };
    setIsLoading(true);
    setError(null);
    try {
      const { analyzeWeatherData } = await import('./services/geminiService');
      const result = await analyzeWeatherData(input);
      setAnalysis(result);
      saveRun(result);
      setHistoryList(listRuns());
      setLocationAnalysis(null); // Hide confirmation after success
      // URL phản ánh kết quả đang xem → copy thanh địa chỉ là chia sẻ được
      try {
        const q = new URLSearchParams({ spot: input.locationName, from: input.startDate, to: input.endDate });
        if (input.observerAlt) q.set('alt', String(input.observerAlt));
        window.history.replaceState(null, '', `${window.location.pathname}?${q}`);
      } catch { /* trình duyệt chặn history → bỏ qua */ }
    } catch (err: any) {
      const msg = err?.message || String(err);
      const lower = msg.toLowerCase();
      const friendly = friendlyError(msg);
      if (friendly?.autoRetry && !isRetry) {
        // Open-Meteo giới hạn tần suất — tự thử lại 1 lần thay vì chết với lỗi thô (audit vòng 2)
        setError('⏳ Open-Meteo đang giới hạn số lần gọi - app tự thử lại sau 30 giây, bạn không cần làm gì...');
        setErrorNeedsKey(false);
        autoRetryRef.current = setTimeout(() => { runAnalysis(input, true); }, 30000);
        return; // giữ isLoading? không — nhả nút để user có thể tự bấm sớm hơn
      }
      if (msg.includes('403') && !lower.includes('open-meteo')) {
        setError("⚠️ API Key Gemini không hợp lệ hoặc đã bị vô hiệu hóa. Nhấp nút bên dưới để nhập API Key cá nhân.");
        setErrorNeedsKey(true);
      } else if (lower.includes('leaked') || msg.includes('Xác thực thất bại')) {
        setError("⚠️ API Key Gemini không hợp lệ hoặc đã bị vô hiệu hóa. Nhấp nút bên dưới để nhập API Key cá nhân.");
        setErrorNeedsKey(true);
      } else if (friendly) {
        setError(`Không lấy được dữ liệu khí tượng. ${friendly.text} App không hiển thị số liệu bịa thay thế.`);
        setErrorNeedsKey(false);
      } else if (lower.includes('open-meteo') || lower.includes('elevation') || lower.includes('http')) {
        setError(`Không lấy được dữ liệu khí tượng (${msg}). Kiểm tra kết nối mạng rồi thử lại — app không hiển thị số liệu bịa thay thế.`);
        setErrorNeedsKey(false);
      } else {
        setError(`Có lỗi khi phân tích: ${msg}`);
        setErrorNeedsKey(false);
      }
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmLocation = () => {
    if (!pendingInput || !locationAnalysis) return;
    runAnalysis(pendingInput);
  };

  const handleCancelLocation = () => {
    setLocationAnalysis(null);
    setPendingInput(null);
  };

  const handleReset = () => {
    clearTimeout(autoRetryRef.current);
    retryRef.current = null;
    try { window.history.replaceState(null, '', window.location.pathname); } catch { /* bỏ qua */ }
    setAnalysis(null);
    setLocationAnalysis(null);
    setPendingInput(null);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 selection:bg-cyan-500 selection:text-white font-sans">
      {/* Background Ambience */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-0 w-full h-1/2 bg-gradient-to-b from-blue-900/10 to-transparent"></div>
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-cyan-900/10 blur-[100px] rounded-full"></div>
      </div>

      <div className="relative z-10 container mx-auto px-4 pb-12">
        <Header onOpenApiKey={() => setIsApiKeyModalOpen(true)} compact={!!analysis} />
        
        <main className="transition-all duration-500 ease-in-out">
          {error && (
            <div ref={errorRef} role="alert" className="max-w-2xl mx-auto bg-red-900/40 border border-red-500 text-red-200 p-5 rounded-2xl mb-6 text-center shadow-xl space-y-3">
              <p className="font-semibold text-sm leading-relaxed">{error}</p>
              {!errorNeedsKey && !isLoading && retryRef.current && (
                <button
                  onClick={() => retryRef.current?.()}
                  className="min-h-11 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs border border-slate-500"
                >
                  🔄 Thử lại
                </button>
              )}
              {errorNeedsKey && (
                <button
                  onClick={() => setIsApiKeyModalOpen(true)}
                  className="min-h-11 px-4 py-2 rounded-xl bg-red-800 hover:bg-red-700 text-white font-bold text-xs border border-red-400 transition-all shadow-md inline-flex items-center gap-1.5"
                >
                  <span>🔑</span>
                  <span>Cấu hình API Key Mới Tùy Chỉnh ngay</span>
                </button>
              )}
            </div>
          )}

          {!analysis ? (
            locationAnalysis && pendingInput ? (
              <LocationConfirm 
                analysis={locationAnalysis} 
                inputData={pendingInput} 
                onConfirm={handleConfirmLocation}
                onCancel={handleCancelLocation} 
                isLoading={isLoading} 
              />
            ) : (
              <div className="animate-fade-in-up">
                {/* Giá trị tức thì, không cần nhập gì — đặt TRƯỚC form (audit vòng 2) */}
                <div className="max-w-xl mx-auto mb-4">
                  <button
                    onClick={() => setShowTonight(v => !v)}
                    className={`w-full min-h-11 py-3.5 rounded-2xl font-bold text-sm transition-all border flex justify-center items-center gap-2 shadow-lg ${
                      showTonight
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                        : 'bg-gradient-to-r from-amber-600/90 to-orange-600/90 text-white border-amber-400/50 hover:from-amber-500 hover:to-orange-500'
                    }`}
                  >
                    <span>🌄</span>
                    <span>{showTonight ? 'Ẩn bảng xếp hạng' : 'Đêm nay đi đâu săn mây? — xếp hạng toàn bộ điểm cho rạng sáng tới'}</span>
                  </button>
                </div>
                {showTonight && (
                  <TonightRanking
                    targetDate={nextDawnDate()}
                    onPickSpot={(name, elevation) => {
                      setShowTonight(false);
                      handleInputSubmit({
                        locationName: name,
                        startDate: vnTodayStr(),
                        endDate: addDaysStr(vnTodayStr(), 2),
                        observerAlt: elevation,
                        model: undefined,
                      }, true); // điểm từ thư viện xác thực → bỏ màn xác nhận
                    }}
                  />
                )}

                <div className="max-w-xl mx-auto mb-4">
                  <button
                    onClick={() => setShowWeek(v => !v)}
                    className={`w-full min-h-11 py-3.5 rounded-2xl font-bold text-sm transition-all border flex justify-center items-center gap-2 shadow-lg ${
                      showWeek
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                        : 'bg-gradient-to-r from-emerald-700/90 to-teal-700/90 text-white border-emerald-400/50 hover:from-emerald-600 hover:to-teal-600'
                    }`}
                  >
                    <span>📅</span>
                    <span>{showWeek ? 'Ẩn bảng 7 ngày' : 'Cuối tuần đi đâu? - 7 ngày tới các điểm miền Bắc'}</span>
                  </button>
                </div>
                {showWeek && (
                  <WeekRanking
                    today={vnTodayStr()}
                    dates={Array.from({ length: 7 }, (_, i) => addDaysStr(vnTodayStr(), i + 1))}
                    onPickSpot={(name, elevation) => {
                      setShowWeek(false);
                      handleInputSubmit({
                        locationName: name,
                        startDate: vnTodayStr(),
                        endDate: addDaysStr(vnTodayStr(), 7),
                        observerAlt: elevation,
                        model: undefined,
                      }, true);
                    }}
                  />
                )}

                <div className="max-w-xl mx-auto mb-4">
                  <button
                    onClick={() => setShowRoute(v => !v)}
                    aria-expanded={showRoute}
                    className={`w-full min-h-11 py-3.5 rounded-2xl font-bold text-sm transition-all border flex justify-center items-center gap-2 shadow-lg ${
                      showRoute
                        ? 'bg-orange-500/20 text-orange-300 border-orange-500/50'
                        : 'bg-gradient-to-r from-orange-700/90 to-rose-700/90 text-white border-orange-400/50 hover:from-orange-600 hover:to-rose-600'
                    }`}
                  >
                    <span>🛵</span>
                    <span>{showRoute ? 'Ẩn cung đường' : 'Cung đường tới điểm săn mây - mưa, sương, gió, lạnh dọc đường'}</span>
                  </button>
                </div>
                {showRoute && (
                  <React.Suspense fallback={<p className="text-center text-cyan-300 text-sm py-4">Đang mở cung đường...</p>}>
                    <RouteWeather
                      onPickSpot={(name, elevation) => {
                        setShowRoute(false);
                        handleInputSubmit({
                          locationName: name,
                          startDate: vnTodayStr(),
                          endDate: addDaysStr(vnTodayStr(), 2),
                          observerAlt: elevation,
                          model: undefined,
                        }, true);
                      }}
                    />
                  </React.Suspense>
                )}

                <div className="max-w-xl mx-auto mb-4">
                  <button
                    onClick={() => setShowSnaps(v => !v)}
                    className={`w-full min-h-11 py-3.5 rounded-2xl font-bold text-sm transition-all border flex justify-center items-center gap-2 shadow-lg ${
                      showSnaps
                        ? 'bg-sky-500/20 text-sky-300 border-sky-500/50'
                        : 'bg-gradient-to-r from-sky-700/90 to-indigo-700/90 text-white border-sky-400/50 hover:from-sky-600 hover:to-indigo-600'
                    }`}
                  >
                    <span>📸</span>
                    <span>{showSnaps ? 'Ẩn bản chụp hằng ngày' : 'Bản chụp dự báo hằng ngày - xem lại 14 ngày qua'}</span>
                  </button>
                </div>
                {showSnaps && <SnapshotHistory />}

                <div className="mt-4">
                  <InputForm onSubmit={handleInputSubmit} isLoading={isLoading} />
                </div>

                {historyList.length > 0 && (
                  <div className="max-w-xl mx-auto mt-4">
                    <span className="block text-[10px] uppercase tracking-wider font-bold text-slate-500 mb-2">
                      🕘 Lần tra gần đây (mở lại tức thì, không tốn API)
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {historyList.map(h => (
                        <span key={h.id} className="inline-flex items-stretch rounded-full overflow-hidden border border-slate-700 bg-slate-800/80">
                          <button
                            onClick={() => handleLoadHistory(h.id)}
                            className="px-3 py-1.5 text-xs text-slate-300 hover:text-cyan-300 hover:bg-slate-800 transition-all"
                            title={`Dự báo lưu lúc ${new Date(h.savedAt).toLocaleString('vi-VN')}`}
                          >
                            {h.locationName} · {h.dateRange.replace(/(\d{4})-(\d{2})-(\d{2})/g, (_, _y, m, d) => `${+d}/${+m}`)}
                          </button>
                          <button
                            onClick={() => setVerifyTarget(loadRun(h.id))}
                            aria-label={`Đối chiếu dự báo ${h.locationName} với thực tế ERA5`}
                            title="Đối chiếu với thực tế (ERA5) — app đoán trúng không?"
                            className="px-2.5 text-sm border-l border-slate-700 text-teal-400 hover:bg-slate-700 transition-all"
                          >
                            🔬
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {verifyTarget && (
                  <VerificationPanel analysis={verifyTarget} onClose={() => setVerifyTarget(null)} />
                )}
              </div>
            )
          ) : (
            <ErrorBoundary onReset={handleReset}>
              <React.Suspense fallback={<p className="text-center text-cyan-300 text-sm py-10">Đang mở kết quả...</p>}>
                <AnalysisResult result={analysis} onReset={handleReset} />
              </React.Suspense>
            </ErrorBoundary>
          )}
        </main>
        
        <footer className="mt-16 text-center text-slate-500 text-sm">
          <p>© 2026 CloudHunter AI. Dữ liệu mang tính chất tham khảo. Luôn kiểm tra thời tiết thực tế.</p>
          {/* Ghi công + kênh liên hệ tối thiểu theo điều khoản FOSSGIS/OSM (phiếu gcc29 vòng 3; email liên hệ ghi 19/11, phiếu g35fa) */}
          <p className="mt-2 flex flex-wrap justify-center gap-x-3" data-testid="footer-credits">
            <span>Bản đồ, tìm đường: © <a className="min-h-11 inline-flex items-center underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors</span>
            <a className="min-h-11 inline-flex items-center underline" href="https://www.fossgis.de/" target="_blank" rel="noopener noreferrer">FOSSGIS Valhalla</a>
            <a className="min-h-11 inline-flex items-center underline" href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Thời tiết: Open-Meteo</a>
            <a className="min-h-11 inline-flex items-center underline" href="https://github.com/phongvan0926/cloudhunter/issues" target="_blank" rel="noopener noreferrer">Báo lỗi (GitHub Issues)</a>
            <a className="min-h-11 inline-flex items-center underline" href="mailto:buiha261193@gmail.com">Liên hệ: buiha261193@gmail.com</a>
          </p>
        </footer>
      </div>

      <LoadingToast spot={isLoading ? loadingSpot : null} />

      <ApiKeyModal
        isOpen={isApiKeyModalOpen}
        onClose={() => setIsApiKeyModalOpen(false)}
        // KHÔNG reload trang (từng nuốt mất thông báo thành công + kết quả đang xem):
        // key được đọc lại ở MỖI lần gọi AI; chỉ cần báo ModelSelector nạp lại danh sách model
        onKeyUpdated={() => window.dispatchEvent(new Event('ch-api-key-updated'))}
      />

      {/* Bản mới của app: hỏi, không tự reload cắt ngang (xem services/pwaUpdate.ts) */}
      <UpdateBanner />
    </div>
  );
};

export default App;
