import React, { useState, useMemo, useEffect } from 'react';
import { WeatherInput, PeakPreset } from '../types';
import { NORTHWEST_PEAKS } from '../constants';
import { MOUNTAIN_DB } from '../constants/mountains';
import { ModelSelector } from './ModelSelector';
import { vnTodayStr, addDaysStr } from '../services/weatherService';
import { sameSpotName } from '../services/rankingService';

function getDistanceFromLatLonInKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371; // Radius of the earth in km
  const dLat = deg2rad(lat2-lat1);
  const dLon = deg2rad(lon2-lon1); 
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) * 
    Math.sin(dLon/2) * Math.sin(dLon/2)
    ; 
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)); 
  const d = R * c; // Distance in km
  return d;
}

function deg2rad(deg: number) {
  return deg * (Math.PI/180)
}

interface InputFormProps {
  onSubmit: (data: WeatherInput) => void;
  isLoading: boolean;
}

/**
 * Độ cao đứng mặc định khi chọn một điểm: thấp hơn mốc 100m (đỉnh nhọn thì người ta đứng dưới
 * chóp), trừ điểm `standAtTop` — xe lên tận nơi nên đứng đúng mốc (vd Đỉnh Kim Bon 1.100m).
 */
export function defaultObserverAlt(name: string, altitude: number): number {
  const peak = NORTHWEST_PEAKS.find(p => p.name === name);
  return peak?.standAtTop ? altitude : Math.max(300, altitude - 100);
}

/**
 * Điểm có trong thư viện xác thực nhưng thiếu ở danh sách preset - ô "Chọn nhanh" phải có đủ
 * (g988e: Sìn Hồ, Sì Thâu Chải đứng đầu bảng tuần mà không chọn được ở đây).
 */
export function libraryOnlySpots() {
  return Object.values(MOUNTAIN_DB)
    .filter(m => !NORTHWEST_PEAKS.some(p => sameSpotName(p.name, m.name)))
    .sort((a, b) => a.name.localeCompare(b.name, 'vi'));
}
const LIBRARY_ONLY = libraryOnlySpots();

/** Độ cao đứng khi chọn nhanh: preset theo luật cũ; điểm thư viện thì đứng đúng độ cao đã xác thực. */
export function quickPickAlt(name: string): number | undefined {
  const peak = NORTHWEST_PEAKS.find(p => p.name === name);
  if (peak) return defaultObserverAlt(peak.name, peak.altitude);
  return Object.values(MOUNTAIN_DB).find(m => m.name === name)?.elevation;
}

export const InputForm: React.FC<InputFormProps> = ({ onSubmit, isLoading }) => {
  // Mặc định: hôm nay → +3 ngày, theo GIỜ VIỆT NAM (toISOString là UTC → từng lùi 1 ngày lúc rạng sáng)
  const today = vnTodayStr();

  const [formData, setFormData] = useState<WeatherInput>({
    locationName: '',
    startDate: today,
    endDate: addDaysStr(today, 3),
    observerAlt: 2200,
    model: undefined, // để engine model-discovery tự chọn model khả dụng mới nhất
  });

  const [suggestions, setSuggestions] = useState<{name: string, distance: number, altitude: number}[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    const abort = new AbortController();
    const timer = setTimeout(async () => {
      const text = formData.locationName.trim();
      if (text.length < 3) {
        setSuggestions([]);
        return;
      }

      // Check if it's already a known peak
      const isKnown = NORTHWEST_PEAKS.some(p => p.name.toLowerCase() === text.toLowerCase() || p.name.toLowerCase().includes(text.toLowerCase()) || text.toLowerCase().includes(p.name.toLowerCase()));
      if (isKnown) {
        setSuggestions([]);
        return;
      }

      setIsSearching(true);
      try {
        // AbortController: gõ tiếp thì hủy request cũ — tránh gợi ý cũ đè lên gợi ý mới
        const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(text)}&count=1&language=vi&format=json`;
        const res = await fetch(geoUrl, { signal: abort.signal });
        const data = await res.json();
        
        if (data.results && data.results.length > 0) {
          const { latitude, longitude } = data.results[0];
          
          const distances = Object.values(MOUNTAIN_DB).map(mt => {
            const dist = getDistanceFromLatLonInKm(latitude, longitude, mt.lat, mt.lon);
            return {
              name: mt.name,
              distance: Math.round(dist),
              altitude: mt.elevation
            };
          });
          
          // Sort by distance and take top 3
          distances.sort((a, b) => a.distance - b.distance);
          setSuggestions(distances.slice(0, 3));
        } else {
          setSuggestions([]);
        }
      } catch (error: any) {
        if (error?.name !== 'AbortError') console.error("Error fetching suggestions:", error);
      } finally {
        setIsSearching(false);
      }
    }, 800);

    return () => { clearTimeout(timer); abort.abort(); };
  }, [formData.locationName]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: name === 'observerAlt' ? Number(value) : value }));
  };

  // Handler for the "Quick Select" dropdown — value là TÊN THẬT của đỉnh,
  // độ cao tra trực tiếp từ NORTHWEST_PEAKS (không nhét số vào chuỗi hiển thị rồi regex lại)
  const handlePresetChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const name = e.target.value;
    if (!name) return;
    const alt = quickPickAlt(name);
    setFormData(prev => ({ ...prev, locationName: name, ...(alt !== undefined ? { observerAlt: alt } : {}) }));
    setSuggestions([]);
  };

  const handleSuggestionClick = (name: string, altitude: number) => {
    setFormData(prev => ({ ...prev, locationName: name, observerAlt: defaultObserverAlt(name, altitude) }));
    setSuggestions([]);
  };

  const isFormValid = 
    formData.locationName.trim().length > 0 && 
    formData.startDate <= formData.endDate;

  // Group peaks by province
  const groupedPeaks = useMemo(() => {
    const groups: { [key: string]: PeakPreset[] } = {};
    NORTHWEST_PEAKS.forEach(peak => {
      if (!groups[peak.province]) {
        groups[peak.province] = [];
      }
      groups[peak.province].push(peak);
    });
    return groups;
  }, []);

  return (
    <div className="bg-slate-800/50 backdrop-blur-md p-4 rounded-2xl border border-slate-700 shadow-xl max-w-xl mx-auto">
      <h2 className="text-base font-bold text-cyan-400 mb-3 flex items-center">
        <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
        Xem một điểm cụ thể
      </h2>
      
      <div className="space-y-3">
        
        {/* Location Selection Area */}
        <div className="space-y-3">
                        {/* 1. Quick Select Dropdown (Helper) */}
            <div className="relative">
                <select
                    onChange={handlePresetChange}
                    className="w-full bg-slate-900/50 border border-slate-700 rounded-t-lg p-3 min-h-11 text-sm text-cyan-500 font-medium focus:ring-1 focus:ring-cyan-500 outline-none appearance-none cursor-pointer hover:bg-slate-800 transition-colors"
                    defaultValue=""
                >
                    <option value="" disabled>✨ Chọn nhanh điểm nổi tiếng (Gợi ý)...</option>
                    {Object.keys(groupedPeaks).map(province => (
                        <optgroup key={province} label={`--- ${province} ---`} className="text-slate-400 font-bold bg-slate-900">
                        {groupedPeaks[province].map(peak => (
                            <option key={peak.name} value={peak.name} className="text-slate-100 font-normal">
                            {peak.name} ({peak.altitude}m)
                            </option>
                        ))}
                        </optgroup>
                    ))}
                    <optgroup label="--- Điểm khác trong thư viện ---" className="text-slate-400 font-bold bg-slate-900">
                        {LIBRARY_ONLY.map(m => (
                            <option key={m.name} value={m.name} className="text-slate-100 font-normal">
                            {m.name} ({m.elevation}m){m.needsReview ? ' - chưa chắc toạ độ' : ''}
                            </option>
                        ))}
                    </optgroup>
                </select>
                <div className="absolute inset-y-0 right-0 flex items-center px-3 pointer-events-none text-cyan-600">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                </div>
            </div>

            {/* 2. Manual Text Input (Main Source) */}
            <div className="relative">
                 <input
                    type="text"
                    name="locationName"
                    aria-label="Địa điểm săn mây"
                    value={formData.locationName}
                    onChange={handleChange}
                    placeholder="Hoặc gõ tên nơi khác..."
                    className="w-full bg-slate-900 border border-slate-600 border-t-0 rounded-b-lg p-3 pr-11 text-slate-100 text-base placeholder-slate-600 focus:ring-2 focus:ring-cyan-500 outline-none transition-all"
                 />
                 <div className="absolute right-3 top-3 text-slate-500">
                    {isSearching ? (
                      <svg className="animate-spin w-6 h-6 text-cyan-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                    ) : (
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                    )}
                 </div>

                 {/* Suggestions Dropdown */}
                 {suggestions.length > 0 && (
                   <div className="absolute z-20 w-full mt-2 bg-slate-800 border border-slate-600 rounded-lg shadow-2xl overflow-hidden animate-fade-in-up">
                     <div className="px-4 py-2 bg-slate-900/50 border-b border-slate-700 text-xs font-bold text-slate-400 uppercase tracking-wider">
                       Đỉnh núi nổi tiếng gần đó
                     </div>
                     <ul className="max-h-60 overflow-y-auto">
                       {suggestions.map((sug, idx) => (
                         <li key={idx}>
                           {/* button thật: dùng được bàn phím (Tab + Enter), không chỉ chuột */}
                           <button
                             type="button"
                             onClick={() => handleSuggestionClick(sug.name, sug.altitude)}
                             className="w-full min-h-11 px-4 py-3 hover:bg-slate-700 focus:bg-slate-700 cursor-pointer border-b border-slate-700/50 last:border-0 transition-colors flex justify-between items-center text-left"
                           >
                             <span>
                               <span className="block text-slate-200 font-medium">{sug.name}</span>
                               <span className="block text-xs text-slate-400 mt-0.5">Cách khoảng {sug.distance}km</span>
                             </span>
                             <span className="text-cyan-400 font-mono text-sm">{sug.altitude}m</span>
                           </button>
                         </li>
                       ))}
                     </ul>
                   </div>
                 )}
            </div>
            

        </div>

        {/* Date Range Input */}
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-slate-400 text-xs mb-1">Từ ngày</label>
            <input 
              type="date" 
              name="startDate"
              value={formData.startDate}
              onChange={handleChange}
              className="w-full bg-slate-900 border border-slate-600 rounded-lg p-3 text-slate-100 focus:ring-2 focus:ring-cyan-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-slate-400 text-xs mb-1">Đến ngày</label>
            <input 
              type="date" 
              name="endDate"
              value={formData.endDate}
              onChange={handleChange}
              min={formData.startDate}
              className="w-full bg-slate-900 border border-slate-600 rounded-lg p-3 text-slate-100 focus:ring-2 focus:ring-cyan-500 outline-none"
            />
          </div>
        </div>

        {/* Ít khi phải đổi: thu lại. ModelSelector vẫn được dựng nên mặc định vẫn tự chọn. */}
        <details data-testid="form-advanced" className="rounded-lg border border-slate-700 bg-slate-900/40">
          <summary className="min-h-11 px-3 flex items-center justify-between gap-2 cursor-pointer text-sm text-slate-300">
            <span>⚙️ Tuỳ chỉnh</span>
            <span className="text-xs text-slate-400">đứng ở <span className="text-cyan-400 font-mono">{formData.observerAlt?.toLocaleString()}m</span> · mô hình AI</span>
          </summary>
          <div className="space-y-3 p-3 pt-1">
        {/* AI Model Selection */}
        {/* Dynamic AI Model Selector (R1-R5) */}
        <div>
          <ModelSelector 
            selectedModel={formData.model} 
            onSelectModel={(modelId) => setFormData(prev => ({ ...prev, model: modelId }))} 
          />
        </div>

        {/* Observer Altitude */}
        <div className="space-y-2">
          <label className="block text-slate-400 text-sm">
            🧭 Độ cao quan sát (Vị trí đứng): <span className="text-cyan-400 font-mono">{formData.observerAlt?.toLocaleString()}m</span>
          </label>
          <input
            type="range"
            name="observerAlt"
            aria-label="Độ cao vị trí đứng săn mây (mét)"
            min={500} 
            max={3200} 
            step={50} 
            value={formData.observerAlt}
            onChange={handleChange}
            className="w-full accent-cyan-500 h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer"
          />
          <div className="flex justify-between text-xs text-slate-500">
            <span>500m (Bản làng)</span>
            <span>1500m (Lán)</span>
            <span>2500m+ (Đỉnh)</span>
          </div>
        </div>
          </div>
        </details>
      </div>

      <div className="mt-3">
        <button 
          onClick={() => onSubmit(formData)}
          disabled={isLoading || !isFormValid}
          className={`w-full py-3 rounded-xl font-bold text-base tracking-wide transition-all shadow-lg flex justify-center items-center
            ${isLoading || !isFormValid
              ? 'bg-slate-700 text-slate-400 cursor-not-allowed' 
              : 'bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white shadow-cyan-900/20'
            }`}
        >
          {isLoading ? (
            <>
              <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Đang nhận diện địa điểm...
            </>
          ) : (
            <>
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
              PHÂN TÍCH LỊCH TRÌNH
            </>
          )}
        </button>
      </div>
    </div>
  );
};
