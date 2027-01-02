# AGENTS.md - CloudHunter AI (dự báo biển mây núi cao Việt Nam)

Bản này chỉ giữ luật phải nhớ. Chi tiết nằm ở `docs/` (mục lục cuối tệp): ĐỌC ĐÚNG TỆP TRƯỚC khi sửa phần đó.
Không viết `@docs/...` ở đây (dấu `@` làm tệp bị nạp sẵn). Giữ tệp này dưới 9,5 KB: chuyện mới viết vào `docs/`.

## Triết lý bắt buộc

0. **ĐỊNH HƯỚNG SỐ 1 (anh Phong 19/11/2026, gcc29):** *"định hướng đây là app cho dân du lịch, phượt muốn check các điều kiện thời tiết đặc biệt là biển mây và độ khó về mặt thời tiết, khí hậu của cung đường đi => CÁI NÀY QUAN TRỌNG NÊN HÃY GHI NHỚ VÀ ƯU TIÊN HÀNG ĐẦU TRONG DỰ ÁN"*.
1. **Con số = code, tư vấn = AI.** Điểm, trạng thái, mặt mây... do engine TypeScript thuần tính. Gemini chỉ viết lời bình, cấm sửa/bịa số.
2. **Không bao giờ bịa dữ liệu.** Thiếu thì `NO_DATA` / UNKNOWN / N/A, không số mặc định, không toạ độ giả.
3. **Mọi nguồn dữ liệu phải dán nhãn** (DB / GEOCODE / AI-ước-tính; HARDCODED / DEM; FORECAST / UNCERTAIN / NO_DATA).

## Luật cổng khi sửa engine (anh Phong uỷ quyền 18/10/2026; bản đủ `docs/luat-cong-va-toa-do.md`)

- **Tinh chỉnh nhỏ** (nhập dữ liệu, công cụ đo, chữ hiển thị, hằng phụ): tự làm; đụng số thì chấm toàn kho, ghi `NHAT-KY-HIEU-CHINH.md`.
- **Sửa lớn** (cấu trúc engine, ngưỡng lõi, trọng số): giả thuyết + phép đo viết TRƯỚC; chấm cũ/mới trên toàn kho cùng mẻ; không được tăng BỎ SÓT; một agent khí tượng độc lập phản biện; đổi `ENGINE_VERSION` + tài liệu.
- **Không bao giờ:** chụp bù bản chụp, sửa nhãn sự thật cho vừa app, chỉnh ngưỡng theo kết quả chấm.
- Luật đã BÁC hay đã chấm trượt thì không thử lại (danh sách ở `docs/nguon-bong-va-dot-thu.md`). Cờ thử nghiệm không tự bật.
- Nguồn FB_DISCOVER, WEB_DISCOVER là BÓNG: không trộn vào số chính khi anh chưa duyệt. Người đi > FB > vệ tinh.

## Toạ độ điểm

- Toạ độ phải có nguồn ghi trong comment. Chạy `npx vite-node scripts/snapshot-dem.ts` rồi `npm test` (lệch > 400 m là fail). Chưa chắc thì gắn `needsReview`.
- Đỉnh: toạ độ chóp, độ cao công bố. Bản/đèo/điểm ngắm: toạ độ chỗ đứng, độ cao đúng DEM.
- Thêm điểm: tự tra OSM/Google/plus code + DEM, đừng hỏi anh trước; không ra thì `pw-python tools/find-place.py "<tên>" <lat> <lon>`; vẫn không ra mới hỏi. Bản đủ: `docs/quy-tac-dev.md` mục 8.

## Quy tắc dev (bản đủ có lý do và số đo: `docs/quy-tac-dev.md`)

- Sửa xong chạy `npm run lint && npm test && npm run build`; cổng `.xong` chạy ba phép này qua `viec-nang cloudhunter`.
- Đổi có ý nghĩa: cập nhật README.md + tài liệu (AGENTS.md hoặc `docs/`) CÙNG commit, push ngay.
- Gọi AI chỉ qua `executeWithFallback`; không ghim tên model; prompt không bảo AI "tìm Internet"; không giao phép tính cho AI.
- "Hôm nay" dùng `vnTodayStr()`, cấm `toISOString().split('T')`.
- Open-Meteo: 600/phút, 5.000/giờ, 10.000/ngày. Xếp hạng phải cache; không thêm biến engine không đọc; tránh chạy đợt lớn ở máy nhà sau ~17:00.
- Ngưỡng đáng đi chỉ là `WORTH_GOING_SCORE`; hoà phiếu thì trạng thái an toàn hơn thắng.
- Tải dữ liệu qua `fetchWithin` (không `fetch` trần). Hiện số engine trước, đừng `await` AI.
- Giao diện: kết luận trước, khối mới đặt sau và thu gọn; phần tử bấm là `<button>` >= 44px; không chữ < 10px; kiểm ở 390px; modal có role=dialog + Esc.
- Điểm thư viện lấy mặt cắt qua `presetForSpot`.
- Không `--force` đè bản chụp hay push bằng `--force`. `data/observations/sources-status.json`, `web-discover-reports.json` do máy ghi.
- Repo PUBLIC: không đưa key, tên máy tailnet, đường dẫn nội bộ, tên người đăng vào tệp được theo dõi.
- Deploy: push `main` -> GitHub Pages + Vercel (huntercloud.vercel.app).

## Mục lục `docs/` (bản dài: `docs/muc-luc.md`)

| Làm việc gì | Đọc |
|---|---|
| Vật lý engine (TRƯỚC khi sửa) | `rang-buoc-vat-ly.md` |
| Mưa, nghịch nhiệt, mặt mây, bỏ phiếu mô hình | `engine-2-2-den-2-6.md`, `engine-2-7-den-2-8.md`, `engine-2-8-x-va-diem-needsreview.md` |
| Calibrate, nhãn Facebook, thứ bậc nguồn, thu bằng chứng | `vong-kiem-chung-va-facebook.md`, `thu-thap-bang-chung-hang-ngay.md`, `kiem-chung-ngoai-mau-va-ve-tinh.md` |
| Cung đường, khí hậu tháng, dông, sạt lở, ổn định dự báo | `cung-duong.md`, `cung-duong-kiem-chung.md` |
| Cổng bóng agy, vòng học, FB_DISCOVER, skyradar, các đợt giả thuyết | `nguon-bong-va-dot-thu.md`, `tong-hop-ca-va-hoc-tu-du-lieu.md`, `skyradar-doi-chung.md` |
| Bản chụp, cron/timer, thẻ diện rộng, dòng thử nghiệm, bố cục | `chup-du-lieu-va-hien-thi.md`, `ban-tuan-theo-lead.md`, `the-dien-rong-va-buoi-bo-sot.md` |
| Ca thực địa, ngày diện rộng | `ca-thuc-dia-thang-10.md`, `bien-may-dien-rong-2026-12-05.md`, `bien-may-dien-rong-2026-12-30.md`, `nhiet-giam-va-bien-may-2026-12-30.md` |
| Độ chính xác, kiểm toán, file chính và backlog | `do-chinh-xac-2026-12-26.md`, `kiem-toan-*.md`, `luong-du-lieu-file-chinh-backlog.md` |
