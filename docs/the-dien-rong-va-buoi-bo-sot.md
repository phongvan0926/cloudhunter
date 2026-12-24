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

## 2. Kết quả (đếm một lần 24/12/2026, ngưỡng ở commit 0ecfa6c)
**Kết luận: KHÔNG ĐÁNG TIN để dùng vào việc này**, vì trượt T1: sau 20/10 thẻ chỉ bật ở 26/86 buổi app bỏ sót (30%), cần 50%.
Chạy lại: `npx --no-install vite-node scripts/wide-card-count.ts` (0 gọi mạng).

**Nguồn trạng thái thẻ:** 124 ngày 22/08 - 23/12 = 17 ngày bản chụp thật + 107 ngày DỰNG LẠI (`data/wide-card-rebuilt.json`) + 0 ngày không biết.
Dựng lại thử trên 17 ngày có bản chụp thật: khớp bật/tắt 17/17. Mọi ngày tới 06/12 là dựng lại (06/12 bản chụp hỏng vì 429).

| Thẻ bật trên... | Cả kho | Tới 20/10 | **Sau 20/10** | Từ 06/12 (ngoài mẫu H) |
|---|---|---|---|---|
| buổi app bỏ sót | 26/97 (27%) | 0/11 | **26/86 (30%)** | 17/41 (41%) |
| ngày có buổi bỏ sót | 11/49 (22%) | 0/9 | **11/40 (28%)** | 6/16 (38%) |
| buổi app báo trúng | 9/37 (24%) | 2/13 | **7/24 (29%)** | 4/8 |
| ngày có buổi báo trúng | 8/23 (35%) | 1/5 | **7/18 (39%)** | 4/6 |
| ngày có người báo CÓ | 12/55 (22%) | 1/12 | **11/43 (26%)** | 6/16 (38%) |
| buổi báo KHÔNG có mây | 3/39 (8%) | 0/8 | **3/31 (10%)** | 3/10 |
| ngày CHỈ có báo KHÔNG | 0/16 | 0/6 | **0/10** | 0/2 |
| mọi ngày lịch | 13/124 (10%) | 2/60 (3%) | **11/64 (17%)** | 6/18 (33%) |

Số "không biết" bằng 0 ở mọi ô. Một ngày có thể vừa có buổi bỏ sót vừa có buổi báo trúng.

| Tiêu chí | Kết quả sau 20/10 |
|---|---|
| T1 cứu được >= 50% | **TRƯỢT**: 30% số buổi (khoảng tin 22-41%), 28% số ngày (16-43%); cả hai cận trên đều dưới 50% |
| T2 bật <= 50% số ngày | đạt: 17% |
| T3 ít bật nhầm | đạt về số (0/10, cận trên 28%) nhưng THIẾU MẪU |
| T4 phân biệt >= 25 điểm | đạt sát (26 điểm) nhưng THIẾU MẪU |
| Đủ mẫu "không có" | **thiếu**: đủ 10 ngày, nhưng 8/10 chỉ dựa vào Fansipan (mức cho phép 2/3) |

**Đọc cho đúng:**
- Thẻ không bật bừa: nó bật ít. Trong 11 ngày bật sau 20/10, ngày nào cũng có người báo biển mây ở ít nhất một nơi. Nhưng 43/64 ngày trong mùa vốn đã có
  người báo, và ngày không ai báo không phải ngày không có mây, nên đây chưa phải bằng chứng thẻ đoán giỏi.
- Thẻ nói về CẢ VÙNG, không nói về từng điểm: cả 3 buổi "không có mây" rơi vào ngày thẻ bật (13, 14, 18/12) đều ở Fansipan, trong khi nơi khác có mây.
- Thẻ không nhắm vào chỗ app yếu: nó bật ở buổi app bỏ sót (30%) ngang với ở buổi app báo trúng (29%).
- 29 ngày có buổi bỏ sót mà thẻ tắt: 21 ngày chỉ vì trên cao ẩm (RH700 >= 50%), 6 ngày chỉ vì mây thấp chưa đủ 45%, 2 ngày cả hai. Luật H vốn chỉ
  bắt một kiểu ngày. ĐỪNG nới ngưỡng theo số này: nới rồi chấm lại trên cùng kho là chỉnh cho vừa đáp án.
- Phần từ 06/12 cao hơn (41%) nhưng vẫn dưới 50%, và chỉ có 16 ngày.
- Ca 24/12 (thẻ bật, app sót) đẻ ra câu hỏi nên không tính. Nó là ca đẹp chứ không phải ca điển hình.

**Hệ quả:** không viết đề xuất đổi lời báo từng điểm. Luật H giữ nguyên, vẫn chấm theo đăng ký 05/12 (15/02/2027 hoặc khi >= 8 ngày bật có nhãn, tính từ 06/12);
bảng trên đã nhìn trước một phần dữ liệu của lần chấm đó, lúc chấm phải ghi rõ điều này. Muốn đo được chiều bật nhầm thì cần báo cáo
"lên mà không có mây" ở các điểm khác Fansipan.
