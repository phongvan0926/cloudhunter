# Quy tắc dev và lệnh kiểm tra (bản đủ)

Chuyển nguyên văn khỏi `AGENTS.md` ngày 03/01/2027 (geee0). Sửa luật/tính năng thì sửa ở đây.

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
