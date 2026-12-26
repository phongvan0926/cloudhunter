# Độ chính xác và lộ trình, soát ngày 26/12/2026 (phiếu gc154)

Số để riêng xem trong app: trang chủ, "App đoán đúng tới đâu?". Chi tiết tiêu chí ở `NHAT-KY-HIEU-CHINH.md` mục gc154.

## Kết luận
- App hiện tại sót nhiều: 01-26/12 chỉ khuyên đi 9 trên 69 buổi thật sự có biển mây, và không báo nhầm lần nào trong 10 buổi không có.
- Cách mới (đếm mô hình đặt mặt mây dưới chỗ đứng) bắt 37 trên 69, báo nhầm 1 trên 10. Đúng chung 24% -> 58%.
- Cách mới CHƯA vào app vì trượt 2 trong 5 điều kiện chốt trước, đều do một ca báo nhầm ở Fansipan 13/12. Chấm lại trên dữ liệu mới từ 27/12.
- Từ tối 26/12 (g5f6b) app hiện thêm một dòng "Thử nghiệm" theo cách mới, chỉ ở Fansipan và Tà Xùa, chỉ khi cách mới báo nên đi sáng mai. Kết luận chính vẫn theo cách cũ.
  Vì vậy nhãn từ 27/12 ở hai điểm này là nhãn của người có thể đã thấy cách mới; xem mục 26/12 cuối `NHAT-KY-HIEU-CHINH.md`.

## Dữ liệu thật đang có
- Người đi: 198 báo cáo, 182 điểm-ngày dùng được (163 có biển mây). 10 mục không rõ điểm, 2 ngày tự mâu thuẫn.
- Facebook tự động: 120 mục, 67 dùng được (40 có).
- Trùng giữa hai nguồn: 15 lần cùng có, 2 lần cùng không, 3 lần lệch nhau (lấy người đi).
- Gộp: 229 điểm-ngày, 185 có và 44 không, trải 80 ngày.

| Tháng | Có | Không |
|---|---|---|
| 8 | 5 | 0 |
| 9 | 3 | 2 |
| 10 | 32 | 14 |
| 11 | 52 | 18 |
| 12 (tới 26) | 93 | 10 |

- Theo điểm (có/không): Fansipan 29/35, Tà Xùa 38/6, Ngũ Chỉ Sơn 3/1, Ô Quy Hồ 3/1. Mọi điểm khác chỉ có buổi CÓ.
- Vệ tinh: 3.215 điểm-ngày kết luận được, 3.683 bị mây cao che. Ở điểm dưới 2.400 m nó thấy 0/68 buổi mà người đi xác nhận có, nên không dùng.
  Từ 2.400 m khớp người đi 34/58, chỉ để tham khảo.
- Thiên lệch chính: người ta đăng ảnh khi có mây. Vì vậy phải xem thêm "app khuyên đi bao nhiêu phần trăm ngày thường ở cùng điểm".

## Vì sao app sót
| Lý do app không khuyên đi | Học (46 ca sót) | Tháng 12 (60 ca sót) |
|---|---|---|
| Gió mạnh, cho là mây tan | 21 | 37 |
| Cho là chỗ đứng chìm trong mây | 16 | 20 |
| Mưa | 4 | 3 |
| Trời quang | 4 | 0 |
| Đứng chưa cao hơn mặt mây 100 m | 1 | 0 |

Đã thử thêm trên phần học: mô hình thống kê nhiều biến (AUC 0,70) không hơn mấy so với chỉ dùng khoảng cách tới mặt mây (0,69); thêm ECMWF không hơn; độ khô tầng 3 km giúp ít.

## Có phải đang làm chậm không
Đúng một phần. Luật tính gần như đứng yên từ tháng 9-10, và vài phép chấm (bóng 6 mô hình, H, N) đã đủ dữ liệu mà vẫn nằm chờ. Đợt này đã chấm hết.
Nhưng chờ thêm ngày không tự làm app đúng hơn. Thứ thiếu là báo cáo những buổi KHÔNG có mây: tháng 12 chỉ có 10, đều ở Fansipan.

## Lộ trình mới
1. Gom nhãn buổi KHÔNG có mây, ưu tiên ngoài Fansipan. Đây là việc quyết định tốc độ.
2. Chấm vòng 2 của cách mới khi có >= 10 buổi không và >= 30 buổi có từ 27/12, sớm nhất 15/01/2027.
3. Chạy bóng tiếp: `learner-v1`, FB_DISCOVER. Chờ đúng hẹn: H-ĐC 15/02/2027. N1 và đợt FOG mới cần >= 15 buổi không ở điểm dưới 2.400 m (mới có 6).
4. Đã bỏ: cổng agy, giả thuyết N, luật H làm căn cứ, hướng A, đổi bản tuần sang 6 mô hình. Hạ ưu tiên: HM.

## Tốc độ
Đo 26/12 bằng Chromium 390px, mở thẳng kết quả Tà Xùa 27-28/12, phản hồi Open-Meteo phát lại từ cùng một bản lưu, 10 lượt mỗi bản xen kẽ:
bản cũ trung vị 0,85 s, bản mới 0,85 s. Trang so sánh là mô-đun riêng 6,7 KB, chỉ tải khi mở.
