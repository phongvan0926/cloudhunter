# Kiểm toán độc lập toàn app: lời khuyên và bản nháp prompt (02/12/2026, phiếu g6ad9)

Anh Phong hỏi có nên đưa một AI agent chạy độc lập soát lại toàn bộ dữ liệu và thuật toán xem app đã đúng mục tiêu chưa.
Phần 1 là lời khuyên. Phần 2 là prompt. ĐÃ CHẠY 02/12 khuya (phiếu g2108, anh chọn A); kết quả: `docs/kiem-toan-ket-qua.md`.

## 1. Lời khuyên

**Nên làm, làm một lần, chỉ đọc, và chọn agent khác họ với người đã viết code.**

Vì sao nên làm:
- Từ trước tới nay agent độc lập chỉ được gọi để phản biện TỪNG lần sửa lớn (Luật cổng mục d). Chưa có ai nhìn cả hệ
  thống từ đầu so với định hướng số 1 (biển mây ở điểm đến + thời tiết/độ khó cả cung đường cho dân phượt).
- Số đo hiện tại cho thấy có vấn đề ở tầm hệ thống, không phải tầm một ngưỡng. Calibrate chạy 02/12/2026, luật đáng đi,
  riêng nguồn người đi (78 cặp): đúng có 27, BỎ SÓT 39, báo nhầm 2, đúng không 10. Tức là ngày có biển mây thật thì app
  nói "đáng đi" chưa tới một nửa số lần. Các đợt sửa lẻ gần đây (H2, M, cổng gió H, thung lũng) đều bị bác: có thể
  hướng tìm đang hẹp.
- Người viết code (Claude các phiên trước) có điểm mù chung; phiên nào cũng đọc cùng AGENTS.md nên dễ lặp cùng giả định.

Rủi ro và cách chặn:
1. **Agent nói chung chung, bịa khí tượng** (như bản dự báo LLM anh gửi tối 02/12, xác suất 80-88% không có phép tính).
   -> Bắt mọi phát hiện kèm `tệp:dòng` hoặc lệnh đã chạy + kết quả; tách rõ "đã đo" và "đoán".
2. **Agent tự sửa code / chỉnh ngưỡng cho vừa kho** -> chạy trên bản clone riêng, cấm sửa, cấm commit. Kết quả chỉ là
   báo cáo; việc sửa vẫn đi qua Luật cổng như cũ.
3. **Ăn hạn mức Open-Meteo của IP nhà** (job chụp đêm dùng chung) -> cấm gọi Open-Meteo; dữ liệu đã có sẵn trong
   `data/observations/` và các bản thô replay. Cấm gọi LLM gắn nhãn.
4. **Bị dẫn dắt bởi kết luận của mình** -> prompt chỉ đưa mục tiêu, luật và chỗ để dữ liệu, KHÔNG đưa giả thuyết của
   mình (FOG bỏ sót, cổng gió...). Agent tự chạy calibrate và tự đọc số.
5. **Tốn token** -> giới hạn phạm vi: engine + luật đáng đi + nguồn nhãn + cung đường + kiểm thử. Không soát UI/a11y,
   không soát AI viết lời bình.

Chọn agent (sửa 02/12 khuya, phiếu g8514, sau khi anh Phong hỏi "không mua Codex thì làm thế nào"):
- **Khuyên dùng: Gemini 4 Neon (xhigh) qua agy, hộp `pro2`.** Khác họ mô hình với Claude, không tốn thêm tiền (gói AI Pro
  đang có). Đo 02/12 `hop.sh usage pro2`: nhóm Gemini còn 89% tuần, 86% cửa sổ 5 giờ; nhóm Claude/GPT trong hộp còn 0%.
  Bản trước ghi "không giao agy" là chặt quá: agy có tham gia viết một phần (đợt engine-2.8.3 tháng 9 nhận lại việc agy
  làm dở, cổng bóng `agyCloudSea.ts`), nên chỗ đó báo cáo phải đọc dè hơn; phần lớn commit gần đây là Claude.
  Chạy phiên mới trên clone sạch, không nối hội thoại cũ.
- **Codex gói Free:** trang https://chatgpt.com/codex/pricing/ (đọc 02/12) ghi Codex có trong gói Free nhưng không ghi số
  hạn mức và không nói rõ có dùng được CLI không; nguồn bên thứ ba nói trái nhau. Trên máy `codex exec --profile paid`
  ngày 02/12 trả 401 "access token could not be refreshed": anh phải đăng nhập lại mới thử được. Chưa đo gói Free.
- Phiên Claude mới: cùng họ với người viết code, chỉ nên làm ý kiến thứ hai.

Sau khi có báo cáo: phiên CloudHunter đọc, tự kiểm lại từng phát hiện bằng lệnh (không tin nguyên văn), xếp thành ba
loại: (a) lỗi dữ liệu/lỗi đo -> sửa ngay như tinh chỉnh nhỏ; (b) đề xuất đổi engine -> đăng ký trước + Luật cổng;
(c) sai lệch với mục tiêu sản phẩm -> đưa anh quyết.

## 2. Bản nháp prompt (dán nguyên cho agent)

```
Bạn là người kiểm toán độc lập cho app CloudHunter (dự báo biển mây cho núi cao Việt Nam). Bạn kết hợp ba vai:
nhà khí tượng vi khí hậu vùng núi, nhà khoa học dữ liệu chuyên đánh giá dự báo, và người phượt xe máy thật.

MỤC TIÊU APP (lời chủ dự án, nguyên văn): "định hướng đây là app cho dân du lịch, phượt muốn check các điều kiện
thời tiết đặc biệt là biển mây và độ khó về mặt thời tiết, khí hậu của cung đường đi".
Ba nguyên tắc cứng của dự án: con số do code tính, AI chỉ viết lời; không bao giờ bịa dữ liệu (thiếu thì nói thiếu);
mọi nguồn dữ liệu phải dán nhãn.

CÂU HỎI CẦN TRẢ LỜI:
A. Mục tiêu: một người phượt mở app tối nay định đi sáng mai thì app có trả lời đúng câu họ cần không
   (đi đâu, có biển mây không, đường đi khó/nguy hiểm thế nào, chắc chắn bao nhiêu)? Chỗ nào app trả lời câu khác,
   hoặc che mất câu trả lời chính?
B. Thuật toán biển mây (services/cloudScoreEngine.ts và các tệp nó gọi): cơ chế vật lý có hợp lý không, có giả định
   nào sai, cổng nào có thể đang chặn nhầm. Chạy `npx vite-node scripts/calibrate.ts` và tự đọc số: app đúng/sai thế
   nào theo từng nguồn sự thật (người đi, Facebook, vệ tinh), theo trạng thái, theo vùng. Lỗi lớn nhất đến từ đâu?
C. Dữ liệu và phép đo: nhãn sự thật có thiên lệch chọn mẫu không (ai báo, báo ngày nào), vệ tinh có đo được biển mây
   thấp không, có rò rỉ (dùng dữ liệu sau thời điểm dự báo) không, bản chụp có thật sự đóng băng trước rạng sáng không,
   cách chấm có đếm hai lần cùng một ngày không. Có chỗ nào vi phạm "không bịa dữ liệu" không (số mặc định, fallback ngầm).
D. Cung đường (services/routeService.ts, stormService.ts, slideService.ts, climateService.ts): ngưỡng có nguồn không,
   có thiếu rủi ro quan trọng với xe máy vùng núi không (sương mù trên đèo, băng giá, đường đất sau mưa, tầm nhìn...).
E. Kiểm thử: bộ test (`npm test`) có bảo vệ đúng thứ quan trọng không, hay chỉ khoá hành vi hiện tại?

ĐỌC TRƯỚC: AGENTS.md, README.md, NHAT-KY-HIEU-CHINH.md (lịch sử các lần sửa và các giả thuyết đã bị bác),
docs/ (mục lục ở AGENTS.md), data/observations/ (bản chụp dự báo theo ngày, nhãn người đi, Facebook, vệ tinh).

LUẬT BẮT BUỘC:
1. CHỈ ĐỌC. Không sửa tệp nào trong repo, không commit, không push. Ghi duy nhất một tệp báo cáo ở ngoài repo.
2. Không gọi Open-Meteo hay API thời tiết nào, không gọi LLM để gắn nhãn. Chỉ dùng dữ liệu đã có trong repo và lệnh
   npm/vite-node chạy trên dữ liệu đó (script nào sẽ gọi mạng thì đọc code thay vì chạy).
3. Mọi phát hiện phải có bằng chứng: `tệp:dòng`, hoặc lệnh đã chạy kèm kết quả. Ghi rõ "ĐÃ ĐO" hay "ĐOÁN".
   Không có bằng chứng thì đưa vào mục "nghi ngờ chưa kiểm", không đưa vào phát hiện.
4. Không đề xuất chỉnh ngưỡng để khớp đúng các ca đã biết (overfit). Đề xuất đổi engine phải kèm cách đo trước khi
   nhìn kết quả và số ca tối thiểu cần có.
5. Các giả thuyết đã bị bác trong NHAT-KY-HIEU-CHINH.md: nếu bạn muốn đề xuất lại, phải nói rõ khác gì lần trước.
6. Nói cả điều app đang làm ĐÚNG, để không ai sửa hỏng chỗ đang tốt.

ĐẦU RA (tiếng Việt, một tệp markdown):
- Tóm tắt 10 dòng: app đang đạt mục tiêu tới đâu.
- Bảng phát hiện xếp theo mức hại cho người dùng (nghiêm trọng / vừa / nhỏ): mô tả, bằng chứng, ĐÃ ĐO/ĐOÁN,
  hệ quả cho người phượt, đề xuất, cách đo để biết đề xuất có đúng.
- Ba việc nên làm trước nhất, mỗi việc kèm số chứng minh đáng làm.
- Danh sách những gì bạn CHƯA kiểm (kèm tên tệp/phần), để người sau biết độ phủ.
```

Cách đã chạy (thêm: bỏ remote của clone; `bwrap --dev-bind / / --ro-bind <hosts> /etc/hosts` chặn Open-Meteo; agy `--settings` request-review nên lệnh nằm trong sandbox không mạng; unit user `systemd-run`): `git clone` repo ra thư mục tạm riêng, chạy agent đã chọn trong đó với prompt trên,
báo cáo ghi ra `~/Desktop/BDS/CloudHunter/tep-gui/kiem-toan-<ngày>.md` để phiên CloudHunter soát.
