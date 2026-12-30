# Nhật ký hiệu chỉnh CloudHunter

Để anh Phong xem lại theo đợt. Mỗi thay đổi đụng tới số liệu, nguồn sự thật hay engine ghi một mục:
làm gì, vì sao, đo được gì trước và sau, có phản biện độc lập không. Luật cổng ở AGENTS.md
("Luật cổng khi tự sửa engine").

| ngày | loại | việc | đo được | phản biện độc lập |
| :--- | :--- | :--- | :--- | :--- |
| 19/10/2026 | nhỏ (nguồn sự thật mới) | Thêm nguồn FB_AUTO: nhập nhãn bài Facebook hằng ngày Tà Xùa + Fansipan; calibrate chấm nhãn độ tin ≥ 0,6, thứ bậc người đi > Facebook > vệ tinh, in số riêng theo nguồn. **Engine không đổi.** | 21 nhãn, 10 đủ tin; khớp người nhìn 6/6. 4 cặp chấm mới: Tà Xùa 27/09, 02/10, 08/10 có biển mây, app bỏ sót cả ba; 30/09 âm tính đúng. Gộp mọi nguồn: Tà Xùa có biển mây 6 ngày có bản chụp, app khuyên đi 1/6. | không cần (không đổi engine) |
| 19/10/2026 (tối) | nhỏ (nhãn v2) | Nhập lại nhãn FB theo quy tắc v2 của bộ thu (ảnh có dấu giờ là chính). So v1/v2 với báo cáo người nhìn. **Engine không đổi.** | Khớp người nhìn: v1 6/6, v2 6/8. Hai ca lệch là Fansipan 15/10 (AT_EYE so với "trùm một phần") và Tà Xùa 11/10 (cần người xem). Phép so không độc lập vì ảnh và chữ cùng nguồn. Fansipan 19/10 v2 BELOW lúc 06:21, app bỏ sót. Tà Xùa: v2 cho 21/22 ngày BELOW, mất lớp âm tính. | không cần |
| 20/10/2026 | nhỏ (công cụ đo) | Chấm theo NGÀY "diện rộng" (≥ 4 điểm có biển mây): giả thuyết A = bản chụp có ≥ 4 đỉnh đáng đi ∧ ≥ 65; B = Sa Pa 05h lặng gió, đêm khô, bão hoà, áp không giảm. Thêm `regional-days.ts` ghi bảng thời tiết vùng mỗi ngày. **Engine và lời khuyên không đổi.** | Trong mẫu: A đúng 3 · sót 4 · nhầm 0; B đúng 3 · sót 4 · nhầm 3. 13/10 và 18/10 là hai kiểu thời tiết khác hẳn (khô trên cao sau đợt lạnh / ẩm gió nam). Ngoài mẫu tính từ 20/10. | không cần (không đổi engine) |
| 29/10/2026 | nhỏ (công cụ đo + thực địa) | Thêm `scripts/audit-cloud-top.ts` đo sai số mặt mây thật (bản chụp × vệ tinh, lọc fill `-999` và khung mây cao trộn vào trung vị); `calibrate.ts` tách mức `≥ 65` theo cao độ `≥ 2.400m` / `< 2.400m`; nhập ảnh Timemark `Fansipan 29/10 07:27` (biển mây dày ~2.880m dưới đỉnh, cờ trên chóp bay ngang theo gió tầng trên nắp nghịch nhiệt); soát nhịp đăng `vecaptreosapa.com` sau 2 tuần (`6/17` ngày -> không dựng job riêng). **Engine không đổi.** | 329 cặp mặt mây thấp / 34 ngày: `(sat - app)` trung vị `+668m` (đỉnh `≥ 2.400m`: `+824m`), `|sai số|` TV `727m`, chỉ `12%` nằm trong `±200m`; 21/22 ngày mặt mây app ghim ở `2.130-2.236m` (khe mù `800->700hPa`); ngày `CLEAR` ở `≥ 2.400m` vẫn dựng `cloudTop` ở `79%` cặp. Nguồn người đi nay 33 cặp: 14 đúng - 11 sót - 1 nhầm. | không cần (không đổi engine) |
| 29/10/2026 | kiểm định cổng (giữ nguyên UI) | Kiểm định đề xuất tách bậc hiển thị `worthGoing && score >= 65` trên toàn kho `1.485` cặp (ngoài mẫu nghiêm ngặt `>= 14/10`, `n = 601`). Quyết định: **CHƯA đưa lên giao diện**, giữ 1 bậc "Đủ điều kiện săn mây" và đưa 3 lỗi gốc vào đợt sửa engine lớn. | Đỉnh `≥ 2.400m`: đúng `85%` (`23 TP - 4 FP`; ngoài mẫu `80%`, `LR+ = 4,70`) vs `19%` của `< 65`. Nhưng `< 2.400m` chỉ `13%` (`4 TP - 28 FP`), đuôi cao `77-80` đúng `0%` (`0 TP - 8 FP`, `7/8` là `PU_LUONG` nổ `13/52` ngày do cộng trùng 3 lần ẩm đáy thung lũng `400m`), vách đá `seasonAdjust` ngày `01/12` (`+8 -> 0`) sẽ xoá `18/27 = 67%` ca TP, và `0%` độ nhạy ở Tà Xùa + đợt lạnh khô `28-29/10`. | **Có** (agent khí tượng núi cao độc lập): chỉ ra cộng trùng 3 lần ẩm bề mặt (`+54` điểm), lệch cao độ đại diện `PU_LUONG` (`1.700m` vs DEM `1.468m`), vách đá mùa `01/12`, bỏ sót hành vi ở `< 65` và lật bậc 3-so-với-6 mô hình -> chọn Lộ trình A (sửa gốc vật lý trước, chưa bật huy hiệu UI). |
| 02/12/2026 | nhỏ (sửa lỗi dữ liệu + cổng deploy) | Sau kiểm toán độc lập toàn app (g2108, `docs/kiem-toan-ket-qua.md`): `analyzeLocation` lấy preset qua `presetForSpot`, đỉnh không thấp hơn chỗ đứng trong thư viện; deploy chạy lint + test. **Engine không đổi.** | Trước: 8/66 điểm bị hạ chỗ đứng 101-713 m khi phân tích. Sau: 0/66 (test mới, bỏ bản sửa thì đỏ); 302 test xanh. | Phát hiện do Gemini 4 Neon, phiên CloudHunter tự đo lại |
| 02/12/2026 | nhỏ (lỗi người dùng thấy + 1 quy ước, anh chốt #qb28d = A) | g65c8: buổi sáng đã qua không còn lên đầu trang; 00-04h tính sáng hôm nay; câu chữ không hứa biển mây ngày mưa/gió/mù; thiếu hẳn mây/mưa/gió thì loại mô hình ngày đó; mẫu ở mọi đèo; sạt lở đơn điệu (`route-1.3`, quy ước app `appRule`); nút cung đường ở trang kết quả. **Điểm, trạng thái, đáng đi không đổi** (ngoài ca thiếu dữ liệu). | N10: 0 ca thiếu hẳn trên 6 mô hình x 14 điểm. Sạt lở: 1.043 mẫu bản chụp, 0 đổi (chưa mẫu nào >= 100 mm). 317 test xanh; phá từng bản sửa thì đỏ; bấm thử bản dựng trên máy: nút cung đường ra kết quả tuyến. | Theo kiểm toán g2108; không phản biện thêm |

## Đợt `estimateCloudTop` (30/10/2026) - GIẢ THUYẾT VIẾT TRƯỚC KHI ĐO

Viết và commit TRƯỚC khi chạy bất kỳ phép đo nào của đợt này (theo bước a của luật cổng). Không thêm biến thể nào sau khi đã thấy kết quả.

**Vấn đề đã đo (29/10, `scripts/audit-cloud-top.ts`, 329 cặp):** vệ tinh đo mặt mây cao hơn app trung vị +668m, chỉ 12% số ca nằm trong ±200m. Ở 21/22 ngày, mặt mây app ghim vào 2.130-2.236m (mực 800hPa + 150m). Ngược lại, ở 239 cặp đỉnh ≥ 2.400m mà vệ tinh quang cả 5 khung, engine vẫn dựng mặt mây ở 79% số ca.

**Hai nguyên nhân giả định, hai thay đổi, thiết kế giai thừa 2×2 (chỉ 4 biến thể, không thêm):**
- **V0:** engine-2.8.3 hiện tại (đối chứng).
- **V1 "nội suy giao điểm":** khi lớp mây liên tục kết thúc ở mực L_i mà mực kế tiếp L_(i+1) không có mây và hai mực cách nhau ≤ 1.300m (`LEVEL_GAP_INTERP_MAX`, tức khe 800↔700hPa của GFS/ICON/UKMO), mặt mây = độ cao nơi RH nội suy tuyến tính cắt ngưỡng RH, thay cho "L_i + 150m". Mô hình không có mực 800 (khe 1.640m) giữ nguyên hành vi cũ. Lý do vật lý: mực quan trắc chỉ cho biết mây đến ÍT NHẤT đó, mặt mây thật nằm giữa hai mực.
- **V2a "ngưỡng RH thống nhất":** ngưỡng "có mây" theo RH trong `estimateCloudTop` đổi 80% → 90%, đúng bằng ngưỡng engine đã dùng ở `observerInCloud`. Lý do: một cột đã dùng hai tiêu chuẩn "mây" khác nhau; RH 80% trung bình ô lưới chưa phải mây. Đây là thống nhất nội bộ, không phải số chỉnh theo kết quả.
- **V2 = V1 + V2a.**

**Dự đoán (có thể bị bác bỏ):**
- H1: V1 làm sai số mặt mây vệ tinh-app ở đỉnh ≥ 2.400m giảm (trung vị |sai số| giảm ≥ 25%).
- H2: V2a giảm số lần dựng mặt mây ở ngày vệ tinh CLEAR ở đỉnh ≥ 2.400m. Cái giá chưa biết; sẽ báo đủ.
- H3 (đối chứng): Tà Xùa (1.800m) KHÔNG được V1 cứu, vì lỗi ở đó là mặt mây quá CAO (ẩm ≥ 80% cả cột), V1 chỉ chỉnh phía trên lớp mây. Nếu V2a cứu Tà Xùa thì đó mới là bằng chứng cho nguyên nhân ngưỡng ẩm.

**Dữ liệu và cách chấm:** tính lại bằng dữ liệu Open-Meteo hôm nay cho mọi (điểm × ngày) đã có sự thật (`replay`), CÙNG một mẻ cho cả 4 biến thể. Đây KHÔNG phải thứ app đã thấy hôm đó (API viết đè quá khứ), chỉ dùng để so các luật. Sự thật: người đi > Facebook (độ tin ≥ 0,6) > vệ tinh, đúng như `calibrate.ts`.

**Quy tắc quyết định (chốt trước):**
1. Điều kiện cứng: BỎ SÓT trên các ca người đi + Facebook (luật "đáng đi" tính lại) KHÔNG được tăng so với V0.
2. Điều kiện cần cho H1: trung vị |sai số mặt mây| ở đỉnh ≥ 2.400m giảm ≥ 25%, và không xấu đi ở điểm < 2.400m.
3. Báo nhầm tăng thì nêu rõ đổi lấy gì. Ca dùng để nghĩ ra bản sửa (Fansipan 25-29/10, Tà Xùa 04/10) không được tính là lợi ích.
4. Số tách riêng: đỉnh ≥ 2.400m / < 2.400m, Ba Vì tách hẳn (núi thấp đứng lẻ), Tà Xùa và Fansipan riêng.
5. Mọi ca đổi kết luận liệt kê theo cả hai chiều rồi đưa agent khí tượng độc lập phản biện. Không đạt điều kiện 1 thì KHÔNG đổi engine, chỉ ghi kết quả.

### Kết quả đợt `estimateCloudTop` (30/10/2026) - KHÔNG ĐỔI ENGINE

Chấm 4 biến thể đã đăng ký trước trên cùng một mẻ dữ liệu thô (`scripts/replay-raw.ts` lấy từ
historical-forecast-api, 2.723 điểm×ngày; `scripts/ab-cloudtop.ts` chấm; 1.494 hàng có sự thật:
36 người đi, 8 Facebook, 1.450 vệ tinh). Số liệu chính (đỉnh >= 2.400m, ngày vệ tinh thấy biển mây, khung sạch, n=120):

```
              V0      V1      V2a     V2
sai số TV    650m    628m    800m    805m     (vệ tinh - app, |.| trung vị 663/642/803/816m)
người đi+FB  đúng22 sót12 nhầm2 | V1 y hệt | V2a đúng25 sót9 nhầm3 | V2 đúng25 sót9 nhầm3
vệ tinh      đúng65 sót64 nhầm333 | V1 nhầm320 | V2a đúng73 sót56 nhầm410 | V2 nhầm410
ngày vệ tinh quang, đỉnh >=2400m: app vẫn dựng mặt mây 81% / 81% / 80% / 80%
```

**Kết luận theo luật đã ghi trước:** H1 (nội suy giảm sai số >= 25%) BỊ BÁC: V1 giảm 3%, V2a làm tệ đi 23%.
Điều kiện 2 thất bại nên không đổi engine, `ENGINE_VERSION` giữ `engine-2.8.3`. Hai tham số `rhCloudy`/`interp`
của `estimateCloudTop` giữ lại làm công cụ đo (mặc định không đổi, 128 test xanh). H3: V2a cứu 3 ca Tà Xùa/Fansipan/Suôi Thầu
(đúng hơn 3 ca người đi/FB) nhưng mất ca Suôi Thầu 25/8, thêm 1 báo nhầm Tà Xùa 29/10 và +77 "nhầm" theo vệ tinh.

**Phản biện của agent khí tượng độc lập và cách xử lý:**
1. V1 thua vì toán học (RH rớt mạnh giữa 800 và 700hPa thì giao điểm xấp xỉ +150m cũ). Ghi nhận, không thêm biến thể cứu.
2. CldTopHght (IR) có thể lệch CAO ở chế độ nghịch nhiệt (profile NWP làm trơn, đỉnh sương tự lạnh, thị sai vệ tinh, ô 2km trên sườn dốc). Nên "sai số 650m" là chênh giữa HAI ước lượng, chưa phải lỗi của app. Xử lý: từ nay không viết "app thấp 650m" như sự thật; việc kế tiếp là hiệu chuẩn vệ tinh bằng 10-20 ca ảnh có dấu giờ + DEM.
3. Mây tầng giữa mỏng có thể bị vệ tinh ghi thay biển mây. Xử lý: phép đo kế tiếp tách sai số theo `cloud_cover_mid` và `CldTopEmss` (hiện là tham số chết trong `classify`).
4. Chưa dùng `cloud_cover_mid`, sát khe 800-700hPa. Xử lý: đưa vào đề xuất phép đo kế tiếp, viết giả thuyết trước.
5. "V2a cứu Tà Xùa nên RH80 là gốc" không vững: 3 ca cùng vùng, nút xoay đơn điệu, số ngày độc lập 2-3. Xử lý: không dùng làm bằng chứng; H3 chỉ là đối chứng yếu. Phép phân biệt đề xuất: quét ngưỡng RH 70..98 xem có "đầu gối", tách < 2.400m, dùng sự thật không phải vệ tinh.
6. 81% dựng mặt mây ngày vệ tinh quang: chưa kết luận được lỗi engine hay vệ tinh mù. Phép thử rẻ nhất: trong ca đó, mặt mây dựng từ cloud_cover thật hay chỉ từ RH >= 80%.
7. Thứ tự đo đề xuất: (1) hiệu chuẩn vệ tinh bằng ảnh có giờ, (2) tách cc thật với chỉ RH, (3) thử cloud_cover_mid, (4) đổi đầu ra thành KHOẢNG [mực cuối còn ẩm, mực đầu tiên khô] với ΔH có cận, (5) ERA5 37 mực chỉ để đo khe mù. Không chỉnh ngưỡng RH tiếp.
8. Sai số chỉ tính trên ngày vệ tinh thấy biển mây và có top: thu hẹp về mẫu thuận lợi. Ghi nhận; lần sau in tỉ lệ ca bị loại mỗi biến thể.
9. Số ngày hiệu dụng ~34 (người đi+FB ~17-20 ngày), nên "+77 nhầm" không phải 77 quan sát. Xử lý: lần sau bootstrap theo ngày.
10. Replay là dữ liệu gần lead 0, tuyệt đối chỉ là cận trên; chỉ so tương đối giữa biến thể là hợp lệ.
11. Rò rỉ in-sample nhẹ (giả thuyết nghĩ sau khi đã xem Tà Xùa/Fansipan). Đã loại các ca đó khỏi "lợi ích" theo luật 3.
12. "đúng-không" bị lớp phủ định chi phối; lần sau báo LR+/LR- hoặc balanced accuracy theo nhóm.
13. Nhãn vệ tinh và thước đo sai số dùng chung CldTopHght, không độc lập. Ghi nhận như điểm 2.
14. Giữ đúng luật: điều kiện 2 thất bại thì không đổi engine, không lấy +3 ca người đi để lách. Đã làm theo.

### Phép đo kế tiếp (30/10/2026) - GIẢ THUYẾT VIẾT TRƯỚC KHI ĐO: mặt mây dựng từ RH thuần hay từ mây trực tiếp

Đây là việc 2 và 3 trong thứ tự agent đề xuất; chỉ ĐO, không đổi engine.
- Với mỗi (mô hình × điểm × ngày) ở đỉnh >= 2.400m mà V0 dựng được mặt mây, gọi lớp là "có mây trực tiếp" nếu ít nhất một mực trong lớp (từ đáy thung lũng tới mặt mây - 150m) có `cc >= 45`, ngược lại là "chỉ RH".
- **H4:** tỉ lệ "chỉ RH" ở ngày vệ tinh CLEAR cao gấp >= 2 lần ở ngày vệ tinh SEA_*. Nếu đúng, lớp chỉ-RH là bằng chứng yếu, hướng sửa sau này là đòi mây trực tiếp (làm theo luật cổng, không làm ở lượt này). Nếu không đúng, bỏ giả thuyết "dựng mây từ RH" là gốc.
- **H5 (cloud_mid):** `cloud_mid_dawn` trung vị cao hơn ở ngày vệ tinh SEA/FOGGED_IN so với CLEAR, và sai số mặt mây (vệ tinh - app) tương quan dương với `cloud_mid_dawn`. Nếu không thì cloud_mid không giải thích khe mù.
- Báo cáo kèm tỉ lệ ca bị loại và số NGÀY (không chỉ số hàng).

**Kết quả (30/10/2026, `scripts/rh-vs-cc.ts`, đỉnh >= 2.400m, 1.261 ca mô hình×điểm×ngày có mặt mây, 254 ca không dựng):**
```
vệ tinh     n    số ngày   mặt mây chỉ từ RH   cloud_mid trung vị
CLEAR      647     37            80%                 0%
SEA_*      348     26            69%                 0%
FOGGED_IN  259     24            49%                 3%
```
- **H4 BỊ BÁC:** tỉ lệ chỉ-RH ở ngày CLEAR / ngày SEA = 80/69 = 1,16, xa ngưỡng 2. Lớp chỉ-RH xuất hiện nhiều ở CẢ ngày có biển mây thật, nên "dựng mây từ RH" không phải gốc phân biệt được ngày quang. Không đòi mây trực tiếp.
- **H5 BỊ BÁC:** `cloud_mid_dawn` trung vị gần 0 ở mọi nhóm, Spearman với sai số = -0,10 (n=348). Cloud_mid không giải thích khe mù, bỏ hướng này.
- Quan sát phụ (không phải giả thuyết đã đăng ký, chỉ ghi lại): sai số (vệ tinh - app) lớn hơn khi mặt mây chỉ từ RH (768m, n=239) so với có mây trực tiếp (537m, n=109). Cả hai đều còn xa 0, nên cũng không cứu được.
- Hai hướng rẻ nhất của agent đều không ra gì, nên bước đáng làm tiếp là hiệu chuẩn chính vệ tinh bằng ảnh có dấu giờ (việc 1), vì phần lớn khoảng cách 650m có thể nằm ở phía vệ tinh. Cần ảnh từ anh hoặc từ bộ thu: ca có giờ 05:30-07:00 và nhìn thấy địa hình nhô khỏi biển mây.

## Đợt "dự báo tại điểm thung lũng" (19/11/2026, phiếu gcc29 vòng 3) - GIẢ THUYẾT VIẾT TRƯỚC KHI ĐO

Viết và commit TRƯỚC khi lấy dữ liệu hay chạy phép đo nào của đợt này (bước a luật cổng). Đây là ý (b) trong
`docs/skyradar-doi-chung.md` (anh đã duyệt): tìm điểm thung lũng THẬT bằng DEM trong bán kính 20 km rồi xin dự báo
TẠI toạ độ đó. Không thêm biến thể nào sau khi đã thấy kết quả.

**Vấn đề đã đo, nối với đợt trước:**
- Luật "đáng đi" khuyên đi 181 điểm-ngày, đúng 9 (5%); 16/17 ca báo nhầm vệ tinh thấy QUANG (CLEAR)
  (`docs/kiem-chung-ngoai-mau-va-ve-tinh.md`). Ở đỉnh >= 2.400m ngày vệ tinh quang, engine vẫn dựng mặt mây 79-81%.
- Đợt 30/10 đã bác hai hướng sửa trong `estimateCloudTop` (nội suy, ngưỡng RH 90) và H4/H5.
- Còn một hướng chưa thử, nằm ở ĐẦU VÀO chứ không ở công thức: hôm nay "thung lũng" của engine là dự báo tại
  toạ độ ĐỈNH, chỉ hạ `elevation=` xuống cao độ đáy (đáy = min DEM 5 điểm trong ~3,3 km, hoặc mặt cắt preset).
  Ô lưới mô hình chứa đỉnh là ô núi: ẩm/mây thấp của nó có thể là ẩm sườn núi, không phải đáy thung lũng, nên
  cổng `cloud_low_dawn < 15 && !valleySaturation && !rootedLowLayer` hay mở sai ở ngày quang.

**Điểm thung lũng (chốt trước):** lưới DEM (Open-Meteo Elevation, cùng nguồn app) bước 0,02° vĩ và 0,02° kinh,
trong đĩa bán kính 20 km quanh toạ độ đỉnh; bỏ điểm DEM <= 2 m (biển, đầm); lấy điểm THẤP NHẤT, hoà thì lấy điểm gần
đỉnh hơn. Không chỉnh bán kính, bước lưới hay luật chọn sau khi thấy kết quả.

**Hai nhánh, cùng một mẻ dữ liệu** (historical-forecast Open-Meteo, mô hình gfs_seamless, icon_seamless,
ukmo_seamless như đợt 30/10; hai nhánh xin xen kẽ trong cùng một lần chạy `scripts/replay-valley.ts`):
- A (hiện tại): toạ độ đỉnh, `elevation=` đáy thung lũng như `valleyElevationsForAll` (đúng như bản chụp).
- B (ý b): toạ độ điểm thung lũng, `elevation=` cao độ DEM điểm đó; `ctx.valleyElevation` = cao độ đó.
- Điểm quan sát (chỗ đứng): toạ độ đỉnh, `elevation=` cao độ đỉnh, `OBSERVER_VARS`; DÙNG CHUNG cho cả hai nhánh.
  (Khác `replay-raw.ts` cũ: bản đó lấy luôn khối thung lũng làm chỗ đứng.)
- Engine, ngưỡng, `isWorthGoing` giữ nguyên; chỉ đầu vào thung lũng đổi.

**Mẫu:** mọi (điểm × ngày) có sự thật VÀ có bản chụp: người đi, Facebook (`fbUsable`, giờ DAWN), vệ tinh
(bỏ BLOCKED_ABOVE, NO_DATA). Thứ bậc trùng: người đi > Facebook > vệ tinh. Ước tính ~71 ngày, ~60 điểm.

**Giả thuyết H-TL:** nhánh B giảm báo nhầm "đáng đi" vì ô lưới thung lũng khô hơn ô đỉnh ở ngày quang.

**Điều kiện ĐẠT (tất cả):**
1. Bỏ sót trên người đi + Facebook: B <= A (cứng, luật cổng c).
2. Báo nhầm "đáng đi" mọi nguồn: B <= 0,8 × A.
3. Bootstrap theo NGÀY (2.000 lần lấy lại ngày): khoảng 90% của (báo nhầm A - báo nhầm B) nằm hẳn trên 0.
4. Balanced accuracy trên người đi + Facebook: B >= A.
Không đạt một điều kiện thì KHÔNG gộp vào engine; ghi số và lý do.

**Báo cáo kèm (không phải cổng):** bảng đúng/sót/nhầm theo nguồn và theo nhóm (>= 2.400m, < 2.400m, Ba Vì, Tà Xùa,
Fansipan); bỏ sót theo vệ tinh (đổi lấy gì); tỉ lệ dựng mặt mây ở ngày vệ tinh CLEAR đỉnh >= 2.400m; sai số mặt mây
so với vệ tinh khung sạch; số ngày hiệu dụng; phân bố khoảng cách và cao độ điểm thung lũng; MỌI ca đổi kết luận
theo cả hai chiều. Replay là dữ liệu gần lead 0, chỉ so tương đối A với B là hợp lệ.

**Sửa đổi trước khi có kết quả (19/11/2026, 10:50):** lần chạy đầu bị Open-Meteo trả 429 "Hourly API request limit"
ngay ở lệnh DEM đầu tiên (hạn ngạch giờ đã hết từ trước, chưa lấy được số nào). Lưới 20 km cần ~270 điểm/đỉnh × 58 đỉnh,
nên phần dò DEM chuyển sang OpenTopoData `srtm90m` (SRTM 90 m, cùng độ phân giải với DEM của Open-Meteo) để không
ăn vào hạn ngạch dự báo. Luật chọn điểm (bán kính, bước lưới, bỏ <= 2 m, lấy thấp nhất) giữ nguyên. Dự báo A/B/O vẫn lấy
từ Open-Meteo historical-forecast như đã ghi. Chưa xem dữ liệu dự báo nào khi sửa.

**KẾT QUẢ (19/11/2026, 12:40): KHÔNG ĐẠT, engine giữ nguyên, không đổi `ENGINE_VERSION`.**
Chạy `scripts/replay-valley.ts` (69 ngày 23/8-18/11, 58 điểm, 1.954 điểm-ngày có dữ liệu cả hai nhánh) rồi
`scripts/ab-valley.ts`. Trúng/trượt dùng đúng `isWorthGoing` của engine, không dùng điểm số.

| Nguồn | n | A đúng/sót/nhầm/đúng-không, BA | B đúng/sót/nhầm/đúng-không, BA |
|---|---|---|---|
| người đi | 49 | 25/13/3/8, 0,693 | 28/10/3/8, 0,732 |
| Facebook | 23 | 1/12/0/10, 0,538 | 5/8/0/10, 0,692 |
| vệ tinh | 1.882 | 78/116/416/1.272, 0,578 | 82/112/609/1.079, 0,531 |

Bốn điều kiện: (1) sót người đi+FB A 25, B 18: đạt. (2) báo nhầm mọi nguồn A 419, B 612, trần 335: TRƯỢT.
(3) bootstrap theo ngày, khoảng 90% của (nhầm A - nhầm B) = [-241, -143]: TRƯỢT. (4) BA người đi+FB 0,683 -> 0,752: đạt.
Kèm: tổng lời khuyên đi A 523 (đúng 104), B 727 (đúng 115); ngày có báo nhầm A 51, B 58. Nhóm < 2.400m nhầm 211 -> 406.
Sai số mặt mây (vệ tinh - app) ngày SEA khung sạch: >= 2.400m trung vị +624 -> +990 m; < 2.400m -162 -> +122 m.
Ngày CLEAR đỉnh >= 2.400m dựng mặt mây 83% -> 78%. Điểm thung lũng: khoảng cách trung vị 18,8 km, 24/58 ở rìa đĩa
(>= 19 km), 5 điểm <= 20 m (Ba Vì 8, Bạch Mã 4, Tam Đảo 7, Bà Đen 3, Bình Liêu 11). Ca đổi kết luận: người đi+FB 17 ca
(11 bắt thêm, 4 sót thêm, 1 nhầm thêm, 1 bớt nhầm; danh sách in đủ bởi ab-valley); vệ tinh 278 nhầm thêm, 85 bớt nhầm,
12 sót thêm, 16 bắt thêm. Cơ chế thấy được: B dựng mặt mây thấp hẳn (từ ~2.000 m xuống 500-900 m) nên mặt mây nằm dưới
đỉnh và thành "biển mây" -> nói "đi" nhiều hơn; NGƯỢC với giả thuyết H-TL (ô thung lũng khô hơn -> ít nhầm).
Công bố: trước lượt đầy đủ đã chạy thử script chấm trên 16 ngày đầu (167 hàng) để kiểm script; không đổi luật sau đó.

**Phản biện độc lập (agent đóng vai chuyên gia khí tượng vùng núi, nhận giả thuyết + số + ca đổi, không nhận kết luận):**
1. Luật "thấp nhất trong 20 km" sai về vật lý: điểm do biên đĩa quyết định, rơi vào đồng bằng/ven biển hoặc ô mô hình
   khác hẳn (GFS ~25 km, ICON/UKMO ~10 km), tức đưa vào "khí hậu ô đồng bằng lân cận". -> Nhận. Ghi là cái bị bác là
   CÁCH HIỆN THỰC này, chưa phải ý "dự báo tại thung lũng thật".
2. Phần lời trên người đi+FB là hệ quả của việc nói "có" nhiều hơn trên nguồn chọn lọc dương (FB 0 báo nhầm cả hai
   nhánh; người đi 38 có / 11 không); Fansipan 18-20/10 là một đợt thời tiết đếm ba lần; riêng Tà Xùa BA còn giảm. -> Nhận;
   không dùng nhóm con để cứu.
3. Nghi định nghĩa "trúng" theo trạng thái (Fansipan B 30 vẫn trúng). -> Đã kiểm: dùng `isWorthGoing` (SEA + đồng thuận
   + ΔH > 100 m), điểm số không quyết định lời khuyên. Không sai.
4. Vệ tinh có thể sót biển mây hẹp dưới đỉnh, nhưng sai số đó chung cho A và B; nhầm gần gấp đôi ở < 2.400m và CI theo
   ngày quá xa 0 nên không đổ cho nhãn được. -> Nhận.
5. FAIL đúng; không có gì làm phép thử mất hiệu lực. Nhánh A cũng không trung tính (`elevation=` chỉ chỉnh nhiệt theo
   gradient). -> Ghi lại.
6. Đề xuất đợt sau (CHƯA làm, chỉ ghi để đăng ký trước nếu anh muốn): điểm thung lũng trong vùng nhìn thấy từ đỉnh,
   cùng lưu vực, 3-8 km, thấp hơn đỉnh 300-1.500 m, loại DEM < 50 m, bắt buộc khác ô mô hình, trung bình 3-4 điểm;
   kiểm cơ chế trên đầu vào (RH 2 m, mây thấp, BLH ngày quang) TRƯỚC khi chấm điểm; bán kính 5/10/20 km đăng ký trước;
   bootstrap theo đợt thời tiết; thu thêm nhãn âm người đi; kiểm công suất (72 nhãn không phân biệt nổi chênh 7 ca);
   xác nhận ngoài mẫu từ 20/11 bằng dự báo thật.

## Đợt "thung lũng v2: điểm nhìn thấy từ đỉnh" (đăng ký 19/11/2026, phiếu gcc29 vòng 4) - VIẾT TRƯỚC, CHẤM NGOÀI MẪU

Viết và commit TRƯỚC khi có dữ liệu chấm. Nối từ đợt "dự báo tại điểm thung lũng" ở trên (bị bác bằng số). Luật chọn điểm
mới theo phản biện độc lập của đợt đó. **Chỉ chấm trên các ngày 20/11/2026 trở đi** (ngoài mẫu: chưa ai nhìn ngày nào
trong đó). KHÔNG chấm lại trên 69 ngày 23/8-18/11 đã nhìn. Ngày chấm dự kiến: **20/12/2026**, khi có đủ 30 ngày
(20/11-19/12). Không gộp vào engine nếu không đạt, kể cả khi đạt một phần.

**Luật chọn điểm (chốt trước, tính bằng `scripts/valley-v2-points.ts`, kết quả commit ở `data/valley-v2-points.json`
TRƯỚC khi có ngày chấm nào):**
- Lưới DEM SRTM 90 m (OpenTopoData `srtm90m`) bước 0,005° (~550 m), trong vành 3-8 km quanh toạ độ điểm thư viện.
- Ứng viên hợp lệ khi: DEM >= 50 m; thấp hơn mắt người đứng 300-1.500 m (mắt = max(cao độ thư viện, DEM tại toạ độ) + 2 m);
  NHÌN THẤY từ chỗ đứng (đường ngắm thẳng, lấy mẫu mỗi ~250 m bằng nội suy song tuyến trên lưới, không mẫu nào cao hơn
  đường ngắm; bỏ qua cong Trái Đất, ~4 m ở 8 km); nằm ở ô 0,1° khác ô chứa chỗ đứng (xấp xỉ "khác ô" của ICON/UKMO ~10 km;
  GFS 0,25° có thể vẫn chung ô, ghi nhận là giới hạn).
- "Cùng lưu vực" chỉ được XẤP XỈ bằng điều kiện nhìn thấy (đường ngắm không vướng sống núi). Không có phân lưu vực thật.
- Mỗi góc phần tư (B, Đ, N, T, tâm theo hướng chính, 90°) lấy ứng viên THẤP NHẤT; hoà thì gần hơn. Điểm thư viện cần
  ít nhất 2 góc có ứng viên, thiếu thì loại khỏi đợt (ghi tên, không thay luật).
- Không chỉnh bán kính, bước lưới, ngưỡng cao độ, luật chọn sau khi đã ghi tệp điểm.

**Hai nhánh, cùng một mẻ** (historical-forecast Open-Meteo, gfs_seamless/icon_seamless/ukmo_seamless như đợt trước;
replay gần lead 0 nên chỉ so tương đối):
- A (hiện tại): như đợt trước.
- C: khối thung lũng = TRUNG BÌNH từng giờ, từng biến của dự báo tại 2-4 điểm v2 (mỗi điểm `elevation=` DEM của nó);
  giờ nào thiếu quá nửa số điểm thì giờ đó null. `ctx.valleyElevation` = trung bình DEM các điểm.
- Chỗ đứng O dùng chung. Engine, ngưỡng, `isWorthGoing` giữ nguyên.

**Bước 0, kiểm cơ chế (chấm TRƯỚC điểm số; trượt thì DỪNG, không chấm bước sau):** trên các điểm-ngày vệ tinh CLEAR,
giờ 05-07 VN: trung vị của (A - C) mây tầng thấp > 0 VÀ trung vị (A - C) RH 2 m > 0 (tức C khô hơn A ở ngày quang,
đúng cơ chế giả thuyết). In cả BLH để tham khảo, không làm cổng.

**Mẫu:** mọi (điểm × ngày) 20/11-19/12 có sự thật: người đi, Facebook (`fbUsable`, DAWN), vệ tinh (bỏ BLOCKED_ABOVE,
NO_DATA). Thứ bậc: người đi > Facebook > vệ tinh.

**Điều kiện ĐẠT (tất cả):**
1. Bỏ sót người đi + Facebook: C <= A.
2. Báo nhầm "đáng đi" mọi nguồn: C <= 0,8 × A.
3. Bootstrap theo KHỐI 5 ngày liên tiếp (xấp xỉ đợt thời tiết; 2.000 lần): khoảng 90% của (nhầm A - nhầm C) hẳn trên 0.
4. Balanced accuracy người đi + Facebook: C >= A.
**Kiểm công suất:** nếu người đi + Facebook có < 20 hàng hoặc < 5 hàng "có", điều kiện 1 và 4 KHÔNG chấm được ->
kết luận "CHƯA ĐỦ MẪU", không gộp, kéo dài thêm 30 ngày với đúng luật này (ghi ngày kéo dài vào đây).
Nhóm chính chia trước: >= 2.400m / < 2.400m. Không thêm nhóm sau khi thấy kết quả.

**Báo cáo kèm (không phải cổng):** như đợt trước, cộng phân bố khoảng cách/cao độ/số góc của điểm v2, và mọi ca đổi.

**Tệp điểm đã ghi 19/11/2026 13:05 (trước mọi ngày chấm):** `data/valley-v2-points.json`, chạy một lượt đủ 58/58 điểm thư viện,
không thiếu DEM. 45/58 điểm có >= 2 góc. 13 điểm bị loại theo luật (không thay luật): SAPA_HAM_RONG, DEO_KHAU_PHA,
DOI_MAM_XOI, DEO_O_QUY_HO, DEO_PHA_DIN, DEO_MA_PI_LENG, BA_DEN, MANG_DEN, CAU_DAT, LINH_QUY_PHAP_AN, TA_NANG, KEO_LOM, DON_DEN.
Lúc chấm 20/12, các điểm này không có nhánh C và nằm ngoài mẫu so sánh A/C (ghi số hàng bị bỏ vì lý do này).

## Đợt "mượn module của nhánh agy" (đăng ký 19/11/2026, phiếu g95c6) - VIẾT TRƯỚC KHI TẢI SỐ

Anh Phong chọn A (19/11 20:00, câu #qa3cf): giữ engine CloudHunter, chỉ mượn `routeDifficulty.ts` và `ephemeris.ts`
của nhánh agy (`vn-skycast`), mỗi module một vòng, đăng ký trước, chấm trên tập chưa thấy rồi mới giữ. Không gộp
khung 8 mực vệ tinh. Cả hai vòng KHÔNG đụng điểm/trạng thái/đáng đi của engine biển mây.

### Vòng 1: luật độ khó cung đường của agy (`evaluateRouteDifficulty`)

**Đối chiếu trước (đọc code, chưa có số):** agy có 7 nhóm (mưa giờ, mưa 24h, mưa 72h, sương/tầm nhìn, đi trong mây,
gió giật, lạnh theo cao độ, đèo lúc tối). CloudHunter route-1.2 đã có đủ các nhóm này (cộng dông, sạt lở QĐ 18), nên
không mượn nguyên module (trùng chức năng, hai luật song song làm người dùng thấy hai mức khác nhau). Chỉ chấm các
CHỖ KHÁC thành từng biến thể, mỗi biến thể thay đúng một nhóm trong `assessPoint`, phần còn lại giữ route-1.2:
- **D1 đi trong mây:** luật agy (cao >= 500 m; LCL = 125 x (T - Td) <= 250 m, RH >= 90, mây thấp >= 60 -> mức 1;
  LCL <= 125, RH >= 95, mây thấp >= 75 -> mức 2; thêm tầm nhìn < 300 m hoặc (>= 1.200 m và trời tối) -> mức 3)
  thay nhánh INCLOUD của app (>= 800 m, RH >= 97, mây thấp >= 90 -> mức 2). Td tính từ T và RH bằng công thức Magnus
  (app không xin `dew_point_2m`). Tầm nhìn: agy 1000/500/200 m thay 1000/200 m.
- **D2 mưa theo giờ:** agy 1 / 4 / 10 mm/h, không có nhánh xác suất mưa; thay 0,5 / 3 / 10 mm/h + xác suất >= 70%.
- **D3 lạnh xe máy theo gió lùa (wind chill NWS, gió = max(gió 10 m, tốc độ xe 40 km/h)):** cảm nhận <= 12 / 8 / 3 °C
  (hoặc không khí <= 2) -> mức 1 / 2 / 3; ô tô 6 / 3 / 1 °C. Thay nhóm lạnh/băng của app.
- Không chấm, không mượn: gió giật (không có nhãn gió nào), đèo lúc tối có leo thang (không có nhãn), mưa 72h
  70/120/200 mm (app đã bỏ mốc 72h vì không có nguồn; nguồn agy ghi "VIGMR/Caine 1980" nhưng Caine là đường cường độ -
  thời gian, không cho ra ba mốc này), điểm rủi ro 0-100 (trọng số tự đặt, không nguồn).

**Tập chấm (chưa luật nào được chỉnh theo nó):** 77 nhãn đường Facebook dùng được (độ tin >= 0,6) trong
`/srv/data/cloudhunter-mxh/nhan-duong.nhap.json` (28/9-18/11/2026, bộ thu FB, luật chữ, không LLM). Ngưỡng route-1.2
lấy từ tài liệu; nhánh INCLOUD của app nghĩ ra từ số đo Tà Xùa 19/11 06h, ngày đó KHÔNG có trong tập. Nơi: "Cầu Kính
Rồng Mây" và "Đèo Ô Quy Hồ" -> toạ độ DEO_O_QUY_HO (22,3550, 103,7740, 2.035 m); "Tà Xùa cả khu" -> TA_XUA_SON_LA
(21,2764, 104,4239), cao 1.770 m (DEM đường xe). Thời tiết: Open-Meteo historical-forecast (`best_match`, cùng biến
`ROUTE_HOURLY_VARS`, `elevation=` như trên). Giới hạn đã biết: đây là chuỗi dự báo gần giờ phân tích, không phải dự báo
có lead như người dùng thấy, nên chỉ kiểm LUẬT, không kiểm tài dự báo.

**Phép đo:** mỗi đoạn nhãn, mỗi loại k thuộc {fog, rain, cold}: sự thật CÓ nếu k trong `kinds`, KHÔNG nếu k trong
`kindsAbsent`, còn lại bỏ. Luật "báo" k = mức cao nhất của cờ loại k (fog = fog; rain = rain, storm, landslide;
cold = cold, ice) trong 4 giờ [giờ đăng - 3h, giờ đăng] >= 1 (chính, vì tập có 0 nhãn `hard >= 2`); in thêm >= 2.
Giờ thiếu số thì không báo, và đếm số giờ thiếu.

**Cổng giữ (mỗi biến thể so route-1.2, cùng mẻ):** (a) bỏ sót mới <= cũ; (b) báo nhầm tăng thêm <= số bỏ sót giảm;
(c) phải tốt hơn hẳn ở ít nhất một trong hai; (d) đủ mẫu: >= 3 nhãn CÓ và >= 10 nhãn KHÔNG cho loại đó, thiếu thì
"CHƯA ĐỦ MẪU" = không giữ. Hoà = không giữ (ít luật hơn). Giữ thì tăng `ROUTE_RULES_VERSION` và gọi agent phản biện
trước khi commit. Tập tiếp theo (kiểm lại, không phải cổng lần này): nhãn FB và bản chụp tuyến từ 21/11/2026.

### Vòng 2: thiên văn agy (`ephemeris.ts`, astronomy-engine 2.1.19) so với `services/astroService.ts` (suncalc 2.0.1)

**Giả thuyết:** suncalc lệch đáng kể ở giờ trăng mọc/lặn (thuật toán gần đúng, và `getMoonTimes` lấy nửa đêm theo
múi giờ CỦA MÁY), astronomy-engine thì không. Thay suncalc chỉ khi điều đó đúng.
**Mẫu chuẩn độc lập:** USNO API `rstt/oneday` (tz=7, độ cao 0 cho cả ba bên), 4 điểm TA_XUA_SON_LA, DEO_O_QUY_HO,
BACH_MA, LANG_BIANG x ngày 5 mỗi tháng 12/2026-11/2027 = 48 điểm-ngày, chưa ai dùng để kiểm. Sự kiện: mặt trời mọc,
lặn, đầu chạng vạng sáng (-6°), trăng mọc, trăng lặn. suncalc chạy hai lần: TZ=Asia/Ho_Chi_Minh (máy người dùng VN)
và TZ=UTC; cổng tính theo lần TZ VN, lần UTC chỉ báo cáo.
**Cổng giữ:** (1) astronomy-engine mọi sự kiện |lệch| <= 1 phút (USNO làm tròn phút); VÀ (2) suncalc TZ VN có trung vị
|lệch| trăng mọc/lặn > 1 phút, HOẶC có sự kiện lệch > 3 phút, HOẶC thiếu/sai ngày sự kiện USNO có. (1) trượt hoặc
(2) không xảy ra -> không giữ, không thêm phụ thuộc. Giữ thì đo thêm cỡ gói (gz) và tải lười nếu > 30 KB.
Độ rọi trăng: chỉ báo cáo, không làm cổng.

### Kết quả đợt "mượn module của nhánh agy" (19/11/2026, chấm sau commit đăng ký d7e5c56)

**Vòng 1 - luật cung đường: KHÔNG GIỮ gì, route-1.2 giữ nguyên.** `npx vite-node scripts/score-agy-route.ts <nhan-duong.json>`, 77 nhãn,
308 giờ, 0 giờ thiếu số, tầm nhìn và xác suất mưa không null giờ nào. Ngưỡng >= 1 (chính):

| Loại (CÓ/KHÔNG) | route-1.2 trúng/sót/nhầm | biến thể trúng/sót/nhầm | cổng |
|---|---|---|---|
| Sương 6/61 - D1 đi trong mây LCL | 5 / 1 / 29 | 5 / 1 / 35 | trượt (a-b): +6 báo nhầm, không bớt sót |
| Mưa 4/67 - D2 mưa giờ 1/4/10, bỏ xác suất | 3 / 1 / 16 | 3 / 1 / 6 | qua (a)-(d) |
| Lạnh 3/0 - D3 gió lùa xe máy | 1 / 2 / - | 2 / 1 / - | CHƯA ĐỦ MẪU (0 nhãn KHÔNG) |

Ngưỡng >= 2: mưa như nhau (0/4/2); sương D1 5/1/28 so 5/1/29. Ca đổi D1 (đều báo nhầm mới, sự thật KHÔNG sương): Ô Quy Hồ 06/11 12:10, 15:34,
08/11 13:35, 15/11 08:17, 08:33; Tà Xùa 05/10 08:30 (mức 3). Ca đổi D2 (đều bớt báo nhầm, sự thật KHÔNG mưa): Ô Quy Hồ 17/10 12:31, 13:15,
02/11 12:14, 03/11 08:01, 04/11 12:26, 13:12, 14:20, 05/11 15:43, 08/11 13:35; Tà Xùa 30/10 15:28. D2 không thêm ca sót nào. Ca D3 bắt thêm: Tà Xùa 06/10 09:30.

**Phản biện độc lập (agent chuyên gia khí tượng vùng núi, một lần) cho D2, từng ý và cách xử lý:**
1. [chặn] D2 đổi ba thứ cùng lúc. -> Đã tách: 6/10 ca bớt nhầm là do bỏ nhánh xác suất (02-05/11, mưa mô hình 0-0,3 mm, xác suất 70-98%),
   4/10 do mưa 0,5-0,9 mm/h (17/10 x2, 08/11, 30/10). 3 ca trúng 12/11 có 1,1-2 mm/h, vẫn trúng với mốc 1 mm. Việc tách làm SAU khi thấy số,
   nên không dùng làm lý do giữ phần nào.
2. [nên xử lý] Chuỗi gần phân tích thiên vị chống nhánh xác suất (ở lead 1-2 ngày, xác suất tổ hợp giữ độ bất định mà mm/h tất định làm mượt).
   -> Đồng ý; 6/10 lợi ích đến đúng từ phần mà phép chấm thiên vị. Không bỏ nhánh xác suất.
3. [ghi chú] 0,1-0,9 mm/h trên đèo hay là mưa phùn giả do nâng địa hình; nâng mốc lên 1 mm hợp lý về khí tượng. -> Ghi nhận, nhưng chỉ có 4 ca
   và việc chọn phần này là sau khi thấy số; chuyển thành biến thể đăng ký trước cho tập sau.
4. [nên xử lý] Mức 2 từ 3 lên 4 mm/h không có số nào ủng hộ (hoà), 3 gần ranh AMS/WMO 2,5 hơn. -> Giữ 3.
5. [nên xử lý] "Nắng đẹp" lúc đăng 12-15h chỉ là sự thật trung bình cho cửa sổ 4 giờ; mưa rào đèo rất cục bộ, nên một phần "báo nhầm" có thể đúng.
   -> Ghi vào cách chấm tập sau: cửa sổ 2 giờ, bản chụp tuyến có lead.
6. [chặn với câu "không tăng bỏ sót"] 4 ca CÓ, 3 cùng ngày 12/11, nên n hiệu dụng ~2: "không thấy tăng", không phải bằng chứng. -> Đúng; ưu tiên
   dân phượt là bỏ sót tệ hơn báo nhầm, nên với bằng chứng mỏng như vậy không hạ độ nhạy cảnh báo.
7. [ghi chú] `TH.RAIN_LIGHT` còn dùng ở Tóm tắt ngày và khối dông. -> Không đổi gì nên không phát sinh hai ngưỡng.
Kết luận vòng 1: không giữ D1, D2, D3. **Đăng ký trước cho tập sau** (bản chụp tuyến `*-routes.json` từ 21/11/2026 có `samples[].wx` theo lead,
ghép nhãn FB đường cùng ngày, cửa sổ [giờ đăng - 2h, giờ đăng], cùng cổng (a)-(d)): D2a = mốc mức 1 lên 1 mm/h, giữ xác suất >= 70% và mức 2 = 3 mm;
D2b = giữ 0,5 mm, bỏ nhánh xác suất. Chấm khi mưa có >= 10 nhãn CÓ hoặc tới 20/12/2026, cái nào trước. D3 chờ có nhãn "không lạnh"
(bộ thu FB hiện chưa gắn `kindsAbsent: cold`).

**Vòng 2 - thiên văn: GIỮ, `astroService` chuyển sang astronomy-engine 2.1.19.** Chuẩn USNO `rstt/oneday`, 48 điểm-ngày (TA_XUA_SON_LA,
DEO_O_QUY_HO, BACH_MA, LANG_BIANG x ngày 5 mỗi tháng 12/2026-11/2027), độ cao 0. |lệch| phút:

| Sự kiện | astronomy-engine trung vị / max | suncalc như app gọi (TZ VN) trung vị / max / số lần > 3 phút |
|---|---|---|
| Mặt trời mọc | 1 / 1 | 1 / 2 / 0 (nhưng là của NGÀY HÔM TRƯỚC: mốc 05:00 VN = 22:00 UTC hôm trước) |
| Mặt trời lặn | 1 / 1 | 1 / 1 / 0 (ngày hôm trước) |
| Đầu chạng vạng -6° | 0 / 1 | 1 / 2 / 0 (ngày hôm trước) |
| Trăng mọc | 0 / 1 | 1 / 63 / 16 |
| Trăng lặn | 1 / 1 | 52 / 67 / 48 (48/48 ra trăng lặn của ngày hôm trước) |

TZ=UTC cho suncalc ra y hệt. Cổng (1) đạt (mọi sự kiện <= 1 phút), cổng (2) đạt (trăng lặn trung vị 52 > 1, có lệch > 3). Thử gọi suncalc kiểu
khác (mốc trưa VN; nửa đêm UTC) vẫn ra sự kiện ngày khác, vì `getMoonTimes` tìm trong cửa sổ 24h theo nửa đêm UTC hoặc múi giờ máy. Độ rọi trăng
không làm cổng. Cỡ gói đo sau build: chunk `astroService` 58,5 KB, gzip 25,7 KB (dưới mốc 30 KB gz đã đăng ký, nên tải lười không bắt buộc), vẫn để
`AnalysisResult` import động cho gói chính không đổi (dòng trăng hiện khi mô-đun về). Bỏ phụ thuộc suncalc. Kiểm đột biến: 3 ca USNO trong `tests/engine.test.ts` trượt cả 3 trên bản suncalc cũ, qua trên bản mới.
Không mượn phần khác của `ephemeris.ts` (đường độ cao 24h, chạng vạng hàng hải): app chưa có chỗ dùng.

## 19/11/2026 (phiếu gd355) - Khung 8 mực áp suất của agy làm CỔNG CHỐNG BÁO NHẦM, chạy BÓNG (đăng ký trước, chưa chạy gì)

Anh Phong chốt (19/11, sau bảng so sánh hai nhánh): giữ engine CloudHunter; thử `cloudSea.ts` của nhánh agy CHỈ như cổng chặn báo nhầm; chạy bóng, không đổi
kết quả hiển thị; chấm trên điểm-ngày chưa thấy. Mục này viết TRƯỚC khi có bất kỳ số nào của cổng trên dữ liệu CloudHunter (commit đăng ký đứng trước commit code).

**Điều đã biết (nguồn: bảng so sánh của Tổng quản, số của agy, chưa tự đo lại):** vệ tinh nghiêm ngặt n=1791, agy báo nhầm 245 / CloudHunter 433; accuracy 82,0% / 72,9%.
Accuracy cao hơn phần lớn do agy báo "có" ít hơn; recall field của agy 20,6% so 64,7%. Nên không có cơ sở tin cổng giữ được ca đúng - đó chính là điều cần chấm.

**Giả thuyết H1.** Khi engine CloudHunter báo "đáng đi" mà thuật toán agy (cửa sổ rạng sáng 04-07h) kết luận `khong`, ca đó nghiêng về BÁO NHẦM nhiều hơn ca còn lại.
Nói cách khác: cổng "đáng đi VÀ agy != khong" loại được tỷ lệ báo nhầm vệ tinh lớn hơn rõ rệt so với tỷ lệ ca đúng (cả vệ tinh lẫn người đi) mà nó loại theo.
H0: cổng chỉ làm mỏng ngẫu nhiên (loại ca đúng và ca nhầm cùng tỷ lệ). Cổng chỉ có chiều CHẶN (veto): không bao giờ thêm báo đúng, không bao giờ thêm báo nhầm.

**Cổng chốt (một biến thể duy nhất, không chọn lại sau khi thấy số):** `G = worthGoing(CloudHunter) VÀ agy.ketLuan != 'khong'` (agy `co` hoặc `co_the` thì giữ). Mọi biến thể khác
(chỉ giữ khi agy `co`; ngưỡng xác suất; theo giờ) nếu có in ra chỉ là THÃM DÒ, không đủ điều kiện để giữ.

**Cách tính cổng (bóng):** chép NGUYÊN VĂN thuật toán `evaluateCloudSeaDawn` v1.0 của agy (cùng hằng số, cùng trọng số) vào `services/agyCloudSea.ts`; một bộ chuyển đổi
đưa dữ liệu CloudHunter vào, KHÔNG gọi thêm API (ngân sách Open-Meteo, quy tắc dev 11). Lệch so với agy, ghi thẳng ra đây vì làm đổi ý nghĩa của phép thử:
1. Mô hình: bản chụp xếp hạng dùng GFS + ICON + UKMO (không có ECMWF/JMA như agy). Trọng số theo bảng của agy: gfs 0,20, icon 0,25, ukmo 0,20 (UKMO không có trong bảng agy, rơi về mặc định 0,20 của chính code agy).
2. Mực áp suất: CloudHunter có 975/950/925/900/850/800/700 hPa (7 mực), agy 1000/950/925/900/850/800/700/600 (8 mực). Không có 1000 và 600 hPa.
3. Gió: chỉ có gió ở 925/850/700 hPa; không có gió 10 m, gió giật, tầm nhìn. Nhánh tầm nhìn trong `biMuTaiDinh` và nhánh gió 10 m/giật không bao giờ chạy; gió cổng lấy từ nội suy mực.
4. Điểm đặt dự báo: lấy `elevation=` đáy thung lũng như engine CloudHunter, nên nhiệt/ẩm 2 m là tại đáy; `modelElevationM` không có (nhánh dùng nó tắt).
5. `valleyElevationM` = đáy DEM của CloudHunter (đủ cho mọi điểm xét), không phải ước tính tạm của agy.
Vì 1-4, đây là "thuật toán agy trên đầu vào CloudHunter", KHÔNG phải bản chạy y nguyên của agy; kết luận của vòng này chỉ áp cho dạng đó. Số của agy (82%/245) không được dùng làm bằng chứng.

**Cột bóng:** mỗi điểm trong `data/observations/<D>-forecast.json` (bản chụp mới) có thêm `agyGate` = `{ ver, ketLuan, xacSuat, doDongThuan, soMoHinh, gioTot }` hoặc
`{ ver, error }` (lỗi thì ghi lỗi, không bỏ trống im lặng). Bản chụp cũ không được vá. Hiển thị, điểm, trạng thái, `worthGoing`, thứ hạng KHÔNG đổi (test so trước/sau).

**Tập chấm (chưa thấy):** chỉ điểm-ngày thuộc bản chụp CÓ cột `agyGate` (tức từ bản chụp đầu tiên sau commit code, không ngày nào trước đó, không chụp bù); nhãn theo đúng
luật `calibrate.ts` hiện tại (vệ tinh bỏ BLOCKED_ABOVE/NO_DATA; nhãn người đi > Facebook > vệ tinh cho cùng điểm-ngày). Ba tập: VT = điểm-ngày mà nhãn cuối là vệ tinh; FIELD = nhãn người đi + Facebook dùng được (độ tin >= 0,6).
Không dùng ca nào để nghĩ ra cổng (cổng chốt trước khi có số nào trên dữ liệu này).

**Khi chấm:** khi FIELD có >= 30 điểm-ngày mới, hoặc ngày 20/12/2026, cái nào TRƯỚC. Công cụ chấm viết trước khi có dữ liệu (`scripts/score-agy-gate.ts`), in cả bảng đếm thô.

**Phản biện độc lập (1 lần, trước khi commit đăng ký) và cách đã xử lý:** 4 ý [chặn] và 7 ý khác, đều đã đưa vào phần dưới: (1) ca `chua_co_du_lieu`/lỗi chuyển đổi = KHÔNG chặn, báo riêng;
(2) K3 viết lại thành hiệu hai tỷ lệ loại có cận bootstrap; (3) K1-K3 trên VT bắt buộc kèm số FIELD, ngược hướng thì không giữ; (4) tương quan ngày: bootstrap theo KHỐI 3 ngày + số ngày độc lập;
(5) K4/K5 là điều kiện LOẠI, kèm cận trên 95% của tỷ lệ mất; (6) công suất: không hạ ngưỡng; (7) in tỷ lệ nhánh sương bị tắt + số mô hình hợp lệ; (8) chấm MỘT lần, ghi mọi lần chạy, đóng băng `calibrate.ts`,
bộ chuyển đổi chỉ test bằng dữ liệu tổng hợp; (9) cắt/phân tầng theo `ENGINE_VERSION`; (10)-(11) trần theo điểm.

**Quy tắc xử lý (đóng băng tại commit đăng ký):**
- Cửa sổ rạng sáng = bốn giờ 04, 05, 06, 07 theo giờ VN của ngày D (`Asia/Bangkok` trong dữ liệu). Giờ nào thiếu mô hình/mực thì agy tự bỏ giờ đó (code agy); không có giờ hợp lệ nào = `chua_co_du_lieu`.
- `chua_co_du_lieu` hoặc lỗi bộ chuyển đổi: G GIỮ nguyên quyết định CloudHunter (không chặn). Đếm riêng theo từng tập; nếu > 10% điểm-ngày của tập thì kết quả tập đó chỉ là "chưa đủ".
- Chỉ xét ca CloudHunter đã báo đáng đi (`worthGoing`) tại bản chụp, cùng một `ENGINE_VERSION`; đổi phiên bản giữa chừng thì cắt tập theo phiên bản, mỗi phần chấm riêng.
- Mã bộ chuyển đổi chỉ được thử bằng dữ liệu tổng hợp trong `tests/`, KHÔNG dùng nhãn/ca cũ để gỡ lỗi nó. Hằng số của agy (52, 55/35, 0,45...) do nhánh agy chỉnh trên dữ liệu có thể chứa các ca cũ: "chưa thấy" chỉ đúng với điểm-ngày mới.
- Đóng băng `scripts/calibrate.ts` (luật gán nhãn) tại commit đăng ký; đổi luật gán nhãn giữa chừng thì tập chấm vẫn dùng bản đóng băng.

**Tiêu chí GIỮ (tất cả phải đạt; X = 25 và các con số dưới do em đặt trước khi chạy, không chỉnh theo kết quả; thiếu mẫu thì CHỜ, không hạ ngưỡng):**
Ký hiệu trên tập VT: FA = ca CloudHunter báo đáng đi mà vệ tinh "không biển mây"; TP = báo đáng đi mà vệ tinh "có". `lossFA` = tỷ lệ FA bị G loại, `lossTP` = tỷ lệ TP bị G loại.
- K1. `lossFA` >= X = 25%, với điều kiện CloudHunter có >= 40 FA trên >= 15 ngày khác nhau, không ngày nào chiếm > 20% số FA, không điểm nào chiếm > 25%; không đủ thì "chưa đủ mẫu", không kết luận.
- K2. Bootstrap theo KHỐI 3 ngày liên tiếp (rút lại các khối có thay thế, 2000 lần, hạt giống 19112026): phân vị 5% của `lossFA` > 0 VÀ phân vị 5% của (`lossFA` - `lossTP`) > 0. Điều thứ hai là phép thử "hơn làm mỏng ngẫu nhiên" (thay cho K3 bản đầu).
- K3. `lossTP` <= `lossFA` - 15 điểm phần trăm (với K1 sát 25% thì `lossTP` <= 10%), và F1 vệ tinh của G >= F1 vệ tinh của CloudHunter.
- K4. FIELD (người đi + Facebook dùng được): G KHÔNG mất báo đúng nào so với CloudHunter và F1 FIELD của G >= của CloudHunter. FIELD cần >= 8 ca CÓ biển mây; ít hơn thì K4 "chưa kiểm được" = chưa đủ để giữ. Đây là điều kiện LOẠI, không phải bằng chứng giữ: báo kèm cận trên 95% (Clopper-Pearson) của tỷ lệ mất (0 mất / 8 ca vẫn cho phép mất tới ~31%).
- K5. Riêng người đi tận nơi: >= 8 ca CÓ mới được tính, không mất ca nào; ít hơn thì ghi "chưa kiểm được". Một ca mất là đủ để không giữ.
- K6. K1-K3 trên VT chỉ chứng minh khớp với vệ tinh, không chứng minh đúng thực địa: bắt buộc in cùng số (`lossFA`, `lossTP` theo định nghĩa tương ứng) trên FIELD; nếu FIELD đi NGƯỢC hướng VT (loại TP nhiều hơn FA) thì không giữ.
Báo thêm (không phải tiêu chí): số điểm khác nhau và số ngày trong từng tập; tỷ lệ CloudHunter nhầm nền; tỷ lệ giờ-điểm bị tắt nhánh sương (không có tầm nhìn) và số mô hình hợp lệ trung bình; biến thể thăm dò (chỉ giữ khi agy `co`) nếu muốn xem độ nhạy.
**Chấm MỘT lần** vào ngày chấm (FIELD >= 30 điểm-ngày mới, hoặc 20/12/2026, cái nào TRƯỚC); cấm xem số trung gian, mọi lần chạy `score-agy-gate.ts` đều ghi ngày giờ vào tệp này. Nếu đến 20/12 còn thiếu mẫu cho K1/K4 thì ghi "chưa đủ mẫu", để bóng chạy tiếp, chấm lại với cùng ngưỡng.
Không đạt một tiêu chí = KHÔNG giữ (bỏ cột bóng hoặc chạy tiếp, ghi kết quả). Đạt hết = chỉ ĐỦ ĐIỀU KIỆN ĐỀ XUẤT bật; bật vào kết quả thật là sửa lớn: theo Luật cổng (chấm lại trên toàn kho,
agent phản biện, anh duyệt, đổi `ENGINE_VERSION`), không tự bật.

**Hạn chế đã biết (ghi trước):** vệ tinh Himawari mù sương mỏng thung lũng và mây cao che (nhãn VT "không có biển mây" có thể sai); cổng có thể "đúng vì lý do sai" khi hai thuật toán cùng thiên về
ẩm đáy; nhánh sương (`biMuTaiDinh`) của agy yếu đi vì thiếu tầm nhìn/gió 10 m, tức cổng yếu đúng ở chỗ nó đáng giá nhất; chỉ còn 3 mô hình nên `fCo >= 0,45` nghĩa là cần 2/3 mô hình đồng thuận; bản chụp xếp hạng có lead
ngắn (~3-12 giờ); hai kênh chụp (GitHub / máy nhà) chạy cùng mã nên không thành biến.

## 19/11/2026 (phiếu g2448, bổ sung gd355) - Vòng TỰ ĐO / TỰ BẬT CỜ / TỰ LÙI cho cổng bóng agy (đăng ký trước, chưa có số nào)

Anh Phong muốn phép đo tự chạy, tự so, không chờ người (lời Tổng quản chuyển, phiếu g2448). Phần dưới SỬA luật "chấm MỘT lần, không tự bật" của mục gd355 ở trên, đăng ký TRƯỚC khi có bản chụp nào mang cột `agyGate`
(0 điểm-ngày có cột lúc viết). Tiêu chí K1-K6, X = 25, quy tắc thiếu dữ liệu, bootstrap, luật gán nhãn: GIỮ NGUYÊN, không chạm. Chỉ đổi QUY TRÌNH:

**Phạm vi "tự điều chỉnh":** chỉ là bật/tắt MỘT cờ `data/agy-gate-flag.json` (`enabled`, mặc định false). Không dò ngưỡng, không đổi tiêu chí, không sửa code engine. Cờ bật: kết quả hiển thị
`worthGoing = worthGoingBase && agyGate.ketLuan != 'khong'` (chỉ HẠ, không bao giờ nâng; `chua_co_du_lieu`/lỗi/null = không chặn). Bản chụp luôn ghi `worthGoingBase` (quyết định CloudHunter chưa qua cổng) để chấm tiếp.

**Bảng đối chiếu hằng đêm (chỉ thông tin):** mỗi đêm ghi `data/agy-gate-doichieu.json` + `.md`: n từng tập, số ngày, đếm thô CloudHunter. Số phụ thuộc cổng (lossFA/lossTP/F1/recall hai bên, khoảng tin cậy)
CHỈ in khi tập đủ ĐIỀU KIỆN CHẤM của đăng ký (FIELD >= 30 điểm-ngày mới VÀ >= 10 ca CÓ, hoặc 20/12/2026); chưa đủ thì ghi "chưa đủ mẫu", không in số, không kết luận. Bảng không phải lần chấm.

**Lượt quyết định (tối đa 3):** L0 = đêm đầu tiên đủ điều kiện chấm; L1 = L0 + 14 ngày; L2 = L0 + 28 ngày (nhớ trong tệp cờ, mỗi lượt chấm đúng một lần, cùng mã, cùng ngưỡng). Tại một lượt, trên tập của `ENGINE_VERSION` mới nhất:
- mọi K đều DAT (và thiếu dữ liệu cổng <= 10%) => BẬT cờ.
- có K nào TRUOT => KHÔNG GIỮ, cờ giữ tắt, KHÓA vĩnh viễn (không còn lượt).
- còn K CHUA_DU => chờ lượt sau; hết L2 vẫn chưa đủ => `het_luot_chua_du`, cờ tắt, bóng chạy tiếp, người quyết.
Ba lượt là ba lần nhìn: khả năng đạt do may tăng nhẹ, ghi trước ở đây, không hạ ngưỡng bù.

**Tự lùi (sau khi bật), chấm trên CA MỚI từ ngày bật (so `worthGoingBase` với cổng), mỗi đêm:** TẮT cờ và KHÓA (chỉ người bật lại) nếu có một trong:
(R1) >= 2 điểm-ngày FIELD có biển mây mà cổng loại; (R2) >= 1 điểm-ngày NGƯỜI ĐI TẬN NƠI có biển mây mà cổng loại (cùng tinh thần K5); (R3) FIELD mới có >= 8 ca CÓ và `lossTP` FIELD > `lossFA` FIELD (cùng tinh thần K6).
Ngược lại giữ bật. Không có luật "tự bật lại" sau khi lùi (chống nhấp nháy).

**Phép đo hỏng:** tập rỗng khi đáng lẽ có (bản chụp từ 21/11 không có cột `agyGate`, hoặc > 10% điểm-ngày của bản chụp mới nhất ghi `error`, đọc tệp lỗi, ngày bản chụp mới nhất cũ > 3 ngày) là LỖI ĐO: thoát mã khác 0,
báo đỏ qua bao_chung, KHÔNG đổi cờ, KHÔNG ghi 0. Mọi lần đổi cờ: commit + một dòng vào tệp này + tin báo một lần + `gh workflow run deploy.yml`.

**Phản biện độc lập cho phần sửa quy trình:** một agent (xem mục kết quả bên dưới khi có).
**Không dùng LLM** trong vòng này; 0 lượt Open-Meteo thêm (chỉ đọc kho). D2a/D2b `routeDifficulty` KHÔNG vào vòng tự bật này (cần gọi Open-Meteo historical và nhãn đường, ngày chấm 20/12 hoặc >= 10 CÓ); chỉ đếm nhãn ghi vào bảng nếu có sẵn.

**Sửa đăng ký sau phản biện độc lập (g2448, vẫn trước khi có số nào và trước khi commit code vòng tự động).** Agent phản biện (đọc đăng ký + score-agy-gate.ts, không được đưa kết luận mong muốn) nêu 5 ý chặn + 6 ý khác. Xử lý:
1. [chặn] K3 và K6 khi mẫu 0/NaN: lỗi viết (NaN so sánh cho DAT/TRUOT bừa, TRUOT lại khoá vĩnh viễn). Sửa: K3 = CHUA_DU khi VT có < 8 báo đúng (TP); K6 = CHUA_DU khi FIELD có < 8 TP hoặc lossTP/lossFA là NaN. Ngưỡng và hướng so sánh giữ nguyên; chỉ thêm cổng mẫu tối thiểu 8 (bằng K4/K5).
2. [chặn] Chấm sau khi bật cờ: mọi phép chấm đọc `worthGoingBase ?? worthGoing` (quyết định TRƯỚC cổng), kèm test đột biến cho cờ bật.
3. [chặn] "Đủ điều kiện chấm" là MỘT hằng dùng chung (công cụ chấm, bảng đêm, vòng tự động): FIELD >= 30 điểm-ngày mới VÀ >= 10 ca CÓ trong FIELD, hoặc hôm nay >= 20/12/2026.
4. [chặn] Thiếu cột: trong bản chụp đã có cột, điểm không có `agyGate` tính là lỗi (vào mẫu số của ngưỡng 10%); ngưỡng 10% tính trên 7 bản chụp mới nhất có cột, không chỉ bản mới nhất.
5. [chặn] Lỗi đo KHÔNG tiêu lượt: lượt chỉ tính khi đã chấm xong và đã ghi + đọc lại tệp cờ; lỗi đo thì hoãn sang đêm sau.
6. Ba lần nhìn dùng dữ liệu cộng dồn nên không độc lập: BẬT cần mọi K = DAT ở HAI lượt liên tiếp (L0&L1 hoặc L1&L2), bật tại lượt thứ hai. Tức bật sớm nhất ~14 ngày sau ngày đủ mẫu. Ngưỡng không đổi.
7-8. R1 đếm số NGÀY khác nhau (>= 2 ngày khác nhau mất ca CÓ FIELD, vì một ngày diện rộng không được tự kích R1); thêm trần "không quá 25% ca bị mất thuộc một điểm" chỉ để báo. Giám sát tự lùi chỉ trong 60 ngày sau khi bật (sau đó coi là đã qua kiểm, vẫn chấm và ghi, không tự lùi nữa). Ghi rõ: tự lùi là HÀNH VI DỰ KIẾN, không phải bằng chứng cổng sai (công suất thấp, lùi nhầm có thể xảy ra); không bật lại tự động.
9. Mốc "ca mới": mỗi bản chụp ghi `worthGoingBase` khi cờ bật; tập sau bật = bản chụp có `worthGoingBase`. Nhãn đến muộn thì lần chấm đêm sau tự gồm.
10. Chống rò số: tệp cờ chỉ ghi trạng thái, ngày, lượt (không số); bảng đêm không in số phụ thuộc cổng, kể cả "thiếu dữ liệu cổng", khi chưa đủ điều kiện chấm; `--xem-trung-gian` bị từ chối khi vòng tự động đang chạy (`auto`). Cột `agyGate` từng điểm vẫn nằm công khai trong kho: không che được, ghi nhận là hạn chế.
11. `ENGINE_VERSION` đổi giữa chừng: quyết định chỉ trên MỘT phiên bản (của bản chụp mới nhất); đổi phiên bản thì đặt lại bộ đếm lượt về L0 và ghi vào tệp cờ.

## 20/11/2026 - Phiếu g9214: Tà Xùa 19/11 có biển mây từ sáng tới trưa, bản chụp gọi FOG (ĐĂNG KÝ TRƯỚC khi đo)

**Ca (đã biết trước khi viết đăng ký):** anh báo 20/11 00:20: 19/11 Tà Xùa biển mây từ sáng tới giữa trưa, sau gió mùa 18/11 (mưa diện rộng, hạ nhiệt mạnh), và nói đã có ngày tương tự. Đã nhập nhãn `2026-11-19-ta-xua` (người đi, BELOW, DAWN) vào `field-reports.json`. Bản chụp 18/11 19:30 VN: FOG 78, đồng thuận 100% (gfs đỉnh mây 1.080m, icon 1.570m, ukmo 2.084m; chỗ đứng 1.800m), ΔH +230m, không khuyên đi. Vệ tinh 19/11 BLOCKED_ABOVE (mây cao), nên không có nhãn vệ tinh. Ca này là ca dùng để nghĩ ra giả thuyết: KHÔNG được tính là lợi ích của bản sửa.

**Đã biết, không làm lại:** `docs/kiem-chung-ngoai-mau-va-ve-tinh.md` (engine-2.8.4): trần ΔH 250m cho cổng `observerInCloud` đã chấm trên 645 dòng và BỊ BÁC (18 dòng đổi, 17 sai; 16/17 có nhãn vệ tinh CLEAR vì `estimateCloudTop` dựng mặt mây giả ngày trời quang). Đừng thử lại trần ΔH. Điều chưa thử: tách ngày "mô hình thấy mây thật dưới chân" khỏi ngày "mô hình không thấy mây".

**Giả thuyết H (chốt trước):** cổng `observerInCloud` đúng vì lý do sai trên ngày quang (che lỗi mặt mây giả) nhưng SAI trên ngày mây thật diện rộng sau gió mùa, nơi mô hình báo mây tầng thấp thật dưới chân. Dấu phân biệt chỉ dùng đầu vào engine đã đọc: `cloud_low_dawn` (mây tầng thấp rạng sáng, trung bình mô hình). Luật R duy nhất: khi nhãn FOG của một mô hình đến từ nhánh `observerInCloud` VÀ ΔH > 100m (WORTH_GOING_DELTA_H) VÀ `cloud_low_dawn` >= 62,5% (5/8 okta = "broken", định nghĩa WMO, không phải số dò theo dữ liệu), thì mô hình đó xếp theo ΔH như không có cổng. Không có ngưỡng nào khác được thử.

**Phép đo (chốt trước):** (1) tập = mọi dòng bản chụp có nhãn (người đi, Facebook >= 0,6, vệ tinh) mà nhãn tổng hợp là FOG với ΔH > 100m và đồng thuận >= 50% (lớp bị cổng chặn); (2) với mỗi dòng, tải lại dữ liệu mô hình của ĐÚNG ngày (một mẻ, không fetch hai lần rồi so), tính luật cũ và luật R, in MỌI dòng đổi kết luận theo cả hai chiều, tách theo nguồn sự thật; (3) loại ca 19/11 Tà Xùa khỏi mọi số đếm. **Tiêu chí nhận R (chỉ khi đủ cả ba):** (a) các dòng đổi sang "khuyên đi" có độ chính xác >= 50% và >= 3 NGÀY khác nhau đúng; (b) >= 2 ca đúng do người đi/Facebook (không chỉ vệ tinh); (c) không ca nào đang khuyên-đi-đúng bị mất (R chỉ thêm khuyến nghị nên BỎ SÓT không thể tăng, báo nhầm tăng thì nêu số). Không đạt thì không đổi engine; chỉ giữ nhãn và ghi kết quả ở đây. Nếu nhận R: đây là sửa lớn (đổi cổng trạng thái), cần agent phản biện độc lập, `ENGINE_VERSION` mới, AGENTS/README. Không chỉnh 62,5% theo kết quả.

**Trạng thái:** chưa đo. Open-Meteo đang trả HTTP 429 (đo 20/11 00:33), dự kiến hết hạn mức sau ~07:00; script đo viết sau khi có số, nhưng tiêu chí ở trên không đổi.

**KẾT QUẢ g9214 (20/11/2026 10:30, `scripts/study-observer-lowcloud.ts`, một mẻ dữ liệu tải lại, lô 6 điểm vì lô lớn bị Open-Meteo trả 200 rỗng): LUẬT R KHÔNG ĐẠT, engine giữ nguyên engine-2.8.3.** Tập 62 dòng có nhãn thuộc lớp FOG/ΔH > 100m/đồng thuận >= 50%; tính lại luật cũ trùng nhãn bản chụp 40/61 (Open-Meteo viết đè quá khứ, ghi để biết độ lệch). R đổi 15 dòng sang "khuyên đi", 0 dòng mất: đúng 4 (trên 2 ngày: 02/11 Lảo Thẩn, Nhìu Cồ San, Ky Quan San; 06/11 Nam Kang Ho Tao), báo nhầm 11 => chính xác 27% (cần >= 50%), 2 ngày (cần >= 3), 0 ca người đi/Facebook (cần >= 2). Cả 15 đều là nhãn vệ tinh; 11 ca nhầm đều có mây thấp mô hình >= 62,5% nhưng vệ tinh nói không có biển mây (Lảo Thẩn, Nhìu Cồ San, Ngũ Chỉ Sơn, Chiêu Lầu Thi 21/10; Pù Luông 25/10, 02/11, 03/11, 06/11...). Tức "mô hình báo mây thấp dày" KHÔNG tách được ngày có biển mây khỏi ngày không. Ca 19/11 Tà Xùa (mây thấp 100/98/91) dưới R vẫn là FOG, khuyên false: R không cứu nổi chính ca đề ra nó. Kết luận: đã thử và bỏ, không chỉnh 62,5%, không thử ngưỡng khác. Tham số `observerFogRelaxLowCloud` giữ lại mặc định tắt cho script đo, như `observerFogMaxDeltaH`. Lỗi gốc của ca 19/11 (cổng đọc mực dưới chân là "trong mây") vẫn mở; hướng còn lại cần dữ liệu khác (nhãn người đi đủ nhiều ở lớp FOG ΔH>100m: hiện chỉ có các ca Tà Xùa 27/9, 1-4/10, 19/11, không đủ để chấm). Ghi nhãn 19/11 để lần chấm sau.

## 23/11/2026 - thêm điểm BEST_VIEW_SAPA + nhãn người đi (phiếu g97f6) - tinh chỉnh nhỏ, engine không đổi
Nhập dữ liệu: điểm thư viện mới từ plus code anh gửi (DEM 1469m, đáy 1161m) + báo cáo BELOW THICK 23/11 8h. Không đổi `ENGINE_VERSION`, không đụng ngưỡng. Ghi nhận ca bỏ sót lân cận (Hàm Rồng/Hang Đá FOG 100% trong bản chụp 22/11, thực tế có biển mây Mường Hoa); chi tiết `docs/vong-kiem-chung-va-facebook.md`.

## 23/11/2026 - nhãn người đi Tà Xùa (phiếu g7dd1), tinh chỉnh nhỏ, engine KHÔNG đổi
Anh báo + ảnh FB 6h00 23/11: biển mây dưới chân Tà Xùa. Bản chụp 23/11: FOG 72, mặt mây 1629m < điểm đứng 1800m, không đáng đi = BỎ SÓT (agy cũng 'không'). Thêm `2026-11-23-ta-xua` vào field-reports. Cùng kiểu ca Sa Pa 23/11 và Tà Xùa 21/11: gom thêm ca người đi trước khi xét cổng FOG theo Luật cổng.

## 23/11/2026 - nhãn người đi Pha Luông (phiếu g0721), tinh chỉnh nhỏ, engine KHÔNG đổi
Video FB + lời anh: biển mây dưới Pha Luông sáng 23/11. Bản chụp: FOG 62, mặt mây 2210m > chỗ đứng 1880m, không đáng đi = BỎ SÓT. Ngày 23/11 đã có 3 ca FOG-bỏ sót có nhãn người (Sa Pa, Tà Xùa, Pha Luông) cùng một vùng khí tượng diện rộng; đây là lý do ưu tiên đo cổng FOG trên toàn kho khi đủ ca, KHÔNG sửa theo 3 ca này. Vệ tinh Himawari 23/11 chưa có (job chạy ~15:40 VN).

## 23/11/2026 - lịch đợt FOG chốt trước (phiếu g36d5), chưa sửa gì
Người đi: 22/56 bỏ sót, 11 trong đó app báo FOG. Đợt sửa cổng FOG mở khi >= 15 ca FOG-bỏ sót (người đi/FB) hoặc 15/12/2026; theo đủ Luật cổng. Chi tiết `docs/tong-hop-ca-va-hoc-tu-du-lieu.md`.

## 23/11/2026 - ảnh Ngũ Chỉ Sơn (phiếu gc42d), chỉ ghi nhận, KHÔNG thêm nhãn, engine không đổi
Anh báo + ảnh FB (đăng ~11h): chân/sườn Ngũ Chỉ Sơn, biển mây trắng phủ thung lũng bên dưới, trời xanh, mây ở mức thấp hơn người chụp. Anh nói "khu vực chân núi", điểm đứng KHÔNG phải đỉnh (thư viện NGU_CHI_SON ở chóp 2858m) và không rõ cao độ, nên không ghép vào điểm nào (cùng cách xử lý Best View trước khi có plus code). Bản chụp 23/11: NGU_CHI_SON DISSIPATING 50, mặt mây 2201m (cả 3 mô hình), không đáng đi; Fansipan cùng khu DISSIPATING 51, mặt mây 2202m. Mô hình đặt mặt mây ~2200m ở cả Sa Pa lẫn Ngũ Chỉ Sơn, trong khi ảnh thật có biển mây dưới người đứng ở sườn: nhất quán với chuỗi ca Sa Pa/Tà Xùa/Pha Luông 23/11 (mặt mây mô hình quá cao so với thực tế), nhưng không có cao độ điểm đứng nên không đếm vào 15 ca của đợt FOG. Muốn đếm: cần plus code/tên điểm đứng.

## 27/11/2026 - Tà Xùa 27/11 + rà ngày diện rộng 26-27/11 (phiếu gb324), tinh chỉnh nhỏ, engine KHÔNG đổi
Anh gửi ảnh livestream Tà Xùa ~07:20 27/11 (biển mây dày dưới chân) và báo 26-27/11 nhiều nơi có biển mây diện rộng (sau đợt gió mùa đông bắc, bài Ba Vì 26/11 có nhắc "hôm qua gió mùa đông bắc thổi mạnh"). Nhập `2026-11-27-ta-xua` (BELOW, SOCIAL_VIDEO). Không thêm nhãn cho "nhiều nơi" vì không có tên điểm.
- Chấm theo bản chụp: 26/11 Tà Xùa STATIC 64 khuyên đi = ĐÚNG, Ba Vì FLOWING 48 khuyên đi = ĐÚNG, Fansipan DISSIPATING 44 = BỎ SÓT. 27/11 Tà Xùa FOG 50 = BỎ SÓT (FOG-bỏ sót người đi thứ 12/15 của lịch đợt FOG).
- Cơ chế 27/11 (đo từ bản chụp): GFS và ICON cho mặt mây 3.560m, tức nhánh `moistTop >= 2900 => +400m` của `estimateCloudTop` (RH >= 80% liên tục tới 700hPa); UKMO 2.207m (nhánh 800hPa + 150m). Thực tế mặt mây dưới 1.800m. 26/11 cả ba mô hình cho ~1.064m nên đúng.
- 11 ca FOG-bỏ sót cũ + ca này tách làm HAI kiểu: (a) mặt mây mô hình CAO HƠN chỗ đứng, ghim ở mực lưới ~2.200m hoặc ~3.560m (Hang Kia 1/10, Ô Quy Hồ 16/10, Ba Vì 24/10, Pha Luông 23/11, Tà Xùa 27/11); (b) mặt mây đã THẤP HƠN chỗ đứng mà vẫn FOG do cổng `observerInCloud` (Kỳ Quan San 20/10, Ba Vì 31/10, Tà Xùa 4/10, 19/11, 23/11). Đợt FOG phải đo hai kiểu riêng, một bản sửa khó cứu cả hai.
- Hồ sơ tải lại (Open-Meteo forecast past_days, tức lần chạy MỚI NHẤT, không phải số lúc chụp; chỉ để gợi giả thuyết) Tà Xùa 27/11 06h: RH 1000-800hPa 73-92% ở cả ba mô hình, GFS nhiệt 925->850hPa gần đẳng nhiệt (14,0 -> 13,8°C trên ~715m) = lớp rất ổn định nhưng không phải nghịch nhiệt nên `capByInversion` không chặn. Ứng viên (ĐOÁN, chưa đo) cho đăng ký đợt FOG: chặn mặt mây ở lớp ổn định (giảm nhiệt chậm bất thường), không chỉ ở nghịch nhiệt thật. Phải viết thành giả thuyết + phép đo trước khi chấm, theo Luật cổng.
- Vệ tinh 26/11: 45/59 điểm BLOCKED_ABOVE (mây tầng cao che), đúng ngày diện rộng. Ngày biển mây sau gió mùa có mây ti phía trên nên nhãn vệ tinh mù; nguồn sự thật cho kiểu ngày này chỉ còn người đi/FB.
- Bổ sung (phiếu ge6ee, 27/11): anh kể Fansipan sáng 27/11 cũng có biển mây, nắng đẹp; nhập `2026-11-27-fansipan`: app DISSIPATING 52, mặt mây 2879m, ΔH +264 = BỎ SÓT lần hai liên tiếp ở Fansipan (kiểu DISSIPATING ΔH > 0 đỉnh cao, không phải FOG, không đếm vào 15 ca FOG). Bài FB Best View Sa Pa: biển mây dày từ ~1h sáng 26/11, ghi NIGHT (không chấm). Ngày 27/11 tóm lại: Tà Xùa và Fansipan đều có biển mây, app không khuyên đi điểm nào trong hai = hai kiểu lỗi khác nhau cùng một sáng.

## 27/11/2026 - ĐĂNG KÝ TRƯỚC: kẹp mặt mây ở tầng ổn định (biến thể VS, phiếu gee64) - ĐÃ CHẤM: BÁC
Anh duyệt hướng (phiếu gee64). Theo Luật cổng đây là sửa lớn (`estimateCloudTop`/nắp), nên ghi giả thuyết + phép đo + tiêu chí TRƯỚC khi lấy dữ liệu và chấm.
- **Giả thuyết H-S:** trong cột khí ẩm sâu (RH >= 80% liên tục lên cao), lớp mây người săn mây thấy bị chặn ở tầng ỔN ĐỊNH đầu tiên trên đáy mây (suy giảm nhiệt <= 3,5°C/km), kể cả khi không có nghịch nhiệt thật. Engine hiện chỉ dùng tầng ổn định đó khi profile anomaly "dốc" (`ramp`); ngoài ra thì không kẹp và mặt mây nhảy lên 2.200m/3.560m. Đây là nguồn của kiểu (a) trong 12 ca FOG-bỏ sót.
- **Biến thể duy nhất VS** (`CloudTopOpts.stableCap`, mặc định tắt): `computeInversion` không cho nắp (`height = null`) thì lấy `capLayerBase` (hàm có sẵn, ngưỡng `CAP_LAPSE_RATE` 3,5 có sẵn, KHÔNG đổi); áp đúng hai luật cũ của `capByInversion` (nắp > đáy mây + 100m, chỉ kẹp khi mặt mây vượt nắp > 300m). Không thêm biến thể khác sau khi xem kết quả.
- **Dữ liệu:** `scripts/replay-raw.ts` mẻ mới (historical-forecast-api, GFS/ICON/UKMO, gần lead 0, KHÔNG phải số app thấy lúc chụp: chỉ so V0 với VS trên cùng mẻ). Chấm bằng `scripts/ab-stablecap.ts`, sự thật: người đi + FB (rạng sáng) và vệ tinh (bỏ BLOCKED_ABOVE/NO_DATA).
- **Tiêu chí (chốt trước):**
  1. Cứng: BỎ SÓT người đi + FB của VS không được nhiều hơn V0.
  2. Cứng: báo nhầm người đi + FB tăng tối đa 1.
  3. Cần: VS bắt thêm >= 2 ca người đi/FB có biển mây mà V0 sót, KHÔNG tính Tà Xùa 27/11 (ca nảy ra ý tưởng).
  4. Vệ tinh: balanced accuracy (đáng đi so với nhãn vệ tinh) bootstrap theo NGÀY 2.000 lần; nếu khoảng 95% của (VS - V0) nằm hẳn dưới 0 thì BÁC.
  5. In mọi ca đổi kết luận theo hai chiều, tách Tà Xùa / Fansipan / Ba Vì / >= 2.400m / < 2.400m, và tỉ lệ ca VS thực sự kẹp.
- Đạt 1-4 thì gọi agent khí tượng độc lập phản biện, rồi mới bật vào engine (đổi `ENGINE_VERSION`). Trượt bất kỳ thì KHÔNG đổi engine, chỉ ghi kết quả. Không chỉnh ngưỡng 3,5 hay luật +300m theo kết quả.
- **KẾT QUẢ (27/11/2026 10:10, cùng ngày): BÁC. Engine không đổi.** Mẻ `replay-raw` WIN=7: 4.267 điểm-ngày (lô 25-27/11 lần đầu dính 429 giới hạn giờ, đã lấy bù; kiểm lại: mọi nhãn người đi >= 20/11 đều có dữ liệu thô). Hàng có sự thật 2.060, có dữ liệu 2.044 (người đi 59, FB 29, vệ tinh 1.956).
  - V0 và VS GIỐNG HỆT ở mọi nguồn và mọi nhóm: người đi + FB đúng 31 / sót 31 / nhầm 3 / đúng-không 23 cho cả hai; vệ tinh balanced accuracy 0,571 = 0,571, KTC [0,000; 0,000]. Tiêu chí 1, 2, 4 đạt vì không đổi gì; **tiêu chí 3 TRƯỢT (bắt thêm 0 ca, cần >= 2)**.
  - Kiểm "đo hụt hay thật": VS có chạy. Gọi thẳng `estimateCloudTop` trên toàn mẻ: đổi 134/12.549 lượt mô hình-ngày, lọt qua `combineModels` thành 80 điểm-ngày đổi mặt mây (vd 9/11 cả loạt Hoàng Liên Sơn 3.610 -> 2.110m). Nhưng cả 80 đều là ngày vệ tinh BLOCKED_ABOVE, trạng thái RAIN/FOG/DISSIPATING giữ nguyên, và không ngày nào có nhãn người đi/FB. Tức là VS chỉ kích vào những ngày ẩm sâu tới 700 hPa có mưa, không phải sáng biển mây.
  - VÌ SAO giả thuyết sai cơ chế (soi trực tiếp các ca): ở Tà Xùa 26-27/11 và Sa Pa 23, 26/11, `computeInversion` ĐÃ thấy nghịch nhiệt Strong (anomaly 5,6-10,2) và CÓ độ cao, nên nhánh VS (`height = null`) không bao giờ chạy tới. Lời em nói với anh ở phiếu gee64 ("app chỉ chặn mặt mây khi nhiệt độ thật sự tăng theo độ cao, nên bỏ qua trường hợp này") là SAI với chính các ca đó. Thứ thật sự chặn: (i) Tà Xùa: profile "dốc" nên nắp = `capLayerBase` = mực 925 (~830m), sát đáy mây (750-890m), bị luật "nắp <= đáy + 100m thì không tin" bỏ qua; (ii) Sa Pa: nắp lấy ở ĐỈNH lớp nghịch nhiệt (~2.045m, mực 800) chứ không ở chân (~1.540m, mực 850), và mặt mây 1.690m đến từ RH 86-96% tại 850 hPa (+150m), không phải do thiếu nắp. Đây là quan sát SAU khi xem kết quả, chỉ được dùng làm giả thuyết cho đợt FOG (>= 15 ca hoặc 15/12/2026), phải đăng ký trước lại, không sửa bây giờ.
  - Mã VS (`stableCap`, mặc định tắt) và `scripts/ab-stablecap.ts` giữ lại làm công cụ đo, không bật. Không gọi agent phản biện vì không qua cổng 1-4.

## 27/11/2026 - Hoàng Liên Sơn sáng 26/11 (phiếu g5fb9), tinh chỉnh nhỏ, engine KHÔNG đổi
Anh báo Đồi Bò (Sa Pa) và Ngũ Chỉ Sơn sáng 26/11 có biển mây, "dọc dãy Hoàng Liên Sơn quanh Sa Pa đều có". Nhập `2026-11-26-ngu-chi-son` (BELOW, lời kể) và `2026-11-26-doi-bo-sapa` (không spotKey, chỉ tham khảo).
- Bản chụp 26/11 cho thấy hai lỗi tách theo độ cao trên CÙNG một sáng: (1) đỉnh >= 2.800m (Fansipan, Ngũ Chỉ Sơn, Lảo Thẩn, Kỳ Quan San, Tả Chì Nhù) app đặt mặt mây 1.690-2.240m, dưới chóp 600-1.350m, đúng hình biển mây, nhưng trạng thái DISSIPATING do cổng gió `Destructive` tại cao độ đứng sau đợt gió mùa 25/11, nên không khuyên đi; (2) điểm thấp quanh Sa Pa (Hàm Rồng, Best View, Hang Đá, Ô Quy Hồ) app đặt mặt mây 1.690-2.200m, CAO hơn chỗ đứng, trong khi Best View thấy biển mây dưới chân từ 1h sáng 26/11.
- Đếm người đi (rạng sáng, có bản chụp): DISSIPATING với ΔH > 0 nay 8 ca, 6 có biển mây (Hang Kia 3/10, Fansipan 29/10, Chiêu Lầu Thi 15/11, Fansipan 26/11, Ngũ Chỉ Sơn 26/11, Fansipan 27/11), 2 không (Fansipan 10/10, 15/10). Đây là VIỆC 3 ý 2 (cổng gió Zone B), vẫn là quan sát, chưa phải phép đo đăng ký trước.
- Cổng bóng agy 26/11 nói CÓ ở Ngũ Chỉ Sơn (63%) và Kỳ Quan San (55%) trong khi engine nói không: ghi để lúc chấm cổng bóng biết. Vệ tinh 26/11 mù ở gần hết các điểm này (BLOCKED_ABOVE).
- Hai nhãn này thêm SAU bản đăng ký VS (0e5b8bc); chúng đi vào phép chấm VS như mọi nhãn khác, không phải ca nảy ra ý tưởng.
- Bổ sung 27/11 (phiếu g1ed7): Phu Sa Phìn sáng 27/11 có biển mây dưới chân (ảnh camera skyview ~8h qua bài FB porter); app DISSIPATING 48, mặt mây 2130m, ΔH +735, không đáng đi = bỏ sót. Đếm người đi/FB DISSIPATING ΔH > 0 nay 7/9 có biển mây. Engine không đổi.

## 27/11/2026 (phiếu gf1b7) - Bóng 6 mô hình cho bản chụp tuần: ĐĂNG KÝ TRƯỚC, chưa có sự thật nào cho cột bóng

Bối cảnh: anh hỏi vì sao bảng 7 ngày (GFS + ICON + UKMO) xanh nhiều hơn phân tích đầy đủ (6 mô hình). Cái này là tinh chỉnh
nhỏ (chỉ thêm cột ghi, engine và bảng hiển thị KHÔNG đổi). Đổi bảng sang 6 mô hình mới là sửa lớn: cần Luật cổng và anh duyệt.

Số nền đã đo hôm nay trên 27 bản chụp xa (`far/`, 30/10-26/11) cộng bản chụp lead 0, cột ✓ (worthGoing) 3 mô hình:
- So với vệ tinh: tỉ lệ có biển mây khi ✓ là 18% ở lead 1-3, 17% ở lead 4-5, 12% ở lead 6-7. Tỉ lệ nền lần lượt là 18%, 18%, 19%.
  Nói cách khác, ✓ không hơn đoán mò ở mọi lead.
- So với người đi + FB: 93% (27/29) ở lead 1-3, 81% ở lead 4-5, 80% ở lead 6-7. Tỉ lệ nền lần lượt là 69%, 72%, 76%.
  Tỉ lệ nền cao vì người ta chủ yếu đăng khi có mây. Lead 1-3 có độ nâng thật, lead 4-7 chỉ nâng yếu.
- Bắt được ít: khoảng 20% số sáng có mây ở lead 1-5, và 3-9% ở lead 6-7.
- Không chấm ngược được bóng 6 mô hình, vì bản chụp cũ không ghi số liệu từng mô hình.

Đã thêm: `scripts/snapshot-week.ts` gọi `rankSpotsForWeekWithShadow`. Đó là MỘT call gồm 6 mô hình (đo 27/11: khoảng 1.279 lượt
quy đổi, gấp đôi bản cũ). Các trường hiển thị vẫn tính từ đúng 3 mô hình. Mỗi ngày có thêm `shadow` gồm
`{models, score, status, agreement, deltaH, worthGoing, perModel}`. Tệp ghi `shadowModels`. Nếu bóng lỗi thì chụp lại bằng 3 mô hình
và ghi `shadowError`. Test `tests/week-shadow.test.ts` khoá hai điều: trường hiển thị khi tải 6 mô hình giống hệt khi tải 3, và bóng
chấm đủ 6 mô hình. Đột biến đã thử: cho bảng dùng cả 6 mô hình thì trượt 2/3; cho bóng chỉ dùng 3 mô hình thì trượt 1/3.

Giả thuyết H (viết trước khi có sự thật): ở lead 1-5, ✓ của bóng 6 mô hình có độ chính xác cao hơn ✓ của bảng 3 mô hình, mà số ca
có mây bắt được không giảm quá 1/3.

Cách chấm, chốt trước:
- Tách riêng (a) người đi + FB và (b) vệ tinh, theo cùng thứ bậc nguồn và cùng bộ lọc như phép đo số nền ở trên.
- Chỉ dùng các ô có cả hai cột trên cùng một bản chụp. Không vá bản chụp cũ, không chụp bù.
- In mọi ca đổi kết luận theo cả hai chiều.
- Ngày chấm: khi có >= 21 ngày chụp có bóng (khoảng 18-20/12/2026), chấm MỘT lần.
- Đạt cả (a) và (b) chỉ có nghĩa là đủ điều kiện ĐỀ XUẤT. Muốn đổi bảng thì phải theo Luật cổng sửa lớn, có agent phản biện và anh
  duyệt. Không đổi ngưỡng nào theo kết quả.
- Lead 6-7: UKMO thường thiếu ở ngày cuối (đo 27/11, ngày 04/12 chỉ có 5 mô hình), nên chỉ báo số, không tính vào H.

Ghi chú để minh bạch: lượt kiểm tra thật lúc 27/11 khoảng 11h40 cho số ô ✓ theo ngày 28/11 -> 04/12 như sau.
- Bảng 3 mô hình: 8 5 5 6 5 3 3.
- Bóng 6 mô hình: 8 0 0 5 3 5 6.
Chưa có sự thật cho các ngày này, nên đây không phải kết quả chấm.
- Bổ sung 04/12 (phiếu g2efe, chỉ sửa nhịp gọi API, KHÔNG đổi luật chấm ở trên): tới 03/12 mới có 2 ngày chụp có bóng (27/11, 03/12).
  Ngày 28, 29, 30/11 và 02/12 chụp được nhưng không có bóng (429 theo phút); ngày 01/12 không có tệp tuần. Không chụp bù. Nếu từ 04/12 không
  mất ngày nào thì đủ 21 ngày vào tối 22/12/2026 (không phải 18-20/12 như ước ban đầu); chấm khi đủ 21 ngày, mất thêm ngày nào lùi ngày đó.
- Bổ sung 27/11 (phiếu g42ec): Chiêu Lầu Thi sáng 27/11 có biển mây dày dưới chân (bài FB của lodge trên đỉnh, ~07h). App DISSIPATING 52, mặt mây 1452m, ΔH +950, không đáng đi = bỏ sót, lần thứ hai ở điểm này sau 15/11. Đếm người đi/FB DISSIPATING ΔH > 0 nay 8/10 có biển mây. Cổng bóng agy nói CÓ (81%). Engine không đổi; ca này vào hàng VIỆC 3 ý 2, không sửa lẻ.
- Bổ sung 27/11 (phiếu g5277): Suôi Thầu sáng 27/11 có biển mây (video FB check-in, góc giống flycam nên chưa chắc chỗ đứng 1200m ở trên mây). App FOG 87, đồng thuận 100%, mặt mây 1695m, ΔH -495 = bỏ sót kiểu FOG, vào hàng đợt FOG (mốc >= 15 ca hoặc 15/12). Cổng bóng agy cũng nói không (15%). Engine không đổi.
- Bổ sung 28/11 (phiếu g85f0, anh báo, không ảnh): sáng 28/11 Sì Thâu Chải và Đồn Đèn có biển mây, Fansipan và Tà Xùa không. Bản chụp 28/11: Sì Thâu Chải FOG 62 (đồng thuận 33%, ΔH -281) = bỏ sót kiểu FOG; Đồn Đèn DISSIPATING 21 (ΔH +85) = bỏ sót kiểu DISSIPATING ΔH > 0; Fansipan DISSIPATING 36 (ΔH +830) và Tà Xùa DISSIPATING 12 không đáng đi = đúng. Cổng bóng agy nói không ở cả 4 (đúng 2, sót 2). Engine không đổi; hai ca sót vào hàng đợt FOG / VIỆC 3 ý 2.
- Bổ sung 28/11 (phiếu g2287): Tả Lèng (Lai Châu) 07h 28/11 có biển mây dưới chân (ảnh bài FB anh gửi; chữ trong bài ghi "Phìn Ngan", anh xác định là Tả Lèng CGJ2+7G, chưa tự xác minh được). App FOG 30, đồng thuận 33%, ΔH -373 = bỏ sót kiểu FOG; riêng UKMO ROLLING mặt mây 1250m khớp ảnh. Engine không đổi, vào hàng đợt FOG.
- Bổ sung 28/11 (phiếu gfbed): Hang Kia - Pà Cò ~07h 28/11 có biển mây phẳng dưới chân (livestream FB homestay). App DISSIPATING 17 (bản chụp 28/11) và 64 (bản chụp 27/11, lead 2), không đáng đi ở mọi lần = bỏ sót. Hindcast 6 mô hình: cả 6 bị cổng gió 850 hPa (35-53 km/h, ngay mực chỗ đứng 1483m) đẩy về DISSIPATING/FLOWING dù 5/6 có nghịch nhiệt mạnh +3..+5°C, đáy bão hoà, mặt mây 1030-1255m dưới chân. Đây là ca Zone A (không chỉ Zone B như giả thuyết ý 2 ban đầu). Đếm thô trên bản chụp rạng sáng ghép nhãn người đi/FB (ngoài luật cổng, chỉ để xếp hàng việc): app DISSIPATING mà thực tế có biển mây 15/21, nền chung có biển mây ~59/73 (mẫu thiên về ca dương, chưa chứng minh). Engine không đổi; đề xuất mở đợt VIỆC 3 ý 2 (cổng gió khi có nắp nghịch nhiệt) theo đủ Luật cổng.

### 28/11/2026 - ĐĂNG KÝ TRƯỚC đợt "cổng gió tách tầng" (VIỆC 3 ý 2, phiếu gcda5). Viết TRƯỚC khi chấm, chưa nhìn kết quả.
Số đo gợi ý (Hang Kia 28/11 05-07h, Open-Meteo forecast 5 mô hình, đọc 12h 28/11): gió ĐỨT TẦNG rõ. Lớp thung lũng 200-900 m chỉ 3-15 km/h (GFS, ICON, UKMO); ECMWF/JMA 22-27 km/h ở 925 hPa; ở 850 hPa (~1.580 m, ngay chỗ đứng 1.483 m) 32-51 km/h ở cả 5. Nghịch nhiệt sát đất (GFS 629 m 16,1°C -> 857 m 16,7°C; JMA 216 m 13,1°C -> 873 m 15,5°C). Richardson khối ước tay trên GFS 07h: lớp 872-1.105 m Ri ~2,6, lớp 1.105-1.586 m Ri ~0,5, đều > 0,25 = gió trên không trộn được xuống. Engine hiện lấy gió 850 hPa (`assessWind`, dòng ~886: Destructive -> DISSIPATING) bất kể gió đó nằm trên hay dưới mặt mây.
Giả thuyết H: "Gió chỉ xé được biển mây khi nó thổi TRONG lớp mây hoặc trộn được xuống lớp đó. Rạng sáng, nếu mặt mây (của chính mô hình) thấp hơn mực 850 hPa và lớp giữa mặt mây và 850 hPa bền (Ri khối >= 0,25), thì gió dùng cho cổng trạng thái = gió lớn nhất các mực NẰM TRONG lớp mây (đáy thung lũng -> mặt mây), không phải gió 850 hPa; gió 850 hPa mạnh khi đó chỉ sinh cảnh báo 'biển mây tan sớm khi nắng lên, đi trước 8h' + cảnh báo gió ở chỗ đứng."
Phép đo (chốt trước): replay-raw trên toàn kho có sự thật (người đi + FB đủ tin + vệ tinh tách riêng), CÙNG một mẻ dữ liệu, chấm luật cũ và luật H. In mọi ca đổi kết luận theo cả hai chiều. Tiêu chí: (1) bỏ sót người đi+FB KHÔNG tăng; (2) báo nhầm người đi+FB tăng <= 2 ca và phải nêu từng ca; (3) vệ tinh: báo nhầm không tăng quá 10% tương đối. Ngưỡng Ri 0,25 là hằng số vật lý chuẩn (Miles-Howard), không dò. Ca Hang Kia 28/11 là ca nghĩ ra H nên KHÔNG tính vào lợi ích. Sau chấm: agent khí tượng độc lập phản biện, rồi mới sửa, đổi ENGINE_VERSION.
Chi tiết hoá cách tính (28/11 12:30, phiếu gb6fe, viết TRƯỚC khi chạy chấm; mẻ thô `replay-raw` lấy bù tới 28/11, 4.330 điểm-ngày): dữ liệu chỉ có gió ở 925/850/700 hPa (không xin thêm biến: luật ngân sách API), nên "gió trong lớp mây" = max(gió 925 nếu mực 925 nằm trong [đáy thung lũng, mặt mây]; gió nội suy tuyến tính 925<->850 theo geopotential thật về đúng độ cao mặt mây, kẹp ở hai đầu). Ri khối lớp mặt mây -> 850 hPa = g·Δθ·Δz / (θ̄·ΔU²), Δθ = (T850 - T tại mặt mây) + 0,0098·Δz, T tại mặt mây nội suy từ profile `levels`; ΔU = gió 850 - gió mặt mây; ΔU <= 0,5 m/s coi là không đứt (Ri vô cùng). Điều kiện bật: mặt mây của mô hình đó có số VÀ thấp hơn mực 850 VÀ Ri >= 0,25. Khi bật, gió này thay gió 850 (và thay cả nhánh 925 `seaCapped`, nhánh gió nội suy về chỗ đứng cho đỉnh cao) trong `assessWind` cho cả trạng thái lẫn điểm; gió 850 vẫn được nói trong lời giải thích. Biến thể duy nhất `windDecouple` (mặc định tắt), chấm bằng `scripts/ab-winddecouple.ts` theo khuôn `ab-stablecap.ts`. Không thêm biến thể sau khi xem kết quả.
- **KẾT QUẢ (28/11/2026 12:35, phiếu gb6fe): BÁC (không bật). Engine giữ `engine-2.8.3`.** Mẻ thô 4.330 điểm-ngày, hàng có sự thật 2.115, có dữ liệu 2.099 (người đi 67, FB 29, vệ tinh 2.003). Đáng đi, luật cũ -> H: người đi đúng 28->30 sót 26->24 nhầm 3->3; FB không đổi (3/11/0/15); vệ tinh đúng 80->84 sót 139->135 nhầm 431->456 (+5,8%); balanced accuracy vệ tinh 0,562->0,564, KTC95% hiệu [-0,006; 0,011] (72 ngày). Trạng thái đổi 107/2.099 hàng. Ca bắt thêm: người đi Chiêu Lầu Thi 27/11, Tà Xùa 27/11; vệ tinh Pù Luông 27/10, Tả Liên Sơn 29/10, Hang Kia 16/11, Putaleng 27/11. 25 ca vệ tinh nhầm thêm (Putaleng 5, Bạch Mã 6, Tả Liên Sơn 3, Tây Côn Lĩnh 2, Pa Phách 2, Phìa Oắc 2, Đèo Thung Khe 2, Bình Liêu 2, Ba Vì 1, Pù Luông 1). H KHÔNG cứu được ca khởi nguồn Hang Kia 28/11 (UKMO mặt mây 1.255 m sát 850, gió nội suy về mặt mây 38,7 km/h vẫn "phá"; GFS không có mặt mây; ICON mặt mây 1.732 m > 850). Đạt hình thức cả 3 tiêu chí.
- **Phản biện độc lập (agent khí tượng vùng núi, 13 ý; xử lý từng ý):** (1 CHẶN) Ri khối lớp dày 300-700 m với ngưỡng 0,25 quá dễ dãi: đứt gió + bước nhảy θ dồn ở nắp mỏng 50-150 m nên Ri cục bộ chỉ 1/3-1/10 Ri khối; ngưỡng cho lớp thô cỡ 0,5-1 -> nhận, là lý do chính không bật. (2) Nội suy gió tuyến tính về mặt mây vừa thổi phồng gió trong lớp vừa ép nhỏ ΔU (thổi phồng Ri); nên ΔU = w850 - w925 -> nhận cho đợt sau. (3) Gió max 04-09h ghép với T lúc 06h là sai cặp (gió max hay rơi 8-9h khi nắp đã vỡ) -> nhận cho đợt sau (cần gió cùng giờ, phải sửa `aggregateDayModel`). (4) Cột 1D bỏ qua sóng núi/rotor; θ khô không phải θv/θe -> ghi chú. (5 CHẶN) Thay cả nhánh gió tại chỗ đứng cho đỉnh >= 2.200 m là thay đổi thứ hai bị gộp: Chiêu Lầu Thi được cứu nhờ bỏ nhánh đỉnh cao, không nhờ tách tầng; nhóm đỉnh cao/Zone B chiếm 10/25 ca nhầm thêm -> nhận: lợi chính danh trên người đi chỉ còn 1 ca (Tà Xùa 27/11), cả hai ca cùng một ngày. Đây là lỗi chi tiết hoá của chính em lúc 12:30. (6 CHẶN) Zone B: gió kênh hoá tầng thấp bị mô hình lưới thô làm mịn nên "gió trong lớp" ở Zone B thấp có hệ thống -> nhận. (7) Bạch Mã là mây tầng tích ven biển do gió mùa đông bắc, không phải sương bức xạ bị nhốt (6 ca nhầm, 0 bắt) -> nhận. (8) `isWorthGoing` không xét điểm, DISSIPATING đang làm cổng lọc ngầm (ca thành đáng đi với điểm 5-16) -> ghi vào việc tồn đọng, đổi thì phải đăng ký riêng. (9) FSI/chỉ số kỹ thuật vẫn đọc gió 850 -> chỉ áp nếu bật. (10 CHẶN) Đổi 25 lời khuyên sai thêm lấy 1 ca người đi chính danh là không đáng -> nhận. (11) Bật riêng dòng cảnh báo "gió 850 trên nắp, có thể tan sớm, lên trước 8h", không đổi điểm/trạng thái/đáng đi -> ĐÃ LÀM (tinh chỉnh nhỏ: chỉ là chữ). (12) Đề xuất biến thể H' hẹp hơn -> ghi dưới. (13) Nếu bật thì chỉ cho cổng trạng thái, giữ phạt điểm phần nào -> ghi chú.
- **Đã làm:** `decoupledCloudWind` (export) + cờ thử nghiệm `windDecouple` (mặc định TẮT) giữ làm công cụ đo; dòng cảnh báo tan sớm luôn hiện trong lời giải thích khi gió 850 >= "High" và lớp mặt mây->850 có Ri khối >= 0,25 (không đổi số nào: chấm lại V0 sau khi sửa vẫn y 37/3/431). Test `tests/engine.test.ts` mục "cổng gió tách tầng" dùng ca thật UKMO Tà Xùa 27/11 (`tests/fixtures/winddecouple-taxua-20261127.json`); đột biến bật H mặc định -> test đỏ (đã thử).
- **Đợt sau (H', chưa đăng ký chính thức):** giữ nguyên nhánh gió đỉnh cao; loại Zone B và điểm ngoài Tây Bắc/Việt Bắc; ΔU = w850 - w925 cùng giờ 06h (cần sửa `aggregateDayModel`); ngưỡng Ri khối cho lớp thô chọn theo tài liệu (vd 1,0), không dò; thêm điều kiện ΔH >= biên đáng đi. VÌ H' được nghĩ ra SAU khi xem danh sách ca của mẻ này, nó KHÔNG được chấm trên mẻ này làm bằng chứng: chỉ chấm trên nhãn mới (>= 20 ca người đi+FB mới sau 28/11, hoặc gộp vào đợt FOG 15/12), và phép chấm phải tách lợi theo cơ chế. Muốn có gió nhiều mực hơn trong lớp mây thì phải xin thêm biến (tốn hạn mức): chưa làm.

### 30/11/2026 - ĐĂNG KÝ TRƯỚC nguồn bóng FB_DISCOVER (phiếu g148e). Viết TRƯỚC khi nhìn kết quả gắn nhãn 105 bài khám phá 23-29/11.
Bối cảnh: anh Phong thấy trên Google/FB sáng 29/11 nhiều nơi có biển mây (Lau Camping Phình Hồ, Mẫu Sơn, Suối Giàng, đồi Mộc Sương, SAMU,
Mí Pó...). Bộ khám phá (cloudhunter-mxh `kham_pha.py`, chế độ bóng từ 23/11) đã có các bài đó trong danh sách ứng viên Google 29/11 (80
ứng viên) nhưng chỉ mở 15 bài/ngày và bỏ reel. Nhãn tay 45 bài 23/28/29-11 (agent độc lập, chỉ đọc chữ + ảnh chụp màn hình): 13 tại chỗ
trong ngày, 9 bán hàng, 16 tổng hợp tin, 3 không liên quan, 4 không đọc được; tức ~70% bài Google trả về không dùng làm nhãn được.
Thay đổi bộ thu (không phải engine): 16 truy vấn cố định (thêm 8 chuỗi vùng), <= 36 bài/ngày, mở cả reel/video, không mở lại bài đã mở
7 ngày trước. Bộ gắn nhãn mới `gan_nhan_kham_pha.py`: LLM chỉ MÔ TẢ (loại bài, địa danh -> spotKey + mức khớp, bằng chứng ngày, ngày chụp
ước, buổi, seaLevel, độ dày, dấu hiệu bán hàng, độ tin); CỔNG BẰNG CODE quyết: loại bài khác TAI_CHO_TRONG_NGAY, không giờ đăng thật,
không thuộc thư viện, ngày chụp ước khác ngày đăng (trừ ảnh in ngày hôm trước khi đăng sau nửa đêm) -> loại; không bằng chứng ngày -> trần
0,4; ngày chỉ theo chữ -> trần 0,75; dấu hiệu bán hàng (regex chữ hoặc LLM thấy) mà không có dấu giờ trên ảnh/live -> trần 0,5; khớp GAN
(cùng khu, chỗ đứng khác) -> cần người xem. Dùng lại `fbUsable` (độ tin >= 0,6, không cần người xem) - không đặt ngưỡng mới.
Đã biết trước khi chấm (ghi để không giả vờ): regex bán hàng có "check in", "tour", "homestay" nên bắt cả bài khách check-in tại chỗ; bài
mẫu Tà Xùa 29/11 7:12 (người bán đăng đúng ngày, có số điện thoại) bị kẹp 0,5. Giữ nguyên bản 1 (PHIEN_BAN 1); muốn nới thì làm bản 2
và chấm trên bài MỚI (sau 30/11), không chấm trên 105 bài này.
Luật dùng (chốt trước):
1. FB_DISCOVER là NGUỒN BÓNG: `scripts/calibrate.ts` in riêng (a) luật đáng đi trên chỉ các cặp FB_DISCOVER, (b) độ khớp có/không với
   người đi + FB_AUTO cùng điểm-ngày, (c) độ khớp với vệ tinh (chỉ tham khảo: vệ tinh mù sương thung lũng). KHÔNG đè, không trộn vào số chính.
2. Được ĐỀ XUẤT trộn vào số chính (thứ bậc sau FB_AUTO, trước vệ tinh) khi đủ CẢ: >= 15 cặp trùng với người đi/FB_AUTO đủ tin, khớp
   có/không >= 85% trên các cặp đó, các cặp trùng đến từ >= 5 ngày độc lập. Đếm từ dữ liệu có từ 30/11 trở đi cộng dồn với kho cũ, không
   bỏ ca nào. Đạt cũng chỉ là đề xuất: anh duyệt mới trộn, và không đổi ngưỡng/engine theo nhãn này nếu chưa qua Luật cổng.
3. Không chỉnh cổng/trần/regex của bản 1 theo kết quả (b) hay (c). Bản 2 nếu có phải đăng ký ở đây trước.

### 30/11/2026 - Bản tuần theo lead (phiếu g148e, đo + ĐĂNG KÝ TRƯỚC hướng A). Không sửa engine.
Câu hỏi của anh: "2 ngày cuối tuần ở Hang Kia có biển mây, app báo sai mà dự báo 7 ngày lại đúng". Đo (agent độc lập, `scripts/week-lead-skill.py`,
`docs/ban-tuan-theo-lead.md`): luật đáng đi hai bảng giống hệt (`isWorthGoing`, điểm không vào luật). Trên cùng cặp người đi+FB, độ nhạy bản
tuần L1 32%, L2-L5 20-22%, L6 19%, L7 16%, bản hằng ngày 21-30%; Peirce L1 +0,26 giảm về ~0 ở L6-7 (L6 -0,04 [-0,25..+0,17]). Vệ tinh: ~0 mọi lead.
Lead xa báo đáng đi nhiều hơn (11-12% ô so với 9%); đọc "có lần chụp nào báo ✓" = độ nhạy 55% nhưng báo nhầm 40% (người đi+FB) / 44% (vệ tinh).
Hang Kia 28-29/11 trúng ở L6-7 là may: cùng mẻ, L6-7 cho 28/11 báo ✓ ở 4 điểm, trúng 2 nhầm 2; ΔH Hang Kia nhảy -2112..+452 m giữa các lead.
Lỗi chính là 19 ca có mà MỌI lead và bản hằng ngày cùng sót (DISSIPATING/FOG/RAIN) - thuộc đợt FOG-bỏ sót đã hẹn (>= 15 ca hoặc 15/12/2026).
Đã làm: chỉ thêm số đo vào chú thích ô viền đứt của bảng tuần (chữ hiển thị). KHÔNG gộp lead theo kiểu HOẶC (sửa lớn, lợi ích nằm trong chính ca 28-29/11).
ĐĂNG KÝ TRƯỚC hướng A (chưa làm UI): "ô tuần mà nhiều lần chụp trước đã báo ✓ thì nhiều khả năng có biển mây hơn". Nhóm k = số lần chụp TRƯỚC
(lead 2..7) báo ✓ cho cùng (điểm, ngày): 0, 1, >= 2. Giả thuyết: tỉ lệ có biển mây tăng đơn điệu theo k. Đo bằng tỉ lệ có theo nhóm + Peirce,
tách người đi+FB và vệ tinh, CI bootstrap theo ngày. Chỉ dùng ngày đích TỪ 01/12/2026; chấm MỘT lần khi >= 30 cặp người đi+FB mới. Đạt thì chỉ
đề xuất hiện "k/n lần chụp" trên ô tuần (UI, không đổi đáng đi). Không đổi nhóm k theo kết quả.

### 30/11/2026 - KẾT QUẢ lượt gắn nhãn đầu FB_DISCOVER v1 (phiếu g148e, đo SAU đăng ký trước ở trên, v1 không sửa theo kết quả)
- 105/105 bài khám phá 23-29/11 đã gắn nhãn, 0 lỗi. Gộp ra 21 nhãn điểm-ngày, 18 cần người xem; 1 nhãn đủ tin (>= 0,6, không cần xem) có bản chụp:
  Fansipan 27/11 BELOW 0,8, khớp FB_AUTO (1/1, 1 ngày) -> còn rất xa luật thăng hạng (15 cặp, 85%, 5 ngày).
- So với bộ vàng 45 bài do Claude đọc tay (23, 28, 29/11): nhận đúng bài "tại chỗ trong ngày" 13/13, nhầm thêm 1 (bài tổng hợp Đồng Phai), 31 bài loại khớp.
  Trong 13 bài thật: 9 bài ở NGOÀI thư viện (Đồng Phai Lục Ngạn, Y Tý, Sa Pa đài ngắm, Vọng Lạc Cao Phong, Yên Tử, Núi Cấm) nên không thành nhãn;
  Bestview Sa Pa 23/11 (2 bài) và Tà Xùa Đỉnh Gió 29/11 bị trần 0,5 vì ngày chỉ theo chữ + có chữ bán hàng (yếu điểm đã nêu ở đăng ký trước).
- Đọc: cổng chặt đúng ý (bài bán hàng/ảnh cũ không lọt), cái giá là hầu như chưa có nhãn dùng được. Nút cổ chai là THƯ VIỆN ĐIỂM, không phải bộ lọc.
  Không nới cổng v1. Muốn nới (vd regex bán hàng bỏ "check in/tour/homestay" đứng một mình) thì đăng ký v2 trước, chấm trên bài sau 30/11.
- Ứng viên điểm mới (cần plus code/OSM theo quy tắc 8, chưa thêm): Đồng Phai (Hộ Đáp, Lục Ngạn), đỉnh Vọng Lạc (Cao Phong), Y Tý (homestay đồi), Yên Tử, Hồng An (Bảo Lạc), Na Ngoi (Nghệ An).

### 30/11/2026 - Thêm 8 điểm thư viện từ bài FB khám phá (phiếu gc0c6, tinh chỉnh nhỏ, không đổi engine)
Không đổi ngưỡng/luật/`ENGINE_VERSION`. Thêm chắc 3 điểm (YEN_TU, SUOI_GIANG, Y_TY: OSM + Google + DEM), thêm 5 điểm `needsReview`
(MI_PO, VONG_LAC, LAU_PHINH_HO, DONG_PHAI, HONG_AN) đứng ngoài xếp hạng tới khi anh xác minh qua trang ngoài repo. Không gắn lại
nhãn bài FB cũ vào điểm mới (điểm mới chưa có bản chụp nên không có cặp chấm). Chi tiết: `docs/engine-2-8-x-va-diem-needsreview.md`.
- 30/11/2026 (phiếu g942d): anh xác minh xong. Gỡ `needsReview` MI_PO, VONG_LAC, LAU_PHINH_HO; xoá DONG_PHAI, HONG_AN. Thư viện 66 điểm, không đổi engine.

- [vòng tự động g2448] KHÔNG GIỮ 2026-11-30: có tiêu chí TRƯỢT, cờ giữ tắt và khoá.

## 02/12/2026 - Phiếu gdc20: Tà Xùa 02/12 biển mây đẹp mà bản chụp FOG 60 không đáng đi (ĐĂNG KÝ TRƯỚC khi đo)

**Ca (đã biết trước khi viết đăng ký, KHÔNG tính là lợi ích của bản sửa):** anh báo + video FB sáng 02/12: biển mây dày dưới chân Tà Xùa. Bản chụp 02/12: FOG 60, đồng thuận 67%, mặt mây 1.069m, chỗ đứng 1.800m (ΔH +731), không đáng đi.

**Cơ chế đã đo (tải lại dữ liệu 02/12, cả 3 mô hình):** nhãn FOG đến từ nhánh `observerInCloud`, KHÔNG từ mặt mây. `levelAtObserver(m, ctx, 250)` chọn mực gần chỗ đứng nhất trong ±250m, đối xứng trên/dưới. Mực 850hPa ở ~1.555m (thấp hơn chỗ đứng ~245m) có RH 91-94% (GFS/ICON/UKMO) và bị đọc là "chỗ bạn đứng ở trong mây" (RH >= 90). Nhưng mực đó nằm DƯỚI chân người đứng gần 250m, tức nằm trong chính biển mây (mặt mây GFS 1.066m, ICON 2.074m, UKMO 3.587m). Mây dày tới 1.555m làm RH cao ở đó là dấu hiệu CÓ biển mây, vậy mà cổng đọc nó thành "bạn chìm trong mây". Dấu hiệu RH/mây ở mực cách chân > 100m về phía DƯỚI không nói gì về chỗ đứng.

**Giả thuyết H2 (chốt trước):** cổng `observerInCloud` chỉ nên dùng mực áp suất nằm trong khoảng [chỗ đứng - 100m, chỗ đứng + 250m]. Mực thấp hơn chỗ đứng quá 100m (100m = `WORTH_GOING_DELTA_H`, hằng số đã có, không dò) bị bỏ khỏi phép đọc; nếu không còn mực nào thì không kết luận "trong mây" (nội suy như cũ trên tập đã lọc). Chỉ một luật, một số 100, không thử số khác. Khác luật trần ΔH (bị bác 05/10, `estimateCloudTop` dựng mặt mây giả) và luật R (bác 20/11, dựa mây tầng thấp): H2 sửa phép ĐỌC mực, không chạm mặt mây.

**Phép đo (chốt trước):** dùng đúng bộ `scripts/study-observer-lowcloud.ts` (tập = mọi dòng có nhãn người đi / FB >= 0,6 / vệ tinh mà bản chụp là FOG, ΔH > 100m, đồng thuận >= 50%; tải lại dữ liệu mô hình MỘT mẻ, chấm luật cũ và H2 trên cùng mẻ), đổi opts thành `observerBelowMax: 100`. Loại khỏi số đếm: Tà Xùa 19/11 và Tà Xùa 02/12 (ca nghĩ ra). In MỌI dòng đổi lời khuyên, cả hai chiều. **Tiêu chí nhận H2 (đủ cả ba, như R):** (a) dòng đổi sang "khuyên đi" có độ chính xác >= 50% và >= 3 NGÀY khác nhau đúng; (b) >= 2 ca đúng do người đi/Facebook; (c) không mất ca khuyên-đi-đúng, báo nhầm tăng thì nêu số. Không đạt thì không đổi engine. Nếu đạt: sửa lớn, cần agent khí tượng phản biện độc lập, `ENGINE_VERSION` mới, AGENTS/README, anh review.

**KẾT QUẢ H2 (02/12/2026 07:55, `scripts/study-observer-below.ts`, một mẻ dữ liệu tải lại): KHÔNG ĐẠT, engine giữ nguyên.** Tập 69 dòng (tính lại luật cũ trùng bản chụp 38/62). H2 đổi 10 dòng sang "khuyên đi", 0 dòng mất; trừ ca nghĩ ra (Tà Xùa 02/12) còn 9: đúng 2 (cả hai vệ tinh: 02/11 Lảo Thẩn, 06/11 Nam Kang Hồ Tạo), báo nhầm 7 => chính xác 22% (cần >= 50%), 2 ngày (cần >= 3), 0 ca người đi/Facebook (cần >= 2). Tức là H2 cứu đúng ca vừa báo nhưng không cứu ca người đi/FB nào khác, và thêm 7 báo nhầm vệ tinh (Pù Luông, Lảo Thẩn, Ngũ Chỉ Sơn, Ba Vì): đúng kiểu overfit một ca. Cờ `observerBelowMax` (opts của `scoreOneModel`/tham số của `observerInCloud`) giữ mặc định TẮT để tái lập; không thử số 100 khác. Các ca FOG-bỏ sót còn lại thuộc đợt FOG (>= 15 ca hoặc 15/12): cơ chế mỗi ca khác nhau (19/11: mặt mây ICON/UKMO quá cao; 02/12: mực 850hPa ẩm dưới chân), nên cần đo chung chứ không vá từng cơ chế.

### 02/12/2026 - Phiếu g2598: "mưa cả ngày hôm trước => sáng sau biển mây diện rộng" (ĐĂNG KÝ TRƯỚC, viết trước khi tải số mưa và trước khi đếm)

**Lời anh (02/12 09:42):** sáng 02/12 Fansipan có biển mây đẹp dày giống Tà Xùa; dấu hiệu giống mấy ngày biển mây diện rộng là chiều/ngày hôm trước mưa cả ngày; Hà Nội mưa phùn nhỏ từ hôm qua tới giờ.

**Giả thuyết M (chốt trước):** ngày d BẬT M khi ít nhất 2/4 cụm (SAPA, MU_CANG_CHAI, MOC_CHAU, HA_GIANG, cùng toạ độ `regional-days.json`) có "mưa cả ngày" vào ngày d-1: số giờ có mưa >= 0,1 mm trong 07-18h giờ VN của d-1 >= 6 (nửa số giờ ban ngày). Nguồn: Open-Meteo historical-forecast, `ecmwf_ifs025` (cùng nguồn regional-days), hourly `precipitation`, timezone Asia/Ho_Chi_Minh. Biến thể phụ M-HN: Hà Nội (21,03; 105,85) d-1 >= 6 giờ mưa ban ngày (thứ anh nhìn thấy được). Một ngưỡng, không dò số khác.

**Sự thật và phép đo (chốt trước):** khoảng chính 01/10-01/12/2026 (mùa biển mây, nhãn dày); in thêm 21/08-30/09 riêng. Loại 02/12 (ca nghĩ ra), in riêng.
1. Độ rộng theo ngày: số điểm khác nhau có BELOW/AT_EYE từ người đi (`field-reports.json`) + FB tự động tin >= 0,6 không needsReview. "Ngày diện rộng" = >= 3 điểm. So tỉ lệ ngày diện rộng khi M bật / tắt.
2. Theo điểm-ngày có nhãn (người đi + FB >= 0,6, gồm cả ABOVE/NONE/MIXED): P(BELOW|AT_EYE) khi M bật / tắt.
3. Vệ tinh: trung bình tỉ lệ SEA_CONFIRMED+SEA_MARGINAL trên số điểm nhìn được, M bật / tắt. Chỉ mô tả (vệ tinh mù sương thung lũng).
**Nhận "M có ích làm dấu hiệu theo dõi" khi đủ cả hai:** (a) tỉ lệ ngày diện rộng khi bật >= 2 lần khi tắt và >= 3 ngày bật là ngày diện rộng; (b) P(BELOW) khi bật cao hơn khi tắt >= 15 điểm phần trăm với >= 15 điểm-ngày bật. Hạn chế biết trước: người đi chủ yếu báo khi đẹp (mẫu âm ít), nên (1) và (2) thiên dương; mưa ECMWF 0,25° hay có mưa phùn giả.
Đạt cũng chỉ là dấu hiệu LOG/hiển thị như C/D, không vào điểm/trạng thái/đáng đi; muốn vào engine phải tính từ DỰ BÁO và qua Luật cổng.

**KẾT QUẢ M (02/12/2026 ~09:45, `scripts/rain-day-before-study.py`, số mưa `data/rain-hourly-g2598.json`): KHÔNG ĐẠT cả hai tiêu chí; dấu hiệu không được theo dõi tiếp.**
- 01/10-01/12: M bật 44/62 ngày (ECMWF cho "mưa >= 6 giờ ban ngày" ở >= 2/4 cụm gần 3/4 số ngày, quá phổ biến để phân biệt). Ngày diện rộng khi BẬT 4/44 = 9%, khi TẮT 7/18 = 39% (ngược chiều). Điểm-ngày có biển mây: bật 48/73 = 66%, tắt 38/49 = 78% (ngược chiều). Vệ tinh SEA trung bình 10,4% cả hai.
- M-HN (Hà Nội mưa cả ngày hôm trước): ngày diện rộng 4/21 = 19% so với 7/41 = 17%; điểm-ngày 78% so với 67% (+11 < 15). Không khác biệt đáng kể.
- 21/08-30/09: không có ngày diện rộng nào, không chấm được.
- 02/12 (ca nghĩ ra, không tính): M bật, M-HN bật; d-1 = 01/12 mưa 3/9/8/8 giờ ở 4 cụm, Hà Nội 8 giờ.
**Đọc thêm (thăm dò, KHÔNG phải phép chấm):** các ngày diện rộng gần đây 26-29/11 đến 1-4 ngày SAU ngày mưa 25/11 (mưa 7/9/1/7 giờ), tức "mưa rồi tạnh", gần với dấu hiệu D đã có hơn là "hôm trước mưa". Sáng 02/12 giống 23/11 và 26/11 về cấu trúc (số 05h ECMWF): tầng thấp bão hoà (rh925 92-99%, rh850 89-100%), tầng giữa quang hẳn sau một ngày 01/12 đầy mây giữa (rh700 92-99%), khí ấm tràn lên (dT850 +1..+3), khí áp giảm nhẹ; mưa phùn Hà Nội là chính lớp mây tầng thấp đó. Luật thăm dò "rh925 và rh850 >= 89, mây giữa đêm <= 10 ở >= 2 cụm" trong mẫu 01/10-01/12: ngày diện rộng 6/24 khi bật, 5/38 khi tắt; chỉ là trong mẫu, chưa dùng.
**Giả thuyết N (ĐĂNG KÝ TRƯỚC, chấm NGOÀI MẪU):** đúng luật thăm dò trên, nguồn `regional-days.json`, cùng sự thật và cùng tiêu chí (a)(b) như M. Chỉ chấm ngày 03/12/2026 trở đi, MỘT lần vào 15/01/2027 (hoặc sớm hơn khi >= 10 ngày bật có nhãn). Không đổi ngưỡng 89/10/2 cụm. Đạt cũng chỉ là cờ theo dõi.
**Điều quan trọng hơn cho app:** sáng 02/12 dữ liệu mô hình ĐÃ thấy biển mây dưới chân ở cả hai nơi (Tà Xùa mặt mây 1069m dưới chỗ đứng 1800m; Fansipan 2222m dưới 3143m). App sót vì CỔNG, không vì thiếu dấu hiệu: Tà Xùa bị `observerInCloud` đọc mực 850hPa ẩm dưới chân (FOG, đợt FOG 15/12), Fansipan bị cổng gió DISSIPATING ở đỉnh cao (VIỆC 3 ý 2). Thêm dấu hiệu "hôm trước mưa" không chữa được hai lỗi đó.

### 03/12/2026 - Phiếu g65c8 đợt 2: sửa THƯỚC ĐO (anh chốt #qb28d = A). LUẬT CHỐT TRƯỚC KHI SỬA MÃ VÀ ĐO LẠI

Biết trước (từ kiểm toán 02/12, không phải số của đợt này): vệ tinh ở điểm < 2.400 m gần như không bắt được biển mây; nhiều nhãn SEA_MARGINAL có đỉnh mây CAO HƠN chỗ đứng; 3 bản chụp sau rạng sáng; 36/66 điểm thiếu đáy thung lũng trong `spots.json`. Engine, điểm, trạng thái, đáng đi KHÔNG đổi. Không sửa tệp nhãn cũ, không chụp bù.

1. **Bản chụp hợp lệ:** chỉ chấm ngày D khi `snapshotAt` < 04:00 giờ VN ngày D. Chụp từ 01:00 đến trước 04:00 vẫn chấm, chỉ in đếm.
2. **Vệ tinh trong bảng CHÍNH:** chỉ điểm đứng >= 2.400 m (mốc đã dùng từ 29/10). Vệ tinh < 2.400 m (cả CÓ lẫn KHÔNG) sang bảng chẩn đoán riêng. `BLOCKED_HIGH` loại như `BLOCKED_ABOVE`. `SEA_MARGINAL` là CÓ khi `cloudTopMedian_m` <= chỗ đứng; cao hơn hoặc thiếu số thì LOẠI (không đổi thành KHÔNG).
3. **Giữ nguyên luật cũ** (mọi cao độ, SEA_MARGINAL = CÓ) cho thứ đã đăng ký trước: ngày diện rộng A-D, cờ C trên dự báo thật, cổng bóng agy (`score-agy-gate.ts`, vòng tự đo). Chỉ áp thêm điều 1 cho phần nằm trong `calibrate.ts`; `score-agy-gate.ts` không sửa.
4. **Đáy thung lũng cho vệ tinh, từ ngày nhãn 03/12:** hồ sơ xác thực (như cũ) -> bảng DEM `valley-dem-seed.json` khớp toạ độ (đúng bảng engine dùng khi chụp) -> chỗ đứng - 900. Ghi `valleySrc` vào từng nhãn. Không chấm lại nhãn cũ.
5. **Khung muộn 07:00 và 07:30:** chỉ thu vào `lateFrames`, KHÔNG tham gia `verdict`. Muốn đưa vào verdict phải có đợt so riêng.
6. **Báo cáo trùng điểm + ngày:** bản rạng sáng (DAWN hoặc không ghi giờ) thắng bản ngoài rạng sáng, không phụ thuộc thứ tự đọc; cùng hạng thì bản đọc sau. Luật gaf51 (thấy biển mây sáng muộn/trưa/chiều vẫn chấm) giữ nguyên.
7. **Cách in:** thêm tỉ lệ nền, độ chính xác cân bằng, điểm Peirce, số ngày độc lập; bảng từng mô hình tách theo nguồn; ghi rõ B/C/D tính trên dữ liệu gần phân tích (không phải dự báo tối hôm trước).
8. **Đối chiếu ERA5 trong app:** FOG không còn tính là "đoán có biển mây", và không chấm đúng/sai (ERA5 mây thấp không phân biệt được chìm trong mây với đứng trên mây).

**KẾT QUẢ đợt 2 (03/12, đúng luật trên, đăng ký a6b6af1). Engine không đổi. Cùng kho nhãn, trước -> sau:**

| `calibrate.ts` | trước | sau |
| :--- | :--- | :--- |
| Số cặp trong bảng chính (người đi / FB / vệ tinh) | 2222 (78 / 31 / 2113) | 732 (76 / 31 / 625) |
| Luật đáng đi, gộp: đúng / bắt được / báo có thì đúng | 71% / 36% / 20% | 52% / 40% / 25% (tỉ lệ nền 27%, đúng cân bằng 48%, Peirce -0,04) |
| └ riêng người đi | 47% / 41% / 93% | 50% / 43% / 93% (Peirce 0,27) |
| └ riêng Facebook | 55% / 7% / 100% | 55% / 7% / 100% (Peirce 0,07) |
| └ riêng vệ tinh | mọi cao độ: 72% / 36% / 15% | >= 2.400 m: 52% / 43% / 18% (Peirce -0,03) |
| Mức đáng đi và điểm >= 65, gộp | 85% / 12% / 36% | 75% / 14% / 68% (Peirce 0,12) |
| Vệ tinh < 2.400 m (chỉ chẩn đoán) | trộn trong số chính | 1.402 cặp, nền 1%, báo có thì đúng 2% |

- Hai cặp người đi biến mất: Tà Xùa 23/08 và 24/08 (có biển mây, app bỏ sót) chỉ có bản chụp sau rạng sáng. Số người đi đẹp lên một phần vì vậy, không phải app giỏi hơn.
- Fansipan 15/10 đổi từ CÓ (ảnh 09:11) sang KHÔNG (đính chính rạng sáng) theo điều 6.
- Đọc thẳng: so với vệ tinh ở đỉnh >= 2.400 m, luật đáng đi KHÔNG hơn đoán mò (Peirce -0,03). Số gộp -0,04 còn bị trộn ba nguồn có tỉ lệ nền rất khác nhau, nên đọc theo từng nguồn. Chưa đổi gì ở engine từ số này.
- Ngày diện rộng (luật cũ): ma trận A-D không đổi; chỉ 15/10 từ 5 còn 4 điểm có. Cờ C trên dự báo thật không đổi (421 cặp, MATCH 5).
- Đối chứng skyradar dùng bộ nhãn của bảng chính nên còn 36 cặp (trước 93); riêng người đi 14 cặp không đổi. Luật chọn bản chụp không đổi.
- Vệ tinh: chạy thử 02/12 (Fansipan, Pusilung) ra tệp tạm: có `valleySrc`, khung 07:00/07:30 nằm ở `lateFrames`. `spots.json` 66/66 điểm có đáy.
- Trong app: đối chiếu ERA5 không chấm ngày FOG; bỏ hai độ cao bịa (1.200 m khi geocode không có độ cao và DEM lỗi; 1.500 m khi thiếu độ cao chỗ đứng), giờ báo lỗi.
- `score-agy-gate.ts` và vòng tự đo cổng agy giữ nguyên luật cũ theo đăng ký của chúng (gồm cả bản chụp sau rạng sáng, vốn không có cột agyGate).

### 05/12/2026 - Phiếu g737d: ngày biển mây diện rộng giống sáng 05/12 (nghiên cứu, engine KHÔNG đổi)

Anh báo 05/12: Fansipan và Tà Xùa đều biển mây dày, nắng nhẹ phía trên. Đã nhập 2 nhãn người đi (DAWN, app bỏ sót cả hai: Fansipan DISSIPATING 42 ΔH +966; Tà Xùa DISSIPATING 19, mặt mây 1.920 m > chỗ đứng). Hai agent độc lập (một không xem nhãn) cùng xếp 05/12 vào kiểu "hồi ẩm sau gió mùa, nắp khô ấm gió tây" (tầng thấp bão hoà, RH700 rất khô, khí áp tụt, trước rãnh mới). Ngày giống nhất: 16/11, 03/12, 25/10, 02/12. Trong mẫu: cụm này có >= 2 điểm người/FB 8/11 ngày tháng 11 - 03/12, ngày khác 7/23. Báo cáo đầy đủ `tep-gui/20261205-bien-may-dien-rong.md`, script `scripts/analog-g737d/`, `scripts/analog-truth-g737d.py`.

**Giả thuyết H (ĐĂNG KÝ TRƯỚC, chấm NGOÀI MẪU):** ngày d BẬT H khi trung bình 02-06h giờ VN của 4 ô núi (SAPA, MU_CANG_CHAI, MOC_CHAU, HA_GIANG, toạ độ như `regional-days.json`), nguồn Open-Meteo historical-forecast `ecmwf_ifs025`, có cloud_cover_low >= 45 VÀ relative_humidity_700hPa < 50. Luật nghĩ ra SAU khi xem 05/12 (trong mẫu bật 5 ngày: 25/10, 14/11, 16/11, 03/12 diện rộng, 17/11 có 2 người báo), nên số trong mẫu không tính. Sự thật và tiêu chí giống M/N (g2598): ngày diện rộng = >= 3 điểm người đi + FB tự động tin >= 0,6 không needsReview; (a) tỉ lệ ngày diện rộng khi bật >= 2 lần khi tắt và >= 3 ngày bật là diện rộng; (b) P(BELOW|AT_EYE) theo điểm-ngày có nhãn khi bật cao hơn khi tắt >= 15 điểm phần trăm với >= 15 điểm-ngày bật. Chỉ chấm ngày từ 06/12/2026, MỘT lần vào 15/02/2027 hoặc sớm hơn khi >= 8 ngày bật có nhãn. Không đổi ngưỡng 45/50. Đạt cũng chỉ là cờ theo dõi như C/D/N, không vào điểm/trạng thái/đáng đi.

### 10/12/2026 - Phiếu g43df: BẢN BÓNG HỌC MỖI ĐÊM (`learner-v1`). ĐĂNG KÝ TRƯỚC KHI VIẾT MÃ VÀ KHI CHƯA CHẠY TRÊN NHÃN

Câu hỏi của anh (gd414, anh duyệt hướng ở g43df): có cách nào cho thuật toán học dần từng ngày thay vì gom một cục tới 15/02/2027 không. Kết luận gd414: sửa luật hằng ngày thì không đo được cải thiện (mỗi ngày 1-3 nhãn, sai số tuần ~ +-18 điểm %) và dễ học thuộc; nhãn lệch (111/137 báo cáo của anh là CÓ). Hướng chọn: bản BÓNG đi-tiến (walk-forward), học mỗi đêm, đoán ngày mai TRƯỚC khi có nhãn, chấm ngoài mẫu hằng ngày; kết quả hiển thị cho người dùng KHÔNG đổi.

Biết trước khi đăng ký (chỉ ĐẾM, chưa chạy mô hình): 159 nhãn (người đi + FB tin >= 0,6), 129 cặp ghép được với bản chụp trước rạng sáng có `deltaH`, 57 ngày, 101 CÓ / 28 KHÔNG.

1. **Nhãn:** đúng luật của `calibrate.ts` cho báo cáo người đi và nhãn `fb-auto` dùng được (`fbUsable`, tin >= 0,6, không `needsReview`): BELOW/AT_EYE = CÓ, còn lại = KHÔNG; âm tính ngoài rạng sáng không chấm; ban đêm không chấm; cùng điểm + ngày thì người đi thắng Facebook. KHÔNG dùng vệ tinh (mù biển mây thấp dưới mây cao, đã ghi ở `docs/tong-hop-ca-va-hoc-tu-du-lieu.md`) và KHÔNG dùng FB_DISCOVER (nhãn bóng). Chỉ ghép với bản chụp có `snapshotAt` < 04:00 giờ VN ngày được chấm và có `deltaH`, `valleyElevation`, `observerAlt`.
2. **5 đặc trưng (do engine đã tính, chốt tên và cách chuẩn hoá):** x1 = kẹp(`deltaH`, -1000, 1500)/1000; x2 = `agreement`/100; x3 = `score`/100; x4 = tỉ lệ mô hình trong `perModel` có trạng thái FOG (không có `perModel` thì bỏ dòng); x5 = kẹp(`observerAlt` - `valleyElevation`, 0, 2500)/1000. Không thêm/bớt đặc trưng theo kết quả; muốn đổi thì là `learner-v2` với nhật ký dự đoán mới.
3. **Mô hình:** hồi quy logistic, ridge lambda = 1,0 trên đặc trưng đã chuẩn hoá (trung bình/độ lệch chuẩn của tập học, độ lệch 0 thì coi là 1), hệ số chặn không phạt, IRLS tối đa 50 vòng, dung sai 1e-8, trọng số mỗi dòng bằng 1. Tập học < 30 dòng hoặc < 5 dòng mỗi lớp thì trả tỉ lệ nền của tập học và ghi "chưa đủ học".
4. **Mốc so sánh:** B0 = tỉ lệ nền tập học; B1 = hồi quy logistic 1 đặc trưng (`score`/100) cùng cách học = "engine đã hiệu chuẩn"; B2 = quyết định `worthGoing` đang chạy của engine (chỉ dòng có `worthGoing`).
5. **Đi-tiến THẬT (tương lai):** mỗi đêm (vòng đối chiếu 23:40) học trên mọi nhãn có ngày <= hôm nay, đoán các điểm của bản chụp NGÀY MAI nếu đã có (trước 04:00 ngày mai), ghi nối vào `data/learner/predictions.jsonl` {date, key, ver, p, pEngine (B1), pBase, worthGoing, fitAt, trainedThrough, nTrain}. KHÔNG ghi đè/sửa dòng cũ của cùng (date, key, ver). Chỉ dòng có `fitAt` < 04:00 giờ VN ngày date mới là "tương lai thật"; chấm khi nhãn tới.
6. **Hồi tố (walk-forward trên nhãn đã có):** mỗi ngày d học chỉ trên nhãn ngày < d rồi đoán d; in riêng, gọi là hồi tố, để xem ĐƯỜNG HỌC. KHÔNG dùng hồi tố làm căn cứ đề xuất bật (đặc trưng đã chốt ở mục 2 trước khi chạy, nhưng tập hồi tố là dữ liệu đã thấy).
7. **Số đo trên tập tương lai thật:** Brier của p, B0, B1; quyết định ở ngưỡng cố định tau = 0,5: bắt được (recall), báo nhầm (FPR = KHÔNG bị báo CÓ / số KHÔNG), Peirce; so với B2 trên cùng dòng.
8. **Đủ điều kiện chấm:** >= 40 dòng có nhãn, >= 14 ngày, >= 8 dòng KHÔNG. Dưới mức đó chỉ in đếm, không in kết luận đạt/trượt.
9. **Tiêu chí (đủ điều kiện chấm, TẤT CẢ phải đạt):** K1 Brier(p) < Brier(B0). K2 Brier(p) < Brier(B1). K3 bootstrap theo NGÀY (2.000 lần, hạt 20261210) của Brier(p) - Brier(B1): >= 90% lần < 0. K4 recall(p) >= recall(B2) (không tăng bỏ sót). K5 Peirce(p) >= Peirce(B2) + 0,10. K6 FPR(p) <= 0,5.
10. **Đề xuất bật:** K1-K6 đạt ở các lần đánh giá liên tiếp kéo dài >= 7 ngày (một lần trượt thì chuỗi về 0). Đạt cũng CHỈ là đủ điều kiện ĐỀ XUẤT: không có cờ tự bật. Đưa vào kết quả thật là sửa lớn: Luật cổng (agent khí tượng độc lập phản biện, anh duyệt, đổi `ENGINE_VERSION`, README/AGENTS). Không đổi tiêu chí, ngưỡng, lambda, tau, đặc trưng theo kết quả.
11. **Lỗi đo:** không đọc được kho nhãn/bản chụp, hoặc 0 dòng ghép được thì thoát mã 1, không ghi kết luận. Hôm nay chưa có bản chụp ngày mai thì chỉ cảnh báo (không phải lỗi), vẫn cập nhật bảng.
Ngoài phạm vi: không đụng điểm/trạng thái/đáng đi/thứ hạng, không đổi `FB_MIN_CONFIDENCE`, không chụp bù, không gọi mạng, không LLM.

### 12/12/2026 - Phiếu g61ca (từ g1df0): GIẢ THUYẾT "ẨM SÁNG" + dữ liệu cho `learner-v2`. ĐĂNG KÝ TRƯỚC, CHƯA CÓ MỘT CON SỐ NÀO ĐỂ NHÌN. Engine KHÔNG đổi

Nguồn ý tưởng: một người săn mây ở Pù Xèo (tệp `tep-gui/20261211-122906-...`): độ ẩm cao giữ lâu theo giờ thì mây lâu tan. Ngưỡng 73%/88%, điểm sương 18-22°C của họ là số mùa hè một điểm, KHÔNG dùng. Anh duyệt làm bước 1 + 2 (g61ca); bước 3 (dòng "nhìn nhanh") để sau.

Vấn đề có số: Fansipan bị bỏ sót 6 lần liên tiếp (02, 03, 04, 09, 10, 11/12), app đều báo DISSIPATING, ΔH +818..+966, người/FB thấy BELOW. Chưa có đặc trưng nào trong bản chụp nói "ẩm sáng còn cao thì mây chưa tan".

1. **Dữ liệu (làm ngay):** bản chụp ghi thêm cột `rhMorn` = trung vị qua các mô hình xếp hạng của % ẩm tương đối 2 m ở ĐÁY THUNG LŨNG, trung bình giờ 07-09h VN ngày được chấm (`aggregateDayModel` -> `rh2m_valley_morning`, biến đã được tải sẵn, 0 lượt gọi thêm). Thiếu mô hình/số thì `null`, không gán 0. CHỈ GHI: không vào điểm/trạng thái/đáng đi/thứ hạng (test `tests/rh-morn.test.ts`). Có từ bản chụp 13/12/2026; KHÔNG vá/chụp bù bản cũ.
2. **Giả thuyết HM (chấm NGOÀI MẪU, MỘT lần):** trong các dòng điểm-ngày có `status = DISSIPATING` và có nhãn (người đi + FB tin >= 0,6, luật `calibrate`: BELOW/AT_EYE = CÓ), tỉ lệ CÓ khi `rhMorn >= 75` cao hơn khi `rhMorn < 75`. Ngưỡng 75 chốt bây giờ (không nhìn dữ liệu; gần mức 77% lúc 9h20 người đó kể, nhưng đó là ngưỡng đăng ký của ta, không phải của họ), không dò lại.
3. **Đủ điều kiện chấm:** >= 12 dòng DISSIPATING có nhãn VÀ có `rhMorn`, mỗi nhánh (>= 75 / < 75) >= 4 dòng; hoặc 15/02/2027 (cùng ngày chấm luật H). Dưới mức đó chỉ in đếm. Chấm một lần: hiệu tỉ lệ CÓ (>= 75 trừ < 75) > 0 và bootstrap theo NGÀY (2.000 lần, hạt 20261212) có >= 90% lần > 0. Không đạt thì BÁC, không thử ngưỡng khác (muốn thử ngưỡng khác phải đăng ký giả thuyết mới).
4. **`learner-v2` (chưa viết mã):** = `learner-v1` + đặc trưng x6 = `rhMorn`/100. Chỉ viết khi có >= 30 dòng nhãn có `rhMorn` (không điền trống dòng cũ), vẫn là BÓNG, không có cờ tự bật; đổi đặc trưng của v1 thì không được, v2 chạy song song với v1 để so cùng dòng. Tiêu chí K1-K6 và luật bật giữ như v1.
5. **Không làm:** không đổi engine, không đổi `worthGoing`/ngưỡng DISSIPATING, không dùng điểm sương, không dùng số của người kể, không dùng ngày cũ để chọn ngưỡng.
Rủi ro đã biết: HM chỉ có sức khi `rhMorn` khác nhau giữa các dòng DISSIPATING; nếu mô hình dự báo ẩm luôn ~85-95% ở vùng núi sương thì phép đo vô nghĩa (ghi nhận, vẫn chấm đúng luật trên).

## 13/12/2026 - Chẩn đoán bỏ sót Chiêu Lầu Thi 13/12 (phiếu g604a). Engine không đổi.
- Chạy lại (dữ liệu Open-Meteo tải tối 13/12, không phải đúng mẻ bản chụp): cả 3 mô hình DISSIPATING chỉ vì -28 điểm gió. Gió 925 hPa 3-4 km/h, 850 hPa (~1.500 m) 5-8 km/h, 700 hPa (~3.110 m) 53-74 km/h; nhánh đỉnh >= 2.200 m nội suy 850-700 về 2.402 m ra 32-45 km/h > ngưỡng phá 28. Không có khoản này thì 79-81 điểm. Mặt mây mô hình 1.165-2.163 m (vệ tinh 2.074 m), đều dưới đỉnh.
- Lỗi cơ chế: gió ở cao độ NGƯỜI ĐỨNG đang quyết định biển mây BÊN DƯỚI có tan không.
- H' (28/11) giữ nguyên nhánh gió đỉnh cao nên KHÔNG chữa được ca này. Cần giả thuyết riêng cho nhánh đỉnh cao, đăng ký trước khi chấm, đưa vào mẻ 15/12.
- Đếm thô (chưa theo đủ luật calibrate), nhóm DISSIPATING + chỗ đứng >= 2.200 m + ΔH > 250: người đi/FB rạng sáng 22 có / 11 không (16 ca có là Fansipan; mẫu người/FB thiên về ca dương). Vệ tinh >= 2.400 m: 124 có / 456 không, trong đó 241 bị mây cao che. Bỏ thẳng khoản phạt sẽ tăng mạnh báo nhầm theo vệ tinh.

### 13/12/2026 - ĐĂNG KÝ TRƯỚC đợt "gió đỉnh cao đo ở lớp mây" (H-ĐC, phiếu gb1c8). Viết TRƯỚC khi chấm.
Anh đồng ý hướng chẩn đoán g604a. Giả thuyết H-ĐC: với chỗ đứng >= 2.200 m (nhánh nội suy 850-700), khi mô hình có mặt mây thấp hơn chỗ đứng, gió quyết định mây tan phải là gió ở MẶT MÂY, không phải gió ở đỉnh. Cụ thể, một biến thể duy nhất, không ngưỡng mới: mặt mây > mực 850 thì gió nội suy 850-700 về đúng độ cao mặt mây; mặt mây <= mực 850 thì dùng gió như điểm thấp (925 nếu có nắp, không thì 850). Không có mặt mây hoặc mặt mây >= chỗ đứng: giữ nguyên. Cảnh báo gió nguy hiểm trên đỉnh giữ nguyên.
Phép đo: toàn bộ điểm >= 2.200 m (điểm thấp hơn không đổi theo cấu trúc), mọi ngày có bản chụp và có sự thật, cùng một mẻ historical-forecast (lấy riêng khối thung lũng và khối chỗ đứng như app). Sự thật: người đi > FB đủ tin > vệ tinh (`satelliteTruth`, >= 2.400 m), rạng sáng.
Tiêu chí (phải đạt cả 5): (1) bỏ sót người đi+FB không tăng; (2) báo nhầm người đi+FB tăng <= 2 ca; (3) báo nhầm vệ tinh tăng <= 10% tương đối; (4) balanced accuracy vệ tinh không giảm; (5) bắt thêm >= 3 ca người đi+FB ở >= 3 ngày, KHÔNG tính Chiêu Lầu Thi 13/12 (ca nghĩ ra H-ĐC). Đã biết trước khi đăng ký: số đếm nhóm DISSIPATING đỉnh cao ở mục g604a (người/FB 22 có/11 không), nên nhãn người/FB ở đây không hoàn toàn mù; vệ tinh là phần kiểm độc lập hơn. Đạt thì agent khí tượng độc lập phản biện rồi mới sửa engine; không đạt thì BÁC, không thử biến thể khác trên cùng mẻ.
- **KẾT QUẢ (13/12/2026, gb1c8): BÁC, engine giữ engine-2.8.3.** 789 hàng có sự thật ở điểm >= 2.200 m, đủ dữ liệu cả 789. Đáng đi, luật cũ -> H-ĐC: người+FB đúng 7 -> 15, sót 31 -> 23, nhầm 1 -> 3; vệ tinh đúng 53 -> 117, sót 133 -> 69, nhầm 203 -> 300; balanced accuracy người+FB 0,571 -> 0,635, vệ tinh 0,455 -> 0,537. Tiêu chí 1, 2, 4, 5 đạt; tiêu chí 3 TRƯỢT (báo nhầm vệ tinh +48%, trần 10%). Trong 161 ca vệ tinh lật sang đáng đi có 64 ca đúng (40%), nền của tập 26%: luật có phân biệt, nhưng không đổi tiêu chí sau khi xem. Ca Chiêu Lầu Thi 13/12: 51 DISSIPATING -> 65 ROLLING, đáng đi. Chưa gọi phản biện vì không định bật. Quan sát sau khi xem (không dùng làm luật): nhiều ca nhầm dồn vào 19/09-03/10.

### 13/12/2026 - ĐĂNG KÝ TRƯỚC chấm H-ĐC ngoài mẫu (phiếu gb1c8)
Cùng luật, không sửa. Chỉ ngày >= 14/12/2026, chấm MỘT lần ngày 15/02/2027 bằng `scripts/ab-windtop.ts` (lọc ngày). Tiêu chí mới, chọn sau khi xem kết quả trên nên CHỈ có giá trị cho dữ liệu chưa thấy: (1) bỏ sót người+FB không tăng; (2) người+FB bắt thêm >= 5 và >= 2 lần số nhầm thêm; (3) vệ tinh: tỉ lệ có biển mây trong các ca lật cao hơn nền cùng tập >= 10 điểm %; (4) balanced accuracy vệ tinh không giảm. Đạt thì phản biện độc lập rồi mới sửa engine.

### 14/12/2026 - Phiếu gf580: CỔNG NHÃN KHÁM PHÁ v2 (bài bán phòng/tour, tổng hợp tin CÓ GHI NGÀY). ĐĂNG KÝ TRƯỚC KHI CHẠY CỔNG MỚI

Anh Phong: môi giới bán phòng/tour đăng ảnh biển mây mà ghi rõ "hôm nay" hay ngày cụ thể thì vẫn là thông tin có ích, đừng bỏ.
Đo trước (chỉ đếm bài, không xem app đúng sai): 617 bài khám phá -> 7 nhãn đủ tin; 350 bài BAN_HANG/TONG_HOP bị loại thẳng; 106 bài tin thấp/cần xem (81 do khớp GAN).

Luật v2 (chi tiết `cloudhunter-mxh/README.md`): BAN_HANG/TONG_HOP được dùng khi ảnh có dấu giờ/live (trần 0,75), hoặc code đọc được ĐÚNG MỘT ngày từ câu nguyên văn trong bài
có chữ mây/sương (trần 0,65); không dự báo/câu hỏi/"sẽ"/%; ngày ghi không sau ngày đăng và không sớm hơn quá 30 ngày; câu "sáng nay" dài >= 60 ký tự lặp nguyên văn ở ngày khác chỉ tính lần đầu.
Khớp GAN vẫn "cần người xem" (chỗ đứng khác cao độ). Nguồn vẫn là BÓNG FB_DISCOVER: không đổi engine, điểm, đáng đi, sự thật của H/HM/N/H-ĐC, hay luật thăng hạng 30/11.
Thêm: nhãn chỉ từ bài bán hàng/tổng hợp mang `sellerOnly`; bài loại này thiên về "có mây", nên khi xét thăng hạng phải in riêng số khớp của chúng.
Nhãn từ 14/12 có thể do v2 sinh (kể cả bài cũ gắn lại): so tỉ lệ trước/sau mốc này thì nhớ cổng đã đổi.

## 24/12/2026 - ĐỢT FOG (phiếu g6fce), ĐĂNG KÝ TRƯỚC: viết trước khi tải dữ liệu chấm
Đợt đã hẹn trong `docs/tong-hop-ca-va-hoc-tu-du-lieu.md` (>= 15 ca hoặc 15/12/2026). Dù đạt hay không, đợt này KHÔNG đổi engine, chỉ báo số.

**1. Đếm (từ bản chụp, 0 gọi mạng, `scripts/fog-count.ts`, chốt mẫu tới 23/12/2026).** Người đi + Facebook có bản chụp trước rạng sáng: 173 điểm-ngày; CÓ biển mây 134, app bỏ sót 97: DISSIPATING 53, FOG 32, RAIN 7, CLEAR 4, ROLLING 1. (39 báo cáo không có bản chụp, không chấm.)
- FOG kiểu a, mặt mây dự báo cao hơn chỗ đứng: **17** ca / 13 ngày (người đi 14, FB 3).
- FOG kiểu b, mặt mây đã dưới chỗ đứng mà cổng `observerInCloud` vẫn chặn: **14** ca / 13 ngày (người đi 13, FB 1).
- FOG không rõ: 1 (Tà Xùa 25/8, bản chụp hồi đó chưa ghi mặt mây).
- Phân loại theo số TỔNG HỢP. Trong từng ca, các mô hình có thể mỗi cái một kiểu (vd Tà Xùa 23/11: GFS mặt mây 2.202 m là kiểu a, ICON 1.055 m là kiểu b).
- DISSIPATING bỏ sót 53: trong phạm vi H-ĐC (đứng >= 2.200 m và trên mặt mây) **32**; ngoài H-ĐC **21** = điểm thấp 17 + đỉnh cao mà mặt mây >= chỗ đứng hoặc không có 4. H-ĐC không đụng tới, vẫn chờ 15/02/2027.
- Ca âm: 39 điểm-ngày KHÔNG biển mây, 33 trong đó là Fansipan. Vậy người đi + FB gần như không đo được báo nhầm ở điểm thấp; phải đọc kèm vệ tinh.

**2. Giả thuyết (mỗi kiểu một, không dò số).**
- **Ha (kiểu a): mặt biển mây nằm ở CHÂN lớp nghịch nhiệt, không ở mực ấm nhất.** `computeInversion` trả độ cao của mực ấm nhất so với chuẩn, tức ĐỈNH lớp ổn định; mây tầng bị nhốt thì đỉnh mây nằm ở chân lớp đó. Luật: từ mực ấm nhất đi xuống khi từng đoạn còn suy giảm <= 3,5 °C/km (`CAP_LAPSE_RATE` có sẵn), lấy mực dưới cùng làm nắp; giữ hai luật cũ (nắp > đáy mây + 100 m, chỉ kẹp khi mặt mây vượt nắp > 300 m); chân sát đáy mây quá thì về luật cũ. Mặt mây chỉ có thể hạ, không tăng. Nguồn ý: quan sát (ii) ở mục VS 27/11. Khác VS (VS chỉ chạy khi KHÔNG có nắp). Cờ `cloudTop.capAtBase`.
- **Hb (kiểu b): độ ẩm/mây "ngay chỗ bạn đứng" phải nội suy đúng cao độ đứng khi có hai mực kẹp trên dưới (khe <= 1.300 m), không mượn nguyên mực gần nhất cách tới 250 m.** Ngưỡng giữ nguyên (RH >= 90 hoặc mây >= 45%). Không có mực kẹp thì đọc như cũ. Đổi được cả hai chiều. Khác trần ΔH, luật R và H2 (H2 VỨT mực dưới chân; Hb vẫn dùng nó theo tỉ lệ), nhưng cùng họ với H2 nên dự đoán trước là lợi ít. Cờ `observerInterp`.
- Ha + Hb cùng lúc: in để mô tả, không xét nhận.

**3. Ca dùng để nghĩ ra, không tính là lợi ích.** Ha: Tà Xùa 27/11, Fansipan 26/11, Ngũ Chỉ Sơn 26/11 (soi hồ sơ ở mục VS; Sa Pa 23/11 không có nhãn chấm được). Hb: Tà Xùa 19/11, 02/12, Ngải Thầu Thượng 16/12, 17/12. Nói thật thêm: em đã đọc bảng mặt mây của cả 32 ca trước khi viết mục này, nên phép chấm là TRONG MẪU, chỉ đủ để bác hoặc để đề xuất, chưa đủ để bật.

**4. Phép đo (một lần, `scripts/ab-fog.ts`).** Mẻ mới từ historical-forecast-api, GFS/ICON/UKMO, khối thung lũng và khối chỗ đứng riêng như app; luật cũ và mới tính trên cùng mẻ. Đây gần lead 0, KHÔNG phải số app thấy lúc chụp, nên chỉ so cũ với mới. Dòng chính 944: người đi 125, FB 48, vệ tinh ở điểm >= 2.400 m 771. Vệ tinh điểm thấp chỉ in chẩn đoán (luật thước đo 03/12). In mọi ca đổi, hai chiều.

**5. Tiêu chí, phải đủ cả năm cho từng giả thuyết:** T1 bỏ sót người đi + FB không tăng; T2 bắt thêm >= 3 ca người đi/FB trên >= 3 ngày, đã trừ ca nghĩ ra; T3 báo nhầm người đi + FB tăng tối đa 1; T4 báo nhầm vệ tinh >= 2.400 m tăng tối đa 10%; T5 trong các ca đổi sang "khuyên đi" (dòng chính, trừ ca nghĩ ra) đúng >= 50%.
Trượt một là BÁC, không chỉnh số rồi thử lại. Đủ cả năm thì gọi một chuyên gia khí tượng độc lập phản biện, rồi mới đề xuất chấm ngoài mẫu; vẫn không đổi engine trong đợt này.

### KẾT QUẢ đợt FOG (chấm một lần 24/12/2026, đăng ký trước ở commit a37008c)
**Tóm tắt cho anh:**
1. App đang bỏ sót nhiều buổi biển mây: 97 trong 134 buổi có người đi hoặc Facebook xác nhận, trong đó 32 buổi vì app tưởng chỗ đứng nằm trong mây.
2. Em thử hai cách sửa: hạ mặt mây xuống chân lớp không khí ấm, và đọc độ ẩm đúng độ cao chỗ đứng.
3. Cách thứ hai trượt; cách thứ nhất đạt vừa sát mức đặt ra, nhưng soi kỹ thì chỉ cứu được đúng 1 buổi app từng sót và làm mặt mây lệch xa vệ tinh hơn.
4. Vì vậy app giữ nguyên, không sửa gì.
5. Cái thiếu nhất là báo cáo những buổi lên mà KHÔNG có mây ở điểm thấp (mới có 6 buổi, đều ở Tà Xùa); thiếu chúng thì cách sửa nào khuyên đi nhiều hơn cũng trông như đúng.

**Mẻ dữ liệu.** 944/944 dòng chính có dữ liệu. Tính lại luật cũ trùng trạng thái bản chụp 124/173 (người đi + FB): mẻ gần lead 0, chỉ dùng để so cũ với mới.

| Nguồn (n) | Luật | Đúng-có | Bỏ sót | Báo nhầm | Đúng-không |
|---|---|---|---|---|---|
| Người đi (125) | cũ | 38 | 73 | 2 | 12 |
| | Ha | 41 | 70 | 2 | 12 |
| | Hb | 39 | 72 | 2 | 12 |
| Facebook (48) | cũ | 2 | 21 | 0 | 25 |
| | Ha | 2 | 21 | 1 | 24 |
| | Hb | 2 | 21 | 0 | 25 |
| **Người đi + FB (173)** | cũ | 40 | 94 | 2 | 37 |
| | Ha | 43 | 91 | 3 | 36 |
| | Hb | 41 | 93 | 2 | 37 |
| | Ha+Hb (mô tả) | 42 | 92 | 2 | 37 |
| Vệ tinh >= 2.400 m (771) | cũ | 53 | 152 | 207 | 359 |
| | Ha | 53 | 152 | 207 | 359 |
| | Hb | 54 | 151 | 208 | 358 |
| | Ha+Hb (mô tả) | 54 | 151 | 208 | 358 |
| Vệ tinh thấp, chẩn đoán (185) | cũ | 2 | 5 | 38 | 140 |
| | Ha | 2 | 5 | 41 | 137 |
| | Hb | 2 | 5 | 40 | 138 |
| | Ha+Hb (mô tả) | 2 | 5 | 42 | 136 |

| Tiêu chí | Ha | Hb |
|---|---|---|
| T1 bỏ sót không tăng | đạt, 94 -> 91 | đạt, 94 -> 93 |
| T2 thêm >= 3 ca / 3 ngày | đạt vừa khít, 3 ca / 3 ngày | **trượt**, 1 ca |
| T3 báo nhầm người + FB tăng <= 1 | đạt vừa khít, 2 -> 3 | đạt, 2 -> 2 |
| T4 báo nhầm vệ tinh cao tăng <= 10% | đạt, 207 -> 207 | đạt, 207 -> 208 |
| T5 ca đổi đúng >= 50% | đạt, 3/4 | **trượt**, 2/5 |

Ca nghĩ ra: cả hai luật cứu được 0. Luật có chạy: Ha đổi mặt mây 103/1.129 dòng, trạng thái 12; Hb 28 và 18.

**Mọi ca đổi "đáng đi", Ha** (tốt 3, xấu 4):
- Tốt: Tà Xùa 11/11 (người đi, FOG -> ROLLING), Pa Phách 23/11 (người đi, DISSIPATING -> STATIC), Tả Lèng 28/11 (người đi, FOG -> ROLLING).
- Xấu: Tà Xùa 10/11 (FB, FOG -> ROLLING); vệ tinh thấp: Ba Vì 01/11, Đồi Bò Sa Pa 11/12, Tà Xùa 11/12.

**Mọi ca đổi "đáng đi", Hb** (tốt 5, xấu 6):
- Tốt: Kỳ Quan San 20/10 (người đi, FOG -> FLOWING); vệ tinh: Kỳ Quan San 26/10, và ba ca thôi khuyên đúng: Hang Kia 04/10, Nhìu Cồ San 18/10, Tả Liên 18/10.
- Xấu (vệ tinh): Kỳ Quan San 02/10, 15/10, Tả Liên 02/10, Pa Phách 16/11, Ba Vì 27/11, Sìn Hồ 02/12.

**Hb: BÁC** (trượt T2, T5).

**Ha: đạt hình thức, KHÔNG nhận.** Một agent đóng vai chuyên gia khí tượng phản biện (được đưa giả thuyết, số đo, ca đổi; không được cho biết hướng mong muốn). Từng ý và cách xử lý:
- **P1, lợi thật chỉ 1 ca.** Đã kiểm lại bằng bản chụp: Tà Xùa 11/11 (FLOWING, mặt mây 1.125 m) và Pa Phách 23/11 (STATIC, 820 m) app hôm đó đã khuyên đi; chỉ Tả Lèng 28/11 là sót thật. NHẬN. Đây là ý quyết định.
- **P2, tiêu chí quá dễ.** Đã đo lại: người đi + FB ở điểm < 2.400 m có 92 CÓ, 6 KHÔNG (đều Tà Xùa); trong nhóm luật cũ chưa khuyên (59 CÓ, 5 KHÔNG), bốc ngẫu nhiên 4 ca thì 97% được >= 3 CÓ. NHẬN: lỗi ở cách em đặt tiêu chí.
- **P3, T4 không thử được Ha.** Đã đo lại: ở vệ tinh >= 2.400 m Ha đổi mặt mây 62 dòng, đổi đáng đi 0. NHẬN: "207 -> 207" không phải bằng chứng an toàn.
- **P4, mặt mây xa vệ tinh hơn.** Đã đo lại trên 27 dòng / 13 ngày vệ tinh thấy biển mây mà Ha đổi: lệch trung vị -505 m -> -1.039 m, gần hơn 0/27; trừ độ lệch chung (-565 m ở 213 dòng không đổi) thì gần hơn 5/27. NHẬN, kèm giới hạn: phân tích hậu nghiệm, đa số điểm cao, dồn vào 11-12/12.
- **P5, vật lý.** 3,5 °C/km là lớp ổn định, chưa phải nghịch nhiệt, mây vẫn ở trong đó được. Agent đo 103/196 lượt mô hình bị hạ vẫn còn mực ẩm/có mây phía trên nắp mới (em chưa đo lại). NHẬN là điểm yếu của Ha; không chỉnh 3,5 để thử lại.
- **P6, mã.** Agent không thấy lỗi làm sai bảng; chỉ ra "mặt mây chỉ có thể hạ" đúng ở từng mô hình, không đúng sau khi gộp (Ba Vì 01/11: 719 -> 918 m). ĐÍNH CHÍNH câu đó ở phần đăng ký.
- **P7, đổi vì một phiếu mô hình.** Agent nói cả ba ca tốt đều do đúng một mô hình lật phiếu (em chưa đo lại). GHI NHẬN.
- **P8, mẫu.** Nhãn xấu 10/11 yếu (tin 0,7) nhưng không bỏ sau khi đã xem kết quả; người ta hay đăng khi có mây nên tỉ lệ CÓ bị thổi lên. NHẬN.
- **P9, Hb.** Đồng ý bác.

**Quyết định.** Engine giữ `engine-2.8.3`; cờ `cloudTop.capAtBase` và `observerInterp` mặc định tắt, chỉ để đo. KHÔNG đề xuất chấm ngoài mẫu Ha lúc này; đừng thử lại Ha, Hb hay chỉnh 3,5 °C/km / 300 m trên mẻ này.
**Cho đợt sau** (muốn sửa kiểu a hoặc b thì đăng ký mới):
- Gom ca KHÔNG ở điểm < 2.400 m trước: agent đề nghị >= 15 ca, không chỉ Tà Xùa.
- Chỉ tính lợi khi BẢN CHỤP thật sự sót; tỉ lệ đúng phải thắng tỉ lệ nền của nhóm chưa khuyên; in kèm đối chứng bốc ngẫu nhiên.
- Hướng agent gợi ý, chưa đo: nhánh coi một mực là có mây khi RH >= 80% dù mô hình báo mây 0%.

## 24/12/2026 - Đếm thẻ diện rộng với các buổi app bỏ sót (phiếu g0f3a), engine KHÔNG đổi
Ngưỡng chốt trước (0ecfa6c), chi tiết `docs/the-dien-rong-va-buoi-bo-sot.md`. Sau 20/10 thẻ bật ở 26/86 buổi bỏ sót (30%) và 11/40 ngày (28%), cần >= 50%: KHÔNG ĐÁNG TIN để đổi lời báo từng điểm. Bật nhầm 0/10 ngày chỉ có báo KHÔNG, nhưng 8/10 ngày đó chỉ dựa vào Fansipan nên chiều này thiếu mẫu. Thẻ dựng lại bằng lần chạy ECMWF 00Z hôm trước, khớp bản chụp thật 17/17 ngày. Đã nhìn trước một phần dữ liệu của lần chấm H đăng ký 05/12; luật H không đổi.

## 24/12/2026 (gd68a): sửa chỗ đứng Đèo Khau Phạ và Làng Nhì (nhập dữ liệu, engine không đổi)

- **Đèo Khau Phạ:** (21.758, 104.275, 940 m) -> (21.75493, 104.26532, 1282 m). Nguồn: OSM viewpoint node 5589720638 (node 5722606180 cạnh đó ghi ele=1305); DEM cop90 1282 / SRTM 1279 / ASTER 1282; toạ độ cũ 937 / 945 / 960.
- **Làng Nhì:** (21.4952, 104.5394, 950 m) -> (21.46507, 104.51662, 1593 m). Nguồn: Google Maps "Đỉnh Săn Mây Làng Nhì", ghim "Săn mây vườn đào Làng Nhì" cách ~300 m; DEM 1593 / 1623 / 1642. Đáy thung lũng đo lại 945 -> 801 m nên điểm vào lại xếp hạng. Chưa biết chỗ quay video 13/12.
- Preset trùng tên đặt thấp hơn chỗ đứng 2-3 m để form lấy đúng độ cao thư viện (trước đó app gợi ý 1.400 m cho Khau Phạ).

| Chạy lại (hindcast, dữ liệu kéo tối 24/12) | Trước | Sau |
|---|---|---|
| Khau Phạ 24/12 | 71 FOG, ΔH -431 m, không khuyên đi | 71 FOG, ΔH -323 m, không khuyên đi |
| Làng Nhì 13/12 | 69 FOG, ΔH -705 m, không khuyên đi | 72 FLUCTUATING, ΔH +183 m, khuyên đi |

Khau Phạ **vẫn sót** sáng 24/12: mặt mây mô hình (~1.600 m) còn cao hơn điểm ngắm. Làng Nhì là ca dùng để nghĩ ra bản sửa nên không tính là lợi ích. Không vá bản chụp cũ, không sửa nhãn.

**Rà thư viện (|khai báo - DEM| > 150 m, `scripts/audit-coords.ts`, 82 điểm): 5 điểm, không sửa điểm nào.**

| Điểm | Khai báo | DEM | Lệch | Ghi chú |
|---|---|---|---|---|
| Pusilung | 3083 | 2817 | +266 | chóp; OSM ele 3076 |
| Pù Luông | 1700 | 1468 | +232 | chưa chắc: không thấy node đỉnh OSM, 1700 m chỉ là số công bố |
| Ngũ Chỉ Sơn | 2858 | 2639 | +219 | chóp; OSM ele 2858 |
| Ky Quan San | 3046 | 2865 | +181 | chóp; OSM ele 3046 |
| Bạch Mã (Vọng Hải Đài) | 1448 | 1278 | +170 | chưa chắc: OSM ele 1408 |

Phép rà này KHÔNG bắt được kiểu của hai điểm vừa sửa: chúng khai đúng DEM nhưng đặt sai chỗ (Khau Phạ lệch 3 m so DEM cũ). Loại đó chỉ lộ ra khi có ca thực địa hoặc so toạ độ với điểm ngắm OSM/Google.

## 25/12/2026 - ĐỢT "MẶT ĐẤT MÔ HÌNH" (phiếu g8962, đèo Khau Phạ 24/12), ĐĂNG KÝ TRƯỚC: viết trước khi chấm luật mới
**Vì sao.** Khau Phạ sáng 24/12 có biển mây dày dưới chân, app báo FOG. Với toạ độ mới (1.282 m), mặt đất ô lưới là GFS 1.430, ICON 1.503, UKMO 1.298 m,
trong khi đáy thung lũng thật 600 m: mực 850 hPa (~1.535 m) ẩm 94-99% nằm sát đất mô hình, app lại đọc thành mây trên đầu người.
Đã xem trước khi viết mục này: `--soi` (cơ chế của luật CŨ trên toàn kho). Chưa tính luật mới lần nào.

**Giả thuyết.** N0: mực áp suất nằm dưới mặt đất mô hình là số ngoại suy, bỏ đi. N1: N0, và lớp mây liền từ mực đầu tiên trên đất mô hình là lớp sát đất:
giữ bề dày tính từ đất mô hình, đặt lại lên đáy thung lũng thật (chỉ khi đất mô hình cao hơn đáy thật). Không có hằng số nào để dò.
Code: `scripts/model-terrain.ts`, độ cao ô lưới `data/engine-study/model-terrain.json`. Engine không sửa.

**Phép đo.** `scripts/ab-nen.ts --cham`, một lần, toàn kho có nhãn tới 24/12, cùng một mẻ (đệm g6fce + tải bù 24/12). Phải ĐẠT HẾT mới gọi phản biện:
T1 sót người đi + FB không tăng. T2 bắt thêm >= 3 ca mà BẢN CHỤP thật sự sót, >= 3 ngày, trừ cả ngày 24/12. T3 báo nhầm người đi + FB tăng <= 1.
T4 báo nhầm vệ tinh >= 2.400 m tăng <= 10%. T5 các ca đổi sang khuyên đi đúng nhiều hơn tỉ lệ nền của nhóm luật cũ không khuyên, p < 0,05 (bốc ngẫu nhiên).
Giới hạn biết trước: ở điểm < 2.400 m chỉ có vài ca KHÔNG biển mây, nên dù đạt cũng chưa đủ căn cứ bật cho điểm thấp. Không thêm biến thể sau khi xem kết quả.

### Kết quả (25/12/2026, chấm một lần, `scripts/ab-nen.ts`): N0 và N1 đều BÁC, engine giữ `engine-2.8.3`
**Nguyên nhân gốc của ca Khau Phạ 24/12: lớp ẩm của mô hình nằm cao hơn mặt mây thật.** Người đứng 1.282 m thấy mây dưới chân. Số lấy theo toạ độ mới:

| Đầu vào | GFS | ICON | UKMO | Nhận xét |
|---|---|---|---|---|
| Độ cao đất ô lưới (m) | 1.430 | 1.503 | 1.298 | cao hơn cả chỗ đứng 1.282, đáy thật 600 |
| RH ở 850 hPa (~1.535 m), run 23/12 06Z | 95% | 94% | 99% | ẩm ngay trên đầu người: đầu vào làm ra FOG |
| Mặt mây engine tính, run 06Z (3 mực) | 1.678 | 1.685 | 1.685 | = mực 850 hPa + 150 m, ΔH khoảng -400 nên FOG |
| Mặt mây, bản lưu 7 mực | 1.526 | 827 | 1.058 | mặt mây tụt, nhưng cổng chỗ đứng đọc mực ~1.057 m RH 100% nên vẫn FOG |

- Bản chụp thật tối 23/12 (toạ độ cũ, đứng 940 m): mặt mây 827 m, đã dưới chân 113 m; FOG do cổng `observerInCloud` đọc mực thấp hơn chân 111-113 m, RH 100%, mây 100%.
- Không phải do: điểm số (72, trên ngưỡng 60), đồng thuận (100%), mưa (~0), gió 850 (4,6-10 km/h).
- Sửa độ cao 940 -> 1.282 m không cứu được vì đổi từ lý do "cổng chỗ đứng" sang lý do "mặt mây trên đầu", cùng một lớp ẩm.

**Có cùng kiểu với các ca sót khác không** (`--soi`, 36 buổi CÓ biển mây mà bản chụp báo FOG và sót; 108 lượt mô hình, 67 lượt ra FOG trên mẻ này):
- Cùng kiểu ở phần chung: 39/67 vì mặt mây tính ra cao hơn chỗ đứng, 16/67 vì cổng đọc mực dưới chân, 11/67 vì mực ngang/trên chỗ đứng, 1/67 khác.
  Mực ngay trên chỗ đứng có mây ở 55/108 lượt, so với 11/111 ở các buổi app khuyên đúng.
- KHÔNG cùng kiểu ở phần đất ô lưới: mực quyết định nằm dưới hoặc sát (300 m) đất mô hình chỉ 6/67 lượt, 3 trong đó là chính Khau Phạ
  (còn lại Suối Thầu 27/11, Sì Thâu Chải 28/11, Hàm Rồng 14/12). Đất ô lưới cao là nét riêng của Khau Phạ, không giải thích được các ca sót khác.
  Nó làm lớp ẩm bị đặt cao là GIẢ THUYẾT hợp lý, chưa chứng minh.

**Trước/sau trên toàn bộ ca có nhãn tới 24/12 (1.135 điểm-ngày; tính lại trên cùng mẻ, không phải số bản chụp):**

| Nguồn (n) | Luật | Trúng | Sót | Báo nhầm | Đúng-không |
|---|---|---|---|---|---|
| Người đi (130) | hiện tại / N0 / N1 | 38 / 33 / 42 | 78 / 83 / 74 | 2 / 1 / 3 | 12 / 13 / 11 |
| Facebook (48) | hiện tại / N0 / N1 | 2 / 1 / 3 | 21 / 22 / 20 | 0 / 0 / 0 | 25 / 25 / 25 |
| Vệ tinh >= 2.400 m (772) | hiện tại / N0 / N1 | 53 / 51 / 52 | 152 / 154 / 153 | 207 / 182 / 194 | 360 / 385 / 373 |
| Vệ tinh thấp, chẩn đoán (185) | hiện tại / N0 / N1 | 2 / 2 / 2 | 5 / 5 / 5 | 38 / 30 / 50 | 140 / 148 / 128 |

- **N0 BÁC:** trượt T1 (sót 99 -> 105, mất 8 ca đang trúng), T2 (2 ca), T5 (2/5). Khau Phạ vẫn FOG.
- **N1 BÁC:** đạt T1 (99 -> 94, nhưng mất 6 ca đang trúng), T2 (7 ca, 7 ngày), T3 (2 -> 3), T4 (207 -> 194); trượt T5: 26 ca đổi sang khuyên đi chỉ đúng 11 (42%),
  nền 38%, p 0,395, tức chưa hơn chọn bừa. Vệ tinh thấp báo nhầm 38 -> 50 (chỉ chẩn đoán). Khau Phạ thành FLUCTUATING, mặt mây 1.289 m, VẪN không khuyên đi.
- Trượt tiêu chí nên không gọi agent phản biện, không đổi `ENGINE_VERSION`. N1 là luật duy nhất giảm được sót người đi + FB trong đợt này; muốn xét lại thì chỉ
  trên nhãn từ 25/12/2026 trở đi, nguyên luật nguyên tiêu chí, khi có >= 15 buổi KHÔNG biển mây ở điểm < 2.400 m. Đừng chấm lại trên mẫu này.
- Hạn chế: đệm là historical-forecast (gần giờ hiệu lực), không phải đúng bản dự báo tối hôm trước; độ cao ô lưới lấy ngày 25/12, coi như không đổi từ tháng 8;
  trước/sau tính tại độ cao chỗ đứng trong đệm (đệm g6fce tải 24/12).

## Đợt "đếm mặt mây" luật U (26/12/2026, phiếu gc154) - VIẾT TRƯỚC KHI CHẤM THÁNG 12

**Chia dữ liệu.** Học: ngày 01/10 - 30/11/2026. Để riêng: 01/12 - 26/12/2026. Mọi phép dò luật, ngưỡng, biến đều chỉ làm trên phần học.
Khai thật những gì đã biết về tháng 12 trước khi viết mục này: số nhãn (93 CÓ, 10 KHÔNG ở người đi + FB) và các tổng gộp cả kho của luật CŨ
(calibrate in ra, có lẫn tháng 12). Chưa xem luật U, ΔH hay mặt mây từng mô hình khớp nhãn tháng 12 ra sao. Luật cũ cũng từng được chỉnh trên một số ca tháng 8-10,
các phiên trước đã đọc từng ca bỏ sót tháng 12 của luật cũ (đợt FOG 24/12), nên phần để riêng sạch với U chứ không sạch tuyệt đối với dự án.

**Giả thuyết U** (`services/worthRule.ts`): đáng đi khi đủ số mô hình trong GFS/ICON/UKMO đặt mặt mây thấp hơn chỗ đứng hơn 100 m
(chỗ đứng >= 2.200 m: cả 3; thấp hơn: ít nhất 2) và trạng thái không phải RAIN, CLEAR, UNKNOWN. Bỏ cổng FOG, cổng gió (DISSIPATING) và cổng đồng thuận 50%.
Lý do: trên phần học, FOG và gió là hai cổng gây sót nhiều nhất mà không tách được ngày có với ngày thường.

**Phép đo.** Bản chụp chụp trước 04:00 VN, nhãn theo luật `calibrate.ts` (người đi đè FB; không dùng nhãn yếu).
Vì người đi hầu như chỉ báo ngày CÓ, đo thêm "hơn nền": với mỗi ca CÓ, lấy (luật khuyên đi hay không) trừ (tỉ lệ luật khuyên đi ở CÙNG điểm
vào những ngày khác trong kỳ, không có nhãn CÓ). Luật lúc nào cũng khuyên đi được 0. Khoảng 90% bằng bootstrap theo NGÀY, 2.000 lượt, hạt cố định.

**Tiêu chí nhận (phải đạt HẾT, trên phần để riêng):**
- T1: tỉ lệ bắt được của U hơn luật cũ, cận dưới khoảng 90% của hiệu > 0.
- T2: "hơn nền" của U hơn luật cũ, cận dưới khoảng 90% của hiệu > 0.
- T3: số báo nhầm trên nhãn KHÔNG (người đi + FB) không nhiều hơn luật cũ.
- T4: riêng Fansipan (điểm có đủ hai loại nhãn): bắt được không ít hơn, báo nhầm không nhiều hơn.
- T5: hai nửa 01-13/12 và 14-26/12, hiệu "hơn nền" đều >= 0.
Vệ tinh (điểm >= 2.400 m) chỉ in để tham khảo: so với người đi nó chỉ khớp 34/58 nên không quyết định.

**Quy tắc:** chấm MỘT lần, không thêm biến thể sau khi thấy số. Trượt một tiêu chí là giữ luật cũ và ghi lý do. Đạt hết thì đưa danh sách ca đổi
cho một agent khí tượng độc lập phản biện rồi mới đưa vào app.

### Kết quả đợt gc154 (26/12/2026) - GIỮ LUẬT CŨ

Chạy lại: `npx vite-node scripts/holdout-compare.ts` (nhãn đóng băng `data/holdout/gc154-labels.json`, 0 gọi mạng; chạy ba lượt ra cùng một tệp).

| | Học 01/10-30/11 (103 nhãn: 74 CÓ, 29 KHÔNG) | Để riêng 01-26/12 (79 nhãn: 69 CÓ, 10 KHÔNG) |
|---|---|---|
| Bắt được, cũ -> U | 28 -> 40 | 9 -> 37 |
| Báo nhầm | 2 -> 0 | 0 -> 1 |
| Hơn nền | 0,25 -> 0,34 | 0,06 -> 0,24 |
| Khuyên đi trên mọi điểm-ngày | 15,9% -> 26,4% | 7,5% -> 29,9% |

- T1 ĐẠT (khoảng 90% của hiệu 0,28 đến 0,53). T2 ĐẠT (0,05 đến 0,31). T3 TRƯỢT (0 -> 1). T4 TRƯỢT (Fansipan bắt 0 -> 6 trên 13, nhầm 0 -> 1 trên 10). T5 ĐẠT (0,14 và 0,16).
- 31 ca đổi: 29 ca CÓ được cứu, 1 ca CÓ bị mất (Đồi Bò 03/12), 1 báo nhầm mới (Fansipan 13/12, nhãn Facebook, DISSIPATING, ΔH +975).
- Ba Vì bắt 2 -> 7 trên 7 nhưng nền 0,05 -> 0,63: ở đó U gần như khuyên đi quá nửa số ngày, không phải đoán giỏi hơn.
- Vệ tinh >= 2.400 m (tham khảo): 84 CÓ, 63 KHÔNG; cũ bắt 3, nhầm 0; U bắt 64, nhầm 27.
- Trượt hai tiêu chí nên giữ luật cũ, không đổi `ENGINE_VERSION`. Không gọi agent phản biện vì luật không vào app. `services/worthRule.ts` chỉ để đo, có test chặn app dùng nó.

### Các phép chấm đã đủ dữ liệu, làm luôn trong đợt gc154

`scripts/score-due-gc154.py`, `scripts/score-due-regional-gc154.py`. Mỗi phép chấm một lần, đừng chấm lại trên mẫu này.

| Phép chấm | Hẹn cũ | Kết quả 26/12 | Quyết định |
|---|---|---|---|
| Bóng 6 mô hình bản tuần | từ 22/12 | Người đi + FB lead 1-5: ✓ đúng 46/46 (3 mô hình), 84/84 (6 mô hình), đã chạm trần nên không hơn được: TRƯỢT (a). Vệ tinh 0,065 -> 0,131: ĐẠT (b) | Giữ 3 mô hình |
| Hướng A (lead xa đổi lời) | khi đủ mẫu | Người + FB theo nhóm 0/1/>=2: 42/52, 8/8, 19/19; vệ tinh 147/508, 3/29, 7/68: không tăng đều | Không làm giao diện |
| N (tầng thấp bão hoà, tầng giữa quang) | 15/01/2027 | 14 ngày bật. Diện rộng 9/14 so với 6/9 khi tắt; điểm-ngày 55/60 so với 28/33 | BÁC |
| H (thẻ diện rộng) | 15/02/2027 hoặc >= 8 ngày bật | 9 ngày bật có nhãn. Diện rộng 6/10 so với 8/11 khi tắt; điểm-ngày 34/37 so với 42/49 | BÁC |
| HM (`rhMorn` < 75) | khi đủ mẫu | 23 dòng có nhãn, 0 dòng dưới 75 | Chưa chấm được, hạ ưu tiên |
| Cổng agy | theo vòng tự đo | K1-K5 trượt, cờ đã khoá | Bỏ |
| `learner-v1` | theo vòng tự đo | 52 dòng, 15 ngày; Brier 0,112 so nền 0,156; báo nhầm 0,800; K5, K6 trượt | Chạy bóng tiếp |

- Khai lỗi: lượt chấm H đầu tiên dùng nhầm số lúc 05h, trong khi đăng ký ghi trung bình 02-06h. Đã tải đúng số (`data/holdout/gc154-h-0206.json`) và chấm lại; cả hai lượt đều trượt.
- N bị chấm sớm hơn ngày hẹn 15/01/2027. Đây là lệch so với đăng ký, nên ghi rõ: số ngày bật đã đủ và chiều kết quả không ủng hộ N.

### ĐĂNG KÝ TRƯỚC vòng 2 của luật U (viết 26/12/2026, chỉ dùng nhãn từ 27/12/2026)

- Luật U giữ nguyên từng chữ, không chỉnh số nào. Cột `perModel` đã có sẵn trong bản chụp.
- Chấm MỘT lần khi có >= 10 nhãn KHÔNG và >= 30 nhãn CÓ mới (người đi + FB, luật nhãn như trên), sớm nhất 15/01/2027.
- V1 = T1. V2 = T2. V3: U báo nhầm <= 20% số nhãn KHÔNG. V4: Fansipan, (tỉ lệ bắt - tỉ lệ nhầm) của U không kém luật cũ.
- V3, V4 nới hơn T3, T4 và được viết SAU khi thấy tháng 12: luật cũ khuyên đi rất ít nên "không thêm một báo nhầm nào" gần như không luật nào đạt nổi.
  Vì vậy chúng chỉ có giá trị trên nhãn mới, không được áp ngược cho tháng 12.
- Đạt hết thì mới gọi agent khí tượng phản biện, rồi đổi `ENGINE_VERSION`. Trượt thì bỏ U.

## 26/12/2026 - Bắt đầu hiện dòng "Thử nghiệm" theo luật U (phiếu g5f6b, anh Phong duyệt 26/12, ghi ở `QUYET-DINH.md` của Tổng quản)

- **Buổi sáng đầu tiên có dòng này: 27/12/2026.** Lên bản thật tối 26/12. Chỉ là chữ hiển thị: kết luận chính, điểm, trạng thái, xếp hạng, lời AI,
  `engine-2.8.3`, ngưỡng của luật U và đăng ký vòng 2 ở trên đều giữ nguyên.
- Hiện ở đâu: trang kết quả của `FANSIPAN` và `TA_XUA_SON_LA`, chỉ cho sáng mai, chỉ khi luật U báo nên đi. U không báo, thiếu một mô hình, thiếu gió,
  lỗi mạng hoặc chọn chỗ đứng lệch quá 50 m so với độ cao đã chấm thì không hiện gì.
- Đầu vào giống lúc chấm: GFS, ICON, UKMO ở đáy thung lũng (1.900 m và 700 m), chỗ đứng = độ cao thư viện. Trang kết quả dùng 6 mô hình nên không lấy số
  của trang đó; dòng này tự tải thêm 1 lượt. Có test so đầu vào này với `rankSpotsForDawn`.
- Nhắc gió: khi gió dự báo 04-09h ở độ cao đứng trên 35 km/h (mô hình mạnh nhất). Lý do: 6 trong 16 ngày U báo đi mà luật cũ không báo có gió trên mức này.
  Mức 35 chỉ để nhắc, không nằm trong luật U.
- **Rủi ro cho vòng 2: người ghi nhãn đã thấy luật U.** Người đọc dòng này có thể đi nhiều hơn vào ngày U báo đi, hoặc nhìn cảnh theo hướng đó. Vòng 2 lấy nhãn
  từ đúng 27/12, nên MỌI nhãn vòng 2 ở hai điểm này đều thuộc diện "đã có dòng thử nghiệm"; ở hai điểm này không có nhóm sạch để so.
  - Đánh dấu bằng `underTrial(mã điểm, ngày)` trong `services/trialVote.ts`, tính từ `tuBuoiSang`/`denBuoiSang` của tệp cờ. Không sửa tệp nhãn.
  - Khi chấm vòng 2: chấm đúng như đã đăng ký, rồi in thêm số nhãn bị đánh dấu và tách theo U báo đi / không báo đi, theo nguồn người đi / FB.
    Phần in thêm chỉ để đọc kết quả thận trọng hơn, không được dùng để đổi đạt thành trượt hay ngược lại.
- **Gỡ:** một công tắc, `enabled: false` trong `data/trial-vote-flag.json`, ghi buổi sáng cuối còn hiện vào `denBuoiSang`, rồi push. Vòng 2 trượt thì gỡ.
  Đã thử công tắc trên bản dựng thử: tắt thì dòng mất ở cả hai điểm.
- Kiểm trước khi lên: cùng đầu vào giả lập, trước và sau giống hệt ở 82/82 điểm (xếp hạng, và trang kết quả 82 điểm x 3 ngày). 21/21 đột biến làm test đỏ.

## 27/12/2026 - Đăng ký nguồn bóng WEB_DISCOVER (phiếu g521f), viết khi kho mới có 1 nhãn và 0 cặp trùng

- Nguồn: YouTube, báo điện tử, Threads, TikTok, Instagram. Nhãn đi qua đúng cổng `cong()` của FB_DISCOVER, không nới cho nguồn mới.
- Luật thăng hạng dùng nguyên `DISCOVER_PROMOTE`: >= 15 cặp trùng với người đi/FB_AUTO, khớp >= 85%, >= 5 ngày. Chấm riêng, không gộp cặp của FB_DISCOVER cho đủ số.
- Trước khi đạt và anh Phong duyệt: calibrate chỉ in riêng, không vào số chính, không vào điểm/trạng thái/đáng đi, không dùng cho vòng 2 của luật U.
- Tin chỉ rõ ngày đăng, không có bằng chứng ngày chụp, không phải nhãn: chỉ hiện trong bảng nguồn.
- Biết trước: người đăng nghiêng về ngày đẹp nên nhãn nghiêng về phía CÓ; không thấy tin không có nghĩa là không có biển mây.
- Engine không đổi, `ENGINE_VERSION` giữ nguyên.

## 30/12/2026 - ĐĂNG KÝ TRƯỚC đợt "nắp ấm đậy lên khối lạnh" (phiếu g0896) - VIẾT TRƯỚC KHI TẢI SỐ VÀ CHẤM

**Đã biết gì trước khi viết.** Số thời tiết của 27-30/12 và 05/12 (ca sinh ra ý này), kết quả cũ của H, N, M, VS, Ha, U, KĐ. Nghiên cứu 26/12 đã thấy
nghịch nhiệt, gió, mưa hôm trước "thêm rất ít" khi đoán thung lũng có mây. CHƯA ai ghép dấu hiệu nắp cấp ngày với cổng gió/FOG của từng điểm.
Mọi nhãn tới 30/12 đều đã được phiên này hoặc phiên trước đọc, nên đây là chấm TRONG KHO ĐÃ NHÌN, chỉ các luật dưới đây là mới.

**Số vào.** Open-Meteo Single Runs, lượt 06Z hôm trước (13h VN, có trước giờ chụp 19:30), GFS, ICON, UKMO, ba ô Hà Nội, Lạng Sơn, Hà Giang. Không dùng số gần phân tích để chấm.
- NẮP (mỗi mô hình, trung bình ba ô, 02-07h VN): T850 - T925 >= 0 VÀ ẩm 925 >= 80% VÀ ẩm 700 < 50%. Ngày bật khi >= 2/3 mô hình bật.
- LẠNH (đúng ý anh Phong): nhiệt 2 m lúc 13h hôm trước thấp hơn 13h hôm kia >= 2 độ (trung bình ba ô, trung bình mô hình; giờ đầu của hai lượt chạy).

**Ba luật được chấm, không thêm luật nào sau khi thấy số.** Luật mới = luật cũ HOẶC (điều kiện), trạng thái không phải RAIN, CLEAR, UNKNOWN:
- L1: ngày NẮP và >= 2/3 mô hình đặt mặt mây thấp hơn chỗ đứng hơn 100 m.
- L2: ngày NẮP và chỗ đứng >= độ cao mực 850 hPa (trung bình ba ô, mô hình): đứng trên nắp thì ở trên mây.
- L3: ngày LẠNH và >= 2/3 mô hình đặt mặt mây thấp hơn chỗ đứng hơn 100 m.

**Tập chấm.** Mọi điểm-ngày 01/10-30/12 có nhãn người đi/FB (luật nhãn calibrate) và bản chụp trước 04:00. Cặp chấm lợi ích bỏ hai ngày sinh luật (05/12, 30/12), in riêng.
Nền: mọi điểm-ngày trong bản chụp. Báo nhầm phụ: ngày ảnh Himawari ban ngày QUANG (có tới 26/12).

**Ngưỡng đạt, một luật phải đạt HẾT** (ba luật nên dùng cận dưới một phía 1,67%, bootstrap theo ngày 2.000 lượt, hạt 896):
- K1: tỉ lệ bắt được trừ luật cũ, cận dưới > 0. K2: hiệu "hơn nền" so với luật cũ, cận dưới > 0.
- K3: báo nhầm trên nhãn KHÔNG tăng tối đa 1 ca so với luật cũ, và tổng <= 10%.
- K4: Fansipan, (tỉ lệ bắt - tỉ lệ nhầm) không kém luật cũ. K5: tới 30/11 và từ 01/12, hiệu "hơn nền" đều >= 0.
- K6: các ca cứu thêm nằm ở >= 5 ngày khác nhau. K7: khuyên đi vào ngày ảnh QUANG tăng <= 3 điểm phần trăm.

**Sau đó.** Đạt thì một agent khí tượng độc lập phản biện, qua mới vào app có công tắc. Trượt thì app giữ nguyên, ghi luật gần đạt nhất vào đợt chấm nhãn mới.
Không in số luật U trên nhãn từ 27/12 (vòng 2 của U phải còn nguyên).

### Kết quả g0896 đợt 1 (30/12/2026): L1, L2, L3 đều TRƯỢT, app và `ENGINE_VERSION` không đổi
194 điểm-ngày chấm được (154 CÓ, 40 KHÔNG, 76 ngày), 279/279 lượt dự báo tải đủ. Chi tiết `docs/nhiet-giam-va-bien-may-2026-12-30.md`, từng ca `data/g0896/dot1-ket-qua.txt`.
- Cũ: bắt 40/154, nhầm 2/40, khuyên đi 12,8%, hơn nền +0,146.
- L1, L2: NẮP chỉ bật 30/12; bắt 40/154, nhầm 2/40. Trượt K1, K2, K6. Bác; không thử lại khi chưa có >= 5 ngày NẮP khác.
- L3: bắt 46/154, nhầm 2/40, khuyên đi 16,4%, hơn nền +0,150. K1 đạt (cận dưới 0,007), K2 trượt (-0,024), K5 trượt (từ 01/12: 0,046 so với 0,074), còn lại đạt.
- Sai khác so với chữ đăng ký: "nền" tính như `holdout-core.ts` (bỏ ngày đã có nhãn CÓ của điểm đó). Tính cả mọi ngày thì đỗ/trượt y hệt.
- Không gọi agent phản biện vì không luật nào đạt.

### ĐĂNG KÝ TRƯỚC đợt 2 của L3 (viết 30/12/2026, trước khi có nhãn nào)
- Luật L3 giữ nguyên từng chữ và từng ngưỡng. Chỉ nhãn 31/12/2026-28/02/2027, chấm MỘT lần ngày 01/03/2027; so với luật cũ trong bản chụp.
- Đủ mẫu: >= 5 ngày LẠNH có nhãn CÓ, >= 10 nhãn KHÔNG, không thiếu ngày dự báo. Không đủ thì ghi "không kết luận được" và đóng L3, không gia hạn.
- Ngưỡng: K1-K6 như đợt 1 nhưng cận dưới một phía 5% (chỉ còn một luật), hai nửa chia ở 31/01/2027, không bỏ ngày nào. K7 thay bằng: tần suất khuyên đi tăng <= 5 điểm phần trăm
  (ảnh ban ngày chưa có luồng tự động).
- Đạt hết thì mới gọi phản biện và đề xuất. Trượt bất kỳ mục nào thì đóng hẳn.
