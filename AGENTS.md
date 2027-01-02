# 🤖 AGENTS.md — CloudHunter AI System Architecture & AI Developer Guidelines

Tài liệu kiến trúc + quy tắc phát triển cho AI assistant (Claude, Gemini, Cursor...) tiếp tục
maintain **CloudHunter AI** — app dự báo biển mây cho núi cao Việt Nam.

> **Bản v5 (2026-08): tái kiến trúc lớn.** AI không còn tính điểm; mọi con số do
> `services/cloudScoreEngine.ts` tính deterministic. Dữ liệu giả (synthetic weather,
> consensus cứng 94%, tọa độ GPX bịa, fallback Y Tý ngầm) đã bị loại bỏ toàn bộ.
> **Engine 2.0 (18/8/2026):** profile 7 mực áp suất với geopotential THẬT, cloud cover
> từng tầng, boundary layer height đêm, mực đóng băng — xem mục Vật lý.
> **19/8/2026: 6 mô hình** — thêm JMA, UKMO 10km (lưới mịn nhất miễn phí, đủ 7 mực),
> ECMWF AIFS (model AI, id phải là `ecmwf_aifs025_single` — `ecmwf_aifs025` trả toàn null).
> KMA không phủ VN; CMA có trường mây không đáng tin (đã kiểm chứng) — KHÔNG dùng.

---

## 📌 Triết lý bắt buộc

0. **ĐỊNH HƯỚNG SỐ 1 CỦA DỰ ÁN (anh Phong chốt 19/11/2026, phiếu gcc29).** Lời anh, nguyên văn:
   *"định hướng đây là app cho dân du lịch, phượt muốn check các điều kiện thời tiết đặc biệt là biển
   mây và độ khó về mặt thời tiết, khí hậu của cung đường đi => CÁI NÀY QUAN TRỌNG NÊN HÃY GHI NHỚ VÀ
   ƯU TIÊN HÀNG ĐẦU TRONG DỰ ÁN"*. Nghĩa là: mọi việc được xếp hạng theo giá trị cho người đi phượt
   (biển mây ở điểm đến + thời tiết/độ khó của CẢ cung đường đi tới đó). Ba triết lý dưới vẫn giữ nguyên.
1. **Con số = code, tư vấn = AI.** Điểm số, trạng thái, LCL, mặt mây, ΔH, FSI, VRII... đều
   tính trong engine TypeScript thuần (test được, tái lập được). Gemini CHỈ viết lời bình
   từ kết quả engine và bị cấm sửa/bịa số (xem `NARRATIVE_SYSTEM` trong geminiService).
2. **Không bao giờ bịa dữ liệu.** Ngày ngoài phạm vi dự báo → `data_quality: NO_DATA`,
   trạng thái UNKNOWN, chỉ số N/A. "Fail-safe" nghĩa là app không crash và nói thật
   "chưa có dữ liệu" — KHÔNG phải sinh số giả. (Quy tắc này thay thế "Rule 2" cũ.)
3. **Mọi nguồn dữ liệu phải dán nhãn.** Địa danh: DB / GEOCODE / AI-ước-tính. Địa hình:
   HARDCODED / DEM. Từng ngày: FORECAST / UNCERTAIN / NO_DATA. Đồng thuận mô hình:
   tính thật từ dữ liệu từng mô hình, không có giá trị mặc định.


### 🧭 Luật cổng khi tự sửa engine (anh Phong uỷ quyền 18/10/2026)

Lời anh, nguyên văn: *"Phiên CloudHunter có quyền sửa, nhưng nói họ kiểm tra thật kỹ và nếu cần gọi
agent độc lập về chuyên ngành này kiểm định lại 1 lần trước khi sửa lớn, còn tinh chỉnh nhỏ theo dữ
liệu thực tế cung cấp thì k quá cần. tôi chỉ cần review lại theo 1 thời gian, tôi không phải chuyên
gia thời tiết nên hãy chọn cách nào mà có sự chính xác tự quyết tốt nhất và sát thực tế nhất"*

1. **Tinh chỉnh nhỏ** (nhập dữ liệu, công cụ đo, chữ hiển thị, hằng số phụ không quyết định lời
   khuyên): tự làm. Vẫn chấm trên toàn kho nếu có đụng tới số, và ghi vào `NHAT-KY-HIEU-CHINH.md`.
2. **Sửa lớn** gồm: đổi cấu trúc engine (`estimateCloudTop`, `combineModels`, các cổng trạng thái),
   đổi ngưỡng lõi (luật "đáng đi", biên ΔH, `observerInCloud`, thang gió), đổi trọng số chính của
   điểm, hoặc trọng số hoá mô hình. Bắt buộc theo thứ tự:
   a. Viết giả thuyết và phép đo TRƯỚC khi nhìn kết quả.
   b. Chấm luật cũ và luật mới trên **toàn kho bản chụp, cùng một mẻ dữ liệu**, tách theo nguồn sự
      thật. In danh sách mọi ca đổi kết luận, theo cả hai chiều.
   c. **Không được làm tăng BỎ SÓT** trên các ca người đi + Facebook. Nếu báo nhầm tăng thì phải nêu
      rõ đổi lấy gì. Ca dùng để nghĩ ra bản sửa không được tính là lợi ích của nó.
   d. Gọi **một agent độc lập** đóng vai chuyên gia khí tượng / vi khí hậu vùng núi để phản biện một
      lần. Đưa cho agent đó giả thuyết, số đo và danh sách ca đổi, nhưng không đưa kết luận mình mong
      muốn. Ghi lại từng ý phản biện và cách đã xử lý ý đó.
   e. Đổi `ENGINE_VERSION`, cập nhật AGENTS.md/README, rồi ghi một mục vào `NHAT-KY-HIEU-CHINH.md`
      để anh xem lại theo đợt.
3. **Không bao giờ:** chụp bù bản chụp, sửa nhãn sự thật cho vừa app, chỉnh `FB_MIN_CONFIDENCE` hay
   ngưỡng nào khác theo kết quả chấm.


### 🗺️ Toạ độ điểm — quy tắc bắt buộc khi thêm/sửa

- Toạ độ phải có **nguồn** ghi ngay trong comment (node OSM có tên, hoặc cực đại DEM có mốc đối chiếu).
- Chạy `npx vite-node scripts/snapshot-dem.ts` rồi `npm test`: lệch |khai báo − DEM| > 400m là **fail**.
- Không chắc thì gắn `needsReview: '<lý do>'` — điểm đó **bị loại khỏi bảng xếp hạng** và
  hiện cảnh báo khi phân tích. Thà nói "chưa chắc chỗ này" còn hơn dự báo tự tin cho nhầm nơi.
- Đỉnh núi: toạ độ = chóp, độ cao = số đo đã công bố (DEM 90m làm tù đỉnh nhọn 100–250m là bình thường).
  Bản/đèo/điểm ngắm: toạ độ = chính chỗ đứng, độ cao = **đúng DEM** (đừng lấy số quảng cáo du lịch).

## 📚 Chi tiết đã tách sang `docs/` (nguyên văn, không nạp sẵn)

Mục lục: đọc đúng tệp khi làm việc tương ứng. Không viết `@docs/...` trong tài liệu này (dấu `@` làm Claude Code tự nạp tệp).

- `docs/engine-2-2-den-2-6.md` - đọc khi sửa `cloudScoreEngine` phần mưa/nghịch nhiệt/mặt mây/bỏ phiếu mô hình (lịch sử 5 ca Tà Xùa, Suôi Thầu).
- `docs/vong-kiem-chung-va-facebook.md` - đọc khi chạy calibrate, nhập nhãn Facebook, hay hỏi nguồn sự thật nào đáng tin hơn (thứ bậc nguồn, nhãn FB từng ngày).
- `docs/engine-2-7-den-2-8.md` - đọc khi đụng luật đáng đi, bộ dò mây đội đỉnh, hoặc workflow vòng kiểm chứng GitHub Actions và lịch cron.
- `docs/ca-thuc-dia-thang-10.md` - đọc khi xét ca thực địa tháng 10, ngày diện rộng (giả thuyết A/B), mức điểm >= 65, kết quả đợt `estimateCloudTop` 30/10.
- `docs/bien-may-dien-rong-2026-12-05.md` - đọc khi nói tới ngày biển mây diện rộng, thẻ trang chủ, luật H, hay câu hỏi 'sao Skyradar đoán đúng hôm 05/12'.
- `docs/bien-may-dien-rong-2026-12-30.md` - đọc khi nói tới sáng 30/12, nắp nghịch nhiệt đo bằng trạm và bóng thám không, hay vì sao vệ tinh ghi sai độ cao mây (ge69d; engine không đổi).
- `docs/nhiet-giam-va-bien-may-2026-12-30.md` - đọc khi ai nói 'hôm qua lạnh đi 2-3 độ nên mai có biển mây', hay muốn dùng nắp ấm/nghịch nhiệt cấp ngày để đổi đáng đi (g0896: L1, L2, L3 đều TRƯỢT, app không đổi; L3 chấm lại một lần 01/03/2027 bằng `scripts/g0896/`).
- `docs/the-dien-rong-va-buoi-bo-sot.md` - đọc khi ai muốn dùng thẻ diện rộng để đổi lời báo từng điểm (đếm 24/12, g0f3a: KHÔNG đáng tin cho việc này, thẻ chỉ bật ở 26/86 buổi bỏ sót sau 20/10; `scripts/wide-card-count.ts`).
- `docs/kiem-chung-ngoai-mau-va-ve-tinh.md` - đọc khi so vệ tinh với người đi, nghi mẫu âm tính, lỗi PWA tự reload, hay số đo đầu tiên của luật đáng đi.
- `docs/engine-2-8-x-va-diem-needsreview.md` - đọc khi động tới biên ΔH, `observerInCloud`, gió tại chỗ đứng, hindcast, hay thêm/sửa điểm trong thư viện (30/11/2026: thêm 6 điểm từ bài FB sau khi anh xác minh, bỏ 2 điểm không rõ chỗ đứng; 03/12/2026: thêm MU_LA theo plus code anh gửi; 07/12/2026: thêm CHIENG_KHUONG, DEO_CON theo plus code; 08/12/2026: thêm DEO_TANG_QUAI; 09/12/2026: thêm BAN_SUNG_CAO_SON, PU_XEO, MUONG_TUONG_DUC_NHAN, SONG_MA_PHONG_SAI; 10/12/2026: thêm MOC_5_XIN_MAN; 11/12/2026: thêm TIEN_TAP_HOA_SIN_HO; 12/12/2026: thêm XOM_CHU_CAO_PHONG; 14/12/2026: thêm SAN_MAY_O_QUY_HO, VAY_RONG_XANH, NUI_MUOI; 18/12/2026: thêm CAN_CHUA_THIA_SANG; 22/12/2026: thêm SIN_SUOI_HO; 24/12/2026: dời DEO_KHAU_PHA, LANG_NHI về đúng chỗ đứng ngắm, xem NHAT-KY gd68a; 31/12/2026: thêm NGAI_THAU_TA_CU_TY theo plus code, CAO_SON_LAO_CAI theo toạ độ; 01/01/2027: thêm TA_DONG theo plus code, cách tìm chỗ bằng `tools/find-place.py`).
- `docs/do-chinh-xac-2026-12-26.md` - đọc khi hỏi app đúng bao nhiêu, còn thiếu dữ liệu gì, hay lộ trình tăng độ chính xác (gc154).
- `docs/rang-buoc-vat-ly.md` - đọc TRƯỚC khi sửa vật lý engine (nghịch nhiệt, mực áp suất, estimateCloudTop, BLH, gió theo zone, mùa, ensemble).
- `docs/luong-du-lieu-file-chinh-backlog.md` - đọc khi cần bảng file chính, luồng dữ liệu v5, hoặc backlog.
- `docs/cung-duong-kiem-chung.md` - đọc khi đụng ngưỡng độ khó cung đường, bản chụp tuyến, hay có báo cáo chuyến đi thật.
- `docs/tong-hop-ca-va-hoc-tu-du-lieu.md` - đọc khi gom ca lẻ thành đợt sửa engine, khi nghĩ tới machine learning, hoặc mở đợt FOG (lịch chốt trước: >= 15 ca FOG-bỏ sót hoặc 15/12/2026).
- `docs/ban-tuan-theo-lead.md` - đọc khi ai đó nói "dự báo 7 ngày đúng hơn" hay muốn dùng bản tuần để đổi đáng đi (đo 30/11: lead xa không có kỹ năng, chỉ báo ✓ nhiều hơn; hướng A đăng ký trước trong NHAT-KY).
- `docs/skyradar-doi-chung.md` - đọc khi so với đối thủ skyradar.vn, hoặc chạy `tools/skyradar-shadow.py` (chụp phán quyết biển mây của họ để đối chứng; KHÔNG dùng làm nhãn sự thật).
- `docs/kiem-toan-doc-lap.md` - đọc khi định chạy lại một agent độc lập soát toàn app (cách chạy + prompt; đã chạy 02/12/2026 bằng Gemini 4 Neon).
- `docs/kiem-toan-ket-qua.md` - đọc khi sửa lỗi từ đợt kiểm toán 02/12 (phát hiện đã tự đo lại, loại, thứ tự; báo cáo nguyên văn ở `docs/kiem-toan-2026-12-02-bao-cao.md`).

`services/routeService.ts` + `components/RouteWeather.tsx` (19/11/2026, phiếu gcc29, định hướng số 1): thời tiết + độ khó CUNG ĐƯỜNG.
OSRM công khai (tuyến) -> Elevation API (<= 100 điểm, 1 call) -> Open-Meteo đa toạ độ có `elevation=` (1 call, ~16 điểm x 8 biến,
past_days=3 cho mưa 72h). Ngưỡng tham khảo gom ở `TH`, có nguồn; ô tô bỏ cảnh báo lạnh/gió cấp 5. Giờ đi qua theo tốc độ TB người
dùng chọn, KHÔNG theo giờ OSRM (đo 19/11: Hà Nội - Tà Xùa OSRM báo 2h47 cho 203 km). Thiếu dự báo giờ đó -> điểm "chưa có dự báo",
không bịa. `summarizeDay` = Tóm tắt ngày tại đích (dùng `destOm`, không gọi thêm API; mây theo buổi là TỔNG MÂY, không phải biển mây). Là tính năng UI: không tham gia điểm/trạng thái/đáng đi. Test: `tests/route.test.ts`.
Vòng 2 (19/11/2026): xe máy -> Valhalla FOSSGIS (`fetchValhallaMoto`, use_highways 0.5: đo 0 cho tuyến vòng 425 km thay vì 224;
điều khoản: ghi công OSM + link fixthemap luôn hiện, <= 1 yêu cầu/giây, script Node phải `setFetchHeaders` UA nêu tên app), lỗi thì OSRM
+ `fallbackNote` "TUYẾN Ô TÔ"; có thu phí -> `cautionNote`. `fetchRoadDistances` = OSRM table (<= 99 đích/lần, cache 24h) cho km đường
trong TonightRanking. `dawnHours` = bảng 4-9h tại đích dùng luật cung đường, KHÔNG phải điểm biển mây theo giờ (engine chỉ có theo ngày,
đừng bịa). Đổi luật `assessPoint`/`TH` thì tăng `ROUTE_RULES_VERSION`. `scripts/snapshot-routes.ts` chụp 8 tuyến cố định (thứ 8 = Sa Pa - đèo Ô Quy Hồ, 19/11, để ghép nhãn FB) mỗi tối (bước phụ
trong job snapshot) vào `data/observations/<D>-routes.json`; bộ tuyến chỉ THÊM không sửa; cách chấm: `docs/cung-duong-kiem-chung.md`.
Vòng 3 (19/11/2026): `planRoute(..., onStep)` báo 3 bước cho thanh tiến độ; `getJson` trần `FETCH_TIMEOUT_MS` 30 s (AbortController),
lỗi HTTP qua `httpErrorText` (429 nói rõ là giới hạn theo mạng). `compactRoute` = dạng gọn dùng chung cho bản chụp và tuyến người dùng
(`saveUserRoute`/`loadUserRoutes`/`exportUserRoutesJson`, key `ch-user-routes-v1`, tối đa 50, làm tròn 0,01°, chỉ trong máy).
Chân trang `footer-credits`: ghi công OSM/FOSSGIS/Open-Meteo + GitHub Issues + email liên hệ (thêm 19/11 bởi phiếu g35fa, commit ca740b1).
Vòng 4 (19/11/2026): KHÍ HẬU THEO THÁNG. `scripts/climate-monthly.ts` tính sẵn từ Open-Meteo archive-api (ERA5/ERA5-Land 2016-2025,
4 biến ngày, ~104 lượt quy đổi/vị trí) cho đích + mốc dọc 8 tuyến (`scripts/fixed-routes.ts`, dùng chung với snapshot-routes; mốc 40 km
+ điểm cao nhất) rồi các điểm thư viện -> `public/climate/monthly-v1.json`. Có `--budget` (mặc định 5.000/lần, chung IP với job chụp đêm),
`--pace`, đệm thô ở `~/.cache/cloudhunter-climate`: chạy lại là nối tiếp; mục chưa lấy/lỗi ghi vào `missing` của tệp và in ra, mã thoát 3.
Workflow `climate.yml` (vòng 5): chạy tiếp trên Actions (IP khác máy nhà), `--budget 6000 --pace 100`, không có đệm thô nên dùng lại vị trí từ tệp cũ khi `samePlace` (cùng toạ độ 1e-4°, cùng độ cao), mốc tuyến đọc `data/climate-route-points.json`; bot commit rồi `gh workflow run deploy.yml` (push bằng GITHUB_TOKEN không kích `on: push`); hết mục thiếu (trừ 'thiếu số mưa') thì tự `gh workflow disable`; không thêm được vị trí nào thì job ĐỎ. Lượt đầu 19/11/2026 (run 44477129242, 55 phút): 54 vị trí mới, đủ 89/89, `missing` = 0, tốn ~5.635 lượt, 9 lần 'fetch failed' đều tự thử lại được; lịch đã tự tắt. Thêm điểm thư viện mới thì `gh workflow enable climate.yml` rồi `gh workflow run climate.yml`. Bước 'Còn vị trí chưa lấy' đếm cả điểm trong `data/spots.json` chưa có `sp:<key>` (vá 30/11/2026: bản cũ chỉ đếm `missing`, báo thiếu 0 rồi tự tắt, nên BEST_VIEW_SAPA, DOI_BO_SAPA từ 27/11 và 6 điểm 30/11 không có khí hậu).
`services/climateService.ts`: `aggregateMonthly` (thiếu số không coi là 0), `seaSeason` (người đi > FB > vệ tinh, `SEA_MIN_N` 5 chốt trước),
`routeClimate` (mỗi điểm mẫu lấy mốc gần nhất <= 30 km, chỉ số lấy nơi nặng nhất), ngưỡng `CTH` có nguồn (mưa/lạnh dùng lại `TH`; rét đậm/hại
KTTV; "ẩm suốt ngày" RHmin >= 90 là chỉ báo ĐOÁN thay sương mù). UI: ngày đi > hôm nay + 6 thì khối khí hậu thay phán quyết dự báo.
Không tham gia điểm/trạng thái/đáng đi; không đổi `ROUTE_RULES_VERSION`.
Vòng 5 (19/11/2026): ĐỘ ỔN ĐỊNH DỰ BÁO. `services/stabilityService.ts` (Open-Meteo Previous Runs, 1 call/điểm đích, đệm 60 phút, chỉ tải khi người dùng mở khối `ForecastStability` trong RouteWeather, data-testid `forecast-stability`): so 3 lần chạy (mới nhất, cũ hơn ~1 và ~2 ngày) x 4 mô hình về mưa cả ngày và tổng mây 05-07h. BẪY ĐÃ ĐO: `<var>_previous_dayN` = N x 24h TRƯỚC GIỜ HIỆU LỰC nên cột N nhỏ hơn số ngày còn lại chỉ chép lần chạy mới nhất (đo 19/11 ECMWF Tà Xùa 22/11 06h: day0..3 = 30, day4 = 51, day5 = 56); phải chọn N = L+k (`prevColumn`). `cloud_cover_low/mid` toàn null ở endpoint này nên KHÔNG dùng mây thấp; `api.open-meteo.com` cũng trả null cho previous_day. Ranh giới lớp có nguồn, luật gộp là quy ước chốt trước (xem đầu tệp). Là UI: không tham gia điểm/trạng thái/đáng đi. `RoutePlan.fetchedAt` = lúc tải thật dự báo dọc tuyến (hiện "Dự báo tải lúc"). Gói gộp 4 mô hình từng HTTP 500 sau 32 s (đo 19/11 15:11, gọi lại 1,4 s) -> `fetchStability` gọi riêng từng mô hình rồi `mergePerModel` (gọi riêng thì khoá KHÔNG có hậu tố mô hình), thiếu mô hình nào thì hiện cảnh báo. Test: `tests/stability.test.ts`.
Vòng 6 (19/11/2026): DÔNG + SẠT LỞ DỌC TUYẾN, khối `StormSlide` (data-testid `route-storm`, `storm-segments`, `storm-points`, `route-slide`), tải khi mở.
`services/stormService.ts`: 1 call Open-Meteo forecast đa toạ độ, 4 mô hình (ECMWF IFS/GFS/ICON/UKMO; JMA không có cape), biến `cape,weather_code,precipitation`;
gói gộp lỗi thì gọi riêng từng mô hình (`mergeModels`, khoá gọi riêng không có hậu tố). Thang CAPE NWS/SPC có link trong tệp; luật gộp NONE/LOW/MED/HIGH là
QUY ƯỚC chốt trước, đổi thì tăng `STORM_RULES_VERSION`. `services/slideService.ts`: QĐ 18/2021/QĐ-TTg Điều 46 + Bảng 6 (chép nguyên `SLIDE_TABLE`, đã đối chiếu
lời văn), báo khoảng cấp KV1-2/KV3-4 vì không có bản đồ vùng nguy cơ; ngày mưa >= 1 mm và cổng >= 300 m là quy ước app. `PointWx.rainPrior` = 3 khối 24h
trước `rain24h` (không đổi `assessPoint`, không đổi `ROUTE_RULES_VERSION`). Bản chụp tuyến ghi thêm `stability` (ngày đích D..D+5 kèm `leadDays`), `storm`,
`slide`; phần phụ lỗi -> `<phần>Error` + mã thoát 3. Cách chấm chốt trước: `docs/cung-duong-kiem-chung.md` mục 6-8. Test: `tests/storm-slide.test.ts`.
Vòng 7 (19/11/2026): (1) `ROUTE_RULES_VERSION` = `route-1.2`: cờ `landslide` trong `assessPoint` dùng CHÍNH `slideRiskQD18` (một nguồn với khối
chi tiết): LEVEL -> landslide 3, NO_PRIOR -> landslide 2, 50-100 mm/24h -> rain 1 (50 mm = "mưa to", QĐ 18 Điều 3 khoản 17); ánh xạ mức là quy ước.
Mốc 72h >= 150 mm và `TH.R72_HARD` đã BỎ (không nguồn); `rain72h` chỉ là dữ liệu thô. Khí hậu tháng bỏ "đợt 3 ngày >= 150 mm" (`r3Years` chỉ còn trong
tệp cũ, bị bỏ qua), `routeClimate` trả `d100` (ngày >= 100 mm). `SLIDE_MIN_ELEV` export từ slideService (routeService import, không vòng ngược).
(2) Tuyến chưa tới đích: `RouteGeom.endGapKm` = km chim bay điểm cuối tuyến -> đích; > `END_GAP_WARN_KM` 0,5 km (quy ước) thì `endNote` (data-testid
`route-end-gap`) và ĐÍCH được thêm làm 1 toạ độ vào cùng lần gọi cao độ + dự báo, nên `RoutePlan.destOm`/`destElev` là TẠI ĐÍCH (Tóm tắt ngày, giờ
rạng sáng, độ ổn định dùng `destElev`). Đổi `search_radius`/costing không cứu được (OSM không có đường). `scripts/check-route-ends.ts` in 8 tuyến cố
định (độ cao qua Valhalla /height, KHÔNG Open-Meteo); đo 19/11: Pù Luông hở 2,32 km, Bạch Mã 2,26 km. Bản chụp ghi `endGapKm`, `endNote`, `destElev` từ bản 21/11 (snapshot-routes nay lấy nguyên `...compactRoute`).
(3) `scripts/count-calls.ts`: `countCallsAs('<script>')` ở đầu snapshot-forecast/-week/-routes, climate-monthly, regional-days, check-route-ends bọc
`globalThis.fetch`, in khi thoát `[đếm gọi mạng] nguồn=<script>: <máy chủ> n lần (k hỏng) (~w lượt quy đổi)`; `w` là ước theo công thức Open-Meteo.
Test: `tests/count-calls.test.ts`, `tests/route.test.ts` (mục vòng 7). Cách chấm: `docs/cung-duong-kiem-chung.md` mục 8-9.
Nguồn BÓNG FB_DISCOVER (30/11/2026, phiếu g148e): bộ thu khám phá (Google -> bài FB mọi nơi, 16 truy vấn, <= 36 bài, có reel) + bộ gắn nhãn LLM-mô-tả/cổng-code lọc bài bán hàng/ảnh không ngày; nhập bằng `scripts/import-fb-discover.ts` vào `data/observations/fb-discover-reports.json`; calibrate in riêng, KHÔNG trộn vào số chính tới khi đạt luật thăng hạng chốt trước (`scripts/fb-discover.ts`, NHAT-KY 30/11) và anh duyệt. Test `tests/fb-discover.test.ts`. Chi tiết `docs/thu-thap-bang-chung-hang-ngay.md`. Cổng v2 (14/12/2026, gf580): bài bán phòng/tour, tổng hợp tin CÓ GHI NGÀY cũng được lấy; nhãn chỉ từ loại bài đó mang `sellerOnly` và calibrate in riêng. Cùng ngày (gdf1f): thêm đọc trang công khai không đăng nhập, xem cuối doc đó.
Nhãn Facebook cho cung đường do bộ thu FB (ngoài repo) gắn bằng luật chữ, không LLM; tóm tắt số ở `docs/cung-duong-kiem-chung.md` mục 2.
Shadow skyradar: job `skyradar` (cùng cron snapshot) chạy `tools/skyradar-shadow.py` -> `data/skyradar-shadow/<YYYY-MM-DDTHHMM>.json`
(mã thoát 0/3/1, thiếu thì job ĐỎ); `scripts/shadow-contrast.ts` in bảng đối chứng trong calibrate, luật chọn bản chụp chốt trước, không chỉnh.

Mượn module nhánh agy (19/11/2026, phiếu g95c6, đăng ký trước + kết quả trong `NHAT-KY-HIEU-CHINH.md`): (1) luật độ khó cung đường
`routeDifficulty.ts` KHÔNG mượn, route-1.2 giữ nguyên (đi trong mây kiểu LCL thêm 6 báo nhầm sương; gió lùa xe máy chưa đủ nhãn; mưa giờ 1/4/10 mm
không xác suất qua cổng trên chuỗi gần phân tích nhưng phản biện chặn vì đổi ba thứ một lúc và tập chấm thiên vị chống nhánh xác suất; hai biến thể
con chấm lại trên bản chụp tuyến có lead từ 21/11). Công cụ: `scripts/score-agy-route.ts`. (2) `services/astroService.ts` chuyển suncalc ->
astronomy-engine (cách gọi suncalc cũ cho trăng lặn lệch trung vị 52 phút, 48/48 điểm-ngày so USNO; astronomy-engine <= 1 phút); AnalysisResult
tải lười mô-đun này. Test đối chiếu USNO trong `tests/engine.test.ts`. Không gộp khung 8 mực vệ tinh (phương án B, anh không chọn).

Cổng BÓNG khung 8 mực của agy (19/11/2026, phiếu gd355; đăng ký trước 3788b79 trong `NHAT-KY-HIEU-CHINH.md`: giả thuyết, cổng G = đáng đi VÀ agy != khong, tiêu chí K1-K6, X=25, quy tắc thiếu dữ liệu): `services/agyCloudSea.ts` = bản chép NGUYÊN VĂN `cloudSea.ts` v1.0
của agy (không sửa); `services/agyGate.ts` đưa dữ liệu bản chụp xếp hạng (GFS+ICON+UKMO, 7 mực, KHÔNG thêm lượt gọi API) vào đó; kết quả ghi thành cột `agyGate` của MỖI điểm trong `data/observations/<D>-forecast.json` mới (`{ver, ketLuan, xacSuat, doDongThuan, soMoHinh, soGio, gioTot}` hoặc `{ver, error}`).
Là BÓNG: không tham gia điểm/trạng thái/đáng đi/thứ hạng (test `tests/agy-gate.test.ts` so kết quả xếp hạng có và không có cổng, đột biến đã bắt được). Không vá bản chụp cũ, không chụp bù. Chấm MỘT lần khi FIELD >= 30 điểm-ngày mới hoặc 20/12/2026 bằng `scripts/score-agy-gate.ts`
(trước ngày chấm chỉ in đếm; xem sớm phải `--xem-trung-gian` và bị ghi `data/agy-gate-runs.log`). Đạt hết tiêu chí cũng chỉ là đủ điều kiện ĐỀ XUẤT bật: bật vào kết quả thật là sửa lớn (Luật cổng + anh duyệt + đổi `ENGINE_VERSION`). Không đổi cổng/ngưỡng theo kết quả.

Vòng TỰ ĐO / BẬT CỜ / TỰ LÙI cho cổng bóng (19/11/2026, phiếu g2448; đăng ký trước 4ec0db6 + sửa sau phản biện 824f85b trong `NHAT-KY-HIEU-CHINH.md`; thay luật "chấm một lần, không tự bật" của gd355): `scripts/agy-gate-loop.ts` + `tools/doichieu-local.sh` + timer user `cloudhunter-doichieu` (23:40 VN, Persistent, dùng clone của kênh chụp). Mỗi đêm đọc kho (0 gọi mạng, 0 LLM), ghi `data/agy-gate-doichieu.json/.md` (n, đếm thô; số phụ thuộc cổng CHỈ in khi đủ điều kiện chấm = `isReady`: FIELD >= 30 điểm-ngày VÀ >= 10 ca CÓ, hoặc từ 20/12/2026). "Tự điều chỉnh" = đổi MỘT cờ `data/agy-gate-flag.json` (`enabled`, mặc định false): lượt quyết định L0, +14, +28 ngày (tối đa 3); BẬT khi mọi K1-K6 DAT ở HAI lượt liên tiếp; có K TRUOT thì khoá (cờ tắt); sau bật tự LÙI + khoá nếu R1 (ca CÓ của FIELD bị loại ở >= 2 ngày khác nhau), R2 (một ca người đi bị loại) hoặc R3, chỉ trong 60 ngày. Cờ bật: `worthGoing` hiển thị = `worthGoingBase && agyGate != khong` (chỉ HẠ), bản chụp ghi cả `worthGoingBase`; mọi phép chấm đọc `worthGoingBase ?? worthGoing`. Phép đo rỗng/hụt/> 10% điểm lỗi/bản chụp cũ > 3 ngày = LỖI ĐO (thoát 1, tin đỏ qua bao_chung, KHÔNG đổi cờ, không tiêu lượt). Không tự dò ngưỡng, không đổi tiêu chí. Cờ đổi thì commit + `gh workflow run deploy.yml` + một dòng vào NHAT-KY + tin "cần xem". Bộ đệm xếp hạng trong localStorage khoá thêm theo cờ. Test: `tests/agy-gate-loop.test.ts` (đột biến 3 nhánh từ chối/bật/tự lùi + lỗi đo + mẫu nhỏ). Đọc kết quả: `data/agy-gate-doichieu.md`. D2a/D2b `routeDifficulty` KHÔNG nằm trong vòng này (cần Open-Meteo historical + nhãn đường).

Dòng "nhìn nhanh" (12/12/2026, phiếu gd21a): `services/quickGlance.ts` + `data-testid="quick-glance"` trong thẻ ngày đang mở, trên lưới chỉ số: mưa 04-09h (mm, kèm % kịch bản nếu có ensemble), mây thấp %, nhiệt - điểm sương đáy thung lũng. CHỈ hiển thị số engine đã tính, thiếu thì ghi "chưa có"; KHÔNG vào điểm/trạng thái/đáng đi; không thêm lượt gọi API (xác suất mưa theo giờ không có trong dữ liệu nên dùng % kịch bản ensemble). Test `tests/quick-glance.test.ts`.

Cột `rhMorn` (12/12/2026, phiếu g61ca): bản chụp ghi % ẩm 2 m đáy thung lũng 07-09h (trung vị mô hình), CHỈ ghi, không vào điểm/trạng thái/đáng đi; dữ liệu cho giả thuyết HM + `learner-v2` đăng ký trước trong `NHAT-KY-HIEU-CHINH.md` 12/12 (ngưỡng 75, chấm một lần, không vá bản cũ). Test `tests/rh-morn.test.ts`.

Bản BÓNG HỌC mỗi đêm `learner-v1` (10/12/2026, phiếu g43df, anh duyệt hướng gd414; đăng ký trước 21e28e2 trong `NHAT-KY-HIEU-CHINH.md`): `scripts/learner-core.ts` (thuần: 5 đặc trưng engine đã tính, hồi quy logistic ridge, đi-tiến không rò rỉ, tiêu chí K1-K6) + `scripts/learner-loop.ts` + `tools/learner-local.sh` + timer user `cloudhunter-hoc` (23:50 VN, sau vòng đối chiếu agy). Mỗi đêm học trên nhãn người đi + FB (luật calibrate, không vệ tinh) tới hôm nay, đoán bản chụp ngày mai TRƯỚC khi có nhãn, NỐI vào `data/learner/predictions.jsonl` (không sửa dòng cũ); chấm ngoài mẫu khi nhãn tới; `data/learner/doichieu.md` là bảng đọc, `curve.json` là đường học hồi tố (chỉ để xem, không làm căn cứ bật). Là BÓNG: không vào điểm/trạng thái/đáng đi/thứ hạng, không có cờ tự bật. Đủ điều kiện chấm (>= 40 dòng, 14 ngày, 8 dòng KHÔNG) và K1-K6 đạt liên tiếp >= 7 ngày chỉ là đủ điều kiện ĐỀ XUẤT; bật vào kết quả thật là sửa lớn (Luật cổng + anh duyệt). Số đầu tiên (hồi tố 10/12, 118 dòng): Brier 0,174 so với nền 0,172, báo nhầm 0,92 - chưa học được gì hơn tỉ lệ nền, đúng như dự kiến vì lớp KHÔNG chỉ 28 dòng. Đừng chỉnh đặc trưng/lambda/ngưỡng theo kết quả (muốn đổi: `learner-v2`). Test `tests/learner.test.ts` (đột biến rò rỉ đã bắt được).

Đợt "cổng đọc mực thấp hơn chỗ đứng" (02/12/2026, phiếu gdc20): H2 'bỏ mực áp suất thấp hơn chỗ đứng > 100m khỏi `observerInCloud`' ĐÃ BỊ BÁC (cứu Tà Xùa 02/12 nhưng 9 dòng khác chính xác 22%, 0 ca người/FB). Cờ `observerBelowMax` + `scripts/study-observer-below.ts` chỉ để đo, mặc định tắt; đừng thử lại cùng luật. Chi tiết `NHAT-KY-HIEU-CHINH.md` 02/12.

Giả thuyết M "mưa cả ngày hôm trước => sáng sau biển mây diện rộng" (02/12/2026, phiếu g2598) ĐÃ BỊ BÁC: ECMWF báo mưa >= 6 giờ ban ngày ở >= 2/4 cụm vào 44/62 ngày mùa mây, ngày diện rộng khi bật 9% so với 39% khi tắt (ngược chiều); bản Hà Nội 19% so với 17%. Đừng thử lại cùng luật. Giả thuyết N (tầng thấp bão hoà + tầng giữa quang) đã chấm 26/12/2026 (gc154): BÁC. `scripts/rain-day-before-study.py`, chi tiết `NHAT-KY-HIEU-CHINH.md` 02/12.

**Ngày diện rộng giống sáng 05/12** (05/12/2026, phiếu g737d, `scripts/analog-g737d/`, `scripts/analog-truth-g737d.py`, báo cáo `tep-gui/20261205-bien-may-dien-rong.md`): kiểu 'hồi ẩm sau gió mùa, nắp khô ấm gió tây' (tầng thấp bão hoà, RH700 khô, khí áp tụt); ngày giống nhất 16/11, 03/12, 25/10, 02/12. Giả thuyết H (mây thấp đêm 4 ô núi >= 45% và RH700 < 50%) đăng ký trước, đã chấm 26/12/2026 (gc154): BÁC. Engine không đổi.

Đợt "cổng gió tách tầng" (28/11/2026, phiếu gb6fe, VIỆC 3 ý 2): luật H (gió trong lớp mây thay gió 850 khi lớp mặt mây -> 850 có Ri khối >= 0,25) ĐÃ BỊ BÁC sau phản biện dù qua 3 tiêu chí hình thức: lợi chính danh 1 ca người đi, 25 ca vệ tinh nhầm thêm, Ri khối lớp dày quá dễ dãi, lỡ gộp cả việc bỏ nhánh gió đỉnh cao. Còn lại: `decoupledCloudWind` sinh dòng cảnh báo "gió 850 trên nắp, có thể tan sớm, lên trước 8h" (không đổi điểm/trạng thái/đáng đi); cờ `windDecouple` (mặc định tắt) + `scripts/ab-winddecouple.ts` chỉ để đo. Biến thể H' (NHAT-KY 28/11) chỉ được chấm trên nhãn MỚI.

Đợt "gió đỉnh cao đo ở lớp mây" H-ĐC (13/12/2026, phiếu gb1c8): đỉnh >= 2.200 m đứng trên mặt mây thì lấy gió ở mặt mây. BÁC trong mẫu (bắt thêm 8 ca người/FB, nhưng báo nhầm vệ tinh +48%, trần đăng ký 10%). Cờ `windAtCloudTop` mặc định tắt, chỉ để đo (`scripts/ab-windtop.ts`); chấm ngoài mẫu một lần 15/02/2027. Đừng bật trước ngày đó.

Đợt FOG (24/12/2026, phiếu g6fce; đăng ký trước a37008c): app sót 97/134 buổi biển mây có người đi/FB xác nhận, 32 vì FOG. Hai luật đều KHÔNG nhận: Hb `observerInterp` (nội suy RH/mây đúng cao độ đứng) BÁC, trượt T2 và T5;
Ha `cloudTop.capAtBase` (nắp ở chân nghịch nhiệt) đạt hình thức nhưng chỉ cứu 1 ca app sót thật và đưa mặt mây xa vệ tinh hơn (0/27 dòng gần hơn). Cờ mặc định tắt, chỉ để đo (`scripts/fog-count.ts`, `scripts/ab-fog.ts`); đừng thử lại cùng luật.
Đợt sau cần ca KHÔNG biển mây ở điểm < 2.400 m trước (mới có 6, đều Tà Xùa) và chỉ tính lợi khi bản chụp thật sự sót. Chi tiết `NHAT-KY-HIEU-CHINH.md` 24/12.

Đợt "mặt đất mô hình" (25/12/2026, phiếu g8962, Khau Phạ 24/12): app báo mù vì cả 3 mô hình đặt lớp ẩm 94-99% ở 850 hPa (~1.535 m), trên chỗ đứng 1.282 m;
đất ô lưới ở đó 1.298-1.503 m. Hai luật N0 (bỏ mực dưới đất mô hình) và N1 (đặt lớp sát đất lại lên đáy thật) đều BÁC trên 1.135 điểm-ngày; engine không đổi.
Đất ô lưới cao là nét riêng Khau Phạ (3 trong 6/67 lượt FOG sót). N1 chỉ được chấm lại trên nhãn từ 25/12. Công cụ `scripts/ab-nen.ts`, chi tiết `NHAT-KY-HIEU-CHINH.md` 25/12.

Đợt "dự báo tại điểm thung lũng" (19/11/2026, ý b skyradar): luật "điểm DEM thấp nhất trong 20 km" ĐÃ BỊ BÁC (báo nhầm 419 -> 612,
bootstrap ngày [-241, -143]); đừng thử lại cùng luật chọn điểm. Đợt sau nếu làm thì theo đề xuất phản biện trong `NHAT-KY-HIEU-CHINH.md`
(vùng nhìn thấy, cùng lưu vực, 3-8 km, khác ô mô hình, kiểm cơ chế đầu vào trước). Công cụ: `scripts/replay-valley.ts`, `scripts/ab-valley.ts`.

`components/SnapshotHistory.tsx` (17/11/2026): nút "Bản chụp dự báo hằng ngày" đọc `data/observations/<ngày>-forecast.json` qua raw.githubusercontent.com (kho public, CORS mở), chỉ đọc. Đổi tên kho/nhánh hoặc chuyển kho private thì tính năng này hỏng.

Kênh chụp thứ hai (17/11/2026, phiếu gb369): `tools/snapshot-local.sh` + `~/.config/systemd/user/cloudhunter-snapshot.{service,timer}` chạy trên máy anh, dùng bản clone riêng (không đụng thư mục làm việc), commit "[máy nhà]" thẳng lên main. KHÔNG bao giờ `--force`. Bản 17/11 chụp lúc ~01:23 sáng 17/11 (lead ~3,5h; GitHub nổ trễ lúc ~01:50, sau máy nhà, chỉ ghi được bản tuần vì bản chính đã có), vẫn trước rạng sáng nhưng ngắn hơn bản thường.
Nhánh 429-THEO-NGÀY (28/11/2026, phiếu g2a0b; tối 27/11 cả 19:30 lẫn 22:30 hỏng vì IP nhà hết hạn mức ngày Open-Meteo): sau mỗi lần chụp hỏng, script dò 1 lượt rẻ; thân phản hồi có "Daily API request limit" thì KHÔNG thử lại nữa mà `gh workflow run verify-loop.yml -f job=snapshot -f date=$D` (không kích trùng nếu đã có lượt verify-loop đang chạy/chờ) rồi chờ tối đa 40 phút cho `$D-forecast.json` lên origin/main; chỉ đỏ khi Actions cũng không ra tệp. 429 theo phút giữ đường thử lại cũ. Test `tests/snapshot-local.test.ts` (kho git tạm, npx/gh/lượt dò giả; đột biến bỏ nhánh thì đỏ). Script phân tích/replay chạy ở máy nhà vẫn ăn chung hạn mức ngày của IP: tránh chạy đợt lớn sau ~17:00 VN.

Bóng 6 mô hình bản chụp tuần (27/11/2026, phiếu gf1b7, đăng ký trước trong `NHAT-KY-HIEU-CHINH.md`): `scripts/snapshot-week.ts` gọi `rankSpotsForWeekWithShadow` (1 call 6 mô hình `WEEK_SHADOW_MODELS`, ~1.279 lượt quy đổi). `weekDaysFromBlock` tính trường hiển thị CHỈ từ `RANK_MODELS` (3 mô hình, y hệt app), cột `shadow` từ cả 6. Bóng lỗi -> lùi về 3 mô hình + `shadowError`. Không tham gia bảng/điểm/đáng đi; đổi bảng sang 6 mô hình là sửa lớn. Test `tests/week-shadow.test.ts`.
Nhịp gọi bóng (04/12/2026, phiếu g2efe): 28/11 - 02/12 mất bóng vì gọi chưa tới 2 giây sau bản chính (~800 lượt quy đổi, hạn mức 600/phút) nên 429.
`scripts/week-shadow-load.ts` nghỉ 75 s trước lượt đầu, thử 3 lượt, hết mới lùi về 3 mô hình (`--can-bong`: không lùi, thoát 1). `snapshot-local.sh` đẩy bản
chính trước, rồi bản tuần; hỏng thì nhờ Actions, cuối cùng mới chụp 3 mô hình; lượt 22:30 bù bản tuần còn thiếu. Đủ 21 ngày có bóng sớm nhất 22/12/2026.
Test `tests/week-shadow-load.test.ts`, `tests/snapshot-local.test.ts`.

Đợt "đếm mặt mây" luật U (26/12/2026, phiếu gc154): chấm một lần trên ngày để riêng 01-26/12 (79 nhãn): bắt 9 -> 37 trên 69, nhầm 0 -> 1 trên 10; trượt T3, T4 chốt trước nên
app GIỮ luật cũ. `services/worthRule.ts` chỉ để đo (test chặn app dùng). Vòng 2 đăng ký trước, chỉ nhãn từ 27/12/2026, đủ >= 10 KHÔNG và >= 30 CÓ, sớm nhất 15/01/2027.
Đo lại: `npx vite-node scripts/holdout-compare.ts` (nhãn đóng băng `data/holdout/`, 0 gọi mạng) -> `public/accuracy/compare-v1.json` -> trang `components/AccuracyCompare.tsx`
(nút "App đoán đúng tới đâu?" ở trang chủ, tải khi mở; đừng gõ kết quả bằng tay). Cùng đợt đã chấm và ĐÓNG: N, H, bóng 6 mô hình bản tuần, hướng A. Test `tests/accuracy.test.ts`.

Dòng "Thử nghiệm" theo luật U (26/12/2026, phiếu g5f6b, anh duyệt; vì thế câu "test chặn app dùng" ở trên nay có MỘT ngoại lệ): `services/trialVote.ts` + `components/TrialVoteNote.tsx`,
nằm ngay dưới thẻ phán quyết ở trang kết quả. Chỉ `FANSIPAN`, `TA_XUA_SON_LA` (khai một chỗ: `TRIAL_SPOTS`), chỉ sáng mai, chỉ khi U báo nên đi; còn lại KHÔNG hiện gì.
Tự tải 3 mô hình ở đáy thung lũng y như lúc chấm; đừng lấy trạng thái 6 mô hình của trang kết quả đưa vào U. Chỉ hiển thị: không vào điểm/trạng thái/đáng đi/thứ hạng/AI
(`tests/accuracy.test.ts` quét mọi tệp app). Công tắc duy nhất: `enabled` trong `data/trial-vote-flag.json`; vòng 2 trượt thì tắt và ghi `denBuoiSang`.
Nhãn từ buổi sáng 27/12/2026 ở hai điểm này là "đã có dòng thử nghiệm" (`underTrial`), khi chấm vòng 2 phải in tách ra. Test `tests/trial-vote.test.ts`.

Nguồn ngoài Facebook + bảng nguồn (27/12/2026, phiếu g521f): bộ thu (ngoài repo) quét trưa 12:30 và tối 20:30, mỗi lượt gọi `tools/nguon-local.sh` (bản clone riêng `~/.local/share/cloudhunter-nguon`,
không `--force`) để đẩy `data/observations/sources-status.json` và nhãn `web-discover-reports.json` (`scripts/import-web-discover.ts`). Nhãn WEB_DISCOVER là NGUỒN BÓNG như FB_DISCOVER: cùng cổng, cùng luật thăng hạng,
calibrate in riêng, không vào điểm/trạng thái/đáng đi. Khác FB: giữ đường dẫn bài (đã bỏ tên tài khoản), không giữ chữ người đăng. `components/SourceStatus.tsx` (nút "App lấy tin ở đâu?") đọc bảng qua raw GitHub;
không gõ số bằng tay. Tin chỉ rõ ngày ĐĂNG được hiện nhưng không là bằng chứng. Hai tệp trên do máy ghi, đừng sửa tay. Test `tests/web-sources.test.ts`. Đọc `docs/thu-thap-bang-chung-hang-ngay.md` mục 27/12.

### 🔎 Cờ theo dõi "giống sáng 14/11" (14/11/2026, phiếu g6102)

`services/capWatch.ts`: tầng thấp bão hoà + nghịch nhiệt có nắp + khô trên cao (6 điều kiện, ngưỡng đóng băng). Là GIẢ THUYẾT
chưa kiểm chứng (1/86 ngày), chỉ hiện ghi chú tím trong app và ghi vào bản chụp; KHÔNG tham gia điểm/trạng thái/đáng đi.
Đừng chỉnh ngưỡng theo kết quả chấm; đưa vào engine chỉ sau >= 5 ngày MATCH trên dự báo thật và qua Luật cổng. Chi tiết:
`docs/ca-thuc-dia-thang-10.md` (cuối tệp).
Dấu hiệu vùng D "đêm quang đầu tiên sau đợt mưa" (phiếu g1a01): chốt trước, in trong calibrate, 2/86 ngày; cùng luật đóng băng như C.
Lịch sử: `historyService` 10 lần phân tích; `rankingService.archiveRanking` lưu bảng xếp hạng 14 ngày (`ch-rank-archive-v1`), xem trong TonightRanking.

Đợt sửa lỗi người dùng thấy sau kiểm toán (02/12/2026, phiếu g65c8, anh chốt #qb28d = A): `services/dawn.ts` giữ mốc giờ VN
(`nextDawnDate`: trước 4h là hôm nay; `dawnStillAhead`: sáng hôm nay hết sau 9h) và câu chữ theo trạng thái (`isNearMiss`, `waypointNote`: không
hứa biển mây khi trạng thái ngày không phải SEA). `aggregateDayModel` trả null khi thiếu HẲN mây thấp/giữa/cao, mưa, gió 850/925 (không gán 0;
thiếu một phần giờ thì vẫn như cũ, chưa xử lý). `route-1.3`: `addPeakKms` lấy mẫu mọi đèo; `slideRiskQD18` thêm quy ước app `appRule` (có ngày
mưa trước mà văn bản không có ô tương ứng thì lấy ít nhất bằng ô 100-200 mm), phải hiện rõ là quy ước. `RouteWeather` nhận prop `dest` để nhúng
vào trang kết quả (nút `result-route-toggle`, tải lười), nhớ nơi xuất phát ở `ch-route-from-v1`. Không đổi điểm/trạng thái, không đổi
`ENGINE_VERSION`. Test `tests/dawn.test.ts`.

Đợt sửa THƯỚC ĐO (03/12/2026, g65c8 đợt 2, đăng ký trước trong `NHAT-KY-HIEU-CHINH.md`): `scripts/truth-rules.ts` giữ luật gán sự thật của
`calibrate.ts`: bản chụp phải trước 04:00 VN ngày được chấm; bảng chính chỉ vệ tinh ở điểm đứng >= 2400 m (thấp hơn = chẩn đoán);
`SEA_MARGINAL` chỉ là CÓ khi đỉnh mây <= chỗ đứng; báo cáo rạng sáng thắng bản trưa chiều. Ngày diện rộng A-D, cờ C và `score-agy-gate.ts`
GIỮ luật vệ tinh cũ theo đăng ký. Đọc số theo từng nguồn, đừng đọc số gộp. `verify_satellite.py` lấy đáy thung lũng từ `spots.json`
(hồ sơ -> DEM seed, ghi `valleySrc`; sửa toạ độ thì chạy lại `export-spots.ts`), khung 07:00/07:30 chỉ nằm ở `lateFrames`.
Thiếu độ cao thì báo lỗi, không gán 1200/1500.

Đợt soát app như người đi phượt dùng điện thoại 390px, mạng chậm (04/12/2026, phiếu g988e; chỉ phần hiển thị, không đổi điểm/ngưỡng/cờ):
(1) `handleInputSubmit` PHẢI `await runAnalysis` (thiếu thì `finally` tắt cờ đang tải sau 0,2 giây); `components/LoadingToast.tsx` báo đang tải ở đáy màn hình.
(2) Trình duyệt không cho đọc header `Date` của Open-Meteo nên cảnh báo dữ liệu cũ trước đây không bao giờ hiện. Nay service worker đóng
`x-ch-fetched-at` vào bản cất đệm (`stampCachedForecast` trong vite.config.ts: bị chép nguyên văn vào sw.js nên phải tự đứng một mình, và tự chặn
phản hồi khác 200); `services/freshness.ts` đọc; trang kết quả luôn ghi giờ tải, bảng xếp hạng/cung đường báo vàng khi dựng từ bản đã lưu và
không cất bảng đó vào bộ đệm 30 phút/lịch sử. (3) `services/errorText.ts`: 429 theo ngày/giờ/phút và mất mạng nói bằng tiếng Việt, chỉ tự thử lại
khi 429 theo phút, có nút "Thử lại"; câu `throw` giữ nguyên cho script đọc. (4) Ô "Chọn nhanh" thêm nhóm điểm thư viện thiếu preset.
(5) `services/viLabels.ts` đổi mã tiếng Anh ra tiếng Việt khi hiển thị (kể cả chữ "nghịch nhiệt ..." trong lời chiến thuật của engine). Test `tests/ui-fixes.test.ts`.

**Thẻ "Biển mây diện rộng" (thử nghiệm) + màn hình đầu gọn (05/12/2026, phiếu g7967).** `services/wideSea.ts` = luật H đăng ký trước
(4 ô núi, 02-06h, mây thấp >= 45% và RH700 < 50%, `ecmwf_ifs025`, 1 lượt gọi); `components/WideSeaCard.tsx` hiện 7 sáng tới. đã chấm 26/12, chưa hơn ngày thường:
luôn giữ nhãn "Thử nghiệm", sáng xa hơn `WIDE_SEA_FAR_DAYS` vẽ nét đứt và để dòng riêng, thiếu một ô/giờ là NO_DATA. KHÔNG vào điểm/trạng thái/đáng đi
(test chặn engine/ranking đọc cờ)). ĐÃ CHẤM 26/12/2026 (gc154): TRƯỢT, 6/10 khi bật so với 8/11 khi tắt; đừng chấm lại. Bản chụp tối ghi thêm `wideSea` (lỗi thì ghi `error`, không hỏng bản chụp;
gọi qua `scripts/wide-sea-load.ts`: nghỉ 75 s cho qua hạn mức phút, thử 2 lượt, vì tối 05/12 gọi liền sau bảng xếp hạng bị 429).
Nâng cấp thẻ (07/12/2026, g4788; anh xác nhận 06/12 đúng là ngày diện rộng - H ON cả hindcast 05/12 và 06/12, bản chụp tối 05/12 mất cờ vì 429; Long Cốc, Hang Kia cùng có biển mây): bấm vào thẻ khi có tín hiệu thì hiện "điểm nào hay có biển mây nhất ngày diện rộng" từ `public/wide-sea-spots.json` (sinh bằng `DUMP_WIDE_SPOTS=public/wide-sea-spots.json npx vite-node scripts/calibrate.ts`, chỉ ĐẾM trên ngày diện rộng thật, n >= 8; điểm đo bằng vệ tinh nên toàn điểm cao). KHÔNG đổi luật H/ngưỡng (đã chấm 26/12/2026, trượt). Chạy lại lệnh trên khi có thêm ngày.
Luật bố cục trang chủ (đo ở 390px, trước 1.847px sau ~1.150px): đầu trang một hàng; một nút chính "Đêm nay" + ba nút phụ một hàng; phần ít dùng
nằm trong `<details>` (form: độ cao đứng + mô hình AI). Thêm tính năng mới thì đừng thêm nút lớn full-width nữa.
Luật bố cục trang KẾT QUẢ ở điện thoại (05/12/2026, phiếu g52d9; đo Chromium 390px, Đỉnh Pha Luông: trang 5.584px -> 4.832px, chữ cách mép 64px -> 32px):
tối đa HAI lớp khung (thẻ ngoài + ô con). Trong thẻ tổng quan `#ch-share-card`, phần chiến thuật (`strategy-section`) và mặt cắt địa hình
(`terrain-section`) dưới md chỉ ngăn bằng `border-t`, khung/nền/bo góc chỉ bật từ `md:` (test `tests/ui-fixes.test.ts` mục g52d9). Thẻ đệm `p-4` ở
điện thoại; nhãn nhỏ một hàng; ba nút xuất là lưới 3 cột đều; vị trí đứng lưới 2 cột (tên rồi độ cao, không cắt chữ); thẻ ngày ở điện thoại không lặp
lại ngày + điểm đã có ở dòng tóm tắt; lưới chỉ số lẻ thì ô cuối kéo hết hàng. Không đổi số/điểm/trạng thái.

## 🛠️ Quy tắc dev

1. **Mọi call AI qua `executeWithFallback`** — không gọi `ai.models.generateContent` trực tiếp.
2. **Không thêm lại dữ liệu giả dưới mọi hình thức** (số mặc định "an toàn", consensus cứng,
   tọa độ placeholder...). Thiếu dữ liệu = nói thật là thiếu.
3. **Không giao phép tính cho AI.** Cần chỉ số mới → thêm vào engine + viết golden test.
4. **Prompt AI không được gợi ý AI "tìm kiếm Internet"** — model không có tool search trong
   app này; câu lệnh như vậy chỉ tạo ảo giác "đã nghiên cứu".
5. Sửa engine xong PHẢI chạy: `npm run lint && npm test && npm run build`.
6. UI giữ glassmorphism dark-mode; Tailwind build-time (index.css, không CDN).
   **Trang kết quả phải verdict-first**: thêm khối mới thì đặt SAU phán quyết và mặc định
   thu gọn (`<details>`); Header nhận `compact` khi đang xem kết quả (bỏ logo+chip ~400px).
   Điểm chọn từ thư viện xác thực (source='DB') bỏ qua màn "Xác nhận địa điểm": bấm từ bảng, link chia sẻ, hoặc tên
   trong form đúng y tên thư viện (chọn nhanh/gợi ý). Tên gõ khớp mờ vẫn phải xác nhận.
   **Số liệu trước, lời bình sau (06/12/2026, g6da1):** `analyzeWeatherData(input, onEngine)` giao kết quả engine
   ngay (`aiPending`), App hiện luôn; lời bình AI về thì thay vào. Đo bản thật 390px: dữ liệu + engine 2-3 s, AI giả lập
   20 s thì bản cũ 22 s mới hiện. Đừng `await` AI trước khi hiện kết quả. Lời bình về muộn sau khi đã rời trang
   phải bị bỏ (`runIdRef`), lịch sử không lưu `aiPending`. Test `tests/ai-sau.test.ts`.
   **Không lượt tải nào được treo vô hạn (06/12/2026, g2f8e):** gọi dữ liệu qua `fetchWithin` (weatherService): tra một điểm
   trần 25 s + gọi lại 1 lần; ensemble/không khí 20 s, không gọi lại (hỏng thì bỏ qua như cũ); gói xếp hạng 60 s + 1 lần.
   Lỗi HTTP không gọi lại. Đừng thêm `fetch` trần mới. Test `tests/fetch-timeout.test.ts`.
   Mặt cắt preset cho điểm thư viện lấy qua `presetForSpot` (geminiService) = cùng luật `sameSpotName` của xếp hạng;
   khớp mờ theo bí danh từng gán Pa Phách vào mặt cắt Pha Luông (đáy 1400m > chỗ đứng 1180m, 27/11/2026). Test so hai đường cho mọi điểm.
   `analyzeLocation` cũng phải qua `presetForSpot`, đỉnh trả về không thấp hơn `MOUNTAIN_DB.elevation` (02/12/2026: 8 điểm bị kẹp hạ chỗ đứng 101-713 m).
   **A11y bắt buộc:** phần tử bấm được là `<button>` thật với aria-label, tap target
   ≥44px (min-h-11), không dùng chữ <10px, modal phải có role=dialog + Esc + khóa scroll.
   Nhãn chữ TRONG SVG viewBox bị co theo màn hình → ẩn ở mobile (`hidden md:block`),
   thông tin phải có ở HTML bên ngoài. Tên file tải về dùng `vnSlug` (bỏ dấu đúng cách).
7. **Mọi thay đổi có ý nghĩa phải cập nhật README.md + AGENTS.md trong CÙNG commit và
   push lên GitHub ngay** — tài liệu lệch code là coi như chưa xong việc (yêu cầu của chủ dự án).
8. **Thêm điểm săn mây mới vào thư viện** theo quy trình xác minh: (a) OSM/Nominatim, hoặc
   (b) giải mã plus code Google Maps user cung cấp (OLC alphabet `23456789CFGHJMPQRVWX`,
   khôi phục prefix từ xã tham chiếu, BẮT BUỘC bước hiệu chỉnh nearest-to-reference ±nửa ô
   — từng suýt sai 111km với xã nằm ranh ô 1°), (c) đối chiếu độ cao DEM (Open-Meteo
   Elevation API). Không xác minh được → KHÔNG thêm. **Anh Phong dặn 17/12/2026 (phiếu g6913): đừng hỏi lại plus code ngay;** điểm tìm được trên Google/OSM/web thì TỰ tra toạ độ, đối chiếu DEM với độ cao đã biết rồi lưu; chỉ khi tra không ra mới hỏi anh.
   **Cách tra (01/01/2027, g5eda):** OSM/web không ra thì chạy `pw-python tools/find-place.py "<tên>" <lat xã> <lon xã>`
   (Google Maps, tìm kèm khung nhìn quanh xã, thử d/r/gi/đ, ch/tr, s/x, l/n). "Tà Dông" trên bản đồ là "Tà rông".
   Chỉ hỏi anh khi đã chạy công cụ này mà vẫn không ra hoặc ra nhiều chỗ không phân được.
9. **Fallback model AI**: giữ bậc thang chất lượng trong `fallbackPriority` (Lite gần cuối,
   **Gemma −1000000 = tuyệt đối cuối** — bug thật: "gemma-3-27b" bắt số 3 → 30 điểm, chen
   trước gemini-2.5-flash làm user chọn 3.7 Flash bị đưa về Gemma; có test hồi quy), lọc
   model ảnh/Live qua `isTextAnalysisModel`, và luôn hiển thị `modelFallbackNote` khi model
   người dùng chọn bị thay.
   **Không ghim tên model (14/10/2026, khi ra Gemini 4 Argon):** mặc định = `pickDefaultModel`
   = Flash có SỐ phiên bản, ổn định, số cao nhất key thấy (ra 3.9 Flash thì tự lên 3.9) — KHÔNG
   sort chữ cái: bản cũ chọn nhầm `gemini-flash-lite-latest` vì 'f' > '3'. **Alias
   `gemini-flash-latest` KHÔNG làm mặc định nữa (16/10/2026):** anh Phong chọn alias mà kết quả
   ra 2.5 Flash; Google không công bố alias đang trỏ tới bản nào (trang models 13/10 chỉ ghi
   "stable, preview hoặc experimental"). Alias chỉ dùng khi key không thấy bản số nào. Mặc định
   tự dò thì KHÔNG lưu xuống máy (lưu là ghim người dùng ở mặc định cũ); `getStoredModel` xoá
   một lần alias mà bản 14/10 đã tự lưu. Kết quả hiện thêm `→ Google chạy: <modelVersion>` khi
   tên Google báo trong phản hồi khác tên đã gọi, để luôn biết alias phân giải ra bản nào.
   **Dự phòng (26/10/2026):** anh chạy key thật, 3.8 Flash quá 60 giây, app rơi sang `gemini-flash-latest`
   và anh "vẫn không biết model nào trả lời". Nay `fallbackPriority` xếp alias không số SAU mọi Flash có
   số ổn định (vẫn trước preview/Lite/Gemma), và `modelFallbackNote` kèm bản Google báo đã chạy, hoặc nói
   thẳng "Google không báo tên bản". Timeout 60s giữ nguyên: một lần quá giờ chưa đủ để biết 3.8 Flash luôn
   chậm hay chỉ chậm hôm đó. `classifyTier` xếp
   pro/ultra/argon/thinking vào **Cao cấp**: chỉ chạy khi người dùng tự chọn, không mặc định,
   không vào `buildFallbackChain` (Argon: "not available on the Free tier", đo trang pricing
   14/10). Chuỗi dự phòng chỉ gồm Flash + Gemma cuối; họ model tên mã lạ ('custom') cũng bị
   loại vì chưa biết giá. Ra họ cao cấp mới có tên mã khác thì thêm từ khoá vào `PREMIUM_WORDS`.
   `isTextAnalysisModel` chặn thêm banana/transcribe/translate/lyria/omni/deep-research/antigravity.
   **Gemini 4 đổi tên họ (03/12/2026, phiếu g895e; THAY các câu trên về "chỉ gồm Flash"):** bản miễn phí
   mới nhất là `gemini-4-hydrogen` (trang pricing: "Free of charge"; Carbon, Neon "not available on the Free
   tier"). `FREE_WORDS` (flash, hydrogen) -> tier 'flash' = bậc thang miễn phí; Hydrogen là mặc định.
   Chỉ thêm họ vào `FREE_WORDS` sau khi xem trang giá. `GOOGLE_REDIRECTS` (trang deprecations): trong chuỗi
   dự phòng bỏ tên cũ nếu key thấy model đích (2.5 Flash thật ra là 3.5 Flash-Lite); Google đổi thì cập nhật bảng.
   503 quá tải: model đang chọn thử lại đúng 1 lần sau `OVERLOAD_RETRY_MS`; 429 xuống bậc ngay.
   `describeFallback` liệt kê mọi model đã hỏng bằng lý do ngắn, không in JSON thô.
   CHƯA đo bằng key thật: Hydrogen mặc định thinking "high" có kịp trần 15/30/60 giây không.
10. **Ngày giờ**: mọi phép "hôm nay" dùng `vnTodayStr()` (Asia/Ho_Chi_Minh) — cấm
   `toISOString().split('T')` cho ngày hiển thị (đó là ngày UTC, lùi 1 ngày lúc 0-7h VN).
   Hiển thị 1 ngày cụ thể: `new Date(d + 'T12:00:00+07:00')` (không `new Date(d)` = 0h UTC).
11. **Ngân sách API Open-Meteo** (miễn phí: 600/phút, 5.000/giờ, 10.000/ngày; 1 call ≈
   locations × vars/10 × models): 1 lần xếp hạng ≈ 600+ call quy đổi → BẮT BUỘC cache
   (RANK_CACHE 30 phút) và không thêm biến vào `HOURLY_VARS` nếu engine không đọc.
   Điểm quan sát chỉ xin `OBSERVER_VARS` (5 biến), không xin cả bộ profile.
   Đáy thung lũng dùng chung cache `cloudhunter_valley_dem_v2` (CÓ vân tay lat/lon —
   sửa tọa độ là tự đo lại) giữa xếp hạng và phân tích đầy đủ, tránh 429 chuỗi.
12. **Ngưỡng "đáng đi" = `WORTH_GOING_SCORE`** (engine export) — cấm hard-code 60/65 rời rạc.
   Hòa phiếu trạng thái → trạng thái AN TOÀN hơn thắng (`STATUS_SEVERITY`), không theo thứ tự model.

## 🧪 Lệnh kiểm tra

```bash
npm run lint   # tsc --noEmit
npm test       # vitest — 426 test (nguồn ngoài Facebook + bảng nguồn g521f + dòng thử nghiệm luật U g5f6b + trang so sánh cũ/mới gc154 + phép thử mặt đất mô hình g8962 + cờ đo đợt FOG g6fce + trần giờ lượt tải g2f8e + số liệu trước lời bình AI g6da1 + bố cục trang kết quả trên điện thoại g52d9 + thẻ biển mây diện rộng + soát app trên điện thoại g988e + luật sự thật của calibrate + mốc giờ rạng sáng + câu chữ phán quyết + dữ liệu thiếu + phân giải điểm thư viện + nguồn bóng FB_DISCOVER + cổng gió tách tầng chỉ cảnh báo + snapshot-local 429 ngày -> Actions + bóng 6 mô hình bản chụp tuần (kèm nhịp gọi tránh 429) + thiên văn khớp USNO + tuyến chưa tới đích + đếm lượt gọi + dông/sạt lở dọc tuyến + engine + lịch sử + capWatch + cung đường + khí hậu tháng + thung lũng v2 + đối chứng skyradar...)
npm run build  # vite build (Tailwind build-time, copy vercel.json vào dist)
```

Cổng `.xong` (lúc đóng phiếu) chạy đúng ba phép này qua `viec-nang cloudhunter` (khai trong `../quan-gia/nao/viec-nang.json`).

Deploy: push `main` → GitHub Pages (base `/cloudhunter/`) + Vercel (huntercloud.vercel.app,
base `/` qua env VERCEL). Nhánh `gh-pages` bị Vercel bỏ qua nhờ vercel.json nằm trong dist.

