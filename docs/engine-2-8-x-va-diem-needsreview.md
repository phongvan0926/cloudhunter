> Tách từ AGENTS.md ngày 30/10/2026, nguyên văn.

# Engine 2.8.2, 2.8.3, điểm needsReview, Open-Meteo viết đè quá khứ

#### ✅ engine-2.8.2 (09/09/2026) — siết biên "đáng đi" lên ΔH > 100m

Ngày 07/09 tôi đã trình bày biên 250m như một đánh đổi *độ nhạy lấy độ chính xác*, viện cớ nó
loại Tà Xùa 24/8 (ΔH 154m). **Con số đó không đứng vững.** Tính lại chính ngày đó bằng engine
hôm nay: ΔH = **665m** (đáy 700m PROFILE, đỉnh mây GFS 935m, người đứng 1.600m) — cả đường
6 mô hình (`hindcast.ts`) lẫn đường xếp hạng 3 mô hình (`replay-engine.ts`) đều ra 665m. Ngày
đó chưa bao giờ nằm gần biên.

Người dùng chọn 100m. Đo lại tử tế trước khi làm (`scripts/sweep-deltah.ts`, 96 cặp, 73/96
dòng đã tính lại bằng engine hiện tại):

```
ΔH >    khuyên đi   đúng   nhầm   bỏ sót   chính xác   bắt được
   0m         19      4     15       4        21%        50%
  50m         18      4     14       4        22%        50%
 100m         18      4     14       4        22%        50%   ← chọn
 250m         16      4     12       4        25%        50%
 500m         15      4     11       4        27%        50%
```

**Không ngưỡng nào trong 0-500m làm mất một ngày thật nào.** In hết các ngày sự thật CÓ biển mây
thì rõ vì sao:

```
ΔH  -1107m FOG      07/09 Tây Côn Lĩnh        ΔH   503m STATIC  23/8 Tà Xùa
ΔH   -778m FOG      06/09 Sa Mu - U Bò        ΔH   513m STATIC  25/8 Tà Xùa
ΔH   -556m FOG      06/09 Tà Chì Nhù          ΔH   665m STATIC  24/8 Tà Xùa
ΔH   -488m FOG      06/09 Putaleng            ΔH   777m STATIC  06/09 Phu Sa Phìn
```

Ngày thật hoặc nằm SÂU DƯỚI mây (đã bị `FOG` loại), hoặc ở trên rất cao. Trống hoác khoảng
0-500m.

**Vậy sao không lấy luôn 500m cho chính xác hơn?** Vì `ΔH ≤ (chỗ đứng − đáy thung lũng)` —
mặt mây không bao giờ nằm dưới đáy. Đo cả thư viện:

```
chênh cao chỗ đứng − đáy < 100m:  1/56 điểm      < 250m:  6/56 điểm      < 500m: 18/56 điểm
   Linh Quy Pháp Ấn 121m · Đồi chè Cầu Đất 150m · Măng Đen 169m · Tà Năng 176m · Xím Vàng 250m
```

Ngưỡng lớn **không "chính xác hơn"** — nó xoá sổ vĩnh viễn cả nhóm điểm địa hình thoải, bất kể
thời tiết, và phần "báo nhầm giảm" chính là tiếng của nhóm đó bị bịt miệng. 500m sẽ khiến
18/56 điểm không bao giờ được khuyên đi nữa. 100m chỉ chạm đúng 1 điểm (Làng Nhì, chênh 5m —
vốn đã bị rào `MIN_GAP_M` loại). Đây mới là lý do dừng ở 100m, không phải bảng số ở trên.

**Đừng tưởng ΔH là dụng cụ chính xác.** So bản chụp dự báo tối hôm trước với chính engine tính
lại ngày đó sau khi đã xảy ra (55 cặp):

```
trung vị |lệch| 207m · trung bình 537m · lớn nhất 2.571m · 30/55 ca lệch > 100m
06/09 Đèo Khau Phạ: dự báo ΔH -24m FLUCTUATING → tính lại -2.595m FOG
06/09 Bình Liêu:    dự báo ΔH -1.411m FOG      → tính lại  +665m DISSIPATING
```

Biên 100m vì thế là **cái chặn "app bảo bạn đứng trên mặt mây 5m"**, không phải một hệ số
chỉnh cho vừa dữ liệu. Ai định chỉnh nó theo bước 10-50m: sai số đầu vào là 200m.

Giới hạn phải nói thẳng: bằng chứng dương hiện có **4 ngày, 3 trong đó cùng một điểm (Tà Xùa)**.
Bảng trên không đủ để nói 100m tốt hơn 50m hay 250m — nó chỉ đủ để nói cả ba đều không mất gì.
Có thêm báo cáo thực địa thì chạy lại `sweep-deltah.ts` trước khi động vào hằng số.

#### Hai công cụ sinh ra từ lần này

- `scripts/replay-engine.ts` — tính lại bằng ENGINE HIỆN TẠI đúng những (điểm × ngày) đã có sự
  thật, ghi ra file cache. **Bắt buộc** khi thử luật mới trên lịch sử: bản chụp 22-25/8 do
  engine-2.2/2.3 tạo, KHÔNG hề có ΔH — quét ngưỡng trên chúng chỉ ra "không khuyên" ở mọi
  ngưỡng, tức là một cận dưới giả. Chia lô 20 điểm/lần và nghỉ 2s: gọi 56 toạ độ một URL bị
  tính là 56 lượt và ăn HTTP 429 ngay.
- `scripts/sweep-deltah.ts` — quét ngưỡng, in luôn *mỗi bước siết thì MẤT ngày nào* (đúng hay
  nhầm). Bảng tổng không cho thấy điều đó; danh sách mất mát mới là thứ ra quyết định.

⚠️ **`ENGINE_VERSION` đã quên đổi ở engine-2.8b.** Nó là khoá cache xếp hạng và là nhãn đóng vào
bản chụp; quên đổi thì người dùng cũ giữ điểm của luật cũ (tới 30 phút) và calibrate không phân
biệt nổi số của luật nào. Đã sửa thành 2.8.1 rồi 2.8.2. Đổi hành vi chấm ⇒ đổi số này, luôn.

### ✅ engine-2.8.3 (10-11/09/2026) — ba sửa trung thực số liệu

Bản này do Antigravity làm trong lúc phiên Claude nghỉ, Claude đo lại rồi tách thành từng
commit. Ba việc dưới đây không đụng tới thứ app khuyên người dùng, chỉ sửa chỗ đang nói sai:

1. **Không chép điểm sương thung lũng lên cho đỉnh núi.** `td_obs_dawn` trước đây thiếu số
   thì lấy `td_valley` — chênh nhau cả nghìn mét độ cao. Nay trả `NaN`, UI hiện `N/A`. (Đã
   lần dấu: biến này chỉ dùng để hiển thị, `NaN` không chui vào phép tính nào.)
2. **`seaCapped` dùng geopotential 925hPa THẬT** thay hằng số 760m. Thung lũng 780m vẫn nằm
   dưới mực 925 nếu hôm đó geopotential là 810m — dùng số cứng thì kết luận ngược.
3. **Lỗi ngoại vi không còn im lặng.** `.catch(() => ({}))` ở `fetchEnsembleDays` /
   `fetchAirQualityDays` nay `console.warn` trước khi bỏ qua.

Kèm một sửa giao diện: khối phán quyết đặt **kết luận vật lý trước, điểm số sau** và gọi
đúng tên là "điểm nguyên liệu". Từ engine-2.8 app có thể khuyên đi một ngày 14/100; để con
số trần trụi ở đầu dòng thì người đọc tưởng app tự mâu thuẫn.

#### Chống "nghịch nhiệt ma" — thôi cộng điểm khống

Cột khí ẩm giảm đều ~5°C/km vẫn ấm dần so với chuẩn 6.5°C/km, nên anomaly dương và tăng đều.
Engine cũ gọi đó là "nghịch nhiệt vừa" và cộng +10, dù không có nắp nào nhốt mây. Nay: `ramp`
bật mà `capLayerBase` cũng không tìm ra tầng nào Γ ≤ 3,5°C/km thì hạ `strength` xuống Weak/None.

Tác động thật lớn hơn "+10 điểm oan" như bản khai của agy nói: `strength` còn quyết định
`inversionObserved`, biến này đổi hình phạt "mây cao ban đêm" từ −5 thành −15 — một ngày có
thể mất tới ~20 điểm.

Đo trên toàn thư viện rạng sáng 11/09, **cùng một mẻ dữ liệu chấm bằng hai engine**:

```
đổi nhãn 0/55  ·  đổi kết luận "đáng đi" 0/55  ·  lệch điểm trung bình 0,9
```

Không đổi lời khuyên nào; chỉ thôi cộng điểm khống. Điểm vẫn quan trọng vì nó xếp thứ tự và
tô màu, và vì mọi bản chụp kiểm chứng từ nay ghi con số mới.

#### Bịt lỗ mù 2.200-2.850m của `observerInCloud` — bằng NỘI SUY, và biết rõ giá của nó

Giữa 800hPa (~1.950m) và 700hPa (~3.100m) không có mực nào, nên mọi đỉnh 2.200-2.850m luôn
trả `null` ⇒ `observerInCloud` luôn `false`. Cả nhóm đỉnh trekking cao nhất Tây Bắc — Tà Chì
Nhù, Sa Mu, Lảo Thẩn, Cú Nhù San, Ngũ Chỉ Sơn — chưa từng được hỏi "chỗ tôi đứng có mây không".
Nay nội suy tuyến tính RH/mây giữa hai mực kẹp, **chỉ khi chúng cách nhau ≤1.300m**
(`LEVEL_GAP_INTERP_MAX`): con số đó vừa ôm khe 800↔700 của GFS/ICON/UKMO (~1.120m) và vừa CHẶN
khe 850↔700 của ECMWF/JMA/AIFS (~1.640m) — ba mô hình không có mực 800, nội suy qua 1,6km là bịa.

Đo, cùng một mẻ dữ liệu chấm bằng hai engine:

```
Toàn thư viện 11/09 (55 điểm)   đổi nhãn 6/55, TẤT CẢ sang FOG · mất "đáng đi" 1 · thêm 0
Ngày có sự thật 06+07/09        báo nhầm 8 → 6   ·  bỏ sót 5 → 5
```

Bỏ được hai lượt khuyên sai (Lảo Thẩn và Cú Nhù San 07/09, vệ tinh nói không có biển mây) mà
không thêm ca bỏ sót nào.

**Ba điều phải nhớ trước khi tin bảng này.** Một: nội suy RH qua 1.100m là phép ĐOÁN, không
phải số đọc — đã bắt gặp nó nói "trong mây" cho Sa Mu 06/09, ngày vệ tinh xác nhận biển mây
với đỉnh mây 2.346m trong khi người đứng 2.756m, tức TRÊN mặt mây 410m. Hai: trong 47 dòng có
sự thật chỉ có **5 dòng thật sự CÓ biển mây, và app trượt cả 5 ở mọi phiên bản** — nghĩa là ta
mới chỉ đo được mặt báo nhầm; mọi thay đổi khiến app nói "không" nhiều hơn đều đẹp trên bảng
này. Ba: thay đổi này chỉ đi MỘT CHIỀU, chưa lần nào thêm một nhãn biển mây.

⚠️ Việc cần làm để bảng trên có nghĩa: kiếm cho được ngày mà một đỉnh ≥2.400m THẬT SỰ có biển
mây và app phải nói đúng. Chưa có mẫu đó thì không biết cái giá của nhóm sửa này.

#### Gió tại cao độ người đứng — và vì sao KHÔNG lấy thẳng gió 700hPa

Mọi đỉnh trước đây đều chấm bằng gió 850hPa (~1.500m). Với Fansipan 3.143m hay Tà Chì Nhù
2.979m đó là gió ở lưng chừng dưới chân núi. Bản Antigravity thay hẳn bằng gió 700hPa cho đỉnh
≥2.200m. **Không giữ cách đó**: thang `assessWind` được hiệu chỉnh CHO GIÓ 850hPa — ngưỡng
Destructive >26km/h đến từ đúng một ngày kiểm chứng (Tà Xùa 23/8, 22-23km/h mà biển mây nằm
nguyên) — đổ số của tầng 3.100m vào thang đó là đổi thước mà giữ nguyên vạch.

Nay nội suy tuyến tính 850↔700 về ĐÚNG cao độ người đứng (`HIGH_PEAK_WIND_ALT = 2200`): đỉnh
2.400m nhận gió của 2.400m. Đo cả hai cách, cùng một mẻ dữ liệu:

```
                          toàn thư viện 11/09        ngày có sự thật 06+07/09
gió 700hPa thẳng (agy)    10/55 đổi nhãn, mất 2 ✅    báo nhầm 8 → 5, bỏ sót 5 → 5
nội suy về chỗ đứng       10/55 đổi nhãn, mất 2 ✅    báo nhầm 8 → 5, bỏ sót 5 → 5
```

Giống hệt nhau — hôm đó gió mạnh thật, nội suy hay không cũng vượt vạch. Giữ bản nội suy vì nó
không mượn số của chỗ khác, chứ không phải vì nó đo tốt hơn.

⚠️ Hệ quả phải theo dõi: 10/55 điểm cao chuyển sang DISSIPATING/FOG trong MỘT ngày bình thường.
Nếu Fansipan hay Tà Chì Nhù thật sự có biển mây, nay ta sẽ trượt — và bộ kiểm chứng hiện không
có lấy một ví dụ nào để cảnh báo, vì app vốn đã trượt sạch nhóm đỉnh cao (5/5 ngày CÓ biển mây
trong mẫu đều bị trượt ở MỌI phiên bản). Bảng số ở trên mới chỉ đo được mặt báo nhầm.

#### 🚨 Open-Meteo SỬA LẠI quá khứ nhiều hơn ta tưởng — hindcast ngày cũ không dùng để chấm được

Hôm qua đo được ΔH lệch trung vị 207m giữa bản chụp dự báo và bản tính lại. Hôm nay, cùng một
script, cùng một điểm, cách nhau vài giờ:

```
Tà Xùa 23/8   sáng 10/09: STATIC      ΔH  +617m  ⇒ đáng đi
              tối 11/09:  FOG         ΔH −1.919m ⇒ không
Tà Xùa 25/8   sáng 10/09: FLUCTUATING ΔH  +332m  ⇒ đáng đi
              tối 11/09:  FOG         ΔH −1.909m ⇒ không
```

Đã kiểm: chạy lại bằng CHÍNH engine-2.8.2 ở worktree cũng ra y hệt số mới ⇒ **không phải do
thay đổi code, mà do dữ liệu quá khứ bị viết lại**. Ba ngày Tà Xùa này là bằng chứng thực địa
mạnh nhất đang có, và giờ API kể một câu chuyện khác hẳn về chúng.

Rút ra: **chỉ bản chụp `data/observations/*-forecast.json` mới là bằng chứng**. Mọi phép "tính
lại ngày cũ" (`replay-engine.ts`, `hindcast.ts`) chỉ dùng để SO CÁC LUẬT với nhau trên cùng
một mẻ dữ liệu, tuyệt đối không dùng làm sự thật, và không được kết luận "engine đã tệ đi" từ
chúng. Vòng chụp hằng ngày vì thế không phải chuyện tiện tay — nó là thứ duy nhất giữ được
bằng chứng trước khi API viết đè.

### 📉 Vì sao ĐIỂM vẫn thấp — và vì sao KHÔNG phải do hiệu chỉnh mùa

Giả thuyết đầu tiên của tôi (trần điểm mùa hè khoá ngưỡng 60) **đã bị số liệu bác bỏ**. Chấm
một ngày biển mây HOÀN HẢO bằng cùng một bộ số, chỉ đổi tháng:

```
01/2026  79/100 ✅      07/2026  73/100 ✅      10/2026  87/100 ✅
04/2026  76/100 ✅      08/2026  73/100 ✅      11/2026  87/100 ✅
```

Mùa hè vẫn thừa sức vượt 60. Và ngày Tà Xùa 25/8 thật, nếu đem sang tháng 10, cũng chỉ lên
48 — **bỏ sạch hiệu chỉnh mùa vẫn không tới 60**. Nguyên nhân điểm thấp là nguyên liệu thật:
T−Td 1,0°C (không phải ~0), RH lớp biển mây 88% (không phải 98%), mây cao ban đêm 95%, có mưa.

Kết luận đúng: **thang điểm đang đo "nguyên liệu sương bức xạ có sách vở không", chứ không đo
"có biển mây dưới chân bạn không".** Hai thứ này TÁCH NHAU trong mùa mưa: biển mây sau mưa
hình thành nhờ nạp ẩm + nắp nghịch nhiệt, không nhờ trời quang bức xạ đêm.

⚠️ **Bằng chứng cho thấy chỗ cần sửa tiếp: ΔH — khoảng cách từ chỗ đứng xuống mặt mây, con số
quyết định nhất — hiện đóng góp ĐÚNG 0 điểm.** Nó chỉ chọn nhãn, không vào điểm. Một ngày
đứng cao hơn mặt mây 500m và một ngày chìm dưới mặt mây 20m có thể ra cùng một điểm.
**CHƯA sửa** vì thêm trọng số cho ΔH là quyết định có hệ số tuỳ chọn, mà bộ kiểm chứng hiện
tại **toàn mẫu dương tính** (5/5 báo cáo đều là ngày CÓ biển mây, 0 báo cáo ngày KHÔNG có).
Đặt hệ số bằng cảm tính rồi tự chấm điểm mình trên 5 ca đã dùng để sửa engine thì chắc chắn
"đẹp" mà vô nghĩa. Cần báo cáo ngày KHÔNG có biển mây trước.

### 🔒 Bản chụp dự báo là BẰNG CHỨNG, không được ghi đè

`snapshot-forecast.ts` nay **từ chối đè** file đã có (cần `--force`). Lý do: bản chụp trả lời câu
"app đã nói gì TRƯỚC khi biết sự thật". Nếu chạy lại đè được thì mỗi engine mới sẽ tự viết lại
lịch sử của chính nó rồi chấm điểm mình trên đó — bảng hiệu chuẩn thành vô nghĩa mà không ai thấy.
Muốn xem engine hiện tại chấm ngày cũ ra sao thì dùng `hindcast.ts` và ghi vào file `hindcast-*.json`
có nhãn rõ ràng.

### 🚧 Ngưỡng "đáng đi" 60/100 trong mùa mưa — (LỊCH SỬ: đã thay bằng engine-2.8, giữ lại để hiểu vì sao từng không đụng)

Ngày 25/8, **0/50 điểm** đạt 60 dù người dùng nhìn thấy biển mây thật. **Năm** báo cáo thực địa đã có
đều là ngày CÓ biển mây. Bảng chấm lại bằng engine-2.6 ở trên cho thêm một dữ kiện: **4/5 ca nay
đúng NHÃN nhưng 0/5 vượt ngưỡng** — tức ngưỡng theo điểm đang phủ nhận chính kết luận của engine. Cám dỗ là hạ ngưỡng hoặc nới hiệu chỉnh mùa — **không làm**, vì bộ báo cáo
hiện tại **thiên lệch một chiều theo đúng nghĩa thống kê**: người ta báo hôm thấy mây, không báo hôm
leo lên rồi về không. Hiệu chỉnh ngưỡng bằng toàn mẫu dương tính chỉ đảm bảo một điều — app sẽ khuyên
đi mọi ngày. Cần báo cáo **ngày KHÔNG có** trước đã.

### 📈 Theo dõi độ chính xác TỪNG MÔ HÌNH (chưa trọng số hoá)

`snapshot-forecast.ts` nay lưu kết quả **từng mô hình**, `calibrate.ts` in bảng đúng/sai
theo mô hình. Số liệu hiện tại (n=5, quá ít để kết luận):

```
gfs_seamless    5/5
icon_seamless   1/5
ukmo_seamless   1/5
```

⚠️ **KHÔNG trọng số hoá mô hình cho tới khi có ≥30 ngày kiểm chứng**, và phải gồm cả ngày
CÓ lẫn ngày KHÔNG có biển mây — hiện 3/5 dòng là ngày dễ (không có biển mây). Trọng số hoá
sớm dựa trên vài ngày ở một điểm là cách chắc chắn nhất để tạo ra một lỗi hệ thống mới.

### 📍 Gỡ SẠCH 5 điểm `needsReview` (03/09/2026) — thư viện lần đầu 0 điểm bị loại

Năm điểm bị loại khỏi bảng xếp hạng vì toạ độ trỏ nhầm chỗ; trước đây chỗ này chờ người dùng
gửi plus code (hỏi 4 lần không có). Nay xong cả 5 — **3 tự tra được, 2 do người dùng gửi mã.**

| điểm | kết quả | nguồn |
|---|---|---|
| **Lũng Vân** | (20.5976, 105.1529) DEM **1202m** | xã Lũng Vân **đã sáp nhập thành xã Vân Sơn năm 2020** nên OSM không còn tên cũ; tra tên mới ra relation rồi quét DEM trong xã |
| **Hang Kia - Pà Cò** | (20.7366, 104.8833) **1483m** | node OSM `Núi Hang Kia` ele=1483 (DEM 1406m) |
| **Đồng Văn** | (23.2400, 105.3762) DEM **1511m** | quét DEM đoạn đèo Mã Pí Lèng; hẻm Nho Quế bên dưới 477m ⇒ chênh cao 1.034m |
| **Bản Hang Đá** | (22.3234, 103.8821) DEM **1590m** | plus code `8VFJ+9V2` (Tả Van, Lào Cai) người dùng gửi |
| ~~Pu Nhi Farm~~ → **Trạm phát sóng Tà Xùa** | (21.2764, 104.4239) DEM **1753m** | plus code `7CGF+HH` người dùng gửi. Pu Nhi bị **gỡ hẳn**: ~700m, chỉ cao hơn đáy thung lũng ~400m, không đáng là điểm săn mây |

`npx vite-node scripts/audit-coords.ts` → **0/56 điểm lệch >300m so với DEM.**

#### Ba bài học, ghi lại vì cả ba sẽ tái diễn

1. **Địa danh Việt Nam đổi tên nhanh hơn OSM.** Lũng Vân tra mãi không ra không phải vì OSM
   thiếu, mà vì cái tên đó đã bị xoá khỏi bản đồ hành chính từ 2020 (nay là xã Vân Sơn). Tra
   không thấy thì hỏi "đơn vị hành chính này còn tồn tại không" TRƯỚC khi kết luận "OSM không có".
2. **"Điểm cao nhất quanh đây" là quy tắc chọn SAI khi đã biết độ cao mục tiêu.** Cao nhất
   quanh Bắc Yên là sống Tà Xùa 1.916m chứ không phải đồi Pu Nhi; cao nhất quanh Hầu Thào là
   sườn Fansipan 2.638m chứ không phải bản Hang Đá. `find-spot.ts` nay nhận **mốc độ cao** và
   chọn theo ĐỘ KHỚP.
3. ⚠️ **Nguồn du lịch tiếng Việt chép chéo nhau — hai trang cùng sai vẫn trông như hai nguồn
   độc lập.** Tôi tra ra "bản Hang Đá: thôn Hầu Chư Ngài, xã Mường Hoa, trên 1.800m", quét DEM
   trong xã Mường Hoa thấy có đúng nền 1.799m nên tưởng đã được hai nguồn xác nhận, và suýt
   chốt. Plus code thật của người dùng chỉ ra **xã Tả Van, 1.590m** — sai cả xã lẫn ~200m độ
   cao. "DEM xác nhận có nền đúng độ cao đó trong xã" KHÔNG phải bằng chứng: gần như xã miền
   núi nào cũng có nền ở mọi độ cao trong khoảng của nó.

`scripts/pluscode.ts` (mới) giải plus code đầy đủ lẫn NGẮN. Mã ngắn ("8VFJ+9V2, Tả Van") bỏ
4 ký tự đầu, phải khôi phục từ địa danh tham chiếu rồi **dịch ô nếu tâm ô rơi xa điểm tham
chiếu hơn nửa ô** — bước này giải tay hay quên và lệch nguyên một ô 1° (~110km). Bộ giải được
kiểm chứng bằng mã Suôi Thầu đã biết: `7PJ6MCJQ+7R` → 22.680687, 104.439562, DEM 1199m, khớp
đúng số đã ghi trong thư viện từ 25/8.


### 📍 30/11/2026 (phiếu gc0c6): 8 điểm mới từ bài FB khám phá, 5 điểm `needsReview` chờ anh xem trang

Anh Phong chốt (câu q5f70): điểm máy không chắc thì gắn `needsReview`, anh tự mở trang xem link rồi xác nhận;
điểm anh cũng không chắc thì bỏ. Trang ở `/srv/data/cloudhunter-mxh/xac-minh-diem-moi.md` (ngoài repo vì có link bài FB).

- Thêm chắc (2 nguồn OSM + Google khớp, DEM): `YEN_TU` (OSM peak, 1068m công bố, DEM 1011m), `SUOI_GIANG` (OSM bản, DEM 952m),
  `Y_TY` (OSM bản, DEM 1523m; KHÔNG chuyển alias 'y tý' khỏi `NGAI_THAU_THUONG` để calibrate ánh xạ báo cáo cũ y như trước).
- Thêm `needsReview` (toạ độ chỉ từ Google Maps tìm theo tên, chưa ai xác nhận chỗ đứng): `MI_PO`, `VONG_LAC` (điểm người dùng
  Google tự tạo), `LAU_PHINH_HO` (ghim Google cách xã Phình Hồ ~40km, ứng viên khác bản Pá Lau), `DONG_PHAI` (trung tâm thôn
  103m, đồi quanh <= 201m), `HONG_AN` (UBND xã; bài nhắc Lũng Nà cách 20km).
- Không thêm: Đồi Mộc Sương (điểm OSM Photon trả về thực ra là Hang Dơi: tìm mờ theo tên dễ trả nhầm, luôn đọc tag `name`
  của node trước khi tin), Na Ngoi (bài chỉ ghi "miền tây Nghệ An"). "Đỉnh SAMU" = `SA_MU_U_BO` sẵn có.
- Bài học công cụ: Overpass chính hay 502 (quá tải) -> dùng mirror `maps.mail.ru/osm/tools/overpass`, Photon (komoot) cho tìm tên;
  Google Maps headless (Playwright) cho toạ độ/plus code từ trang địa điểm (`button[data-item-id="address"]`, hoặc `!3d..!4d..`
  trong link ServiceLogin `continue=`).
- Chi phí: xếp hạng nay 63 điểm (+3, ~+5% lượt Open-Meteo); 5 điểm `needsReview` không vào xếp hạng nên không tốn thêm.
- **Kết quả anh xác minh (30/11/2026, phiếu g942d, qua 6 thẻ tích trên Trạm):** Mí Pó, Vọng Lạc, Lau Camping ĐÚNG ->
  gỡ `needsReview`, lên xếp hạng. Lau Camping: plus code anh gửi (H5P4+JMW) trùng đúng ghim máy đặt; máy nghi chỉ vì ghim cách
  điểm `PHINH_HO` (Trạm Tấu) ~40km, toạ độ vốn đúng. Bài học: địa chỉ Google ghi tên xã mà cách điểm cùng tên trong thư viện xa
  thì đó là HAI chỗ khác nhau, không phải ghim sai. Đồng Phai, Hồng An anh chọn BỎ -> đã xoá. Thư viện 66 điểm, 0 `needsReview`,
  xếp hạng 66 điểm (~+10% lượt Open-Meteo so với 60 trước 30/11).

### 📍 03/12/2026 (phiếu g871d): thêm MU_LA (Mù Là, xã Hồng Thái, Tuyên Quang)
- Anh Phong gửi plus code `GG9X+GW9` (3 ký tự sau dấu +) và ảnh bài FB "Bình minh Mù Là". Khôi phục quanh node xã Hồng Thái của
  OSM (22.533, 105.574) -> `7PJ7GG9X+GW9` = 22.51879, 105.54986; DEM 874m (độ cao = đúng DEM, điểm ngắm). Đáy thung lũng DEM 229m.
  Tên "Mù Là" không thấy trong OSM/tìm web; làng OSM gần nhất Nà Kiếm, Khâu Pồng (~1km).
- Nhãn `2026-12-02-mu-la` BELOW/THICK/DAWN. Không có bản chụp cặp (điểm chưa có trong thư viện hôm đó), không chụp bù.


### 📍 07/12/2026 (phiếu ga8aa): thêm CHIENG_KHUONG và DEO_CON
- Anh Phong gửi plus code `WW3M+WM4` (Chiềng Khương, Sơn La) và `7VJC+CM` (Thu Cúc, Phú Thọ = Đèo Cón). Khôi phục quanh tâm xã:
  `7PG5WW3M+WM4` = 20.90476, 103.93420 (QL4G, gần bản Tiên Sơn, DEM 648m); `7PH67VJC+CM` = 21.28106, 104.87169 (QL32B, DEM 377m).
- Nhãn `2026-12-07-chieng-khuong`, `2026-12-07-deo-con` BELOW/THIN. Không có bản chụp cặp, không chụp bù.

### 📍 08/12/2026 (phiếu gf04c): thêm DEO_TANG_QUAI
- Anh Phong gửi plus code `G5FM+H3J` kèm bài "Đèo Tằng Quái Mường Ảng". `7PH5G5FM+H3J` = 21.52396, 103.18264 (QL279, DEM 913m).
- Nhãn `2026-12-08-deo-tang-quai` BELOW/THICK. Không có bản chụp cặp, không chụp bù.

### 📍 09/12/2026 (phiếu gb1fd): thêm BAN_SUNG_CAO_SON
- Anh Phong gửi plus code `R49V+WWG` (Cao Sơn, Hoà Bình) kèm bài "Biển mây ở Bản Sưng". `7PG7R49V+WWG` = 20.819813, 105.144828 (DEM 526m, đáy DEM5 116m - có thể là mặt hồ Hoà Bình nên ΔH tính theo đáy này cần xem lại khi chấm).
- Chưa đối chiếu xã độc lập (Nominatim/Photon không tra được); ô liền kề cách >= 1 độ nên không nhầm ô. Nhãn `2026-12-09-ban-sung` BELOW/THICK. Không có bản chụp cặp, không chụp bù.

### 📍 09/12/2026 (phiếu gb3d3): thêm PU_XEO
- Anh Phong gửi plus code `W8F7+P7` (Pù Xèo, Thường Xuân). `7PF7W8F7+P7` = 19.924312, 105.313187 (DEM 685m), cách thị trấn Thường Xuân ~6 km; ô 7PG7 lệch 1 độ nên loại.
- Nhãn `2026-12-09-pu-xeo` BELOW/THIN (gán spotKey). Không có bản chụp cặp, không chụp bù.

### 09/12/2026 - thêm MUONG_TUONG_DUC_NHAN (phiếu g156f)
Plus code `XWWJ+X62` (Đức Nhàn, Phú Thọ) anh Phong gửi kèm bài FB "Biển mây Mường Tuổng ngày 9/12". Mã đầy đủ `7PH6XWWJ+X62` (scripts/pluscode.ts): 20,997388 N 104,930516 E, cách xã Đức Nhàn (Photon 21,039 N 104,906 E) ~5 km; ô `7PH7` lệch đúng 1 độ vĩ nên loại. Độ cao = đúng DEM 752 m. Tên "Mường Tuổng" lấy từ bài đăng, chưa đối chiếu địa danh độc lập. Báo cáo người đi 09/12 (THICK) ghi trong `field-reports.json`; điểm vào bản chụp từ tối 09/12, không chụp bù.

### 09/12/2026 - thêm SONG_MA_PHONG_SAI (phiếu g8d30)
Toạ độ DMS `21°04'10"N 103°47'05"E` (= 21,069444 N 103,784722 E) anh Phong gửi kèm bài FB "Sông Mã nhưng lại rất Tà Xùa" (đường bản Phòng Sài, xã Sông Mã, lên xã Phiêng Cằm). Độ cao = đúng DEM 792 m. Photon/Nominatim/Overpass không trả lời lúc kiểm nên địa danh CHƯA đối chiếu độc lập; toạ độ chỉ dựa anh đưa. Báo cáo 09/12 (THICK) trong `field-reports.json`; điểm vào bản chụp từ tối 09/12, không chụp bù.

Bổ sung 09/12/2026 (phiếu g7ad8) cho MUONG_TUONG_DUC_NHAN: anh gửi thêm toạ độ DMS `20°59'50"N 104°55'49"E` (20,997222 N 104,930278 E, DEM 752 m), cách điểm đã thêm 30 m, kèm bài trang "Mường Tuổng" ghi "Thôn Mường Tuổng, xã Đức Nhàn, Phú Thọ": tên thôn và xã được xác nhận độc lập, không thêm điểm mới, không sửa toạ độ.

### 10/12/2026 - thêm MOC_5_XIN_MAN (phiếu g7d86)
Plus code `QG74+P68` (Xín Mần, Hà Giang) anh Phong gửi kèm bài FB check-in "Cửa Khẩu Mốc 5 Xín Mần Hà Giang" (đăng "Hôm qua lúc 08:29" = 09/12). `7PJ6QG74+P68` = 22,764288 N 104,505578 E, DEM 1.721 m; ô lân cận lệch 1° bị loại. Cách SUOI_THAU 11,5 km, CHIEU_LAU_THI 15 km nên là điểm riêng. Photon không trả lời, chưa đối chiếu địa danh độc lập ngoài check-in. Nhãn `2026-12-09-moc-5-xin-man` BELOW/THICK, không có cặp chấm, không chụp bù.

### 11/12/2026 - thêm TIEN_TAP_HOA_SIN_HO (phiếu g5a0b)
Plus code `762P+5XC` (Tiến Tạp Hoá, Chăn Nưa - Sìn Hồ, Tủa Sín Chải, Lai Châu) anh Phong gửi kèm tin 'sáng nay có biển mây dày'. `7PJ5762P+5XC` = 22,250438 N 103,237391 E (scripts/pluscode.ts, tham chiếu Sìn Hồ 22,30/103,30; ô lân cận lệch 1° bị loại), DEM 1.549 m, đáy thung lũng DEM 519 m. Cách SIN_HO 4,8 km nên là điểm riêng. Overpass/Nominatim không trả lời nên chưa đối chiếu địa danh độc lập ngoài địa chỉ anh gửi. Báo cáo 11/12 BELOW/THICK (DAWN theo quy ước, chưa ảnh); điểm vào bản chụp từ tối 11/12 nên không có cặp chấm, không chụp bù.

### 12/12/2026 - thêm XOM_CHU_CAO_PHONG (phiếu g7110)
Plus code `MCH3+5XR` (Xóm Chu, Cao Phong, Phú Thọ; bài FB Mừng Retreat) anh Phong gửi. `7PG7MCH3+5XR` = 20,677987 N 105,404891 E (scripts/pluscode.ts, tham chiếu Cao Phong 20,69/105,40), DEM 805 m. Cách VONG_LAC ~1 km, thấp hơn 175 m nên là điểm riêng. Chưa đối chiếu địa danh độc lập. Báo cáo 12/12 MIXED/THICK (đoán từ video); điểm vào bản chụp từ tối 12/12, không chụp bù.

### 14/12/2026 - thêm SAN_MAY_O_QUY_HO (phiếu g661a)
Plus code `9Q6R+97` (Sa Pa) anh Phong gửi cho điểm "biển mây Ô Quý Hồ" trong video FB quay bình minh 14/12. `7PJ59Q6R+97` = 22,360938 N 103,790688 E (scripts/pluscode.ts, tham chiếu Sa Pa 22,336/103,843), cách DEO_O_QUY_HO ~1,8 km. Mốc tại chỗ ghi 2.168 m nhưng DEM 1.785 m (các ô quanh 1.706-1.816 m), lệch 383 m: dùng DEM theo luật điểm ngắm; nếu có số đo độ cao thật thì sửa. Báo cáo 14/12 BELOW/THICK/DAWN; điểm vào bản chụp từ tối 14/12, không chụp bù.

### 14/12/2026 - thêm VAY_RONG_XANH (phiếu g718b)
Plus code `72GR+W8` (Mường Bo, Lào Cai) anh Phong gửi kèm bài FB "Biển mây Núi Vảy Rồng Xanh, Suối Thầu - Mường Bo". `7PJ672GR+W8` = 22,277312 N 104,040813 E (scripts/pluscode.ts, tham chiếu 22,30/104,00), DEM 936 m. Chưa đối chiếu địa danh độc lập. Bài không ghi ngày quay nên chưa nhập nhãn sự thật.

### 14/12/2026 - thêm NUI_MUOI (phiếu ge71a)
Anh Phong: Ky Quan San là đỉnh chính, muốn lên phải qua đỉnh Núi Muối ở lưng chừng; đứng ở Núi Muối xem được biển mây là đã đủ. Toạ độ = node OSM "Núi Muối" (natural=peak) 22,502705 N 103,597825 E, cách đỉnh chính khoảng 1,2 km; DEM 2809 m. Số đo công bố vênh nhau (2100 m là khu lán, 2800-2840 m cho đỉnh) nên lấy DEM. Bí danh 'muối' chuyển từ KY_QUAN_SAN sang đây. Nhãn biển mây bình minh 14/12 (gf54e) chuyển sang điểm này vì chỗ chụp là Núi Muối; điểm mới nên không có bản chụp 14/12 để chấm, không chụp bù.

### 14/12/2026 - NUI_MUOI cao 2100 m (phiếu g7d19)
Anh Phong chốt Núi Muối cao 2100 m, thay số DEM 2809 m đã lấy ở ge71a. Node OSM đang dùng nằm ở chỗ DEM 2809 m, lệch hơn 700 m, nên toạ độ không phải chỗ đứng đó: gắn `needsReview` (loại khỏi bảng xếp hạng, hiện cảnh báo khi phân tích) tới khi có plus code. Không đoán toạ độ trên đường mòn. Đáy thung lũng 1602 m đo quanh toạ độ cũ, đo lại khi sửa toạ độ.

### 17/12/2026 - NUI_MUOI có toạ độ đúng (phiếu g6913)
Anh gửi plus code `GJ49+5WR` (Mường Hum, Lào Cai) = `7PJ5GJ49+5WR` = 22,505487 N 103,619766 E (scripts/pluscode.ts, tham chiếu 22,60/103,70), DEM 2194 m: khớp độ cao 2100 m anh chốt (lệch 94 m < 400 m). Cách node OSM cũ khoảng 2 km về phía đông. Gỡ `needsReview`, giữ độ cao 2100 m theo anh, đo lại đáy thung lũng. Từ nay (anh dặn 17/12) điểm nào tìm được trên Google/OSM thì tự tra toạ độ, chỉ hỏi plus code khi không tra ra.

### 18/12/2026 - thêm CAN_CHUA_THIA_SANG (phiếu g8738)
Anh Phong gửi plus code `8PMC+X4` (Bình Lư, Lai Châu) = `7PJ58PMC+X4` = 22,334938 N 103,720312 E (scripts/pluscode.ts, tham chiếu 22,32/103,62). DEM tại điểm 2380 m, khớp số đo khoảng 2403 m (đỉnh: dùng số công bố). Báo cáo `2026-12-17-can-chua-thia-sang-trua` (MIDDAY, BELOW) chỉ làm tư liệu, không chấm.

### 22/12/2026 - thêm SIN_SUOI_HO (phiếu g1dd1)
Toạ độ tự tra trên Google Maps ("Chợ phiên Sin Suối Hồ", 22,483069 N 103,518588 E; homestay trong bản cách < 250 m). DEM 1511 m, khớp độ cao công bố khoảng 1500 m; đáy thung lũng 956 m (DEM). Tâm xã trên OSM/Google (22,508-22,520) không dùng. Chỗ đứng quay video chưa biết chính xác.

### 24/12/2026 - dời chỗ đứng Đèo Khau Phạ và Làng Nhì (phiếu gd68a)
Khau Phạ -> điểm ngắm trên đèo (21,75493 / 104,26532, 1282 m); Làng Nhì -> đỉnh săn mây (21,46507 / 104,51662, 1593 m, đáy 801 m, vào lại xếp hạng). Nguồn, số trước/sau và danh sách 5 điểm lệch DEM > 150 m: `NHAT-KY-HIEU-CHINH.md` mục 24/12 (gd68a). Điểm khai đúng DEM mà đặt sai chỗ thì `audit-coords` không bắt được.

### 31/12/2026 - thêm NGAI_THAU_TA_CU_TY (phiếu ga881)
Anh Phong gửi plus code `HCM6+9V` (thôn Ngải Thầu, Tả Củ Tỷ, Lào Cai) = `7PJ6HCM6+9V` = 22,583437 N 104,412188 E (scripts/pluscode.ts, tham chiếu 22,55/104,37). DEM 1091 m, độ cao = đúng DEM. Không nhầm với NGAI_THAU_THUONG (Y Tý).

### 31/12/2026 - thêm CAO_SON_LAO_CAI (phiếu g159e)
Anh Phong gửi toạ độ 22°36'21"N 104°08'07"E = 22,605833 N 104,135278 E, kèm bài Facebook biển mây dày. Thuộc xã Cao Sơn, Lào Cai (địa giới OSM; không có node thôn trong 5 km). DEM 1465 m, độ cao = đúng DEM. Tên đặt theo xã, chưa biết tên thôn.

### 01/01/2027 - thêm TA_DONG (phiếu g5eda)
Anh Phong gửi plus code `H7X8+QP, Ngọc Chiến` = `7PH6H7X8+QP` = 21,599437 N 104,266813 E, trùng Google Maps "Đỉnh Tà rông 2650m". DEM 2498 m, khai báo 2650 m theo tên điểm trên Google (nguồn duy nhất, do người dùng tạo). Trước đó (gb6b5) tra "Tà Dông" ở OSM/web không ra vì bản đồ viết "Tà rông"; nay có `tools/find-place.py`.
