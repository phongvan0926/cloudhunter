# Kiểm toán độc lập 02/12/2026: kết quả đã tự đo lại (phiếu g2108)

Agent: Gemini 4 Neon (xhigh) qua agy, bản clone sạch không remote, sandbox không mạng, tên miền Open-Meteo bị chặn;
chạy khoảng 25 phút, `git status` của clone sạch khi xong. Báo cáo nguyên văn: `docs/kiem-toan-2026-12-02-bao-cao.md`.
Dưới đây là phần phiên CloudHunter tự đo lại bằng script offline / đọc code. Mã N/V theo báo cáo.

## Đã xác nhận

| Mã | Kết quả tự đo | Loại | Trạng thái |
|---|---|---|---|
| N1 | Đúng 8 điểm bị kẹp hạ độ cao đứng 101-713 m (Đồi Bò Sa Pa -713, Lau Camping -497, Hang Kia -383, Mâm Xôi -325...) | (a) | ĐÃ SỬA trong g2108, có test |
| V8 (một phần) | `deploy.yml` chỉ build, không chạy lint/test | (a) | ĐÃ SỬA |
| Nho3 | README ghi số test cũ | (a) | ĐÃ SỬA |
| N2 | 150 mm/24h: mưa trước 1-2 ngày -> LEVEL, 3 ngày -> NO_PRIOR (mức app thấp hơn). Code chép đúng chữ QĐ 18; lỗi là hệ quả khi áp chữ | (c) quy ước | ĐÃ SỬA g65c8: quy ước app đơn điệu, `route-1.3` |
| N3 | Mưa 10-50 mm đã tạnh không sinh cờ đường trơn nào (đọc code) | (c) cần ngưỡng mới | Chờ anh |
| N4 | Đọc code: phán quyết đầu trang chọn cả sáng hôm nay đã qua; "Tạm được" chỉ xét điểm >= 45, không xét trạng thái; 200 < ΔH <= 300 rơi vào "Chìm trong mây". Ý `recommendPosition` đúng (đọc code khi sửa) | (a) | ĐÃ SỬA g65c8 (`services/dawn.ts`) |
| N5 | Trang kết quả không có đường sang cung đường | (c) tính năng | ĐÃ SỬA g65c8: nút ở trang kết quả |
| N6 | Khớp đúng: DISSIPATING = 24/53 ca bỏ sót người đi+FB, 102/141 bỏ sót vệ tinh (91 ca ΔH > 100); khi báo DISSIPATING vệ tinh thấy biển mây 102/475 | (b) | Luật cổng, sau khi sửa thước đo |
| N7 (một phần) | Khớp: FOG = 19/53 ca bỏ sót người đi+FB | (b) | Luật cổng |
| N8 | Khớp: SEA_MARGINAL 94/130 có đỉnh mây cao hơn chỗ đứng; 12 BLOCKED_HIGH bị chấm NO_SEA. Dưới 2.400 m, cặp người đi+FB_AUTO có biển mây mà vệ tinh bắt được: 1/60 (đếm thô, chưa khử trùng; báo cáo ghi 0/42) | (a) phép đo | Đã sửa 03/12 (g65c8 đợt 2): bảng chính chỉ vệ tinh >= 2.400 m, SEA_MARGINAL theo chỗ đứng, loại BLOCKED_HIGH; 07:00/07:30 mới thu, chưa tính. Cổng agy giữ luật cũ |
| N9 (một phần) | 3 bản chụp 22-24/08 chụp sau rạng sáng | (a) phép đo | Đã sửa 03/12 (loại bản chụp sau 04:00, thêm tỉ lệ nền + Peirce) |
| N10 | `aggregateDayModel` gán 0 khi thiếu mây/mưa/gió 850, 925. Đo g65c8 (6 mô hình x 14 điểm, -3..+15 ngày): 0 ca thiếu hẳn khi còn nhiệt độ; thiếu một phần giờ: ECMWF mưa 14/252, UKMO 14/140 | (a) | ĐÃ SỬA phần thiếu hẳn; thiếu một phần giờ còn nguyên |
| V1 | Bảng "Đêm nay đi đâu" luôn lấy hôm nay + 1, kể cả 00-04h | (a) | ĐÃ SỬA g65c8 (phần mốc giờ; ô chọn ở form thiếu 19 điểm chưa sửa) |
| V3 (một phần) | Mưa 04-09h chia 5 thay vì 6 | (b) đổi điểm | Luật cổng |
| V4 (một phần) | Chỉ chèn đèo cao nhất vào mẫu thời tiết | (a) | ĐÃ SỬA g65c8 (phần đèo; các ý khác của V4 còn nguyên) |
| V6 | 36/66 điểm trong `spots.json` thiếu `valleyElevation`, vệ tinh tự đặt `elev - 900` | (a) phép đo | Đã sửa 03/12 cho nhãn mới từ 03/12; nhãn cũ không chấm lại |
| V7 (một phần) | `verifyRun` tính FOG là "mô hình thấy mây thấp"; bỏ báo cáo trùng ngày theo thứ tự đọc | (a) | Đã sửa 03/12 |

## Chưa tự đo (đừng trích như sự thật)

50,8% mặt mây dồn 3 dải; 60% sáng đỉnh Zone B bị DISSIPATING; các số Peirce/bootstrap; 375/443 báo nhầm ngày quang;
thiên lệch nhãn FB theo điểm; V2, V5; phần còn lại của V3, V4, V7, V8; Nho1, Nho2. Độ phủ agent tự khai ở cuối báo cáo.

## Thứ tự đề nghị

1. Lỗi người dùng nhìn thấy: N4, V1, V4 (đèo), N10 (đo trước), N2 (làm đơn điệu, ghi rõ quy ước app), N5.
2. Thước đo, xong trước đợt FOG 15/12: N8, N9, V6, V7; viết trước, in bảng trước/sau, không sửa nhãn cho vừa app.
3. Engine (Luật cổng, trên thước đo đã sửa): N6, N7, V3. Không trùng các luật đã bác.
