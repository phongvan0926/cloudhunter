# Sáng 05/12/2026: biển mây Fansipan + Tà Xùa, và những ngày tương tự (phiếu g737d)

Làm ngày 05/12/2026. Số thời tiết: ECMWF IFS 0,25° (Open-Meteo historical-forecast, gần phân tích, không phải
dự báo tối hôm trước), 6 điểm: Sa Pa, Mù Cang Chải, Mộc Châu, Hà Giang, Hà Nội, Lạng Sơn, 15/08 - 05/12/2026
(`data/analog-hourly-g737d.json`). Sự thật theo ngày: người đi + Facebook tin >= 0,6 + vệ tinh
(`data/analog-truth-g737d.json`, script `scripts/analog-truth-g737d.py`).

Cách làm: ngoài phần tự đo, giao cho 2 agent độc lập, không cho đọc giả thuyết cũ (A-D, M, N) hay sổ tay:
- Agent 1 (chuyên gia synop) KHÔNG được xem ngày nào có biển mây, chỉ tìm ngày giống về thời tiết; định nghĩa
  "giống" viết ra trước khi xếp hạng.
- Agent 2 (phân tích dữ liệu) được xem nhãn, tự tìm điều kiện phân biệt ngày diện rộng, có kiểm chứng chéo.
Hai bên ra cùng một kết luận chính mà không biết nhau. Script ở `scripts/analog-g737d/`.

## 1. Sáng 05/12 là kiểu thời tiết gì (số đo + suy luận)

Diễn biến (số đo ECMWF, rạng sáng):
- 28/11: đợt gió mùa đông bắc (khí áp Lạng Sơn +4,3 hPa/24h, gió 850 đông bắc 39-54 km/h). 29/11 quang khô.
- 30/11 - 01/12: cao lạnh yếu đi, gió quay nam - tây nam, tầng 3 km ẩm (mây giữa).
- 02 - 04/12: "nồm" ở tầng thấp: độ ẩm 925-850 hPa 92-100%, mưa phùn nhẹ, nhiệt độ 850 tăng từ 11-13 lên 15-16°C.
- 05/12: khí áp tụt mạnh cả vùng (-4,6 đến -5,6 hPa/24h, mức tụt thứ 99/101 ngày của mùa), gió tây - tây nam
  trên cao mạnh lên (700 hPa ~50 km/h), tầng 3 km khô hẳn (RH700 Sa Pa 27-28%, Hà Giang 12%, Mộc Châu 36-40%,
  500 hPa 4-7%), trong khi tầng dưới vẫn bão hoà (RH925 Mộc Châu 99%, RH850 Sa Pa 95%, Hà Giang 100%), mây thấp
  70-100%, mây giữa 0, mây cao mỏng 30-99%.

Cơ chế (suy luận, cả hai agent cùng đi tới): một lớp ẩm sát đất tích 3-4 ngày bị một nắp khô, ấm đè lên.
Lớp 850-700 gần đẳng nhiệt (Hà Giang chỉ giảm 3,4°C qua ~1,6 km, ẩm đoạn nhiệt phải giảm 8-9°C), tức có
nghịch nhiệt/lớp rất ổn định khoảng 1,6-2,2 km. Đỉnh lớp ẩm ước 1,2-1,8 km (thô, nội suy giữa 3 mực).
Vì vậy Tà Xùa 1.800 m đứng sát/ngay trên mặt mây, Fansipan 3.143 m đứng cao hơn hẳn trong lớp khô. Phía trên
nắp chỉ còn mây ti mỏng, đúng với "nắng nhẹ" anh tả. Nắp này đến từ dòng tây - tây nam khô ấm phía trước một
rãnh/đợt lạnh mới, không phải từ khối lạnh gió mùa.

Đây là ngày ngoại lai của mùa: agent 1 đo ngày gần nhất vẫn cách 0,74 độ lệch chuẩn. Không có ngày nào giống
hệt, chỉ có ngày giống phần lớn.

## 2. Ba kiểu ngày biển mây diện rộng trong mùa 2026

| Kiểu | Tả | Ngày có biển mây nhiều nơi (người đi/FB/vệ tinh) |
|---|---|---|
| I. Hồi ẩm sau gió mùa, nắp khô ấm gió tây (05/12 thuộc kiểu này) | 3-10 ngày sau đợt gió mùa; tầng thấp ẩm lại, gió tây - tây nam khô trên 2-3 km, khí áp giảm dần, thường ngay trước đợt lạnh kế tiếp | 25/10, 31/10, 14/11, 15/11, 16/11, 17/11, 23/11, 27/11, 02/12, 03/12, 05/12 |
| II. Ngay sau gió mùa đông bắc | 1-4 ngày sau khi khối lạnh tràn về, lớp lạnh ẩm nằm dưới, phía trên khô | 11/11, 19/11 (Tà Xùa), 26/11, 28/11, 29/11 |
| III. Ẩm chuyển mùa tháng 10 | gió yếu, tầng thấp bão hoà, tầng 3 km còn ẩm (Fansipan dễ nằm trong mây) | 18/10, 19/10, 20/10, 23/10, 24/10 |

(Nhóm kiểu do agent 1 phân cụm k-means trên số thời tiết, KHÔNG nhìn nhãn; tên kiểu đặt sau. Ngày 13/10 nằm ở
nhóm "khô lạnh sau gió mùa".)

Kiểu I đo được: trong tháng 11 - 03/12, những ngày thuộc cụm này có >= 2 điểm người đi/FB báo biển mây ở
**8/11 ngày**, các ngày khác cùng thời gian chỉ **7/23 ngày**; trung bình 2,9 so với 1,3 điểm báo mỗi ngày.
Tỉ lệ vệ tinh thấy biển mây trên điểm nhìn được: 22,7% so với 11,8% (01/10 - 04/12). Đây là số TRONG MẪU,
người đi đăng nhiều hơn vào ngày đẹp nên thiên dương.

## 3. Ngày giống 05/12 nhất

Hai agent xếp độc lập, đối chiếu với sự thật:

| Ngày | Agent 1 (không xem nhãn) | Agent 2 (gần nhất) | Sự thật | Ghi chú |
|---|---|---|---|---|
| **16/11** | giống CƠ CHẾ nhất (nắp khô, gió tây 57 km/h) | hạng 1 | Tà Xùa, Pha Luông, Chiềng Công; vệ tinh 13/51 điểm | 2 ngày trước đợt gió mùa 18/11 |
| 03/12 | gần đạt lọc cơ chế | hạng 2 | Fansipan, Đồi Bò; vệ tinh 12/33 | |
| 25/10 | qua lọc cơ chế | hạng 3 | Fansipan; vệ tinh 12/45 | áp đang tăng, gió tây yếu |
| 02/12 | cụm kiểu I | hạng 5 | Fansipan, Tà Xùa, Mù Là; vệ tinh 12/27 | giống nhất về chuỗi ngày trước |
| 14/11 | cụm kiểu I | - | 9 điểm (ngày rộng nhất kho) | 5 ngày sau gió mùa 09/11 |
| 23/11 | hạng 8 | - | Tà Xùa, Pha Luông, Pa Phách, Kim Bon, Sa Pa | khí áp tụt -4,3, gió tây nam |
| 27/11 | hạng 15 | - | Fansipan, Tà Xùa, Chiêu Lầu Thi, Phu Sa Phìn, Suối Thầu; vệ tinh 15/51 | ngay trước gió mùa 28/11 |
| 17/11 | gần đạt lọc | hạng 6 | Tà Xùa, Chiềng Công | |
| 31/10 | hạng 1 về số | hạng 8 | Tà Xùa, Tà Chì Nhù, Ba Vì | tầng 3 km ẩm hơn |
| 05/11 | - | hạng 7 | **phản ví dụ:** người đi báo KHÔNG có ở cả Fansipan và Tà Xùa, dù vệ tinh thấy 6/38 | |

Trong 10 ngày gần nhất của agent 2 có 7 ngày diện rộng, cả 10 ngày đều có biển mây ở đâu đó.

## 4. Điều kiện cần để có biển mây cùng lúc ở ~1.800 m và ~3.100 m

Anh tự xem được trên Windy/Open-Meteo (vị trí Mộc Châu và Sa Pa, rạng sáng):
1. Tầng thấp bão hoà: RH 850 hPa (~1,5 km) >= 90% ở cả Sa Pa và Mộc Châu, mây thấp ban đêm nhiều (>= 45-60%).
2. Tầng 700 hPa (~3 km) KHÔ: RH <= 40-50%. Đây là điều tách 05/12 với các ngày "ẩm cả cột" (Fansipan nằm trong mây).
3. Mây tầng giữa gần 0 (mây cao mỏng thì được, chỉ làm nắng nhẹ).
4. Trước đó 2-4 ngày ẩm, mưa phùn hoặc âm u (nguồn ẩm tầng thấp), nhiệt độ 850 tăng dần.
5. Gió 850 ở chỗ đứng không quá mạnh (05/12 Mộc Châu 27 km/h đã sát giới hạn).

Luật đơn giản nhất tìm được (agent 2, từ tháng 10): "mây thấp đêm ở ô núi >= 45%" thì 24/30 ngày (80%) là ngày
diện rộng, khi tắt 4/15 (27%). Kiểm chứng chéo bỏ-một-tuần cho độ phân biệt thật thấp hơn hẳn (J 0,30 thay vì
0,49) và chia nửa mùa thì không ổn định, nên mới là gợi ý, chưa phải luật. Tháng 9 không áp dụng được.
Thêm "RH700 < 50%" (luật H, nghĩ ra SAU khi xem 05/12) thì bật 5 ngày: 25/10, 14/11, 16/11, 03/12 diện rộng,
17/11 có 2 người báo; 0 ngày "chắc chắn không". n = 5, nên đã đăng ký trước để chấm ngoài mẫu (mục 7).

Không phân biệt được: xu thế khí áp, nhiệt độ 850 tăng/giảm theo ngày (AUC 0,4-0,6). "Hôm trước mưa cả ngày"
đã bác ở phiếu g2598.

## 5. App dự báo những ngày này thế nào (bản chụp tối hôm trước)

| Ngày | Fansipan | Tà Xùa |
|---|---|---|
| 14/11 | không có bản chụp | không có bản chụp |
| 16/11 | DISSIPATING 34 | **có**: DISSIPATING 7, không đi = sót |
| 23/11 | DISSIPATING 51 | **có**: FOG 72, không đi = sót |
| 27/11 | **có**: DISSIPATING 52 = sót | **có**: FOG 50 = sót |
| 02/12 | **có**: DISSIPATING 31 = sót | **có**: FOG 60 = sót |
| 03/12 | **có**: DISSIPATING 24 = sót | FOG 40 |
| 05/12 | **có**: DISSIPATING 42, ΔH +966 = sót | **có**: DISSIPATING 19, mặt mây 1.920 m > chỗ đứng = sót |

Kiểu I chính là kiểu app đang bỏ sót nhiều nhất: Fansipan bị cổng gió ở đỉnh cao (gió tây mạnh trên nắp làm
engine kết luận "đang tan"), Tà Xùa bị cổng "trong mây" hoặc mặt mây dựng quá cao. Dữ liệu mô hình nhìn thấy
lớp ẩm dưới chân; app sai vì cổng, không vì thiếu dữ liệu. Hai lỗi này đã nằm trong hàng đợi đợt FOG (15/12) và
cổng gió đỉnh cao; 05/12 là thêm một ca cho mỗi hàng. Engine KHÔNG đổi trong phiếu này.

## 6. Mấy ngày tới (dự báo ECMWF lấy 05/12 ~10:50, là ĐOÁN, chưa kiểm)

- 06 - 09/12: khí áp tiếp tục thấp (Lạng Sơn 1.006-1.010), gió tây nam 850 hPa rất mạnh (Mộc Châu 30-46 km/h
  rạng sáng), tầng 3 km cực khô (RH700 7-11%), mây thấp rạng sáng Mộc Châu 0%. Tức nắp vẫn còn nhưng gió mạnh
  xáo trộn hết lớp ẩm phía Tây Bắc: khả năng biển mây ở Tà Xùa thấp; vùng Đông Bắc (Lạng Sơn) rạng sáng vẫn
  91-100% mây thấp.
- Khoảng 09-10/12: front lạnh, áp tăng, mây thấp 98-100% khắp nơi (trong mây, mưa phùn). 1-4 ngày sau đó
  (khoảng 11-13/12) có thể vào kiểu II; nếu sau đó tầng thấp ẩm lại và gió tây khô trở lại thì là kiểu I.
  Cần xem lại dự báo gần ngày, đừng dựa vào đoạn này.

## 7. Đăng ký trước (chấm ngoài mẫu)

Ghi ở `NHAT-KY-HIEU-CHINH.md` mục 05/12/2026. Tóm tắt: luật H = trung bình 02-06h 4 ô núi "mây thấp >= 45% VÀ
RH700 < 50%", tính từ `analog-hourly`/historical-forecast (gần phân tích). Chấm từ 06/12/2026, một lần ngày
15/02/2027 hoặc khi >= 8 ngày bật có nhãn. Chỉ là dấu hiệu theo dõi, không vào điểm/trạng thái/đáng đi.

## 8. Hạn chế

- Kho chỉ ~108 ngày, nhãn người đi tăng mạnh từ tháng 10-11 (thu thập nhiều hơn), người ta chỉ đăng khi đẹp.
- Vệ tinh mù khi có mây ti (đúng kiểu I và II) và gần như không bắt được biển mây ở điểm < 2.400 m.
- 4 ô lưới 25 km đại diện cho cả vùng; đỉnh mây là nội suy thô giữa 3 mực áp suất.
- Số thời tiết là gần phân tích, không phải thứ app thấy tối hôm trước; muốn dùng để dự báo phải kiểm lại trên dự báo.
- Chưa so với các mùa đông trước (ERA5 nhiều năm): nhãn chỉ có từ 2026 nên không kiểm được, chưa làm.
- Vệ tinh 05/12 chưa có lúc viết; báo cáo người mới có 2 điểm (Fansipan, Tà Xùa).

## Bổ sung 05/12 (phiếu g7967): Skyradar nói gì, và vì sao họ "đúng" hôm đó

**Giới hạn bằng chứng:** không có bản chụp Skyradar TRƯỚC rạng sáng 05/12 (job đối chứng hỏng từ sau 28/11).
Số 05/12 dưới đây chụp lúc 13:30, sau sự việc, nên không chứng minh họ đã dự báo trước.

- Bản chụp 13:30: báo `co` 14/17 điểm đọc được, `co_the` 2 (Đèo Thung Khe, Tam Đảo), `khong` 1 (Suối Thầu).
  Fansipan 05-07h `co`, chỉ số 0,92-0,95. Tà Xùa lấy được ở lượt chụp 13:44: 03-06h `co` (chỉ số 0,50-0,52), 07h `co_the`, 08h `khong`.
- Cách họ tính (đọc ngược, xem `skyradar-doi-chung.md`): chỉ số gần bằng "người đứng nhìn quang" x "có mây thấp
  dưới chân". Không thấy cổng gió, mây tan hay độ cao mặt mây như app mình. Đây là suy từ đầu ra, không phải mã của họ.
- Bản chụp TRƯỚC sự việc các ngày cũ (36 cặp điểm-ngày có nhãn, 9 ngày, dưới mốc 20 ngày):

| | đúng | bắt trúng | bỏ sót | báo nhầm | nói không đúng |
|---|---|---|---|---|---|
| Skyradar, chỉ tính `co` | 58% | 13 | 3 | 12 | 8 |
| Skyradar, `co` hoặc `co_the` | 47% | 13 | 3 | 16 | 4 |
| App mình | 64% | 3 | 13 | 0 | 20 |

Theo nguồn sự thật (Skyradar `co` / app): người đi 14 cặp 86% / 36%; Facebook 7 cặp 29% / 71%; vệ tinh 15 cặp 47% / 87%.
Số lần họ báo `co` mỗi bản chụp (trên 18 điểm): 3, 3, 4, 1, 6, 12, 5, 4, 12, 15.

**Đọc ra:** họ báo "có" rộng tay nên bắt được ngày diện rộng, đổi lại báo nhầm nhiều. App mình ngược lại: ít báo
nhầm nhưng bỏ sót. Không chép cách của họ vào engine nếu không qua Luật cổng; phán quyết của họ không là nhãn.

## Thẻ trên app (thử nghiệm)

Trang chủ có thẻ "Biển mây diện rộng" tính luật H (mục đăng ký trước trong `NHAT-KY-HIEU-CHINH.md`) cho 7 sáng
tới: `services/wideSea.ts`, `components/WideSeaCard.tsx`. Không đổi điểm/trạng thái/đáng đi. Điểm chấm đã đăng ký dùng
dữ liệu gần phân tích; dự báo xa ngày đáng tin tới đâu CHƯA đo. Bản chụp tối từ 06/12 ghi thêm trường `wideSea`
(7 sáng) để đo việc đó.

## Bổ sung 05/12 chiều: Ba Vì cũng có (phiếu gdecf)

- Anh Phong gửi bài phát trực tiếp khoảng 06:48 sáng 05/12 ở Ba Vì: biển mây dày, phẳng, kín tới chân trời. Nay có nhãn người cho cả ba nơi
  Fansipan, Tà Xùa, Ba Vì cùng một sáng, tức mây trải từ Hoàng Liên Sơn tới sát Hà Nội.
- App (bản chụp 04/12 19:33): cả ba đều không khuyên đi (Fansipan DISSIPATING 42, Tà Xùa DISSIPATING 19, Ba Vì DISSIPATING 44, mặt mây
  1.253 m, ΔH +43 m) = bỏ sót cả ba. Cổng bóng agy ở Ba Vì: `co` 70%.
- Skyradar (lượt chụp 13:44, SAU sự kiện nên không tính là dự báo trước): Ba Vì 03-07h `co`, chỉ số 0,96-0,98.
- Giả thuyết H: 05/12 nằm trong mẫu dựng luật, nhãn Ba Vì này KHÔNG được tính là bằng chứng cho H.

## Bổ sung 06/12: Pha Luông cũng có, và vì sao bình minh tím (phiếu ga994)

- Pha Luông sáng 05/12 có biển mây dày (bài đăng ghi rõ ngày). App bản chụp 04/12: DISSIPATING 40, mặt mây 1.665 m, không khuyên đi = bỏ sót.
  Nay bốn nơi có nhãn người cùng sáng: Fansipan, Tà Xùa, Ba Vì, Pha Luông; app bỏ sót cả bốn.
- Giờ tính bằng astronomy-engine: Pha Luông mặt trời ở -6° lúc 05:59, mọc 06:24; Ba Vì 05:57 và 06:21; trăng khuyết sáng 16%.
- Số đo trên cao sáng 05/12 lúc 06h (Open-Meteo, ECMWF/GFS/ICON, hai điểm): độ ẩm 250-300 hPa chỉ 4-18%; RH700 22-50% (các sáng 01-04/12: 66-92%);
  mây tầng cao ECMWF 21-43%, GFS 95-100%, ICON 20-45%. Vệ tinh Ba Vì và Pha Luông: vài khung 04:30-06:30 thấy đỉnh mây 4-15 km với độ phát xạ
  thấp (0-0,3), tức mây rất mỏng; bộ chấm vẫn xếp BLOCKED_ABOVE dù người đứng đó thấy trời đẹp.
- Giải thích màu tím (kiến thức quang học khí quyển, KHÔNG phải điều đo được sáng đó): khi mặt trời còn dưới chân trời vài độ, ánh sáng đi quãng
  dài trong khí quyển nên còn lại chủ yếu đỏ, chiếu lên lớp mây ti mỏng và tầng cao; trộn với xanh của nền trời (tán xạ Rayleigh, ozone hút bớt cam
  vàng) thành tím hồng. Mây biển bên dưới chưa có nắng, chỉ nhận ánh trời nên cũng ngả tím. Mặt trời lên thì chuyển cam vàng. Máy ảnh điện thoại và
  chỉnh màu có thể làm tím đậm hơn mắt thường. Chưa kiểm bụi mịn/khói/sol khí tầng cao hôm đó.
- Chưa dùng được để dự báo: sáng 04/12 tầng cao cũng khô (RH 250 hPa 13-33%) mà không có ghi nhận gì để so.
- Bản chụp tối 05/12 không lưu được cờ `wideSea` (429 theo phút vì gọi ngay sau bảng xếp hạng). Không chụp bù; từ tối 06/12 cờ gọi sau khi nghỉ 75 s
  (`scripts/wide-sea-load.ts`).
