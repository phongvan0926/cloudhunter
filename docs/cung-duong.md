# Cung đường, khí hậu, dông, sạt lở

Chuyển nguyên văn khỏi `AGENTS.md` ngày 03/01/2027 (geee0). Sửa luật/tính năng thì sửa ở đây.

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
