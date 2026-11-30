# Bản chụp tuần theo lead vs bản hằng ngày (đo 30/11/2026, phiếu g148e)

Nguồn: 30 tệp `data/observations/far/*-week.json` (chụp 30/10..29/11, engine-2.8.3), 83 tệp `*-forecast.json`,
98 tệp `*-satellite.json`, `field-reports.json`, `fb-auto-reports.json`. Không gọi mạng. Script: `scripts/week-lead-skill.py`,
bảng thô đầy đủ: in ra khi chạy script (không lưu vào repo).
Cách gắn nhãn chép theo `scripts/calibrate.ts`: vệ tinh SEA_CONFIRMED/SEA_MARGINAL = có, bỏ BLOCKED_ABOVE/NO_DATA; FB dùng `fbUsable`
(tin >= 0,6, không cần người xem, DAWN); người đi đè FB đè vệ tinh; người đi BELOW/AT_EYE ngoài rạng sáng vẫn chấm (trừ NIGHT),
không thấy ngoài rạng sáng thì bỏ. 3 báo cáo không có spotKey (ngoài thư viện) bị bỏ. "Báo đáng đi" = trường `worthGoing` đã lưu.

## 1. Luật "đáng đi" của bảng tuần có khác bảng hằng ngày không? (đọc code)
KHÔNG khác. Cả hai gọi cùng `isWorthGoing({status, agreement, deltaH})` (`services/cloudScoreEngine.ts:102`):
trạng thái thuộc nhóm SEA (STATIC/FLOWING/FLUCTUATING/ROLLING) VÀ đồng thuận >= 50% VÀ ΔH > 100 m. Điểm số KHÔNG vào luật.
`WORTH_GOING_SCORE = 60` từ engine-2.8 chỉ còn để tô màu badge và một dòng so sánh trong calibrate ("ngưỡng điểm cũ").
Vì thế worthGoing=true với điểm 23-55 là đúng thiết kế, ở CẢ hai bảng (ví dụ hằng ngày: Chiềng Công 17/11 STATIC 30 = đáng đi,
Tà Xùa 11/11 FLOWING 26 = đáng đi). Bảng tuần: `weekDaysFromBlock` (`services/rankingService.ts:~365`), cùng 3 mô hình RANK_MODELS,
cùng `aggregateDayModel`/`combineModels`. Khác biệt duy nhất: bảng tuần chỉ lấy điểm miền Bắc, bảng hằng ngày có thêm cổng agy (cờ đang TẮT,
`data/agy-gate-flag.json`), và bóng 6 mô hình chỉ ghi, không đổi worthGoing. Lead 1 của bản tuần trùng y hệt (status+điểm) bản hằng ngày ở 1100/1481 ô
(phần còn lại do chụp lúc khác giờ, lượt chạy mô hình khác).

## 2. Theo lead, mỗi lead so với bản hằng ngày trên CÙNG tập (điểm, ngày)
### Người đi + FB đủ tin: 68 cặp có ô tuần (50 có biển mây, 18 không), 25 ngày, 20 điểm. Mẫu lệch dương mạnh (người báo chủ yếu khi CÓ).
| nguồn đọc | n | báo đáng đi | trúng | sót | nhầm | từ chối đúng | độ nhạy [Wilson 95%] | chính xác khi báo có | báo nhầm/ngày không |
|---|---|---|---|---|---|---|---|---|---|
| tuần L1 | 62 | 24% | 14 | 30 | 1 | 17 | 32% [20-47] | 14/15 | 1/18 |
| hằng ngày cùng tập | 62 | 23% | 13 | 31 | 1 | 17 | 30% [18-44] | 13/14 | 1/18 |
| tuần L2 | 56 | 14% | 8 | 32 | 0 | 16 | 20% [10-35] | 8/8 | 0/16 |
| hằng ngày | 56 | 21% | 11 | 29 | 1 | 15 | 28% | 11/12 | 1/16 |
| tuần L3 | 55 | 16% | 8 | 30 | 1 | 16 | 21% | 8/9 | 1/17 |
| hằng ngày | 55 | 20% | 10 | 28 | 1 | 16 | 26% | 10/11 | 1/17 |
| tuần L4 | 55 | 16% | 8 | 31 | 1 | 15 | 21% | 8/9 | 1/16 |
| hằng ngày | 55 | 20% | 10 | 29 | 1 | 15 | 26% | 10/11 | 1/16 |
| tuần L5 | 56 | 20% | 9 | 32 | 2 | 13 | 22% | 9/11 | 2/15 |
| hằng ngày | 56 | 21% | 11 | 30 | 1 | 14 | 27% | 11/12 | 1/15 |
| tuần L6 | 50 | 20% | 7 | 30 | 3 | 10 | 19% [9-34] | 7/10 | 3/13 |
| hằng ngày | 50 | 18% | 8 | 29 | 1 | 12 | 22% | 8/9 | 1/13 |
| tuần L7 | 50 | 16% | 6 | 32 | 2 | 10 | 16% [7-30] | 6/8 | 2/12 |
| hằng ngày | 50 | 16% | 8 | 30 | 0 | 12 | 21% | 8/8 | 0/12 |

Tập chung (đủ 7 lead + hằng ngày), n = 41 (31 có, 10 không):
| luật | báo đáng đi | độ nhạy | báo nhầm/ngày không |
|---|---|---|---|
| hằng ngày | 15% | 6/31 = 19% | 0/10 |
| tuần L1 / L2 / L3 | 15/12/17% | 19/16/19% | 0/0/1 trên 10 |
| tuần L4 / L5 / L6 / L7 | 20/22/22/17% | 23/23/23/16% | 1/2/2/2 trên 10 |
| HOẶC bất kỳ lead 1-7 | 51% | 17/31 = 55% [38-71] | 4/10 = 40% |
| đa số >= 4/7 lead | 7% | 3/31 = 10% | 0/10 |

### Vệ tinh (chỉ cặp không có nhãn người/FB): 563 cặp (91 có), 22 ngày, 52 điểm
| | n | báo đáng đi | độ nhạy | chính xác khi báo có | báo nhầm/ngày không |
|---|---|---|---|---|---|
| tuần L1 / hằng ngày | 522 | 16 / 15% | 10 / 12% | 11 / 14% | 17 / 15% |
| tuần L4 / hằng ngày | 396 | 18 / 15% | 16 / 13% | 15 / 15% | 18 / 16% |
| tuần L6 / hằng ngày | 361 | 24 / 15% | 19 / 10% | 14 / 11% | 24 / 16% |
| tuần L7 / hằng ngày | 329 | 23 / 12% | 18 / 5% | 13 / 7% | 25 / 14% |
| tập chung n=226, HOẶC lead 1-7 | 226 | 45% | 15/30 = 50% | 15% | 86/196 = 44% |

### Điểm kỹ năng Peirce (độ nhạy - tỉ lệ báo nhầm; 0 = không phân biệt được ngày có/không), CI bootstrap theo NGÀY, B=2000
| lead | người đi+FB: tuần | hằng ngày cùng tập | vệ tinh: tuần | hằng ngày cùng tập |
|---|---|---|---|---|
| 1 | +0.26 [+0.06..+0.49] | +0.24 | -0.06 [-0.14..+0.04] | -0.03 |
| 2 | +0.20 [+0.10..+0.29] | +0.21 | +0.06 | +0.00 |
| 3 | +0.15 [-0.06..+0.34] | +0.20 | +0.05 | +0.00 |
| 4 | +0.14 [-0.04..+0.29] | +0.19 | -0.02 | -0.02 |
| 5 | +0.09 [-0.13..+0.26] | +0.20 | -0.01 | -0.07 |
| 6 | -0.04 [-0.25..+0.17] | +0.14 | -0.05 | -0.06 |
| 7 | -0.01 [-0.27..+0.20] | +0.21 | -0.07 [-0.20..+0.14] | -0.09 |

Toàn bộ ô tuần (không cần nhãn, 1481 ô/lead): tỉ lệ đáng đi L1-3 = 8,8-9,5%, L4-7 = 11,3-12,4%; hằng ngày 9,0%.
Ô đổi kết luận đáng đi giữa hai lead liền nhau: 8,4%. Ô có lead 5-7 báo đáng đi: 242, chỉ 85 (35%) còn đáng đi ở lead 1.

## 3. Kết luận (đã đo trừ chỗ ghi "đoán")
- Lead xa KHÔNG đúng hơn. Ở mỗi lead, trên cùng tập, độ nhạy bản tuần <= bản hằng ngày (người đi+FB); điểm Peirce giảm từ +0,26 (L1)
  về ~0 ở L6-7. Lead 6-7 "trúng" các ca 28-29/11 ngang tỉ lệ nó "nhầm" ở ngày không có (L6: 19% ca có vs 23% ca không). Đó là bắn tung toé, không phải tín hiệu.
- Cảm giác "7 ngày tương đối ok" đến từ: (a) lead xa nói đáng đi nhiều hơn (11-12% ô so với 9%; vệ tinh tập chung 26-27% so với 11%);
  (b) đọc theo kiểu "có lần chụp nào báo đáng đi" = luật HOẶC: độ nhạy lên 55% nhưng báo nhầm 40% (người đi+FB, 4/10) và 44% (vệ tinh);
  (c) mẫu người đi lệch dương (50/68 có) nên luật nói "có" nhiều trông như đúng. Đoán: (c) là phần lớn nhất.
- Hang Kia: 11 ngày 20-30/11, có 7 ngày ít nhất một lead báo đáng đi (22, 23, 27, 28, 29, 30 + 21 ở L1). 22, 23, 27 vệ tinh báo KHÔNG
  (vệ tinh mù sương thung lũng nên đây chỉ là nhầm theo vệ tinh). ΔH của Hang Kia nhảy giữa các lead từ -2112 m tới +452 m: cờ đáng đi ở
  lead xa chủ yếu do ước mặt mây lật, không ổn định.
- Lỗi thật nằm ở bản hằng ngày và mọi lead cùng sai: 19 ca có biển mây (người đi/FB) mà KHÔNG lead nào báo đáng đi, gần hết trạng thái
  DISSIPATING/FOG/RAIN (Fansipan 7, Tà Xùa 6). Đây là việc của đợt FOG-bỏ sót đã lịch (>= 15 ca hoặc 15/12).
- n nhỏ: 41-62 cặp người đi+FB, chỉ 10-18 ca âm, dồn cụm vào vài ngày (27-29/11 chiếm ~12 ca dương). Mọi CI rộng 30-40 điểm %.

## 4. Ca nguyên văn (đủ danh sách: chạy scripts/week-lead-skill.py)
Có biển mây, hằng ngày bỏ sót, tuần có lead báo đáng đi (12): 31/10 Ba Vì (L1), 07/11 Tà Xùa (L3-5), 08/11 Fansipan FB (L4-5),
27/11 Chiêu Lầu Thi (L2,4-7), 27/11 Tà Xùa (L2,5,7), 28/11 Đồn Đèn (L3), 28/11 Hang Kia (L6-7), 28/11 Sì Thâu Chải (L6),
28/11 Tả Lèng (L3-5), 29/11 Đồn Đèn (L7), 29/11 Hang Kia (L6), 29/11 Tà Xùa (L6).
Không có biển mây mà tuần có lead báo đáng đi (5): 05/11 Fansipan (L1,L6; hằng ngày cũng nhầm), 06/11 Fansipan FB ABOVE (L3-5),
10/11 Tà Xùa FB NONE (L5), 28/11 Fansipan NONE (L6-7), 28/11 Tà Xùa NONE (L6-7). Tức là cùng mẻ 21-23/11 chụp, lead 6-7 cho 28/11 báo
đáng đi ở 4 điểm: trúng Hang Kia, Sì Thâu Chải; nhầm Fansipan, Tà Xùa.

## 5. Đề xuất (không sửa; mọi hướng đăng ký trước theo Luật cổng trước khi nhìn dữ liệu mới)
A. Hiện "độ ổn định qua các lần chụp" cho từng ô tuần (k/n lần chụp trước báo đáng đi), chỉ là UI, không đổi worthGoing.
   Giả thuyết đăng ký trước: trên nhãn MỚI (sau ngày đăng ký), tỉ lệ có biển mây tăng đơn điệu theo nhóm k = 0, 1, >= 2.
   Phép đo: tỉ lệ có theo nhóm + Peirce, tách người đi+FB và vệ tinh, CI bootstrap theo ngày; chấm khi >= 30 cặp người đi+FB mới.
   Hiện tại (trong mẫu, không tính là bằng chứng): >= 4/7 lead đúng 3/3 nhưng độ nhạy 10%.
B. Gắn nhãn "tham khảo, chưa có kỹ năng đo được" cho ô lead >= 4 (hoặc >= 5) trong bảng tuần. Giả thuyết: Peirce lead >= 5 <= 0,05
   trên nhãn mới. Đây là thay chữ hiển thị (tinh chỉnh nhỏ), ranh giới lead chốt trước bằng `WEEK_CONFIDENT_LEAD_DAYS` = 3 có sẵn,
   không chọn theo bảng trên.
C. Không dùng luật HOẶC/gộp lead để đổi "đáng đi" (sửa lớn): đo được nó tăng báo nhầm lên 40-44% và mọi lợi ích nằm trong chính các ca
   28-29/11 đã nhìn thấy (không được tính là lợi ích theo Luật cổng mục c). Nếu muốn thử, đăng ký trước: không tăng bỏ sót, báo nhầm/ngày
   không trên vệ tinh tăng <= X (X chốt trước), chấm trên nhãn sau ngày đăng ký, gọi agent phản biện.
Không đề xuất chỉnh ngưỡng ΔH/đồng thuận theo kết quả này.
