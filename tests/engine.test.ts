/**
 * Golden tests cho cloudScoreEngine — khóa hành vi vật lý & chấm điểm.
 * Chạy: npm test
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import {
  computeInversion, computeCloudBase, estimateCloudTop, assessWind, computeFSI,
  computeVRII, sunriseColorPotential, seasonAdjust, scoreOneModel, combineModels,
  computeDayForecast, rootedLowLayer, seaLayerRH, verdictOf, capLayerBase, summitCloud, observerInCloud, decoupledCloudWind,
} from '../services/cloudScoreEngine';
import { DayModelData, DayData, qualityForDaysAhead, computeSunTimes, aggregateDayModel, vnTodayStr, addDaysStr } from '../services/weatherService';

/** Kịch bản "đêm bức xạ vàng" ở thung lũng 600m: lặng gió, cận bão hòa, nghịch nhiệt rõ. */
function goldenNight(overrides: Partial<DayModelData> = {}): DayModelData {
  return {
    t_valley_dawn: 12.0, td_valley_dawn: 11.2, t_obs_dawn: 8.0, td_obs_dawn: 6.0,
    cloud_low_dawn: 85, cloud_mid_dawn: 10, cloud_high_dawn: 20,
    precip_dawn: 0, wind850_dawn_max: 5, wind925_dawn_max: 4,
    // thung lũng 600m, T kỳ vọng tại 850hPa (1500m) = 12 − 6.5×0.9 ≈ 6.15 → t850=10 là nghịch nhiệt mạnh (+3.9)
    t925: 11.5, t850: 10.0, t700: 2.0,
    rh925: 95, rh850: 88, rh700: 30,
    cloud_high_night: 5, wind925_night: 3, precip_night: 0, rh2m_valley_night: 97,
    ...overrides,
  };
}

const CTX_A = { valleyElevation: 600, observerAlt: 2000, zone: 'A_CLOUD_TRAP' as const };
const CTX_B = { valleyElevation: 600, observerAlt: 2000, zone: 'B_WIND_TUNNEL' as const };

describe('computeInversion — vật lý tham chiếu thung lũng', () => {
  it('phát hiện nghịch nhiệt thật (t850 ấm hơn suy giảm chuẩn từ thung lũng)', () => {
    const inv = computeInversion(goldenNight(), 600);
    expect(inv.strength).toBe('Strong');
    expect(inv.anomaly).toBeGreaterThan(3);
  });

  it('HỒI QUY LỖI CŨ: khí quyển suy giảm chuẩn KHÔNG được coi là nghịch nhiệt, kể cả với đỉnh cao', () => {
    // Khí quyển hoàn toàn bình thường: T giảm đều 6.5°C/km từ thung lũng 600m
    // (code cũ so "T850 > T_đỉnh" nên với đỉnh 2860m LUÔN ra Strong — lỗi hệ thống)
    const normal = goldenNight({ t_valley_dawn: 15, t925: 13.9, t850: 9.1, t700: -1 });
    const inv = computeInversion(normal, 600);
    expect(['Weak', 'None']).toContain(inv.strength);
  });

  it('khí quyển bất ổn định (giảm nhiệt nhanh hơn chuẩn) → None', () => {
    const unstable = goldenNight({ t_valley_dawn: 18, t925: 15, t850: 8, t700: -3 });
    expect(computeInversion(unstable, 600).strength).toBe('None');
  });
});

describe('computeCloudBase & estimateCloudTop', () => {
  it('LCL tính từ thung lũng: spread 0.8°C → đáy mây thấp ngay trên thung lũng', () => {
    expect(computeCloudBase(goldenNight(), 600)).toBe(600 + Math.round(125 * 0.8));
  });

  it('không mây tầng thấp VÀ thung lũng khô → không có biển mây (top = null), KHÔNG bịa số', () => {
    const dry = goldenNight({ cloud_low_dawn: 5, td_valley_dawn: 4.0, rh925: 55, rh2m_valley_night: 60 });
    expect(estimateCloudTop(dry, 600)).toBeNull();
  });

  it('engine-2.2: mô hình chỉ thấy 5% mây thấp NHƯNG thung lũng bão hòa → vẫn có biển mây', () => {
    // Ô lưới 9-25km của mô hình toàn cầu không phân giải nổi sương dày vài trăm mét trong
    // thung lũng hẹp. Đo thật 23/8/2026 tại Tà Xùa: RH 96-99%, T−Td 0,2-0,5°C mà
    // cloud_cover_low chỉ 0-55% — người dùng thấy biển mây cả ngày.
    expect(estimateCloudTop(goldenNight({ cloud_low_dawn: 5 }), 600)).not.toBeNull();
  });

  it('ẩm bão hòa tới 850hPa → mặt mây quanh 1650m', () => {
    const top = estimateCloudTop(goldenNight(), 600);
    expect(top).toBe(1650); // 1500 (850hPa) + 150
  });

  it('ẩm sâu tới 700hPa mà KHÔNG có nắp nghịch nhiệt → mây trùm rất dày', () => {
    // khí quyển suy giảm chuẩn: không có nắp nào chặn, mây phát triển suốt cột
    const noCap = goldenNight({ rh700: 90, t_valley_dawn: 15, t925: 13.9, t850: 9.1, t700: -1 });
    expect(estimateCloudTop(noCap, 600)).toBeGreaterThanOrEqual(3100);
  });

  it('engine-2.3: ẩm sâu tới 700hPa NHƯNG có nắp nghịch nhiệt → mặt mây bị kẹp tại nắp', () => {
    // Lỗi thật Tà Xùa 24/8/2026: trời mưa nên RH ≥80% liên tục từ thung lũng lên 700hPa,
    // 5/6 mô hình cho đỉnh mây 3.499m → engine bảo người đứng 1.600m "chìm trong mây",
    // trong khi thực tế họ đứng TRÊN biển mây cả buổi sáng. Mây thấp không vươn qua nắp được.
    const top = estimateCloudTop(goldenNight({ rh700: 90 }), 600);
    expect(top).not.toBeNull();
    expect(top!).toBeLessThan(2000);
    const inv = computeInversion(goldenNight({ rh700: 90 }), 600);
    expect(top!).toBeLessThanOrEqual(inv.height! + 1);
  });
});

describe('assessWind — ngưỡng theo vùng địa hình (Module 6)', () => {
  it('Zone A chịu được gió 12km/h (Medium), Zone B thì không (High)', () => {
    expect(assessWind(12, 'A_CLOUD_TRAP').level).toBe('Medium');
    expect(assessWind(12, 'B_WIND_TUNNEL').level).toBe('High');
  });
  it('Zone B chỉ Low khi ≤5km/h', () => {
    expect(assessWind(5, 'B_WIND_TUNNEL').level).toBe('Low');
    expect(assessWind(6, 'B_WIND_TUNNEL').level).toBe('Medium');
  });
  it('gió rất mạnh là Destructive ở mọi vùng (ngưỡng Zone A nới lên >26km/h từ engine-2.2)', () => {
    expect(assessWind(30, 'A_CLOUD_TRAP').level).toBe('Destructive');
    expect(assessWind(25, 'B_WIND_TUNNEL').level).toBe('Destructive');
    // 25km/h ở Zone A chỉ là "mây bị đẩy mạnh" — kiểm chứng thật Tà Xùa 23/8/2026:
    // gió 850hPa 22-23km/h mà biển mây vẫn nằm nguyên cả ngày.
    expect(assessWind(25, 'A_CLOUD_TRAP').level).toBe('High');
  });
});

describe('FSI & VRII — tham chiếu thung lũng', () => {
  it('đêm vàng → FSI thấp (tốt)', () => {
    const m = goldenNight();
    const fsi = computeFSI(m, assessWind(m.wind850_dawn_max, 'A_CLOUD_TRAP'));
    expect(fsi).toBeLessThan(30);
  });
  it('VRII cao khi đêm lặng + ẩm + nghịch nhiệt; thấp khi mây cao che đêm', () => {
    const good = computeVRII(goldenNight(), 3.9);
    const blocked = computeVRII(goldenNight({ cloud_high_night: 80 }), 3.9);
    expect(good.score).toBeGreaterThanOrEqual(80);
    expect(blocked.score).toBeLessThan(good.score);
  });
});

describe('sunriseColorPotential — cho nhiếp ảnh', () => {
  it('mây cao vừa phải (~35%) → tiềm năng cháy mây cao nhất', () => {
    expect(sunriseColorPotential(goldenNight({ cloud_high_dawn: 35, cloud_mid_dawn: 0 }))).toBeGreaterThanOrEqual(90);
  });
  it('trời phủ kín → mất bình minh', () => {
    expect(sunriseColorPotential(goldenNight({ cloud_high_dawn: 90 }))).toBeLessThanOrEqual(10);
  });
});

describe('seasonAdjust (Module 7)', () => {
  it('tháng 10-11 cộng điểm; mùa hè trừ điểm + cảnh báo sạt lở', () => {
    expect(seasonAdjust('2026-10-15').delta).toBeGreaterThan(0);
    const summer = seasonAdjust('2026-07-15');
    expect(summer.delta).toBeLessThan(0);
    expect(summer.warnings.join(' ')).toMatch(/sạt lở/);
  });
});

describe('scoreOneModel — cây trạng thái', () => {
  it('đêm vàng + đứng 2000m trên mặt mây 1650m → STATIC điểm cao', () => {
    const r = scoreOneModel('ecmwf_ifs025', goldenNight(), CTX_A, '2026-11-05');
    expect(r.status).toBe('STATIC');
    expect(r.score).toBeGreaterThanOrEqual(75);
    expect(r.reasons.length).toBeGreaterThan(3);
  });

  it('mưa sáng khi thung lũng KHÔ (không có chữ ký biển mây) → RAIN', () => {
    const dry = goldenNight({ precip_dawn: 4, td_valley_dawn: 4.0, rh925: 55, rh2m_valley_night: 60, cloud_low_dawn: 20 });
    expect(scoreOneModel('ecmwf_ifs025', dry, CTX_A, '2026-11-05').status).toBe('RAIN');
  });

  it('HỒI QUY Tà Xùa 23/8/2026: mưa phùn sáng KHÔNG được xóa kết luận biển mây', () => {
    // Ngày thật: thung lũng bão hòa, nghịch nhiệt mạnh, người đứng cao hơn mặt mây,
    // mưa phùn rạng sáng — thực tế biển mây dày cả ngày, engine cũ trả về "RAIN, hoãn đi".
    const r = scoreOneModel('ecmwf_ifs025', goldenNight({ precip_dawn: 4, precip_night: 12 }), CTX_A, '2026-11-05');
    expect(r.status).not.toBe('RAIN');
    expect(r.reasons.some(x => x.includes('Mưa'))).toBe(true);   // vẫn phải nói rõ là có mưa
  });

  it('engine-2.2: mưa vẫn luôn ra CẢNH BÁO dù trạng thái không còn là RAIN', () => {
    const day: DayData = {
      date: '2026-11-05', quality: 'FORECAST', daysAhead: 1,
      models: { ecmwf_ifs025: goldenNight({ precip_dawn: 4 }) },
      sun_times: computeSunTimes(21.28, 104.43, '2026-11-05'),
    };
    const out = computeDayForecast(day, CTX_A);
    expect(out.forecast.status_code).not.toBe('RAIN');
    expect(out.warnings.some(w => w.includes('mưa') || w.includes('Mưa'))).toBe(true);
  });

  it('Zone B gió 18km/h → gió phá mây (DISSIPATING), Zone A cùng gió thì chưa', () => {
    // gió mạnh ở CẢ hai tầng để phép thử này chỉ nói về ngưỡng theo vùng, không lẫn với
    // quy tắc chọn tầng gió của engine-2.2
    const windy = goldenNight({ wind850_dawn_max: 18, wind925_dawn_max: 18 });
    expect(scoreOneModel('gfs_seamless', windy, CTX_B, '2026-11-05').status).toBe('DISSIPATING');
    expect(scoreOneModel('gfs_seamless', windy, CTX_A, '2026-11-05').status).not.toBe('DISSIPATING');
  });

  it('engine-2.2: gió mạnh TRÊN nắp nghịch nhiệt không phá được biển mây bị nhốt bên dưới', () => {
    // Tà Xùa 23/8/2026: gió 850hPa 22km/h (engine cũ trừ -28, kết luận DISSIPATING) trong khi
    // gió 925hPa trong lớp mây chỉ 4km/h và nắp nghịch nhiệt +5°C nằm ở ~1450m — biển mây
    // thực tế nằm nguyên cả ngày. Nắp nghịch nhiệt tồn tại chính là để chặn xáo trộn thẳng đứng.
    const shear = goldenNight({ wind850_dawn_max: 22, wind925_dawn_max: 4 });
    const r = scoreOneModel('gfs_seamless', shear, CTX_A, '2026-11-05');
    expect(r.status).not.toBe('DISSIPATING');
    expect(r.reasons.some(x => x.includes('925hPa'))).toBe(true);
  });

  it('engine-2.2: KHÔNG có nắp nghịch nhiệt thì vẫn xét gió 850hPa như cũ', () => {
    const noCap = goldenNight({
      wind850_dawn_max: 22, wind925_dawn_max: 4,
      t_valley_dawn: 15, t925: 13.9, t850: 9.1, t700: -1,   // suy giảm chuẩn → không có nắp
    });
    const r = scoreOneModel('gfs_seamless', noCap, CTX_A, '2026-11-05');
    expect(r.reasons.some(x => x.includes('850hPa'))).toBe(true);
  });

  it('khô + không mây thấp → CLEAR điểm thấp', () => {
    const dry = goldenNight({ cloud_low_dawn: 3, td_valley_dawn: 4, rh925: 45, rh850: 35, rh700: 20 });
    const r = scoreOneModel('icon_seamless', dry, CTX_A, '2026-11-05');
    expect(r.status).toBe('CLEAR');
    expect(r.score).toBeLessThan(50);
  });

  it('đứng DƯỚI mặt mây sâu → FOG', () => {
    const r = scoreOneModel('ecmwf_ifs025', goldenNight(), { ...CTX_A, observerAlt: 1000 }, '2026-11-05');
    expect(r.status).toBe('FOG');
  });

  it('đứng NGAY mặt mây → FLUCTUATING/ROLLING (quy tắc ranh giới Module 5)', () => {
    const r = scoreOneModel('ecmwf_ifs025', goldenNight(), { ...CTX_A, observerAlt: 1700 }, '2026-11-05');
    expect(['FLUCTUATING', 'ROLLING']).toContain(r.status);
  });
});

describe('combineModels — đồng thuận THẬT', () => {
  it('median điểm + trạng thái đa số + spread thật', () => {
    const mk = (score: number, status: any) => ({ model: 'ecmwf_ifs025' as const, score, status, cloudTop: 1650, reasons: [] });
    const c = combineModels([mk(80, 'STATIC'), mk(70, 'STATIC'), mk(40, 'DISSIPATING')]);
    expect(c.score).toBe(70);
    expect(c.status).toBe('STATIC');
    expect(c.agreement).toBe(67);
    expect(c.scoreSpread).toBe(40);
  });
});

describe('computeDayForecast — trung thực dữ liệu', () => {
  it('NO_DATA → UNKNOWN, không có con số nào được bịa', () => {
    const day: DayData = {
      date: '2027-01-01', quality: 'NO_DATA', daysAhead: 120, models: {},
      sun_times: computeSunTimes(22.6, 103.6, '2027-01-01'),
    };
    const out = computeDayForecast(day, CTX_A);
    expect(out.forecast.status_code).toBe('UNKNOWN');
    expect(out.forecast.score).toBe(0);
    expect(out.forecast.technical_indices.LCL_base).toBe('N/A');
    expect(out.forecast.technical_indices.cloud_top_m).toBeNull();
  });

  it('ngày đủ dữ liệu → chỉ số đầy đủ + reasons minh bạch + boundary_status', () => {
    const day: DayData = {
      date: '2026-11-05', quality: 'FORECAST', daysAhead: 1,
      models: { ecmwf_ifs025: goldenNight(), gfs_seamless: goldenNight(), icon_seamless: goldenNight() },
      sun_times: computeSunTimes(22.6, 103.6, '2026-11-05'),
    };
    const out = computeDayForecast(day, CTX_A);
    expect(out.forecast.status_code).toBe('STATIC');
    expect(out.agreement).toBe(100);
    expect(out.forecast.technical_indices.delta_h).toBe(350); // 2000 − 1650
    expect(out.forecast.reasons!.length).toBeGreaterThan(3);
    expect(out.forecast.data_quality).toBe('FORECAST');
  });

  it('ngày xa (UNCERTAIN) phải mang ghi chú độ tin cậy', () => {
    const day: DayData = {
      date: '2026-11-05', quality: 'UNCERTAIN', daysAhead: 9,
      models: { ecmwf_ifs025: goldenNight() },
      sun_times: computeSunTimes(22.6, 103.6, '2026-11-05'),
    };
    const out = computeDayForecast(day, CTX_A);
    expect(out.forecast.reliability_note).toMatch(/xa 9 ngày/);
  });
});

describe('qualityForDaysAhead — nhãn tin cậy theo horizon', () => {
  it('≤3 ngày FORECAST, 4-15 UNCERTAIN, ngoài đó NO_DATA', () => {
    expect(qualityForDaysAhead(0)).toBe('FORECAST');
    expect(qualityForDaysAhead(3)).toBe('FORECAST');
    expect(qualityForDaysAhead(4)).toBe('UNCERTAIN');
    expect(qualityForDaysAhead(15)).toBe('UNCERTAIN');
    expect(qualityForDaysAhead(16)).toBe('NO_DATA');
    expect(qualityForDaysAhead(-3)).toBe('NO_DATA');
  });

  it('cửa sổ quá khứ MỞ RỘNG ĐƯỢC — hindcast không bị kẹt trong 2 ngày của app', () => {
    // Lỗi thật (28/8/2026): scripts/hindcast.ts dùng chung cửa sổ 2 ngày của giao diện nên
    // im lặng trả NO_DATA cho mọi ngày cũ hơn 48h — tức 3 báo cáo thực địa đầu tiên không
    // còn soi lại được, dù Open-Meteo vẫn trả đủ dữ liệu 6 mô hình. Một vòng kiểm chứng mất
    // trí nhớ sau hai ngày thì không kiểm chứng được gì.
    expect(qualityForDaysAhead(-5)).toBe('NO_DATA');        // mặc định của app: vẫn 2 ngày
    expect(qualityForDaysAhead(-5, 90)).toBe('FORECAST');   // công cụ soi lại: mở tới 90 ngày
    expect(qualityForDaysAhead(-91, 90)).toBe('NO_DATA');
  });
});

describe('MOUNTAIN_DB mở rộng 8/2026 — nhận diện đúng điểm mới, không đụng điểm cũ', () => {
  it('các điểm hot mới resolve đúng entry (Sa Mu, Bình Liêu, Bà Đen, Cầu Đất, Măng Đen...)', async () => {
    const { findBestMatchingMountain } = await import('../services/geminiService');
    const cases: Array<[string, string]> = [
      ['Sa Mu', 'SA_MU_U_BO'],
      ['đỉnh sa mu u bò', 'SA_MU_U_BO'],
      ['sống lưng khủng long Bình Liêu', 'BINH_LIEU'],
      ['núi Bà Đen', 'BA_DEN'],
      ['đồi chè Cầu Đất', 'CAU_DAT'],
      ['Măng Đen', 'MANG_DEN'],
      ['Lang Biang', 'LANG_BIANG'],
      ['Phia Oắc', 'PHIA_OAC'],
      ['Bạch Mã', 'BACH_MA'],
      ['Tà Năng', 'TA_NANG'],
      ['Linh Quy Pháp Ấn', 'LINH_QUY_PHAP_AN'],
    ];
    for (const [input, key] of cases) {
      const m = findBestMatchingMountain(input);
      expect(m?.key, `input "${input}"`).toBe(key);
    }
  });

  it('đợt 2 — điểm ít người biết user cung cấp resolve đúng, Putaleng giữ nguyên alias tả lèng', async () => {
    const { findBestMatchingMountain } = await import('../services/geminiService');
    const cases: Array<[string, string]> = [
      ['Phình Hồ', 'PHINH_HO'],
      ['đỉnh săn mây Làng Nhì', 'LANG_NHI'],
      ['săn mây Tả Lèng', 'TA_LENG_SAN_MAY'],
      ['săn mây Lai Châu', 'TA_LENG_SAN_MAY'],
      ['điểm săn mây Ngọc Sơn', 'NGOC_SON_LAC_SON'],
      ['Kéo Lồm', 'KEO_LOM'],
      ['săn mây Thung Mài', 'HANG_KIA_PA_CO'],
      ['cốt 1100', 'BA_VI'],
      ['săn mây Đồn Đèn', 'DON_DEN'],
      ['điểm săn mây Bản Nà', 'BAN_NA'],
      ['săn mây Chiềng Công', 'CHIENG_CONG'],
    ];
    for (const [input, key] of cases) {
      expect(findBestMatchingMountain(input)?.key, `input "${input}"`).toBe(key);
    }
    // Putaleng không bị đồi Tả Lèng mới cướp tên gốc
    expect(findBestMatchingMountain('Putaleng')?.key).toBe('PUTALENG');
    expect(findBestMatchingMountain('Tả Lèng')?.key).toBe('PUTALENG');
  });

  it('điểm cũ không bị điểm mới cướp match (Tà Xùa, Sa Pa, U Bò Bắc Yên cũ)', async () => {
    const { findBestMatchingMountain } = await import('../services/geminiService');
    expect(findBestMatchingMountain('Tà Xùa')?.key).toBe('TA_XUA_SON_LA');
    // 'Sapa' vốn match FANSIPAN (cùng khu vực, alias 'sapa' có từ trước) — chỉ cần không rơi ra ngoài vùng Sapa
    expect(['FANSIPAN', 'SAPA_HAM_RONG']).toContain(findBestMatchingMountain('Sapa')?.key);
    // DINH_U_BO đã gộp vào SA_MU_U_BO (23/8/2026) — cùng khối núi KBT Tà Xùa; alias phải theo sang
    expect(findBestMatchingMountain('đỉnh u bò')?.key).toBe('SA_MU_U_BO');
  });

  it('tọa độ mọi entry nằm trong lãnh thổ VN và độ cao hợp lệ', async () => {
    const { MOUNTAIN_DB } = await import('../constants/mountains');
    for (const [key, mt] of Object.entries(MOUNTAIN_DB)) {
      expect(mt.lat, key).toBeGreaterThan(8);
      expect(mt.lat, key).toBeLessThan(23.6);
      expect(mt.lon, key).toBeGreaterThan(102);
      expect(mt.lon, key).toBeLessThan(110);
      expect(mt.elevation, key).toBeGreaterThan(100);
      expect(mt.elevation, key).toBeLessThanOrEqual(3200);
    }
  });
});

describe('buildFallbackChain — thứ tự model dự phòng', () => {
  it('HỒI QUY: model chọn lỗi phải rơi xuống Flash GẦN NHẤT, Lite luôn cuối hàng', async () => {
    const { buildFallbackChain } = await import('../services/modelDiscoveryService');
    const mk = (id: string) => ({ id, name: id, displayName: id, tier: 'flash' as const, tierLabel: '⚡' });
    const models = [
      mk('gemini-flash-lite-latest'), mk('gemini-flash-latest'), mk('gemini-2.5-flash-lite'),
      mk('gemini-2.5-flash'), mk('gemini-3.5-flash'), mk('gemini-3.7-flash-preview'),
    ];
    const chain = buildFallbackChain('gemini-3.7-flash', models);
    expect(chain[0]).toBe('gemini-3.7-flash');            // luôn ưu tiên lựa chọn của người dùng
    expect(chain[1]).toBe('gemini-3.5-flash');            // Flash có số gần nhất kế tiếp
    // alias -latest (không rõ bản) đứng sau mọi Flash có số ổn định (anh Phong 26/10)
    expect(chain.indexOf('gemini-flash-latest')).toBeGreaterThan(chain.indexOf('gemini-2.5-flash'));
    // (danh sách này không có 3.6 Flash / 3.5 Flash-Lite nên tên chuyển hướng vẫn được thử)
    // mọi bản "lite" phải đứng SAU mọi bản flash thường (bug cũ: lite-latest nhảy lên đầu)
    const firstLite = chain.findIndex(id => id.includes('lite'));
    const lastNonLite = chain.reduce((acc, id, i) => (!id.includes('lite') ? i : acc), 0);
    expect(firstLite).toBeGreaterThan(lastNonLite);
    // bản preview đứng sau bản ổn định cùng đẳng cấp
    expect(chain.indexOf('gemini-3.5-flash')).toBeLessThan(chain.indexOf('gemini-3.7-flash-preview'));
  });
});

describe('buildFallbackChain — bậc thang đúng với danh sách model thật của user (18/8/2026)', () => {
  it('3.7 lỗi → 3.6 → flash-latest → preview → mọi bản Lite cuối cùng (bỏ tên cũ Google chuyển hướng)', async () => {
    const { buildFallbackChain } = await import('../services/modelDiscoveryService');
    const mk = (id: string) => ({ id, name: id, displayName: id, tier: 'flash' as const, tierLabel: '⚡' });
    const models = [
      mk('gemini-flash-lite-latest'), mk('gemini-flash-latest'), mk('gemini-3.7-flash'),
      mk('gemini-3.6-flash'), mk('gemini-3.5-flash-lite'), mk('gemini-3.5-flash'),
      mk('gemini-3.1-flash-lite-preview'), mk('gemini-3.1-flash-lite'),
      mk('gemini-3-flash-preview'), mk('gemini-2.5-flash-lite'), mk('gemini-2.5-flash'),
    ];
    const chain = buildFallbackChain('gemini-3.7-flash', models);
    expect(chain.slice(0, 3)).toEqual([
      'gemini-3.7-flash',      // lựa chọn của người dùng
      'gemini-3.6-flash',      // xuống dần từng bậc Flash CÓ SỐ...
      'gemini-flash-latest',   // alias không rõ bản: sau mọi bản có số (26/10), trước preview/Lite
    ]);
    // 03/12: 3.5 Flash = 3.6 Flash, 2.5 Flash = 3.5 Flash-Lite — không thử lặp
    expect(chain).not.toContain('gemini-3.5-flash');
    expect(chain).not.toContain('gemini-2.5-flash');
    const firstLite = chain.findIndex(id => id.includes('lite'));
    expect(chain.slice(0, firstLite)).not.toContain('gemini-3.5-flash-lite');
    expect(firstLite).toBeGreaterThanOrEqual(4); // toàn bộ flash thường + preview đứng trước Lite
  });

  it('HỒI QUY: Gemma không được chen vào bậc thang Flash — mọi Gemini đứng trước mọi Gemma', async () => {
    const { buildFallbackChain } = await import('../services/modelDiscoveryService');
    const mk = (id: string) => ({ id, name: id, displayName: id, tier: 'flash' as const, tierLabel: '⚡' });
    const mkC = (id: string) => ({ id, name: id, displayName: id, tier: 'custom' as const, tierLabel: '🔧' });
    // Bug thật user gặp: gemma-3-27b bắt số "3" → 30 điểm > gemini-2.5-flash (25)
    const models = [
      mk('gemini-3.7-flash'), mk('gemini-3.6-flash'), mk('gemini-3.5-flash'),
      mk('gemini-2.5-flash'), mk('gemini-flash-lite-latest'), mk('gemini-2.5-flash-lite'),
      mkC('gemma-3-27b-it'), mkC('gemma-3n-e4b-it'),
    ];
    const chain = buildFallbackChain('gemini-3.7-flash', models);
    expect(chain.slice(0, 3)).toEqual(['gemini-3.7-flash', 'gemini-3.6-flash', 'gemini-2.5-flash']);
    const firstGemma = chain.findIndex(id => id.includes('gemma'));
    const lastGemini = chain.reduce((acc, id, i) => (id.includes('gemini') ? i : acc), 0);
    expect(firstGemma).toBeGreaterThan(lastGemini); // Gemma sau TẤT CẢ Gemini, kể cả Lite
  });

  it('isTextAnalysisModel loại model tạo ảnh (Nano Banana) và Live/audio khỏi danh sách', async () => {
    const { isTextAnalysisModel } = await import('../services/modelDiscoveryService');
    expect(isTextAnalysisModel('gemini-3.1-flash-image', 'Nano Banana 2')).toBe(false);
    expect(isTextAnalysisModel('gemini-2.5-flash-image-preview', 'Nano Banana')).toBe(false);
    expect(isTextAnalysisModel('gemini-2.5-flash-live', 'Gemini Live')).toBe(false);
    expect(isTextAnalysisModel('gemini-3.7-flash', 'Gemini 3.7 Flash')).toBe(true);
    expect(isTextAnalysisModel('gemini-2.5-flash-lite', 'Gemini 2.5 Flash-Lite')).toBe(true);
  });
});

describe('parseKeyFromHash — chuyển API key giữa thiết bị qua #gkey', () => {
  it('nhận key hợp lệ, từ chối rác/thiếu, hỗ trợ URL-encode', async () => {
    const { parseKeyFromHash } = await import('../services/modelDiscoveryService');
    expect(parseKeyFromHash('#gkey=AIzaSyABCDEFGHIJKLMNOPQRSTUV123')).toBe('AIzaSyABCDEFGHIJKLMNOPQRSTUV123');
    expect(parseKeyFromHash('#foo=1&gkey=AIzaSyABCDEFGHIJKLMNOPQRSTUV123')).toBe('AIzaSyABCDEFGHIJKLMNOPQRSTUV123');
    expect(parseKeyFromHash('#gkey=AIzaSy%41BCDEFGHIJKLMNOPQRSTUV123')).toBe('AIzaSyABCDEFGHIJKLMNOPQRSTUV123');
    expect(parseKeyFromHash('#gkey=short')).toBeNull();          // quá ngắn
    expect(parseKeyFromHash('#gkey=co%20khoang%20trang%20abcdef')).toBeNull(); // ký tự lạ
    expect(parseKeyFromHash('#other=x')).toBeNull();
    expect(parseKeyFromHash('')).toBeNull();
  });
});

describe('seasonAdjust theo vùng khí hậu (Đợt 4)', () => {
  it('không có vĩ độ → giữ nguyên nhịp Tây Bắc (hành vi cũ)', () => {
    expect(seasonAdjust('2026-10-15').delta).toBe(8);
    expect(seasonAdjust('2026-07-15').delta).toBe(-12);
  });
  it('miền Trung (Bạch Mã 16.17°): mùa mưa bão 9-12 trừ nặng + cảnh báo; đầu năm cộng', () => {
    const storm = seasonAdjust('2026-10-15', 16.175);
    expect(storm.delta).toBeLessThan(0);
    expect(storm.warnings.join(' ')).toMatch(/bão/);
    expect(seasonAdjust('2026-01-15', 16.175).delta).toBeGreaterThan(0);
  });
  it('Nam/Tây Nguyên (Bà Đen 11.38°, Măng Đen 14.58°): mùa khô 11-4 cộng, mùa mưa 5-10 trừ', () => {
    expect(seasonAdjust('2026-12-15', 11.38).delta).toBeGreaterThan(0);
    expect(seasonAdjust('2026-12-15', 14.577).delta).toBeGreaterThan(0);
    expect(seasonAdjust('2026-07-15', 11.38).delta).toBeLessThan(0);
  });
  it('cùng ngày tháng 12: Bắc = 0 (rét), Nam = +6 (mùa khô) — nhịp mùa 3 miền khác nhau', () => {
    expect(seasonAdjust('2026-12-15', 21.27).delta).toBe(0);
    expect(seasonAdjust('2026-12-15', 11.38).delta).toBe(6);
  });
});

describe('fetchEnsembleDays — xác suất từ tổ hợp ECMWF (fetch mock)', () => {
  it('probCloudSea/p10/p90/probRain đúng theo phân bố member; giữ nguyên khi <10 member thì bỏ', async () => {
    const { fetchEnsembleDays } = await import('../services/weatherService');
    const time: string[] = [];
    for (let h = 0; h < 24; h++) time.push(`2026-11-05T${String(h).padStart(2, '0')}:00`);
    const hourly: any = { time };
    // 20 kịch bản: 10 kịch bản mây thấp 80%, 10 kịch bản 10%; 5 kịch bản có mưa
    for (let m = 1; m <= 20; m++) {
      const v = m <= 10 ? 80 : 10;
      hourly[`cloud_cover_low_member${String(m).padStart(2, '0')}`] = time.map(() => v);
      hourly[`precipitation_member${String(m).padStart(2, '0')}`] = time.map(() => (m <= 5 ? 0.2 : 0));
    }
    const origFetch = globalThis.fetch;
    globalThis.fetch = (async () => ({ ok: true, headers: new Headers(), json: async () => ({ hourly }) })) as any;
    try {
      const out = await fetchEnsembleDays(21.3, 104.3, 600, '2026-11-05', '2026-11-05');
      const d = out['2026-11-05'];
      expect(d.members).toBe(20);
      expect(d.probCloudSea).toBe(50);
      expect(d.p10).toBe(10);
      expect(d.p90).toBe(80);
      expect(d.probRain).toBe(25); // 5/20 kịch bản có mưa >0.3mm trong 4-9h
    } finally { globalThis.fetch = origFetch; }
  });
});

describe('verifyRun — đối chiếu dự báo đã lưu với ERA5 (fetch mock)', () => {
  it('STATIC + thực tế mây 80% = trúng; CLEAR + thực tế 70% = trượt; ngày null = chờ', async () => {
    const { verifyRun } = await import('../services/verificationService');
    const d1 = addDaysStr(vnTodayStr(), -10);
    const d2 = addDaysStr(vnTodayStr(), -9);
    const d3 = addDaysStr(vnTodayStr(), -8);
    const mkFc = (date: string, status: string, score: number) => ({
      date, score, status_code: status, status_text: '', data_quality: 'FORECAST',
      technical_indices: {}, weather_analysis: {}, expert_advice: '', weather_summary: {},
    });
    const analysis: any = {
      locationName: 'Test',
      weather_data_source: { lat: 21.3, lon: 104.3 },
      dailyForecasts: [mkFc(d1, 'STATIC', 80), mkFc(d2, 'CLEAR', 20), mkFc(d3, 'STATIC', 70)],
    };
    const time: string[] = [];
    const cloud: (number | null)[] = [];
    for (const [d, v] of [[d1, 80], [d2, 70], [d3, null]] as [string, number | null][]) {
      for (let h = 0; h < 24; h++) { time.push(`${d}T${String(h).padStart(2, '0')}:00`); cloud.push(v); }
    }
    const origFetch = globalThis.fetch;
    globalThis.fetch = (async () => ({ ok: true, json: async () => ({ hourly: { time, cloud_cover_low: cloud } }) })) as any;
    try {
      const r = await verifyRun(analysis);
      expect(r.days).toHaveLength(3);
      expect(r.days[0].hit).toBe(true);   // đoán có, thực tế 80% ≥40 → trúng
      expect(r.days[1].hit).toBe(false);  // đoán không, thực tế 70% → trượt
      expect(r.days[2].hit).toBeNull();   // ERA5 chưa có → không phán
      expect(r.hits).toBe(1); expect(r.misses).toBe(1); expect(r.pending).toBe(1);
    } finally { globalThis.fetch = origFetch; }
  });

  it('chưa có ngày nào đủ xa → báo lỗi trung thực, không tự phán', async () => {
    const { verifyRun } = await import('../services/verificationService');
    const analysis: any = {
      locationName: 'Test',
      weather_data_source: { lat: 21.3, lon: 104.3 },
      dailyForecasts: [{ date: vnTodayStr(), score: 50, status_code: 'STATIC' }],
    };
    await expect(verifyRun(analysis)).rejects.toThrow(/đủ xa/);
  });
});

describe('buildHourlyProfile — dữ liệu biểu đồ mây time × altitude', () => {
  const mkTime = () => {
    const time: string[] = [];
    for (const d of ['2026-11-04', '2026-11-05']) {
      for (let h = 0; h < 24; h++) time.push(`${d}T${String(h).padStart(2, '0')}:00`);
    }
    return time;
  };

  it('chọn model nhiều tầng nhất, cửa sổ 12h hôm trước → 12h ngày dự báo, null giữ nguyên', async () => {
    const { buildHourlyProfile } = await import('../services/weatherService');
    const time = mkTime();
    const constant = (v: number) => time.map(() => v);
    const series: Record<string, number[]> = {
      // icon có 4 tầng cc, gfs chỉ 3 → phải chọn icon
      'cloud_cover_925hPa_icon_seamless': constant(80),
      'cloud_cover_900hPa_icon_seamless': constant(60),
      'cloud_cover_850hPa_icon_seamless': constant(40),
      'cloud_cover_700hPa_icon_seamless': constant(0),
      'geopotential_height_850hPa_icon_seamless': constant(1470),
      'cloud_cover_925hPa_gfs_seamless': constant(70),
      'cloud_cover_850hPa_gfs_seamless': constant(30),
      'cloud_cover_700hPa_gfs_seamless': constant(0),
    };
    const block = {
      time,
      get: (v: string, model: string) => series[`${v}_${model}`] || null,
    };
    const p = buildHourlyProfile(block as any, '2026-11-05', '2026-11-04')!;
    expect(p.model).toBe('icon_seamless');
    expect(p.levels.map(l => l.p)).toEqual([925, 900, 850, 700]);
    expect(p.times).toHaveLength(25); // 12→23 (12 giờ) + 0→12 (13 giờ)
    expect(p.times[0]).toBe('2026-11-04T12:00');
    expect(p.times[24]).toBe('2026-11-05T12:00');
    const l850 = p.levels.find(l => l.p === 850)!;
    expect(l850.h).toBe(1470);
    expect(l850.hReal).toBe(true);
    expect(p.levels.find(l => l.p === 925)!.hReal).toBe(false); // không có gph → xấp xỉ, dán nhãn thật
  });

  it('không model nào đủ 3 tầng → undefined (không vẽ biểu đồ bịa)', async () => {
    const { buildHourlyProfile } = await import('../services/weatherService');
    const time = mkTime();
    const series: Record<string, number[]> = {
      'cloud_cover_925hPa_gfs_seamless': time.map(() => 50),
    };
    const block = { time, get: (v: string, m: string) => series[`${v}_${m}`] || null };
    expect(buildHourlyProfile(block as any, '2026-11-05', '2026-11-04')).toBeUndefined();
  });
});

describe('astroService — trăng cho nhiếp ảnh (tính cục bộ, deterministic)', () => {
  it('cùng đầu vào → cùng kết quả; illumination 0-100; logic Milky Way nhất quán', async () => {
    const { moonInfoForDawn } = await import('../services/astroService');
    const a = moonInfoForDawn('2026-11-05', 21.35, 104.41);
    const b = moonInfoForDawn('2026-11-05', 21.35, 104.41);
    expect(a).toEqual(b);
    expect(a.illumination).toBeGreaterThanOrEqual(0);
    expect(a.illumination).toBeLessThanOrEqual(100);
    expect(a.phaseLabel.length).toBeGreaterThan(0);
    if (!a.moonUpAtDawn) expect(a.milkyWayWindow).toBe(true);
  });

  it('trăng tròn vs trăng non cho illumination khác nhau rõ rệt (chu kỳ ~29.5 ngày)', async () => {
    const { moonInfoForDawn } = await import('../services/astroService');
    // quét 30 ngày liên tiếp phải có cả ngày rất sáng (>90) và ngày rất tối (<10)
    const ills: number[] = [];
    for (let i = 0; i < 30; i++) {
      const d = new Date(Date.UTC(2026, 10, 1 + i)).toISOString().slice(0, 10);
      ills.push(moonInfoForDawn(d, 21.35, 104.41).illumination);
    }
    expect(Math.max(...ills)).toBeGreaterThan(90);
    expect(Math.min(...ills)).toBeLessThan(10);
  });
});

describe('astroService — đối chiếu USNO (phiếu g95c6)', () => {
  // Số chuẩn từ USNO API rstt/oneday (tz=7, độ cao 0), lấy 19/11/2026. Bản suncalc cũ cho trăng lặn 13:54 ở ca đầu (lệch 36 phút).
  const m = (s: string | null) => (s === null ? NaN : +s.slice(0, 2) * 60 + +s.slice(3, 5));
  it.each([
    ['2026-12-05', 21.2764, 104.4239, '02:58', '14:30'],
    ['2027-06-05', 12.0473, 108.4406, '05:25', '18:49'],
    ['2027-09-05', 22.355, 103.774, '10:12', '21:21'],
  ])('%s (%f, %f): trăng mọc %s, lặn %s, lệch <= 1 phút', async (d, lat, lon, rise, set) => {
    const { moonInfoForDawn } = await import('../services/astroService');
    const r = moonInfoForDawn(d, lat, lon);
    expect(Math.abs(m(r.moonrise) - m(rise))).toBeLessThanOrEqual(1);
    expect(Math.abs(m(r.moonset) - m(set))).toBeLessThanOrEqual(1);
  });
  it('bình minh thiên văn nằm trong đúng ngày VN (không lấy ngày hôm trước)', async () => {
    const { moonInfoForDawn } = await import('../services/astroService');
    expect(moonInfoForDawn('2026-12-05', 21.2764, 104.4239).astroDawn).toBe('05:06');
  });
});

describe('vnTodayStr / addDaysStr — ngày theo giờ Việt Nam', () => {
  it('vnTodayStr trả đúng ngày hiện tại ở Asia/Ho_Chi_Minh (không phải UTC)', () => {
    expect(vnTodayStr()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    const expected = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());
    expect(vnTodayStr()).toBe(expected);
    // Hồi quy bug: sau 17h UTC (= 0h VN hôm sau), toISOString() lùi 1 ngày so với giờ VN
    const utcDate = new Date().toISOString().slice(0, 10);
    const diffDays = (new Date(vnTodayStr() + 'T00:00:00Z').getTime() - new Date(utcDate + 'T00:00:00Z').getTime()) / 86400000;
    expect([0, 1]).toContain(diffDays); // VN luôn bằng hoặc NHANH hơn UTC 1 ngày, không bao giờ chậm hơn
  });

  it('addDaysStr cộng ngày an toàn qua ranh giới tháng/năm', () => {
    expect(addDaysStr('2026-08-18', 3)).toBe('2026-08-21');
    expect(addDaysStr('2026-08-30', 3)).toBe('2026-09-02');
    expect(addDaysStr('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDaysStr('2026-03-01', -1)).toBe('2026-02-28');
  });
});

describe('engine-2.0 — profile tầng thật (geopotential + cloud cover từng tầng)', () => {
  // Thung lũng 600m, đêm bức xạ: mây phủ liên tục 975→850hPa, khô từ 800hPa trở lên,
  // độ cao là geopotential THẬT (khác hằng số xấp xỉ vài chục mét)
  const realLevels = () => [
    { p: 975, h: 320, hReal: true, t: 11.0, rh: 96, cc: 90 },
    { p: 950, h: 540, hReal: true, t: 11.4, rh: 95, cc: 85 },
    { p: 925, h: 745, hReal: true, t: 11.5, rh: 95, cc: 80 },
    { p: 900, h: 985, hReal: true, t: 11.8, rh: 92, cc: 70 },
    { p: 850, h: 1462, hReal: true, t: 10.0, rh: 88, cc: 55 },
    { p: 800, h: 1940, hReal: true, t: 4.5, rh: 40, cc: 5 },
    { p: 700, h: 3105, hReal: true, t: 2.0, rh: 30, cc: 0 },
  ];

  it('nghịch nhiệt quét TOÀN profile, trả độ cao tầng cực đại theo geopotential thật', () => {
    const inv = computeInversion(goldenNight({ levels: realLevels() }), 600);
    // anomaly cực đại tại 850hPa (1462m): 10.0 − (12 − 6.5×0.862) = +3.6 → Strong
    expect(inv.strength).toBe('Strong');
    expect(inv.height).toBe(1462);
    expect(inv.anomaly).toBeGreaterThan(3);
  });

  it('fallback không có profile: độ cao nghịch nhiệt lấy xấp xỉ 850hPa=1500m', () => {
    const inv = computeInversion(goldenNight(), 600);
    expect(inv.strength).toBe('Strong');
    expect(inv.height).toBe(1500);
  });

  it('mặt mây = đỉnh LỚP MÂY LIÊN TỤC (cc≥45 hoặc RH≥80) + 150m, theo độ cao thật', () => {
    const top = estimateCloudTop(goldenNight({ levels: realLevels() }), 600);
    expect(top).toBe(1462 + 150); // lớp mây liền mạch 320→1462m, 800hPa khô chặn trên
  });

  it('KHÔNG nhảy cóc lên lớp mây trung tách rời: 850 khô + 700 có mây → top vẫn ở ~900hPa', () => {
    const lv = realLevels().map(l =>
      l.p === 850 ? { ...l, rh: 40, cc: 5 } : l.p === 700 ? { ...l, rh: 90, cc: 80 } : l
    );
    const top = estimateCloudTop(goldenNight({ levels: lv }), 600);
    expect(top).toBe(985 + 150); // dừng ở 900hPa (985m), không phải 3105m
    expect(top!).toBeLessThan(2000);
  });

  // engine-2.4: lớp biên đêm CHỈ còn trừ điểm, không còn cộng.
  // Lý do đo được (25/8/2026, toàn thư viện 50 điểm): 46/50 ca của GFS có BLH ≤ 200m
  // (trung vị 15m) còn ICON/UKMO không có biến này ở ca nào → phần thưởng +8 không phân
  // biệt ngày tốt/xấu, nó chỉ nâng GFS lên 8 điểm trong hầu hết mọi so sánh. Mà chính
  // bảng so sánh giữa các mô hình là thứ app dùng để tự hiệu chuẩn, nên thiên vị này ăn
  // thẳng vào vòng học của app.
  it('lớp biên đêm KHÔNG còn cộng điểm (thiên vị GFS), chỉ còn trừ khi lớp biên dày', () => {
    const base = scoreOneModel('gfs_seamless', goldenNight(), CTX_A, '2026-11-05');
    const thin = scoreOneModel('gfs_seamless', goldenNight({ blh_night_min: 150 }), CTX_A, '2026-11-05');
    expect(thin.score).toBe(base.score);
    expect(thin.reasons.join(' ')).not.toMatch(/Lớp biên đêm/);

    const thick = scoreOneModel('gfs_seamless', goldenNight({ blh_night_min: 1500, cloud_low_dawn: 40 }), CTX_A, '2026-11-05');
    const thickBase = scoreOneModel('gfs_seamless', goldenNight({ cloud_low_dawn: 40 }), CTX_A, '2026-11-05');
    expect(thick.score).toBeLessThan(thickBase.score);
    expect(thick.reasons.join(' ')).toMatch(/Lớp biên đêm dày/);
  });

  it('mô hình CÓ blh và mô hình KHÔNG có blh phải chấm bằng nhau khi mọi biến khác giống hệt', () => {
    const withBlh = scoreOneModel('gfs_seamless', goldenNight({ blh_night_min: 15 }), CTX_A, '2026-11-05');
    const without = scoreOneModel('icon_seamless', goldenNight({ blh_night_min: NaN }), CTX_A, '2026-11-05');
    expect(withBlh.score).toBe(without.score);
  });

  it('vị trí đứng trên mực đóng băng thật → cảnh báo băng giá', () => {
    const day: DayData = {
      date: '2026-12-20', quality: 'FORECAST', daysAhead: 1,
      models: { gfs_seamless: goldenNight({ freezing_level: 1800 }) },
      sun_times: computeSunTimes(22.6, 103.6, '2026-12-20'),
    };
    const out = computeDayForecast(day, { ...CTX_A, observerAlt: 2800 });
    expect(out.warnings.join(' ')).toMatch(/đóng băng/);
    expect(out.forecast.technical_indices.inversion_height_m).not.toBeUndefined();
  });
});

describe('engine-2.1 — sửa lỗi audit vòng 2', () => {
  it('HỒI QUY: thung lũng CAO (Fansipan/Trạm Tôn 1900m) vẫn phát hiện được nghịch nhiệt', () => {
    // Trước đây trần quét cứng 2600m + sàn valley+80 = khe hở 1980-2600m không có mực nào
    // → luôn None → trừ 5 điểm oan vĩnh viễn cho mọi điểm quanh Fansipan.
    const highValley = goldenNight({
      t_valley_dawn: 8, t925: NaN, t850: NaN, t700: 5,
      levels: [
        { p: 800, h: 1950, hReal: true, t: 7.5, rh: 90, cc: 70 },   // dưới đáy+80 → bỏ
        { p: 700, h: 3100, hReal: true, t: 5.0, rh: 40, cc: 0 },    // trong trần mới (1900+1300=3200)
      ],
    });
    const inv = computeInversion(highValley, 1900);
    // T kỳ vọng ở 3100m = 8 − 6.5×1.2 = 0.2 → t700=5 ấm hơn 4.8°C = nghịch nhiệt mạnh
    expect(inv.strength).toBe('Strong');
    expect(inv.height).toBe(3100);
  });

  it('fallback thung lũng cao không có profile: vẫn xét 700hPa thay vì bó tay', () => {
    const inv = computeInversion(goldenNight({ t_valley_dawn: 8, t700: 5 }), 1900);
    expect(inv.strength).not.toBe('None');
    expect(inv.height).toBe(3100);
  });

  it('ẩm "lớp biển mây" dùng mực TRÊN đáy thung lũng (1800m → rh700, không phải rh850 dưới lòng đất)', () => {
    const wetHigh = goldenNight({ rh850: 20, rh700: 95, cloud_low_dawn: 80 });
    const r = scoreOneModel('gfs_seamless', wetHigh, { ...CTX_A, valleyElevation: 1800, observerAlt: 2800 }, '2026-11-05');
    expect(r.reasons.join(' ')).toMatch(/Ẩm lớp biển mây rất cao \(RH 95%\)/);
  });

  it('lifted_index rất âm → trừ điểm bất ổn định + cảnh báo dông', () => {
    const stormy = goldenNight({ lifted_index: -6 });
    const r = scoreOneModel('gfs_seamless', stormy, CTX_A, '2026-11-05');
    expect(r.reasons.join(' ')).toMatch(/Lifted Index -6/);
    const day: DayData = {
      date: '2026-11-05', quality: 'FORECAST', daysAhead: 1,
      models: { gfs_seamless: goldenNight({ lifted_index: -3 }) },
      sun_times: computeSunTimes(22.6, 103.6, '2026-11-05'),
    };
    expect(computeDayForecast(day, CTX_A).warnings.join(' ')).toMatch(/dông/);
  });

  it('HÒA PHIẾU: trạng thái AN TOÀN thắng (3 RAIN vs 3 STATIC → RAIN), không theo thứ tự model', () => {
    const mk = (score: number, status: any) => ({ model: 'ecmwf_ifs025' as const, score, status, cloudTop: 1650, reasons: [] });
    const c = combineModels([
      mk(80, 'STATIC'), mk(78, 'STATIC'), mk(76, 'STATIC'),
      mk(10, 'RAIN'), mk(8, 'RAIN'), mk(6, 'RAIN'),
    ]);
    expect(c.status).toBe('RAIN');
    expect(c.agreement).toBe(50);
  });

  it('OBSERVER_VARS chỉ gồm các biến engine thật sự đọc từ điểm quan sát', async () => {
    const { OBSERVER_VARS, HOURLY_VARS } = await import('../services/weatherService');
    expect(OBSERVER_VARS.length).toBeLessThan(HOURLY_VARS.length / 4); // tiết kiệm rõ rệt
    for (const v of OBSERVER_VARS) expect(HOURLY_VARS).toContain(v);
    expect(HOURLY_VARS).not.toContain('wind_direction_850hPa'); // không ai đọc
    expect(HOURLY_VARS).toContain('lifted_index'); // giữ vì engine-2.1 DÙNG
    // CHÍNH TEST NÀY từng khoá con bug: nó khẳng định relative_humidity_2m đã bị cắt khỏi
    // HOURLY_VARS là ĐÚNG, trong khi valleySaturation vẫn đọc nó qua rh2m_valley_night →
    // biến luôn NaN, nhánh "ẩm sát đất ban đêm ≥ 92%" chết lặng suốt nhiều ngày mà cả 80
    // test vẫn xanh (fixture gán thẳng số, không đi qua tầng fetch). Bài học: điều kiện
    // đúng không phải "biến này có/không có trong danh sách" mà là ĐỐI CHIẾU HAI CHIỀU
    // giữa cái fetch về và cái engine thật sự đọc — xem scripts/audit-vars.ts.
    expect(HOURLY_VARS).toContain('relative_humidity_2m');
  });

  it('mọi biến engine ĐỌC đều phải được FETCH (đối chiếu hai chiều — lỗi câm 25/8/2026)', async () => {
    const { HOURLY_VARS, OBSERVER_VARS, PRESSURE_LEVELS } = await import('../services/weatherService');
    const fs = await import('fs');
    const src = fs.readFileSync('services/weatherService.ts', 'utf-8');
    const read = new Set<string>();
    for (const mm of src.matchAll(/pick\((?:valley|observer), '([^']+)'/g)) read.add(mm[1]);
    for (const mm of src.matchAll(/pick\((?:valley|observer), `([a-z_]+)_\$\{p\}hPa`/g)) {
      for (const { p } of PRESSURE_LEVELS) read.add(`${mm[1]}_${p}hPa`);
    }
    const fetched = new Set<string>([...HOURLY_VARS, ...OBSERVER_VARS].map(String));
    const missing = [...read].filter(v => !fetched.has(v)).sort();
    expect(missing, 'biến engine đọc mà không hề fetch → luôn NaN').toEqual([]);
  });

  it('cache đáy thung lũng có vân tay tọa độ — sửa tọa độ điểm là tự đo lại', async () => {
    const { setCachedValley, getCachedValley } = await import('../services/weatherService');
    const store: Record<string, string> = {};
    (globalThis as any).localStorage = {
      getItem: (k: string) => store[k] ?? null,
      setItem: (k: string, v: string) => { store[k] = v; },
    };
    setCachedValley('TEST_SPOT', 21.5, 104.5, 700, 'DEM9');
    expect(getCachedValley('TEST_SPOT', 21.5, 104.5)).toBe(700);
    expect(getCachedValley('TEST_SPOT', 21.6, 104.5)).toBeNull(); // tọa độ đã đổi → không dùng số cũ
    setCachedValley('TEST_SPOT', 21.5, 104.5, 999, 'DEM5');       // DEM5 không đè DEM9
    expect(getCachedValley('TEST_SPOT', 21.5, 104.5)).toBe(700);
    delete (globalThis as any).localStorage;
  });

  it('engine-2.8: "đáng đi" KHÔNG còn suy từ điểm — là kết luận SEA + đồng thuận + đứng trên mặt mây', async () => {
    const { isWorthGoing, WORTH_GOING_AGREEMENT, WORTH_GOING_DELTA_H } = await import('../services/cloudScoreEngine');
    expect(WORTH_GOING_AGREEMENT).toBe(50);
    expect(WORTH_GOING_DELTA_H).toBe(100);
    // Sáu ngày kiểm chứng thật đều có điểm 24-35 nhưng kết luận đúng — luật cũ (≥60) khuyên đi 0/6.
    expect(isWorthGoing({ status: 'STATIC', agreement: 67, deltaH: 649 })).toBe(true);        // Tà Xùa 23/8
    expect(isWorthGoing({ status: 'STATIC', agreement: 100, deltaH: 665 })).toBe(true);       // Tà Xùa 24/8 (tính lại 09/9)
    // …nhưng KHÔNG nới sang các ca không đủ điều kiện:
    // engine-2.8.2: sát mặt mây thì KHÔNG khuyên. ΔH của chính engine lệch trung vị 207m giữa
    // lúc dự báo và lúc tính lại, nên "trên mặt mây 5m" không phải là biết mình đứng trên mây.
    expect(isWorthGoing({ status: 'STATIC', agreement: 100, deltaH: 5 })).toBe(false);        // Fansipan 07/9
    expect(isWorthGoing({ status: 'STATIC', agreement: 100, deltaH: 100 })).toBe(false);      // đúng ngưỡng: chưa đủ
    expect(isWorthGoing({ status: 'STATIC', agreement: 100, deltaH: 101 })).toBe(true);
    expect(isWorthGoing({ status: 'FLUCTUATING', agreement: 67, deltaH: -120 })).toBe(false); // ranh giới, ở DƯỚI
    expect(isWorthGoing({ status: 'STATIC', agreement: 33, deltaH: 500 })).toBe(false);       // 1/3 mô hình
    expect(isWorthGoing({ status: 'FOG', agreement: 100, deltaH: -300 })).toBe(false);        // chìm trong mây
    expect(isWorthGoing({ status: 'RAIN', agreement: 100, deltaH: 500 })).toBe(false);        // bị chặn
    expect(isWorthGoing({ status: 'STATIC', agreement: 100, deltaH: null })).toBe(false);     // không ước được mặt mây
  });

  it('computeDayForecast gắn worth_going vào forecast, và điểm thấp KHÔNG cản', () => {
    const day: DayData = {
      date: '2026-11-05', quality: 'FORECAST', daysAhead: 1,
      models: { gfs_seamless: goldenNight(), icon_seamless: goldenNight(), ukmo_seamless: goldenNight() },
      sun_times: computeSunTimes(21.3, 104.4, '2026-11-05'),
    } as any;
    const out = computeDayForecast(day, CTX_A);
    expect(verdictOf(out.forecast.status_code)).toBe('SEA');
    expect(out.forecast.worth_going).toBe(true);
    // cùng ngày đó nhưng người đứng THẤP hơn mặt mây → không đáng đi dù điểm y hệt
    const low = computeDayForecast(day, { ...CTX_A, observerAlt: 900 });
    expect(low.forecast.worth_going).toBe(false);
  });
});

describe('sunriseColorPotential + AOD (Đợt C)', () => {
  it('khí quyển đục (AOD cao) hạ điểm cháy mây; rất trong thì cộng', () => {
    const m = goldenNight({ cloud_high_dawn: 35, cloud_mid_dawn: 0 });
    const base = sunriseColorPotential(m);
    const hazy = sunriseColorPotential(m, { aod: 0.9, pm25: 60 });
    const clean = sunriseColorPotential(m, { aod: 0.15, pm25: 5 });
    expect(hazy).toBeLessThan(base - 20);
    expect(clean).toBeGreaterThanOrEqual(base);
    expect(hazy).toBeGreaterThanOrEqual(0);
    expect(clean).toBeLessThanOrEqual(100);
  });
  it('thiếu dữ liệu không khí → giữ nguyên điểm cũ (không bịa hiệu chỉnh)', () => {
    const m = goldenNight({ cloud_high_dawn: 35, cloud_mid_dawn: 0 });
    expect(sunriseColorPotential(m, { aod: NaN, pm25: NaN })).toBe(sunriseColorPotential(m));
  });
});

describe('historyService — dedup + schema version', () => {
  it('tra lại cùng điểm + cùng khoảng ngày thì THAY bản cũ, không chiếm thêm slot', async () => {
    const store: Record<string, string> = {};
    (globalThis as any).localStorage = {
      getItem: (k: string) => store[k] ?? null,
      setItem: (k: string, v: string) => { store[k] = v; },
    };
    const { saveRun, listRuns } = await import('../services/historyService');
    const mk = (loc: string) => ({
      locationName: loc, overallStrategy: '', bestDays: [], gearChecklist: [],
      terrain_analysis: { summary: '', cloud_trap_potential: 'High', elevation_profile: [] },
      dailyForecasts: [{ date: '2026-11-05' }, { date: '2026-11-07' }],
    }) as any;
    saveRun(mk('Tà Xùa')); saveRun(mk('Tà Xùa')); saveRun(mk('Y Tý'));
    const runs = listRuns();
    expect(runs).toHaveLength(2);
    expect(runs[0].locationName).toBe('Y Tý');
    // bản lưu schema cũ bị bỏ qua thay vì làm crash UI mới
    store['cloudhunter_history_v1'] = JSON.stringify([{ id: 'old', savedAt: '', locationName: 'Cũ', dateRange: '', analysis: {} }]);
    expect(listRuns()).toHaveLength(0);
    delete (globalThis as any).localStorage;
  });
});

describe('Lịch sử bảng xếp hạng + lịch sử phân tích khi hết chỗ (phiếu g1a01)', () => {
  const rank = (key: string) => ({ key, name: key, lat: 0, lon: 0, elevation: 1800, valleyElev: 700, zone: 'A',
    score: 50, status: 'STATIC', agreement: 100, cloudTop: 1200, deltaH: 600, worthGoing: true,
    perModel: [{ model: 'gfs', score: 50, status: 'STATIC', cloudTop: 1200 }] }) as any;

  it('mergeRankArchive: một bản mỗi ngày (bản mới thay bản cũ), mới nhất lên đầu, cắt theo max', async () => {
    const { mergeRankArchive } = await import('../services/rankingService');
    const e = (d: string, t: string) => ({ targetDate: d, savedAt: t, engine: 'x', results: [] });
    let a = mergeRankArchive([], e('2026-11-14', 'a'), 3);
    a = mergeRankArchive(a, e('2026-11-15', 'b'), 3);
    a = mergeRankArchive(a, e('2026-11-14', 'c'), 3);
    expect(a.map(x => x.targetDate + x.savedAt)).toEqual(['2026-11-14c', '2026-11-15b']);
    for (const d of ['2026-11-16', '2026-11-17']) a = mergeRankArchive(a, e(d, 'z'), 3);
    expect(a.map(x => x.targetDate)).toEqual(['2026-11-17', '2026-11-16', '2026-11-14']);
  });

  it('archiveRanking: lưu được, bỏ perModel; hết quota thì bỏ bản cũ nhất thay vì mất hết', async () => {
    const store: Record<string, string> = {};
    let limit = Infinity;
    (globalThis as any).localStorage = {
      getItem: (k: string) => store[k] ?? null,
      setItem: (k: string, v: string) => { if (v.length > limit) throw new Error('QuotaExceeded'); store[k] = v; },
    };
    const { archiveRanking, listRankArchive } = await import('../services/rankingService');
    archiveRanking('2026-11-13', [rank('A')]);
    archiveRanking('2026-11-14', [rank('B')]);
    const l = listRankArchive();
    expect(l.map(x => x.targetDate)).toEqual(['2026-11-14', '2026-11-13']);
    expect((l[0].results[0] as any).perModel).toBeUndefined();
    // Đối chứng âm: chỉ đủ chỗ cho 1 bản -> giữ bản MỚI, bỏ bản cũ
    limit = JSON.stringify(l.slice(0, 1)).length + 200;
    archiveRanking('2026-11-15', [rank('C')]);
    expect(listRankArchive().map(x => x.targetDate)).toEqual(['2026-11-15']);
    delete (globalThis as any).localStorage;
  });

  it('historyService: hết quota thì bỏ bản cũ nhất, bản mới vẫn lưu được', async () => {
    const store: Record<string, string> = {};
    let limit = Infinity;
    (globalThis as any).localStorage = {
      getItem: (k: string) => store[k] ?? null,
      setItem: (k: string, v: string) => { if (v.length > limit) throw new Error('QuotaExceeded'); store[k] = v; },
    };
    const { saveRun, listRuns } = await import('../services/historyService');
    const mk = (loc: string) => ({ locationName: loc, dailyForecasts: [{ date: '2026-11-14' }] }) as any;
    saveRun(mk('A')); saveRun(mk('B'));
    expect(listRuns().map(r => r.locationName)).toEqual(['B', 'A']);
    limit = store['cloudhunter_history_v1'].length - 10;   // không đủ cho 3 bản, đủ cho 1-2 bản
    saveRun(mk('C'));
    const names = listRuns().map(r => r.locationName);
    expect(names[0]).toBe('C');
    expect(names.length).toBeLessThan(3);
    delete (globalThis as any).localStorage;
  });
});

describe('WEATHER_MODELS — 6 mô hình toàn cầu', () => {
  it('gồm ECMWF/GFS/ICON/JMA/UKMO/AIFS (KMA không phủ VN; AIFS phải là id _single)', async () => {
    const { WEATHER_MODELS, MODEL_LABELS } = await import('../services/weatherService');
    expect(WEATHER_MODELS).toHaveLength(6);
    expect(WEATHER_MODELS).toContain('jma_seamless');
    expect(WEATHER_MODELS).toContain('ukmo_seamless');
    expect(WEATHER_MODELS).toContain('ecmwf_aifs025_single'); // 'ecmwf_aifs025' trả toàn null!
    for (const m of WEATHER_MODELS) expect(MODEL_LABELS[m]).toBeTruthy();
  });
});

describe('aggregateDayModel — parser dữ liệu Open-Meteo', () => {
  it('thiếu biến cốt lõi → null (không chèn giá trị mặc định)', () => {
    const empty = { time: [], get: () => null };
    expect(aggregateDayModel(empty as any, empty as any, 'ecmwf_ifs025', '2026-11-05', '2026-11-04')).toBeNull();
  });

  it('gộp đúng cửa sổ giờ: đêm hôm TRƯỚC 19h→6h + bình minh 4h→9h', () => {
    // 48 giờ: 2026-11-04T00:00 → 2026-11-05T23:00
    const time: string[] = [];
    for (const d of ['2026-11-04', '2026-11-05']) {
      for (let h = 0; h < 24; h++) time.push(`${d}T${String(h).padStart(2, '0')}:00`);
    }
    const constant = (v: number) => time.map(() => v);
    // temperature_2m: đêm 04 = 20°C, ngày 05 = 10°C → t_valley (05-07h ngày 05) phải là 10
    const t2m = time.map(t => (t.startsWith('2026-11-04') ? 20 : 10));
    const series: Record<string, number[]> = {
      temperature_2m: t2m, dew_point_2m: constant(9), relative_humidity_2m: constant(95),
      cloud_cover_low: constant(80), cloud_cover_mid: constant(10), cloud_cover_high: constant(10),
      precipitation: constant(0), temperature_925hPa: constant(11), temperature_850hPa: constant(8),
      temperature_700hPa: constant(0), relative_humidity_925hPa: constant(90),
      relative_humidity_850hPa: constant(85), relative_humidity_700hPa: constant(30),
      wind_speed_925hPa: constant(4), wind_speed_850hPa: constant(6), wind_direction_850hPa: constant(90),
    };
    const block = { time, get: (v: string) => series[v] || null };
    const agg = aggregateDayModel(block as any, block as any, 'ecmwf_ifs025', '2026-11-05', '2026-11-04')!;
    expect(agg.t_valley_dawn).toBe(10);
    expect(agg.cloud_low_dawn).toBe(80);
    expect(agg.precip_night).toBe(0);
    // engine-2.0: profile chỉ chứa các mực model THẬT SỰ có nhiệt độ (925/850/700),
    // không có geopotential → dùng độ cao xấp xỉ, đánh dấu hReal=false trung thực
    expect(agg.levels!.map(l => l.p)).toEqual([925, 850, 700]);
    expect(agg.levels!.every(l => l.hReal === false)).toBe(true);
    expect(Number.isFinite(agg.blh_night_min!)).toBe(false); // không có BLH → NaN, không bịa
  });

  it('geopotential thật được ưu tiên thay độ cao xấp xỉ; BLH đêm lấy MIN', () => {
    const time: string[] = [];
    for (const d of ['2026-11-04', '2026-11-05']) {
      for (let h = 0; h < 24; h++) time.push(`${d}T${String(h).padStart(2, '0')}:00`);
    }
    const constant = (v: number) => time.map(() => v);
    // BLH: đêm 04 sau 19h = 80m (tù đọng), còn lại 600m → min cửa sổ đêm phải là 80
    const blh = time.map(t => (t.startsWith('2026-11-04') && parseInt(t.slice(11, 13), 10) >= 19 ? 80 : 600));
    const series: Record<string, number[]> = {
      temperature_2m: constant(12), dew_point_2m: constant(11), relative_humidity_2m: constant(95),
      cloud_cover_low: constant(80), cloud_cover_mid: constant(10), cloud_cover_high: constant(10),
      precipitation: constant(0),
      temperature_925hPa: constant(11), temperature_850hPa: constant(8), temperature_700hPa: constant(0),
      relative_humidity_925hPa: constant(90), relative_humidity_850hPa: constant(85), relative_humidity_700hPa: constant(30),
      geopotential_height_925hPa: constant(742), geopotential_height_850hPa: constant(1465), geopotential_height_700hPa: constant(3120),
      cloud_cover_925hPa: constant(85), cloud_cover_850hPa: constant(60), cloud_cover_700hPa: constant(0),
      wind_speed_925hPa: constant(4), wind_speed_850hPa: constant(6), wind_direction_850hPa: constant(90),
      boundary_layer_height: blh, freezing_level_height: constant(4200), lifted_index: constant(4),
    };
    const block = { time, get: (v: string) => series[v] || null };
    const agg = aggregateDayModel(block as any, block as any, 'gfs_seamless', '2026-11-05', '2026-11-04')!;
    const l850 = agg.levels!.find(l => l.p === 850)!;
    expect(l850.h).toBe(1465);
    expect(l850.hReal).toBe(true);
    expect(l850.cc).toBe(60);
    expect(agg.blh_night_min).toBe(80);
    expect(agg.freezing_level).toBe(4200);
  });
});

// ---------------------------------------------------------------------------
// Toạ độ thư viện điểm — chống lỗi "dự báo đúng công thức nhưng nhầm chỗ"
// ---------------------------------------------------------------------------
describe('MOUNTAIN_DB — toạ độ phải khớp độ cao DEM thật', () => {
  // Ảnh chụp DEM (Open-Meteo Elevation, Copernicus 90m) tại đúng toạ độ từng điểm.
  // Chụp lại bằng: npx vite-node scripts/snapshot-dem.ts
  //
  // Vì sao khoá test này (phát hiện 23/8/2026): 28/56 điểm có toạ độ sai, nặng nhất là
  // Tà Xùa Sơn La ghi 21.2655,104.2800 — cách khu du lịch ~16km về phía tây, DEM chỉ 324m
  // trong khi khai báo 1.600m. Mọi dự báo cho điểm đó là của một thung lũng khác, mà
  // người dùng KHÔNG có cách nào nhận ra vì các con số vẫn "trông hợp lý".
  const TOL = 400; // m — DEM 90m làm tù đỉnh nhọn; >400m gần như chắc chắn là sai toạ độ
  it('mọi điểm đều có ảnh chụp DEM (điểm mới bắt buộc phải chụp trước khi lên app)', async () => {
    const { MOUNTAIN_DB } = await import('../constants/mountains');
    const dem = (await import('./fixtures/dem-elevations.json')).default as Record<string, number>;
    const missing = Object.keys(MOUNTAIN_DB).filter(k => typeof dem[k] !== 'number');
    expect(missing, 'thiếu ảnh chụp DEM — chạy scripts/snapshot-dem.ts').toEqual([]);
  });

  it('độ cao khai báo không lệch DEM quá 400m (trừ điểm đã gắn cờ needsReview)', async () => {
    const { MOUNTAIN_DB } = await import('../constants/mountains');
    const dem = (await import('./fixtures/dem-elevations.json')).default as Record<string, number>;
    const bad = Object.entries(MOUNTAIN_DB)
      .filter(([k, m]) => !m.needsReview && typeof dem[k] === 'number' && Math.abs(m.elevation - dem[k]) > TOL)
      .map(([k, m]) => `${k}: khai báo ${m.elevation}m vs DEM ${Math.round(dem[k])}m`);
    expect(bad).toEqual([]);
  });

  it('HỒI QUY: Tà Xùa Sơn La nằm ở Bắc Yên (kinh độ ~104.43), không phải thung lũng sông Đà', async () => {
    const { MOUNTAIN_DB } = await import('../constants/mountains');
    const tx = MOUNTAIN_DB.TA_XUA_SON_LA;
    expect(tx.lon).toBeGreaterThan(104.40);
    expect(tx.lat).toBeGreaterThan(21.24);
    expect(tx.lat).toBeLessThan(21.36);
  });

  it('đỉnh 2865m bên Yên Bái mang tên Phu Sa Phìn, và "Tà Xùa" trỏ về Sơn La', async () => {
    const { MOUNTAIN_DB } = await import('../constants/mountains');
    const { findBestMatchingMountain } = await import('../services/geminiService');
    expect(MOUNTAIN_DB.PHU_SA_PHIN?.name).toContain('Phu Sa Phìn');
    expect(MOUNTAIN_DB.TA_XUA_YEN_BAI).toBeUndefined();
    expect(findBestMatchingMountain('Tà Xùa')?.key).toBe('TA_XUA_SON_LA');
    expect(findBestMatchingMountain('Phu Sa Phìn')?.key).toBe('PHU_SA_PHIN');
  });

  it('HỒI QUY 14/10/2026: chọn nhanh "Tà Xùa" phải ra mốc 1.800m, không phải 2.865m của Phu Sa Phìn', async () => {
    const { NORTHWEST_PEAKS } = await import('../constants');
    const { MOUNTAIN_DB } = await import('../constants/mountains');
    const preset = NORTHWEST_PEAKS.find(p => p.name.startsWith('Tà Xùa'))!;
    expect(preset.altitude).toBe(1800);
    expect(preset.elevation_profile?.some(w => w.altitude > 2000)).toBe(false);
    expect(MOUNTAIN_DB.TA_XUA_SON_LA.elevation).toBe(1800);
    expect(MOUNTAIN_DB.TA_XUA_TRAM_PHAT).toBeUndefined();   // đã gộp: cùng một chỗ đứng
  });

  it('Đỉnh Kim Bon (15/10/2026): tra được bằng tên, đúng plus code 4JC7+C39, đáy là lòng hồ sông Đà', async () => {
    const { MOUNTAIN_DB } = await import('../constants/mountains');
    const { findBestMatchingMountain } = await import('../services/geminiService');
    expect(findBestMatchingMountain('Kim Bon')?.key).toBe('KIM_BON');
    expect(findBestMatchingMountain('đồi gió Kim Bon')?.key).toBe('KIM_BON');
    const k = MOUNTAIN_DB.KIM_BON;
    expect(Math.abs(k.lat - 21.121038)).toBeLessThan(0.001);
    expect(Math.abs(k.lon - 104.612734)).toBeLessThan(0.001);
  });

  it('16/10/2026: điểm xe lên tận đỉnh (standAtTop) đặt người đứng ĐÚNG mốc, điểm khác vẫn trừ 100m', async () => {
    const { defaultObserverAlt } = await import('../components/InputForm');
    expect(defaultObserverAlt('Đỉnh Kim Bon (Đồi gió và cỏ)', 1100)).toBe(1100);
    expect(defaultObserverAlt('Tà Xùa (Sống lưng Khủng Long)', 1800)).toBe(1700);
  });
});

describe('MOUNTAIN_DB × mặt cắt địa hình — chỗ đứng phải CAO HƠN đáy thung lũng', () => {
  // Phát hiện 24/8/2026 khi chạy bảng xếp hạng: "Bản Hang Đá đứng 1.020m / đáy 1.300m".
  // Đứng thấp hơn đáy thung lũng thì mọi chỉ số của engine (ΔH, đáy mây, nghịch nhiệt tham
  // chiếu thung lũng) đều thành số vô nghĩa — mà kết quả vẫn "trông hợp lý" nên không ai thấy.
  const MIN_GAP_M = 250;
  it('mọi điểm khớp preset đều có đáy thung lũng thấp hơn chỗ đứng ít nhất 250m', async () => {
    const { MOUNTAIN_DB } = await import('../constants/mountains');
    const { NORTHWEST_PEAKS } = await import('../constants');
    const { sameSpotName } = await import('../services/rankingService');
    const bad: string[] = [];
    for (const [key, m] of Object.entries(MOUNTAIN_DB)) {
      if (m.needsReview) continue;
      const preset = NORTHWEST_PEAKS.find(p => p.elevation_profile?.length && sameSpotName(p.name, m.name));
      const valleys = (preset?.elevation_profile || []).filter(p => p.type === 'VALLEY').map(p => p.altitude);
      if (!valleys.length) continue;
      const v = Math.min(...valleys);
      if (v > m.elevation - MIN_GAP_M) bad.push(`${key}: đứng ${m.elevation}m / đáy ${v}m (${preset!.name})`);
    }
    expect(bad).toEqual([]);
  });

  // 27/11/2026 (gd401): phân tích đầy đủ khớp preset bằng tên MỜ nên Pa Phách (1180m) nhận mặt cắt
  // Pha Luông (đáy 1400m) qua bí danh "mộc châu". Đường phân tích phải dùng đúng luật của xếp hạng.
  it('phân tích đầy đủ khớp preset giống hệt bảng xếp hạng cho mọi điểm thư viện', async () => {
    const { MOUNTAIN_DB } = await import('../constants/mountains');
    const { NORTHWEST_PEAKS } = await import('../constants');
    const { sameSpotName } = await import('../services/rankingService');
    const { presetForSpot } = await import('../services/geminiService');
    const diff: string[] = [];
    for (const [key, m] of Object.entries(MOUNTAIN_DB)) {
      const rank = NORTHWEST_PEAKS.find(p => p.elevation_profile?.length && sameSpotName(p.name, m.name));
      const full = presetForSpot(m.name, key);
      const fullProfile = full?.elevation_profile?.length ? full.name : null;
      if (fullProfile !== (rank?.name ?? null)) diff.push(`${key}: phân tích=${fullProfile} xếp hạng=${rank?.name ?? null}`);
    }
    expect(diff).toEqual([]);
    expect(presetForSpot('Đỉnh Pa Phách (Mộc Châu, Sơn La)', 'PA_PHACH')).toBeNull();
    expect(presetForSpot('Đỉnh Pha Luông', 'PHA_LUONG')?.name).toBe('Đỉnh Pha Luông');
  });

  // 02/12/2026 (g2108, kiểm toán độc lập): analyzeLocation còn khớp preset mờ nên 8 điểm bấm từ bảng xếp hạng
  // bị App kẹp độ cao đứng xuống 101-713 m (Đồi Bò Sa Pa -> preset Hàm Rồng).
  it('phân giải điểm thư viện: đúng toạ độ, không đổi sang điểm khác, đỉnh không thấp hơn chỗ đứng', async () => {
    const { MOUNTAIN_DB } = await import('../constants/mountains');
    const { sameSpotName } = await import('../services/rankingService');
    const { analyzeLocation } = await import('../services/geminiService');
    const bad: string[] = [];
    for (const [key, m] of Object.entries(MOUNTAIN_DB)) {
      const a = await analyzeLocation(m.name);
      if (a.lat !== m.lat || a.lon !== m.lon) bad.push(`${key}: toạ độ ${a.lat},${a.lon}`);
      if (!sameSpotName(a.name, m.name)) bad.push(`${key}: tên ${a.name}`);
      if (!(a.estimated_elevation! >= m.elevation)) bad.push(`${key}: đỉnh ${a.estimated_elevation} < đứng ${m.elevation}`);
      if (!(a.suggested_observer_alt! <= a.estimated_elevation!)) bad.push(`${key}: gợi ý ${a.suggested_observer_alt}`);
    }
    expect(bad).toEqual([]);
  });
});

/**
 * engine-2.4 (25/8/2026) — ca kiểm chứng thứ BA: Thảo nguyên Suôi Thầu (Xín Mần),
 * điểm người dùng cung cấp bằng plus code, trước đó chưa có trong thư viện.
 * Profile dưới đây là số THẬT lấy từ Open-Meteo cho 06h ngày 25/8/2026, đáy thung lũng 274m.
 */
function suoiThau(overrides: Partial<DayModelData> = {}): DayModelData {
  return {
    t_valley_dawn: 26.3, td_valley_dawn: 25.0, t_obs_dawn: 20.5, td_obs_dawn: 19.5,
    cloud_low_dawn: 0,           // <-- mô hình toàn cầu KHÔNG "thấy" mây thấp nào
    cloud_mid_dawn: 10, cloud_high_dawn: 36,
    precip_dawn: 0, wind850_dawn_max: 19.6, wind925_dawn_max: 1.6,
    t925: 26.7, t850: 22.6, t700: 8.0,
    rh925: 80, rh850: 72, rh700: 91,
    cloud_high_night: 14, wind925_night: 2, precip_night: 0.9, rh2m_valley_night: 93,
    levels: [
      { p: 975, h: 237, hReal: true, t: 27.0, rh: 80, cc: 0 },
      { p: 950, h: 469, hReal: true, t: 25.5, rh: 80, cc: 0 },
      { p: 925, h: 706, hReal: true, t: 26.7, rh: 80, cc: 0 },
      { p: 900, h: 948, hReal: true, t: 25.4, rh: 80, cc: 0 },
      { p: 850, h: 1449, hReal: true, t: 22.6, rh: 72, cc: 0 },   // <-- lớp ẩm KẾT THÚC ở đây
      { p: 800, h: 1975, hReal: true, t: 19.5, rh: 81, cc: 14 },
      { p: 700, h: 3110, hReal: true, t: 8.0, rh: 91, cc: 45 },   // <-- mây tầng cao, KHÔNG phải biển mây
    ],
    ...overrides,
  };
}
const CTX_SUOI = { valleyElevation: 274, observerAlt: 1200, zone: 'A_CLOUD_TRAP' as const, lat: 22.68 };

describe('engine-2.4 — lớp mây bám gốc thung lũng (ca Suôi Thầu 25/8/2026)', () => {
  it('nhận ra lớp ẩm dày 470→948m dù cloud_cover_low = 0%', () => {
    const r = rootedLowLayer(suoiThau(), 274);
    expect(r.rooted).toBe(true);
    expect(r.top).toBe(948);
  });

  it('KHÔNG nhận nhầm mây tầng cao 3.110m là biển mây (điều kiện "bám gốc")', () => {
    const highOnly = suoiThau({
      levels: suoiThau().levels!.map(l => (l.h < 3000 ? { ...l, rh: 45, cc: 0 } : l)),
    });
    expect(rootedLowLayer(highOnly, 274).rooted).toBe(false);
    expect(estimateCloudTop(highOnly, 274)).toBeNull();
  });

  it('HỒI QUY: engine cũ trả CLEAR cho ngày này — nay phải ra mặt mây DƯỚI chỗ đứng', () => {
    const top = estimateCloudTop(suoiThau(), 274);
    expect(top).not.toBeNull();
    expect(top!).toBeLessThan(1200);          // người đứng 1.200m ở TRÊN biển mây
    const s = scoreOneModel('ukmo_seamless', suoiThau(), CTX_SUOI, '2026-08-25');
    expect(s.status).not.toBe('CLEAR');
  });

  it('ẩm "lớp biển mây" đo ở mực gần ĐÁY MÂY, không cứng nhắc 925hPa theo độ cao thung lũng', () => {
    // đáy thung lũng 274m, T−Td = 1.3 → đáy mây ≈ 437m → mực gần nhất là 950hPa (469m),
    // KHÔNG phải 925hPa (706m) như quy tắc cũ "đáy < 900m ⇒ luôn rh925".
    const m = suoiThau({
      levels: suoiThau().levels!.map(l => (l.p === 950 ? { ...l, rh: 96 } : l)),
    });
    expect(seaLayerRH(m, 274)).toBe(96);
  });

  it('không có profile tầng → quay về quy tắc cũ theo độ cao thung lũng', () => {
    const m = suoiThau({ levels: undefined });
    expect(seaLayerRH(m, 274)).toBe(80);      // rh925
    expect(seaLayerRH(m, 1800)).toBe(91);     // rh700
  });
});

/**
 * engine-2.5 (25/8/2026) — ca kiểm chứng thứ TƯ: Tà Xùa, ngày thứ ba liên tiếp có biển mây.
 * Số liệu dưới đây là kết quả THẬT của 6 mô hình hôm đó (người đứng 1.600m).
 */
describe('engine-2.5 — gộp theo KẾT LUẬN trước, nhãn chi tiết sau', () => {
  const mk = (model: any, score: number, status: any, cloudTop: number | null) =>
    ({ model, score, status, cloudTop, reasons: [] });

  it('HỒI QUY Tà Xùa 25/8: 4/6 mô hình đặt mặt mây DƯỚI chỗ đứng → phải kết luận CÓ biển mây', () => {
    // Bốn mô hình "có biển mây" chia nhau 2 nhãn (STATIC vì ΔH>250m, FLUCTUATING vì ΔH nhỏ)
    // → luật cũ đếm phiếu theo nhãn ra hoà 2-2-2 rồi trao chiến thắng cho FOG với 2 phiếu.
    const per = [
      mk('ecmwf_ifs025', 34, 'FLUCTUATING', 1444),
      mk('gfs_seamless', 30, 'STATIC', 1087),
      mk('icon_seamless', 46, 'FOG', 1966),
      mk('jma_seamless', 0, 'FOG', 3509),
      mk('ukmo_seamless', 33, 'STATIC', 1097),
      mk('ecmwf_aifs025_single', 32, 'FLUCTUATING', 1448),
    ];
    const c = combineModels(per);
    expect(verdictOf(c.status)).toBe('SEA');
    expect(c.status).toBe('FLUCTUATING');    // nhãn nặng hơn trong nhóm thắng (hoà 2-2)
    expect(c.agreement).toBe(67);            // 4/6 đồng ý CÓ biển mây, không phải 33%
    // mặt mây đại diện lấy từ nhóm thắng → phải nằm dưới chỗ đứng 1.600m
    expect(c.cloudTop!).toBeLessThan(1600);
  });

  it('mặt mây đại diện KHÔNG trộn đỉnh mây của nhóm bất đồng', () => {
    const per = [
      mk('gfs_seamless', 40, 'STATIC', 1000),
      mk('ukmo_seamless', 38, 'STATIC', 1100),
      mk('jma_seamless', 0, 'FOG', 9000),
    ];
    expect(combineModels(per).cloudTop).toBe(1050);   // trung vị của 1000/1100, không dính 9000
  });

  it('hoà phiếu GIỮA CÁC KẾT LUẬN vẫn nghiêng về phía xấu hơn (thà ở nhà nhầm)', () => {
    const per = [
      mk('gfs_seamless', 50, 'STATIC', 1000),
      mk('icon_seamless', 20, 'FOG', 2000),
    ];
    expect(combineModels(per).status).toBe('FOG');
    expect(combineModels(per).agreement).toBe(50);
  });

  it('đa số thật cho FOG vẫn ra FOG — sửa lỗi chia phiếu, KHÔNG thiên vị biển mây', () => {
    const per = [
      mk('gfs_seamless', 40, 'STATIC', 1000),
      mk('icon_seamless', 20, 'FOG', 2000),
      mk('jma_seamless', 15, 'FOG', 2200),
    ];
    expect(combineModels(per).status).toBe('FOG');
  });

  it('nhóm bốn nhãn biển mây là MỘT kết luận, không phải bốn ý kiến', () => {
    for (const st of ['STATIC', 'FLOWING', 'FLUCTUATING', 'ROLLING'] as const) {
      expect(verdictOf(st)).toBe('SEA');
    }
    expect(verdictOf('FOG')).toBe('IN_CLOUD');
    expect(verdictOf('RAIN')).toBe('BLOCKED');
    expect(verdictOf('DISSIPATING')).toBe('BLOCKED');
    expect(verdictOf('CLEAR')).toBe('NO_CLOUD');
  });
});

describe('engine-2.6 — "độ cao nghịch nhiệt" từng là trần cửa sổ quét', () => {
  /** Mặt cắt THẬT của GFS tại Tà Xùa rạng sáng 27/8/2026 — hôm người dùng thấy biển mây đẹp
   *  trong khi đồng bằng mưa dầm, còn app chấm 5/100 RAIN. */
  function gfs27(): DayModelData {
    return {
      t_valley_dawn: 23.1, td_valley_dawn: 22.3, t_obs_dawn: 18.2, td_obs_dawn: 17.0,
      cloud_low_dawn: 16, cloud_mid_dawn: 80, cloud_high_dawn: 100,
      precip_dawn: 4.6, wind850_dawn_max: 5.8, wind925_dawn_max: 4.0,
      t925: 23.2, t850: 20.9, t700: 12.0,
      rh925: 92, rh850: 85, rh700: 93,
      cloud_high_night: 100, wind925_night: 2.6, precip_night: 12.2, rh2m_valley_night: 95,
      levels: [
        { p: 975, h: 258, hReal: true, t: 26.0, rh: 92, cc: 0 },
        { p: 950, h: 481, hReal: true, t: 24.6, rh: 92, cc: 0 },
        { p: 925, h: 712, hReal: true, t: 23.2, rh: 92, cc: 0 },
        { p: 900, h: 951, hReal: true, t: 22.1, rh: 90, cc: 1 },
        { p: 850, h: 1449, hReal: true, t: 20.9, rh: 85, cc: 0 },
        { p: 800, h: 1973, hReal: true, t: 18.1, rh: 86, cc: 0 },
        { p: 700, h: 3108, hReal: true, t: 12.0, rh: 93, cc: 0 },
      ],
    };
  }

  it('cột khí ẩm đều: anomaly chỉ TĂNG DẦN tới mép cửa sổ, không có đỉnh nghịch nhiệt thật', () => {
    const inv = computeInversion(gfs27(), 700);
    expect(inv.ramp).toBe(true);
    expect(inv.anomalyHeight).toBe(1973);   // đúng bằng mực cao nhất trong cửa sổ quét (trần 2600m)
    // …nên KHÔNG được dùng con số đó làm nắp. Nắp thật nằm ở tầng ổn định cục bộ 951→1449m.
    expect(inv.height).toBe(951);
  });

  it('nắp thật = tầng có suy giảm bất thường (Γ ≤ 3,5°C/km), không phải tầng ấm nhất', () => {
    // 951→1449m: (22,1 − 20,9)/0,498 = 2,4°C/km — ổn định hơn hẳn đoạn nhiệt ẩm ~5.
    expect(capLayerBase(gfs27(), 700)).toBe(951);
    // 712→951m: (23,2 − 22,1)/0,239 = 4,6°C/km — nền chung, không phải nắp.
  });

  it('kẹp đúng nắp → người đứng 1.600m ở TRÊN mặt biển mây, không phải chìm trong mây', () => {
    const top = estimateCloudTop(gfs27(), 700);
    expect(top).toBe(951);
    const r = scoreOneModel('gfs_seamless', gfs27(),
      { valleyElevation: 700, observerAlt: 1600, zone: 'A_CLOUD_TRAP' }, '2026-08-27');
    expect(verdictOf(r.status)).toBe('SEA');
    // …và vì chữ ký biển mây đã đủ, mưa 12mm đêm + 4,6mm sáng chỉ còn là cảnh báo.
    expect(r.reasons.join(' ')).toMatch(/mưa nuôi biển mây chứ không phá/);
  });

  it('KHÔNG bịa nắp: cột khí suy giảm đều 5°C/km thì trả về "không xác định"', () => {
    const uniform = gfs27();
    uniform.levels = uniform.levels!.map((l, i) => ({ ...l, t: 26.0 - 5.0 * (l.h - 258) / 1000 }));
    const inv = computeInversion(uniform, 700);
    expect(inv.ramp).toBe(true);
    expect(inv.height).toBeNull();      // thà nói không biết còn hơn kẹp đỉnh mây ở chỗ bịa ra
  });

  it('có đỉnh anomaly THẬT (tầng trên lạnh/khô hẳn) thì vẫn dùng đỉnh đó làm nắp', () => {
    const inv = computeInversion(goldenNight({
      levels: [
        { p: 925, h: 745, hReal: true, t: 11.5, rh: 95, cc: 80 },
        { p: 900, h: 985, hReal: true, t: 11.8, rh: 92, cc: 70 },
        { p: 850, h: 1462, hReal: true, t: 10.0, rh: 88, cc: 55 },
        { p: 800, h: 1940, hReal: true, t: 4.5, rh: 40, cc: 5 },
      ],
    }), 600);
    expect(inv.ramp).toBe(false);       // anomaly tụt ở 1.940m → có đỉnh thật
    expect(inv.height).toBe(1462);
  });
});

describe('engine-2.7 — "không có biển mây" KHÔNG đồng nghĩa với "trời quang"', () => {
  /** Mặt cắt THẬT của ECMWF IFS tại Fansipan rạng sáng 02/09/2026 — hôm đỉnh bị mây mù bao
   *  trùm còn app báo "Trời quang — không có biển mây". Đáy thung lũng 1.900m, đứng 3.143m. */
  function fansipan0209(): DayModelData {
    return {
      t_valley_dawn: 15.0, td_valley_dawn: 11.8, t_obs_dawn: 6.9, td_obs_dawn: 5.0,
      cloud_low_dawn: 0, cloud_mid_dawn: 20, cloud_high_dawn: 31,
      precip_dawn: 0, wind850_dawn_max: 4.2, wind925_dawn_max: 3.0,
      t925: 25.9, t850: 21.1, t700: 8.2,
      rh925: 74, rh850: 63, rh700: 79,
      cloud_high_night: 14, wind925_night: 2.9, precip_night: 0, rh2m_valley_night: 80,
      levels: [
        { p: 925, h: 766, hReal: true, t: 25.9, rh: 74, cc: 0 },
        { p: 850, h: 1494, hReal: true, t: 21.1, rh: 63, cc: 0 },
        { p: 700, h: 3136, hReal: true, t: 8.2, rh: 79, cc: 15 },
      ],
    };
  }
  const CTX_FAN = { valleyElevation: 1900, observerAlt: 3143, zone: 'B_WIND_TUNNEL' as const };

  it('thung lũng khô + không lớp mây bám gốc ⇒ đúng là KHÔNG có biển mây', () => {
    expect(estimateCloudTop(fansipan0209(), 1900)).toBeNull();
    expect(rootedLowLayer(fansipan0209(), 1900).rooted).toBe(false);
  });

  it('…nhưng khối khí NGANG ĐỈNH chỉ cần nâng 525m là ngưng tụ, mà núi nâng được 600m', () => {
    const sc = summitCloud(fansipan0209(), CTX_FAN);
    expect(sc.rh).toBe(79);
    expect(sc.lclAbove).toBe(525);          // 25 × (100 − 79)
    expect(sc.lift).toBe(600);              // min(600, 0.5 × (3143 − 1900))
    expect(sc.inCloud).toBe(true);
  });

  it('nhãn phải là FOG, không phải CLEAR — "trời quang" mời người ta leo lên chỗ mù', () => {
    const r = scoreOneModel('ecmwf_ifs025', fansipan0209(), CTX_FAN, '2026-09-02');
    expect(r.status).toBe('FOG');
    expect(r.reasons.join(' ')).toMatch(/Mây đội đỉnh/);
  });

  it('ngưỡng TỰ CO GIÃN theo độ nhô của đỉnh: đồi thấp thì cùng RH đó không đủ', () => {
    // Cùng RH 79% (cần nâng 525m) nhưng đỉnh chỉ nhô 400m trên đáy ⇒ nâng được 200m ⇒ không mù.
    const doi = { ...CTX_FAN, valleyElevation: 2743, observerAlt: 3143 };
    expect(summitCloud(fansipan0209(), doi).inCloud).toBe(false);
  });

  it('không khí khô ngang đỉnh ⇒ vẫn là CLEAR, bộ dò không bật bừa', () => {
    const kho = fansipan0209();
    kho.levels = kho.levels!.map(l => l.p === 700 ? { ...l, rh: 45, cc: 0 } : l);
    kho.rh700 = 45;
    expect(summitCloud(kho, CTX_FAN).inCloud).toBe(false);
    expect(scoreOneModel('ecmwf_ifs025', kho, CTX_FAN, '2026-09-02').status).toBe('CLEAR');
  });

  it('CHỈ được đổi CLEAR→FOG: ngày CÓ biển mây thì bộ dò không đụng vào nhãn', () => {
    // goldenNight có lớp mây bám gốc ⇒ top ≠ null ⇒ nhánh summitCloud không bao giờ chạy tới.
    const r = scoreOneModel('gfs_seamless', goldenNight(), CTX_A, '2026-11-05');
    expect(estimateCloudTop(goldenNight(), 600)).not.toBeNull();
    expect(verdictOf(r.status)).toBe('SEA');
  });
});

describe('engine-2.8b — hỏi thẳng "chỗ tôi ĐỨNG có mây không"', () => {
  /** Mặt cắt THẬT của ICON tại Fansipan rạng sáng 07/09/2026 — hôm app khuyên đi vì ΔH = +5m,
   *  còn vệ tinh báo đỉnh mây 3.915m (chìm hẳn trong mây). Đáy thung lũng 1.900m, đứng 3.143m. */
  function fansipan0709(): DayModelData {
    return {
      ...goldenNight(),
      t_valley_dawn: 21.0, td_valley_dawn: 20.8, t_obs_dawn: 9.3, td_obs_dawn: 9.0,
      cloud_low_dawn: 100, cloud_mid_dawn: 100, cloud_high_dawn: 90,
      t925: 21.0, t850: 17.7, t700: 9.3, rh925: 100, rh850: 100, rh700: 98,
      levels: [
        { p: 975, h: 324, hReal: true, t: 25.4, rh: 100, cc: 100 },
        { p: 950, h: 546, hReal: true, t: 24.0, rh: 100, cc: 100 },
        { p: 925, h: 774, hReal: true, t: 22.4, rh: 100, cc: 100 },
        { p: 900, h: 1008, hReal: true, t: 21.0, rh: 100, cc: 100 },
        { p: 850, h: 1497, hReal: true, t: 17.7, rh: 100, cc: 100 },
        { p: 800, h: 2014, hReal: true, t: 15.0, rh: 100, cc: 100 },
        { p: 700, h: 3138, hReal: true, t: 9.3, rh: 98, cc: 72 },
      ],
    };
  }
  const CTX_FAN = { valleyElevation: 1900, observerAlt: 3143, zone: 'B_WIND_TUNNEL' as const };

  it('mực 3.138m có mây 72% mà người đứng 3.143m ⇒ đang Ở TRONG mây', () => {
    expect(observerInCloud(fansipan0709(), CTX_FAN)).toBe(true);
  });

  /** Đúng cơ chế đã gây lỗi ở Fansipan 07/09, dựng gọn lại: lớp mây kết thúc ở 2.014m nên
   *  đỉnh mây ước tính là 2.164m, người đứng 2.200m ⇒ ΔH = +36m ("đứng trên mặt mây"), trong
   *  khi chính mực 2.014m ngay dưới chân lại có mây 100%. */
  function satMatMay(): DayModelData {
    return {
      ...fansipan0709(),
      levels: [
        { p: 900, h: 1008, hReal: true, t: 21.0, rh: 100, cc: 100 },
        { p: 850, h: 1497, hReal: true, t: 17.7, rh: 100, cc: 100 },
        { p: 800, h: 2014, hReal: true, t: 15.0, rh: 100, cc: 100 },
        { p: 700, h: 3138, hReal: true, t: 9.3, rh: 40, cc: 0 },
      ],
    };
  }
  const CTX_SAT = { valleyElevation: 900, observerAlt: 2200, zone: 'A_CLOUD_TRAP' as const };

  it('ΔH dương vài chục mét KHÔNG thắng được số đo trực tiếp: nhãn phải là FOG', () => {
    const top = estimateCloudTop(satMatMay(), 900);
    expect(top).not.toBeNull();
    expect(CTX_SAT.observerAlt - top!).toBeGreaterThan(0);   // ước lượng nói "đứng TRÊN mặt mây"
    expect(observerInCloud(satMatMay(), CTX_SAT)).toBe(true);
    const r = scoreOneModel('icon_seamless', satMatMay(), CTX_SAT, '2026-09-07');
    expect(r.status).toBe('FOG');                            // …nhưng mô hình báo mây ngay tại đó
    expect(verdictOf(r.status)).toBe('IN_CLOUD');
  });

  it('cùng mặt cắt đó nhưng mực ngang chỗ đứng KHÔ ⇒ trở lại kết luận có biển mây', () => {
    const kho = { ...satMatMay(), levels: satMatMay().levels!.map(l =>
      l.h === 2014 ? { ...l, rh: 55, cc: 0 } : l) };
    expect(observerInCloud(kho, CTX_SAT)).toBe(false);
    expect(verdictOf(scoreOneModel('icon_seamless', kho, CTX_SAT, '2026-09-07').status)).toBe('SEA');
  });

  it('KHÔNG bật oan ở ngày biển mây thật: Tà Xùa 27/8, mực 1.449m RH 85% + mây 0%', () => {
    const ctx = { valleyElevation: 700, observerAlt: 1600, zone: 'A_CLOUD_TRAP' as const };
    // gfs27() dùng lại từ bộ engine-2.6 phía trên — cùng một mặt cắt thật.
    const gfs = {
      ...goldenNight(),
      t_valley_dawn: 23.1, td_valley_dawn: 22.3, t_obs_dawn: 18.2,
      cloud_low_dawn: 16, cloud_mid_dawn: 80, cloud_high_dawn: 100,
      precip_dawn: 4.6, precip_night: 12.2, cloud_high_night: 100,
      wind850_dawn_max: 5.8, wind925_dawn_max: 4.0, wind925_night: 2.6,
      t925: 23.2, t850: 20.9, t700: 12.0, rh925: 92, rh850: 85, rh700: 93,
      rh2m_valley_night: 95,
      levels: [
        { p: 925, h: 712, hReal: true, t: 23.2, rh: 92, cc: 0 },
        { p: 900, h: 951, hReal: true, t: 22.1, rh: 90, cc: 1 },
        { p: 850, h: 1449, hReal: true, t: 20.9, rh: 85, cc: 0 },
        { p: 800, h: 1973, hReal: true, t: 18.1, rh: 86, cc: 0 },
        { p: 700, h: 3108, hReal: true, t: 12.0, rh: 93, cc: 0 },
      ],
    } as DayModelData;
    expect(observerInCloud(gfs, ctx)).toBe(false);
    expect(verdictOf(scoreOneModel('gfs_seamless', gfs, ctx, '2026-08-27').status)).toBe('SEA');
  });

  it('không có mực nào gần cao độ người đứng ⇒ im lặng, không đoán', () => {
    const xa = { ...fansipan0709(), levels: [{ p: 850, h: 1497, hReal: true, t: 17.7, rh: 100, cc: 100 }] };
    expect(observerInCloud(xa as DayModelData, CTX_FAN)).toBe(false);
  });
});

describe('engine-2.8.3 — trung thực số liệu', () => {
  it('đỉnh ≥2200m chấm gió NỘI SUY về cao độ đứng, không phải gió 850hPa dưới chân', () => {
    // Khoá một LỰA CHỌN mới có ít số liệu, không phải một định luật: ngưỡng Destructive >26km/h
    // của assessWind vốn hiệu chỉnh cho gió 850hPa trên đúng MỘT ngày (Tà Xùa 23/8). Đây là
    // chốt hành vi để đổi thì biết, chứ chưa có bằng chứng nào nói 27km/h ở 2.800m thì tan mây.
    const data: DayModelData = {
      ...goldenNight(),
      wind850_dawn_max: 8.0,      // 1.500m: lặng
      wind700_dawn_max: 32.0,     // 3.100m: gió bão
    };
    const ctxHigh = { valleyElevation: 1000, observerAlt: 2800, zone: 'A_CLOUD_TRAP' as const };
    const r = scoreOneModel('gfs_seamless', data, ctxHigh, '2026-11-05');
    // nội suy: 8 + (2800-1500)/(3100-1500) × 24 = 27,5km/h ⇒ Destructive
    expect(r.status).toBe('DISSIPATING');
    expect(r.reasons.join(' ')).toMatch(/nội suy 850↔700hPa về 2800m/);
    // …còn đứng THẤP thì vẫn chấm bằng gió 850hPa như cũ
    const low = scoreOneModel('gfs_seamless', data, { ...ctxHigh, observerAlt: 1800 }, '2026-11-05');
    expect(low.reasons.join(' ')).not.toMatch(/nội suy/);
  });

  it('nội suy bắt được người đứng trong mây ở khoảng mù 2200-2850m (giữa 800hPa và 700hPa)', () => {
    const data: DayModelData = {
      ...goldenNight(),
      levels: [
        { p: 800, h: 2000, hReal: true, t: 15.0, rh: 92, cc: 60 },
        { p: 700, h: 3100, hReal: true, t: 9.0, rh: 90, cc: 50 },
      ],
    };
    // Đứng ở 2500m (khoảng giữa 2000m và 3100m, cách mực gần nhất 500m > 250m)
    const ctx = { valleyElevation: 1000, observerAlt: 2500, zone: 'A_CLOUD_TRAP' as const };
    expect(observerInCloud(data, ctx)).toBe(true);
  });

  it('nội suy không báo mây khi cả 800hPa và 700hPa đều khô', () => {
    const data: DayModelData = {
      ...goldenNight(),
      levels: [
        { p: 800, h: 2000, hReal: true, t: 15.0, rh: 40, cc: 0 },
        { p: 700, h: 3100, hReal: true, t: 9.0, rh: 35, cc: 0 },
      ],
    };
    const ctx = { valleyElevation: 1000, observerAlt: 2500, zone: 'A_CLOUD_TRAP' as const };
    expect(observerInCloud(data, ctx)).toBe(false);
  });

  it('KHÔNG nội suy qua khe 850↔700hPa (~1.640m) của ECMWF/JMA — quá xa để đoán', () => {
    const data: DayModelData = {
      ...goldenNight(),
      levels: [
        { p: 850, h: 1500, hReal: true, t: 15.0, rh: 99, cc: 100 },
        { p: 700, h: 3140, hReal: true, t: 9.0, rh: 99, cc: 100 },
      ],
    };
    const ctx = { valleyElevation: 1000, observerAlt: 2500, zone: 'A_CLOUD_TRAP' as const };
    expect(observerInCloud(data, ctx)).toBe(false);
  });

  it('cột khí suy giảm đều 5°C/km không có nắp thật thì strength hạ xuống Weak/None (chống nghịch nhiệt ma)', () => {
    // 4 mực suy giảm đúng 5°C/km: không có tầng nào Γ ≤ 3.5°C/km
    const data: DayModelData = {
      ...goldenNight(),
      t_valley_dawn: 20.0,
      td_valley_dawn: 19.5,
      levels: [
        { p: 925, h: 750, hReal: true, t: 19.25, rh: 95, cc: 100 },
        { p: 850, h: 1500, hReal: true, t: 15.5, rh: 95, cc: 100 },
        { p: 800, h: 2000, hReal: true, t: 13.0, rh: 95, cc: 100 },
        { p: 700, h: 3100, hReal: true, t: 7.5, rh: 95, cc: 100 },
      ],
    };
    const inv = computeInversion(data, 600);
    expect(inv.ramp).toBe(true);
    expect(inv.height).toBeNull();
    // Trước đây code cũ gán Moderate (+10 điểm) do anomaly dương giả tạo; nay phải là Weak/None
    expect(['Weak', 'None']).toContain(inv.strength);
  });

  it('không bịa số: thiếu tdObs thì td_obs_dawn là NaN và Td_surf là N/A', () => {
    const valley = {
      time: ['2026-11-05T06:00'],
      get: (v: string) => v.includes('temperature') ? [15.0] : v.includes('dew_point') ? [14.0] : [0],
    };
    const observer = {
      time: ['2026-11-05T06:00'],
      get: (v: string) => v.includes('temperature') ? [10.0] : v.includes('dew_point') ? null : [0], // KHÔNG có dew_point
    };
    const agg = aggregateDayModel(valley as any, observer as any, 'gfs_seamless', '2026-11-05', '2026-11-04');
    expect(agg).not.toBeNull();
    expect(Number.isNaN(agg!.td_obs_dawn)).toBe(true);
  });

  it('seaCapped tôn trọng geopotential 925hPa thật khi thung lũng cao hơn 760m', () => {
    const data: DayModelData = {
      ...goldenNight(),
      levels: [
        { p: 925, h: 810, hReal: true, t: 15.0, rh: 95, cc: 100 },
        { p: 850, h: 1500, hReal: true, t: 14.0, rh: 90, cc: 90 },
      ],
      wind925_dawn_max: 5.0,
      wind850_dawn_max: 20.0,
    };
    // Thung lũng 780m > 760m hằng số chuẩn, nhưng < 810m geopotential thật
    const ctx = { valleyElevation: 780, observerAlt: 2000, zone: 'A_CLOUD_TRAP' as const };
    const r = scoreOneModel('gfs_seamless', data, ctx, '2026-11-05');
    // Gió được chọn là 925hPa (trong lớp mây) thay vì 850hPa
    expect(r.reasons.join(' ')).toMatch(/925hPa/);
  });
});

describe('Model mới tự lên đời — Gemini 4 Argon và alias -latest (14/10/2026)', () => {
  const mkAll = async (ids: string[]) => {
    const { classifyTier } = await import('../services/modelDiscoveryService');
    return ids.map(id => ({ id, name: id, displayName: id, tier: classifyTier(id), tierLabel: '' }));
  };

  it('Argon là CAO CẤP: chọn tay được, nhưng không bao giờ là mặc định hay dự phòng tự động', async () => {
    const { classifyTier, buildFallbackChain, pickDefaultModel } = await import('../services/modelDiscoveryService');
    expect(classifyTier('gemini-4-argon')).toBe('pro');
    const models = await mkAll(['gemini-4-argon', 'gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.5-flash-lite']);
    expect(pickDefaultModel(models)?.id).toBe('gemini-3.8-flash');
    expect(buildFallbackChain('gemini-3.8-flash', models)).not.toContain('gemini-4-argon');
    // người dùng tự chọn Argon: Argon đứng đầu, lỗi (key miễn phí) thì rơi xuống Flash
    expect(buildFallbackChain('gemini-4-argon', models).slice(0, 2)).toEqual(['gemini-4-argon', 'gemini-3.8-flash']);
  });

  it('HỒI QUY 16/10: có cả alias lẫn bản số thì mặc định là BẢN SỐ cao nhất (alias từng ra 2.5 Flash)', async () => {
    const { pickDefaultModel } = await import('../services/modelDiscoveryService');
    const models = await mkAll(['gemini-flash-lite-latest', 'gemini-2.5-flash', 'gemini-3.8-flash', 'gemini-flash-latest', 'gemini-4-argon']);
    expect(pickDefaultModel(models)?.id).toBe('gemini-3.8-flash');
    // Google ra bản mới thì tự lên đời, không cần sửa code
    expect(pickDefaultModel(await mkAll(['gemini-3.8-flash', 'gemini-3.9-flash', 'gemini-flash-latest']))?.id).toBe('gemini-3.9-flash');
  });

  it('key chỉ thấy alias (không có bản số) thì mới dùng alias', async () => {
    const { pickDefaultModel } = await import('../services/modelDiscoveryService');
    const models = await mkAll(['gemini-flash-lite-latest', 'gemini-flash-latest', 'gemini-4-argon']);
    expect(pickDefaultModel(models)?.id).toBe('gemini-flash-latest');
  });

  it('HỒI QUY: không có alias thì mặc định KHÔNG được là Lite/preview (sort chữ cái cũ chọn flash-lite-latest)', async () => {
    const { pickDefaultModel } = await import('../services/modelDiscoveryService');
    const models = await mkAll(['gemini-flash-lite-latest', 'gemini-3-flash-preview', 'gemini-3.6-flash', 'gemini-3.8-flash']);
    expect(pickDefaultModel(models)?.id).toBe('gemini-3.8-flash');
  });

  it('họ model mới chưa biết tên (chưa biết giá) không vào chuỗi dự phòng tự động', async () => {
    const { buildFallbackChain, classifyTier } = await import('../services/modelDiscoveryService');
    expect(classifyTier('gemini-5-xenon')).toBe('custom');
    const models = await mkAll(['gemini-5-xenon', 'gemini-3.8-flash', 'gemma-4-27b-it']);
    const chain = buildFallbackChain('gemini-3.8-flash', models);
    expect(chain).not.toContain('gemini-5-xenon');
    expect(chain[chain.length - 1]).toBe('gemma-4-27b-it');
  });

  it('lọc các họ không phải văn bản trên trang models 14/10/2026', async () => {
    const { isTextAnalysisModel } = await import('../services/modelDiscoveryService');
    for (const id of ['gemini-nano-banana-2.1', 'gemini-3.5-transcribe', 'gemini-3.8-live', 'gemini-3.8-flash-tts',
      'gemini-omni-1.1-flash', 'lyria-3.5', 'deep-research-preview-04-2026', 'gemini-3.5-live-translate-preview']) {
      expect(isTextAnalysisModel(id, id), id).toBe(false);
    }
    for (const id of ['gemini-4-argon', 'gemini-3.8-flash', 'gemini-flash-latest', 'gemini-3.5-flash-lite']) {
      expect(isTextAnalysisModel(id, id), id).toBe(true);
    }
  });
});

describe('Gemini 4 Hydrogen miễn phí + xuống bậc khi quá tải/hết lượt (phiếu g895e, 03/12/2026)', () => {
  const REAL = ['gemini-4-carbon', 'gemini-4-neon', 'gemini-4-hydrogen', 'gemini-4-argon', 'gemini-3.8-flash',
    'gemini-3.7-flash', 'gemini-3.6-flash', 'gemini-3.5-flash', 'gemini-2.5-flash', 'gemini-flash-latest', 'gemini-3.5-flash-lite'];
  const load = async () => {
    const m = await import('../services/modelDiscoveryService');
    return { m, models: REAL.map(id => ({ id, name: id, displayName: id, tier: m.classifyTier(id), tierLabel: '' })) };
  };
  const E503 = '{"error":{"code":503,"message":"This model is currently experiencing high demand.","status":"UNAVAILABLE"}}';

  it('mặc định là Hydrogen; Carbon/Neon trả phí không bao giờ tự chạy', async () => {
    const { m, models } = await load();
    expect(m.pickDefaultModel(models)?.id).toBe('gemini-4-hydrogen');
    expect(m.DEFAULT_MODEL_ID).toBe('gemini-4-hydrogen');
    for (const id of ['gemini-4-carbon', 'gemini-4-neon', 'gemini-4-argon']) expect(m.classifyTier(id), id).toBe('pro');
    expect(m.buildFallbackChain('gemini-3.8-flash', models)).toEqual(
      ['gemini-3.8-flash', 'gemini-4-hydrogen', 'gemini-3.6-flash', 'gemini-flash-latest', 'gemini-3.5-flash-lite']);
  });

  it('503: model chọn được thử lại đúng một lần; các bậc sau không thử lại', async () => {
    const { m, models } = await load();
    const calls: string[] = [];
    const res = await m.executeWithFallback('gemini-4-hydrogen', models, async id => {
      calls.push(id);
      if (id !== 'gemini-3.6-flash') throw new Error(E503);
      return 'ok';
    }, 0);
    expect(calls).toEqual(['gemini-4-hydrogen', 'gemini-4-hydrogen', 'gemini-3.8-flash', 'gemini-3.6-flash']);
    const note = m.describeFallback('gemini-4-hydrogen', res, 'gemini-3.6-flash');
    expect(note).toContain('gemini-4-hydrogen: đang quá tải (503); gemini-3.8-flash: đang quá tải (503)');
    expect(note).not.toContain('{"error"');
  });

  it('503 lần đầu, lần hai được: vẫn là model chọn, không tính là đổi model', async () => {
    const { m, models } = await load();
    let n = 0;
    const res = await m.executeWithFallback('gemini-4-hydrogen', models, async () => { if (n++ === 0) throw new Error(E503); return 'ok'; }, 0);
    expect(res.modelUsed).toBe('gemini-4-hydrogen');
    expect(res.fallbackOccurred).toBe(false);
  });

  it('hết lượt (429) thì xuống bậc ngay, không thử lại', async () => {
    const { m, models } = await load();
    const calls: string[] = [];
    await m.executeWithFallback('gemini-4-hydrogen', models, async id => {
      calls.push(id);
      if (calls.length === 1) throw new Error('429 RESOURCE_EXHAUSTED quota');
      return 'ok';
    }, 0);
    expect(calls).toEqual(['gemini-4-hydrogen', 'gemini-3.8-flash']);
  });
});

describe('audit-cloud-top: lọc nhiễu khung vệ tinh khi đo sai số mặt mây', () => {
  it('loại khung mây tầng cao (> observerAlt + 1500m) bị trộn vào cloudTopMedian_m kiểu Lảo Thẩn 26/10', async () => {
    const { cleanLowCloudTop } = await import('../scripts/audit-cloud-top');
    const res = cleanLowCloudTop({
      key: 'LAO_THAN',
      name: 'Lảo Thẩn (Y Tý)',
      date: '2026-10-26',
      verdict: 'SEA_MARGINAL',
      observerAlt: 2860,
      valleyElevation: 1800,
      cloudTopMedian_m: 4850,
      frames: [
        { vn: '04:30', top_m: 2840, emiss: 0.9 },
        { vn: '05:00', top_m: 2900, emiss: 0.9 },
        { vn: '05:30', top_m: 4850, emiss: 0.7 },
        { vn: '06:00', top_m: 5120, emiss: 0.8 },
        { vn: '06:30', top_m: 5300, emiss: 0.8 },
      ],
    });
    expect(res).toEqual({ top: 2870, contaminated: true, lowFrames: 2 });
  });

  it('bỏ fill âm -999 (tệp trước 05/10) và đòi ít nhất 2 khung mây thấp hợp lệ trên đáy thung lũng + 150m', async () => {
    const { cleanLowCloudTop } = await import('../scripts/audit-cloud-top');
    // chỉ 1 khung hợp lệ + các khung -999/null -> không đủ 2 khung, trả null (không lấy nhiễu đơn lẻ)
    expect(cleanLowCloudTop({
      key: 'PU_LUONG',
      name: 'Pù Luông',
      date: '2026-09-25',
      verdict: 'CLEAR',
      observerAlt: 1700,
      valleyElevation: 400,
      cloudTopMedian_m: -999,
      frames: [
        { vn: '04:30', top_m: -999, emiss: -999 },
        { vn: '05:00', top_m: -999, emiss: -999 },
        { vn: '05:30', top_m: 510, emiss: 0.4 }, // <= valley(400) + 150 -> chưa vượt sàn thung lũng
        { vn: '06:00', top_m: 2115, emiss: 0.5 }, // lẻ 1 khung duy nhất
        { vn: '06:30', top_m: null, emiss: null },
      ],
    })).toEqual({ top: null, contaminated: false, lowFrames: 1 });
  });
});

describe('cổng gió tách tầng (luật H, bác 28/11/2026): chỉ cảnh báo, không đổi kết luận', () => {
  // nắp ấm ở 1100-1550m, gió 925 lặng, 850 mạnh: lớp mặt mây -> 850 bền
  const windy = goldenNight({ wind925_dawn_max: 6, wind850_dawn_max: 45, t925: 14, t850: 16 });
  it('Ri khối tính được và lớp bền', () => {
    const d = decoupledCloudWind(windy, 600, 1000);
    expect(d).not.toBeNull();
    expect(d!.ri).toBeGreaterThanOrEqual(0.25);
    expect(d!.wind).toBeLessThan(45);
  });
  it('lớp không bền (850 lạnh hơn nhiều) thì không áp', () => {
    expect(decoupledCloudWind(goldenNight({ wind925_dawn_max: 6, wind850_dawn_max: 45, t925: 20, t850: 8 }), 600, 1000)).toBeNull();
  });
  it('mặc định: điểm và trạng thái y như không có luật H; chỉ thêm lời cảnh báo tan sớm', () => {
    // ca thật (dữ liệu thô UKMO Tà Xùa 27/11/2026, người đi thấy biển mây): gió 925 5,2 / 850 31 km/h
    const fx = JSON.parse(readFileSync('tests/fixtures/winddecouple-taxua-20261127.json', 'utf-8'));
    const a = scoreOneModel('ukmo_seamless', fx.ukmo, fx.ctx, '2026-11-27');
    const h = scoreOneModel('ukmo_seamless', fx.ukmo, fx.ctx, '2026-11-27', { windDecouple: true });
    expect(a.status).toBe('DISSIPATING');          // luật thật: gió 850 45km/h vẫn quyết
    expect(h.status).not.toBe('DISSIPATING');      // chứng minh bộ dữ liệu thử thực sự kích luật H
    expect(h.score).toBeGreaterThan(a.score);
    expect(a.reasons.some(r => r.includes('tan sớm'))).toBe(true);
  });
});
