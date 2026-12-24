# Thẻ "biển mây diện rộng" có cứu được các buổi app bỏ sót không (phiếu g0f3a, 24/12/2026)

Câu hỏi: thẻ diện rộng (luật H, `services/wideSea.ts`) có đáng tin để SAU NÀY đổi lời báo từng điểm từ "không đáng đi" sang
"có khả năng có biển mây" không. Phiếu này CHỈ ĐẾM: không đổi engine, chữ, cờ, không deploy.

## 0. Đã có ai đếm chưa
Chưa. Tra SO-TAY, NHAT-KY, `docs/ca-thuc-dia-thang-10.md`, `docs/tong-hop-ca-va-hoc-tu-du-lieu.md` ngày 24/12: các phép gần nhất là
- Luật H được đăng ký trước (NHAT-KY 05/12, g737d) để chấm chuyện khác: "ngày thẻ bật có phải ngày diện rộng không", một lần 15/02/2027
  hoặc khi >= 8 ngày bật có nhãn. Phép đếm này KHÔNG thay lần chấm đó, không đổi ngưỡng 45/50, và không được dùng để sửa H trước ngày đó.
- `docs/ca-thuc-dia-thang-10.md` (nghiên cứu g9518) đo các đặc trưng thời tiết khác theo ngày diện rộng, và cảnh báo sau 20/10 có 89% ngày là
  diện rộng nên số dễ đẹp giả.

## 1. Ngưỡng (viết và commit TRƯỚC khi ghép thẻ với nhãn)
Điều đã biết trước khi viết, nói thật: đã thấy thẻ bật/tắt từng ngày 07-24/12 trong bản chụp; đã biết 13/12 và 24/12 vừa bật vừa có biển mây;
đã biết 97/134 buổi bỏ sót và 39 buổi "không có" (33 ở Fansipan). CHƯA ghép thẻ với danh sách buổi nào.

**Mẫu.** Như `scripts/fog-count.ts`, chốt tới 23/12/2026: người đi + Facebook có bản chụp trước 04:00. Ngày 24/12 đẻ ra câu hỏi nên không tính.

**Trạng thái thẻ, theo thứ tự:** (a) BẢN CHỤP THẬT: `wideSea` của ngày D trong bản chụp ngày D. (b) DỰNG LẠI: ngày không có bản chụp thật thì lấy
lần chạy ECMWF 00Z của ngày D-1 (7h sáng hôm trước, luôn có trước 19:30) ở kho Open-Meteo Single Runs, đưa qua đúng hàm `wideSeaDay`.
Không dùng `historical-forecast` vì nó ghép các lần chạy muộn hơn tối hôm trước. (c) Không dựng được: KHÔNG BIẾT, đếm riêng.
Kiểm phép dựng lại: dựng cả các ngày có bản chụp thật rồi so bật/tắt; khớp dưới 80% thì phần dựng lại chỉ để tham khảo.

**Cửa sổ quyết định:** ngày SAU 20/10 (đúng mùa thẻ sẽ được dùng; trước đó in riêng). In thêm phần từ 06/12, vì luật H nghĩ ra sau khi xem 05/12
nên các ngày tới 05/12 là trong mẫu.

**Đáng tin khi đủ cả bốn, trong cửa sổ quyết định:**
| Mã | Điều kiện | Vì sao |
|---|---|---|
| T1 cứu được | thẻ bật ở >= 50% số BUỔI bỏ sót và >= 50% số NGÀY có buổi bỏ sót | cứu chưa tới nửa thì không đáng thêm một lời báo nữa |
| T2 không bật bừa | thẻ bật <= 50% tổng số ngày lịch biết trạng thái | bật quá nửa số ngày thì gần như lời nói suông |
| T3 ít bật nhầm | ở NGÀY có người xác nhận không có và không ai báo có: thẻ bật <= 30%, và cận trên khoảng tin 95% (Wilson) <= 50% | người đi mất cả đêm đường; lời "có khả năng" được sai nhiều hơn "đáng đi" nhưng không được tệ bằng tung đồng xu |
| T4 có phân biệt | tỉ lệ bật ở ngày CÓ trừ tỉ lệ bật ở ngày KHÔNG >= 25 điểm phần trăm | T1 đạt mà ngày không mây cũng bật như vậy thì thẻ không nói lên gì |

**Đủ mẫu để xét T3, T4:** >= 10 NGÀY "không có" (biết trạng thái thẻ), và không quá 2/3 trong đó chỉ dựa vào một điểm. Mười ngày là mức tối thiểu để
cận trên 50% có thể đạt được mà vẫn cho phép sai 1 ngày; điều kiện một điểm là vì biết trước nhãn "không" dồn về Fansipan, trong khi
lời báo sẽ áp cho mọi điểm.

**Kết luận, chọn một:**
- KHÔNG ĐÁNG TIN: T1 hoặc T2 trượt (hai điều này không cần nhãn "không có"), hoặc đủ mẫu mà T3 hay T4 trượt.
- CHƯA ĐỦ MẪU: T1, T2 đạt nhưng thiếu mẫu cho T3, T4.
- ĐÁNG TIN: đủ mẫu và đủ bốn điều. Khi đó cũng chỉ viết đề xuất, chờ anh quyết.
Không đổi ngưỡng sau khi đếm. Không suy "không có mây" từ chỗ không ai báo.
