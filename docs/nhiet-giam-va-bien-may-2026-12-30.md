# Nhiệt giảm 2-3 độ có báo trước biển mây diện rộng không? (30/12/2026, phiếu g0896)

Nối tiếp `docs/bien-may-dien-rong-2026-12-30.md` (ge69d: vì sao sáng 30/12 có biển mây). Tệp này trả lời câu sau đó: dấu hiệu ấy có giúp
app đoán đúng hơn không. Ngưỡng đạt được viết và đẩy lên trước khi chấm (commit 161c5fc).

## Kết luận
1. **30/12 đúng là một buổi đẹp**: lời anh Phong, hai điểm có ảnh (Tà Xùa, Best View Sa Pa), trạm và ảnh vệ tinh cùng khớp.
2. **Anh cảm nhận đúng một nửa.** Sau hôm nhiệt giảm từ 2 độ, mây thấp nhiều hơn hẳn. Nhưng phần tăng thêm là mây trùm kín cả đỉnh;
   số nơi đỉnh nhô lên trên mây thì không tăng.
3. **Dấu hiệu chung của các ngày anh từng báo** là dưới thấp ẩm, tầng giữa (khoảng 3 km) khô và quang. Lạnh đi chỉ gặp ở 3 trong 9 ngày đo được.
4. **Ba cách tính mới đều trượt ngưỡng viết trước. App giữ nguyên.** Cách dùng nhiệt giảm (L3) gần đạt nhất, sẽ chấm lại một lần trên ngày mới,
   có kết quả **01/03/2027**.

## 1. Kiểm lại số của 27-30/12
Lấy lại từ nguồn trạm (SYNOP qua ogimet), khớp báo cáo ge69d.

| trạm | 13h 28/12 | 13h 29/12 | 07h 30/12 |
| :-- | --: | --: | :-- |
| Lào Cai (~100 m) | 19,3 | 15,2 | 14,2 độ, mây kín |
| Lạng Sơn | 17,8 | 15,6 | 12,8 độ, mây kín |
| Sa Pa (~1.570 m) | 9,3 | **12,2** | **15,4 độ**, mây 1/8 |

Dưới thấp lạnh đi 2-4 độ, còn trên Sa Pa lại ấm lên: chính là "nắp ấm" đậy lên lớp lạnh ẩm. Trung bình 4 trạm vùng thấp giảm 2,9 độ, đúng mức anh nói.
Dự báo của các mô hình thì chỉ thấy giảm 0,4 độ, vì chúng không bắt được phần mát đi do mây che nắng (suy luận).

**App báo gì tối 29/12:** 82 điểm, 17 điểm khuyên đi. Tà Xùa khuyên đi, đúng. Best View Sa Pa báo mù, sót. 80 điểm còn lại chưa có ai báo nên
không biết đúng hay sai. Các điểm khuyên đi: Kim Bon, Pha Đin, A Pa Chải, Mã Pí Lèng, Tiến Tạp Hoá, Sìn Hồ, Ngải Thầu Thượng, Pù Luông, Pa Phách,
Lang Biang, Khau Phạ, Phia Oắc, Pha Luông, Ô Quý Hồ, Chiềng Công, Tà Xùa, Làng Nhì.

**Nhãn thật ngày 30/12:** Tà Xùa (ảnh Timemark 06:12), Best View Sa Pa (bài Facebook khoảng 07:47), và lời anh Phong cho cả vùng, ghi thành nhãn cấp ngày
`2026-12-30-anh-phong-dien-rong`. Nhãn này không gắn điểm nào nên không dùng để chấm từng điểm.

## 2. Các ngày anh từng báo diện rộng
Nhiệt đổi: đo ở 4 trạm (Lào Cai, Cao Bằng, Lạng Sơn, Hà Đông), 13h hôm trước so với hôm kia. Các cột khác: ECMWF gần phân tích, trung bình Hà Nội, Lạng Sơn, Hà Giang.
"Chênh 850-925" là nhiệt ở ~1.500 m trừ nhiệt ở ~800 m; số dương là trên ấm hơn dưới.

| ngày | nhiệt đổi (độ) | mưa 3 ngày (mm) | ẩm ~800 m | ẩm ~3 km | chênh 850-925 | gió ~1.500 m (km/h) | nắng ban ngày (W/m2) |
| :-- | --: | --: | --: | --: | --: | --: | --: |
| 14/11 | +1,7 | 34 | 94% | 10% | -2,2 | 21 | 330 |
| 19/11 | -3,0 | 4 | 82% | 90% | -1,3 | 11 | 92 |
| 26/11 | -2,6 | 24 | 85% | 60% | -0,6 | 6 | 220 |
| 27/11 | +3,2 | 23 | 90% | 53% | -0,7 | 22 | 245 |
| 29/11 | +3,0 | 1 | 58% | 34% | -4,2 | 16 | 301 |
| 05/12 | -0,5 | 4 | 93% | 40% | -3,0 | 21 | 241 |
| 13/12 | thiếu trạm | 6 | 99% | 30% | -1,2 | 28 | 207 |
| 24/12 | -1,1 | 2 | 99% | 23% | -2,4 | 21 | 108 |
| 29/12 | +1,2 | 0 | 89% | 9% | -2,4 | 16 | 238 |
| **30/12** | **-2,9** | 0 | 95% | 8% | **+2,0** | 29 | 238 |

- Nhiệt giảm từ 2 độ: 3/9 ngày. Mưa trước đó: từ 0 đến 34 mm, không theo quy luật. Nắng và gió: rải rộng.
- So 21 ngày có từ 4 điểm báo biển mây với 16 ngày chỉ có báo cáo "không": tách tốt nhất là ẩm ở ~3 km (trung vị 30% và 69%, AUC 0,90) và mây tầng giữa (0,79).
  Mức giảm nhiệt không tách được (0,62, và nghiêng về ngày ẤM lên). Lưu ý: nhãn "không" phần lớn ở Fansipan, nơi mây tầng giữa che đỉnh, nên số này
  nói về "đỉnh cao có quang không" nhiều hơn là "thung lũng có mây không".
- 30/12 là ngày duy nhất trong mùa có nghịch nhiệt mạnh như vậy kèm tầng dưới ẩm và tầng trên khô.

**Giống 30/12 nhất trong mùa** (8 số trên cùng thang, trong 93 ngày): 13/12, 27/11, 22/12, 23/11, 14/11, 29/12, 26/11, 15/11. Cả 8 ngày đều có ít nhất một điểm
được người xác nhận có biển mây; riêng Fansipan 13/12, 22/12, 23/11, 15/11 thì không. Hai ngày anh báo nhưng khác hẳn kiểu này: 19/11 và 29/11.

## 3. Những ngày lạnh đi
Đo ở trạm thật, 69 ngày có đủ số (22 ngày thiếu, phần lớn trong tháng 10). Ảnh vệ tinh ban ngày có tới 26/12.

| nhiệt 13h hôm trước | số ngày | có từ 4 điểm biển mây | ảnh: đỉnh nhô trên mây | ảnh: mây kín cả đỉnh | ảnh: quang |
| :-- | --: | --: | --: | --: | --: |
| giảm từ 2 độ | 15 | 2 (13%) | 8% | **83%** | 2% |
| đổi dưới 2 độ | 44 | 9 (20%) | 8% | 58% | 13% |
| tăng từ 2 độ | 10 | 4 (40%) | 11% | 53% | 16% |

Ngày lạnh mà không có biển mây:
- 06/10: lạnh khô (ẩm ~800 m 65%), trời quang hoặc lác đác mây.
- 10/11, 21/11 (có người báo không thấy), 20/11, 25/11 (chưa có ai báo): không khí lạnh kèm ẩm dày tới ~3 km (88-97%), trời xám. Ảnh 25/11 thấy mây kín cả đỉnh ở mọi điểm đo được; ba ngày kia mây cao che gần hết ảnh.
- 20/12: Fansipan không có; ẩm ~800 m 69%.

Ngày lạnh mà có biển mây ở từ 2 điểm: 08/11, 26/11, 11/12, 12/12, 15/12, 16/12, 30/12; ẩm ~3 km ở mức 8-76%, thấp hơn nhóm trời xám. Có ngoại lệ: 13/11 và 19/11 ẩm ~3 km
tới 90% mà vẫn có một điểm được xác nhận. Đọc tạm: lạnh đi có ích hơn khi trên cao khô; đây là quan sát trên ít ngày, chưa phải luật.

## 4. Cách cũ và ba cách mới
Mẫu: 194 điểm-ngày có người đi hoặc Facebook xác nhận và có bản chụp dự báo từ tối hôm trước (01/10-30/12, 76 ngày): 154 có biển mây, 40 không.
Cách mới chỉ thêm lời khuyên, không bỏ lời nào của cách cũ.
- **L1**: có nắp ấm + mô hình đặt mặt mây dưới chỗ đứng. **L2**: có nắp ấm + chỗ đứng cao hơn ~1.500 m. **L3**: nhiệt giảm từ 2 độ + mặt mây dưới chỗ đứng.

| | cách cũ | L1 | L2 | L3 |
| :-- | --: | --: | --: | --: |
| bắt được, trên 154 buổi có | 40 (26%) | 40 | 40 | **46 (30%)** |
| báo nhầm, trên 40 buổi không | 2 (5%) | 2 | 2 | 2 |
| tần suất khuyên đi, mọi điểm mọi ngày | 12,8% | 13,3% | 13,3% | 16,4% |
| hơn mức khuyên đi thông thường (bỏ 05/12 và 30/12) | +0,146 | +0,146 | +0,146 | +0,150 |
| số ngày được cứu thêm | - | 0 | 0 | 5 |
| kết quả | giữ | **trượt** K1 K2 K6 | **trượt** K1 K2 K6 | **trượt** K2 K5 |

- L1, L2: điều kiện nắp ấm chỉ bật đúng một ngày, 30/12, và không cứu được cả Best View Sa Pa. Quá hiếm để thành luật.
- L3 bắt thêm 6 buổi (Tà Xùa 19/11; Fansipan, Ngũ Chỉ Sơn 26/11; Fansipan 11/12; Tà Chì Nhù 15/12; Ngải Thầu Thượng 16/12), không nhầm thêm. Nhưng nó cũng khuyên đi
  nhiều hơn ở mọi nơi, nên chưa chứng minh được là biết chọn ngày: mức hơn thêm chỉ +0,004 (cận dưới -0,024), và từ tháng 12 còn kém cách cũ (0,046 so với 0,074).
  Nó không bật cho 30/12 vì dự báo không thấy nhiệt giảm.
- Chưa có phản biện độc lập: bước đó chỉ dành cho luật đã đạt.

## 5. Tiếp theo
- **Đợt 2 của L3**: chỉ nhãn mới 31/12/2026-28/02/2027, chấm một lần ngày **01/03/2027**. Lệnh nằm đầu `scripts/g0896/cham.py`; ngưỡng trong `NHAT-KY-HIEU-CHINH.md`.
- Cách đang có triển vọng hơn nhiều là luật U (đếm mặt mây từng mô hình; đợt 1 bắt 37/69 so với 9/69), chấm vòng 2 sớm nhất 15/01/2027. Đợt này cố ý không in số U trên ngày mới.
- Không thử lại ý "nắp ấm" L1, L2 cho tới khi có ít nhất 5 ngày nắp ấm khác.

## Giới hạn
- Mọi nhãn tới 30/12 đều đã được đọc trong các đợt trước, nên đây là chấm trong kho đã nhìn; đợt 2 mới là phép thử sạch.
- Người ta chủ yếu đăng khi đẹp: 154 có so với 40 không, và 33 trong 40 buổi không là ở Fansipan. Tỉ lệ báo nhầm ở nơi khác vì thế rất thô.
- Độ ẩm, chênh nhiệt, gió ở bảng mục 2 là số mô hình, không phải đo. Bảng mục 4 dùng dự báo lượt 13h hôm trước, đúng thứ app có thể biết trước.

## Nguồn
SYNOP qua ogimet.com; Open-Meteo (Single Runs lượt 06Z của GFS, ICON, UKMO; ECMWF gần phân tích); ảnh Himawari (NICT) của nghiên cứu 26/12;
bản chụp và nhãn trong `data/observations/`. Kết quả thô từng ca: `data/g0896/dot1-ket-qua.txt`. Script mô tả (trạm, ngày giống) ở nhánh `g0896-nap` của bản chép nghiên cứu trên máy anh.
