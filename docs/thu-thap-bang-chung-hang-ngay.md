# Thu bằng chứng biển mây hằng ngày trên diện rộng (phiếu gb9be, 23/11/2026)

## Vấn đề (có số)
- Nhãn hằng ngày hiện chỉ đến từ 2 nguồn Facebook cố định (Tà Xùa, Fansipan) + vệ tinh + anh báo tay.
  Calibrate 23/11: 54 cặp người đi, 26 cặp Facebook, 1876 cặp vệ tinh trên 59 điểm.
- Ngày 23/11 có biển mây ở Pa Phách, Best View Sa Pa, Tà Xùa và (theo anh) Hang Kia - Pà Cò, nhưng
  chỉ 2 điểm có nhãn, và nhãn nào cũng phải anh tự đi tìm. Lớp ca khó (cổng FOG, ca bỏ sót) thiếu nhãn
  người nên không đo được (xem kết quả g9214).

## Đã thử 23/11/2026 khoảng 13:00-13:30 (đã đo, mỗi đường một lượt)
| Đường | Kết quả |
| :--- | :--- |
| curl DuckDuckGo HTML | 0 kết quả (bị chặn) |
| curl Bing | 10 kết quả lạc đề (từ điển Cambridge), không dùng được |
| Playwright headless thường -> Google | CAPTCHA "lưu lượng bất thường" ngay lượt đầu |
| WebSearch của Claude (lọc facebook.com) | Chỉ ra trang giới thiệu/video CŨ, không có bài hôm nay. Dùng được để TÌM TRANG NGUỒN, không dùng được để lấy tin trong ngày |
| Ô tìm kiếm Facebook (hồ sơ Cloak quét, lọc "bài mới") | Ra bài mới nhất của cả Facebook bất kể liên quan (tarot, spa...): vô dụng |
| **Google trong hồ sơ Cloak quét (đã đăng nhập)** | **5 truy vấn, 0 CAPTCHA, 7-9 kết quả mỗi truy vấn**, có bài trong ngày: Best View Sa Pa 23/11, Tà Xùa "6h00 ngày 23/11/2026", Fansipan "thời tiết 23/11/2026 ... trời trong", Na Ngoi "sáng nay bồng bềnh mây", nhóm SAPA/Tà Xùa/Mộc Châu review "sáng nay săn mây thành công" |

## Bẫy đã thấy trong lượt thử
- Đoạn trích Google ghép chữ của NHIỀU bài/bình luận khác ngày (một kết quả "Tà Xùa 21-22/11" kèm câu "sáng nay (3/12)").
  "x giờ trước" là lúc Google thấy trang, không chắc là giờ đăng. => Đoạn trích KHÔNG phải nhãn; chỉ là danh sách ứng viên.
- Nhiều kết quả là quảng cáo tour, hỏi đường, rao vặt có chữ "săn mây". Bài quảng cáo có lợi khi nói "có mây".
- Hang Kia - Pà Cò 23/11: 1 truy vấn không ra bài trong ngày nào (chỉ quảng cáo tour, bài cũ). Không có nghĩa là không có mây.

## Đề xuất (chờ anh chọn, xem thẻ hỏi trên Trạm)
Mở rộng bộ thu `cloudhunter-mxh` (đã có: Cloak, bóc bài có giờ đăng thật, gắn nhãn bằng ảnh có dấu giờ, nhập kho bằng `import-fb-auto.ts`), không dựng hệ mới:
1. **Khám phá** (mỗi tối, sau 20:30): 6-8 truy vấn Google trong hồ sơ Cloak quét, nhịp 35-60 giây, dạng
   `site:facebook.com "biển mây" after:<hôm qua>` + tên vùng (Sa Pa, Tà Xùa, Mộc Châu/Pa Phách, Hang Kia, Y Tý, Hà Giang...).
   Ra danh sách ứng viên (url, đoạn trích), khử trùng lặp. Gặp CAPTCHA thì dừng lượt, báo, không thử vòng.
2. **Xác minh**: mở tối đa 15 bài/ngày bằng chính bộ bóc hiện có để lấy giờ đăng thật + ảnh; gắn nhãn bằng
   quy tắc v2 hiện tại (ảnh có dấu giờ là chính, chữ chỉ tham khảo, bài khác ngày bỏ).
3. **Gán điểm**: so chữ với `aliases` của thư viện (`data/spots.json`); không khớp thì vào danh sách "chỗ có biển mây
   nhưng chưa có điểm" để xét thêm điểm theo quy tắc 8 (cần toạ độ xác minh).
4. **Nhập kho như nguồn riêng** (`source: FB_TIM`), chấm TÁCH khỏi FB cố định ít nhất 2 tuần rồi mới gộp vào calibrate;
   ngưỡng độ tin vẫn `FB_MIN_CONFIDENCE`, không chỉnh theo kết quả.
5. Nhánh phụ không rủi ro: dùng các nhóm review cố định (SAPA/Tà Xùa/Mộc Châu "tất tần tật") làm thêm nguồn trong `nguon.json`.

Rủi ro: hồ sơ Cloak quét mở thêm ~15 bài + 6-8 lượt Google/ngày (hiện mở 2 trang/ngày): tăng nguy cơ Facebook/Google
nghi bot. Khoá nick là quyết định của anh (luật chung). Chi phí tiền: 0 (gói Claude sẵn có cho bước gắn nhãn ảnh).

## Quyết định (anh Phong, 23/11/2026, thẻ q4c0b): chọn A
Làm đủ bước khám phá; nếu Facebook đòi đăng nhập thì dùng hồ sơ vẫn quét Facebook (cloak-r02, đã đăng nhập).
Đã dựng `kham_pha.py` trong bộ thu (ngoài repo) ở CHẾ ĐỘ BÓNG, gắn vào lượt 20:30. Lượt thử 23/11 13:30:
8 truy vấn trong hồ sơ Cloak không CAPTCHA, ra 14/23/19/21/23/15/6/23 bài FB; mở 4 bài đều lấy được giờ đăng thật
(06:33-09:56 ngày 23/11) và ảnh chụp màn hình bài. Chưa gắn nhãn, chưa nhập calibrate: xét sau 1 tuần bóng.


## Nâng cấp 30/11/2026 (phiếu g148e): mở nhiều hơn, gắn nhãn, lọc bài bán hàng

Đo trước khi nâng: 29/11 có 80 ứng viên Google, các nơi anh Phong thấy có biển mây sáng 29/11 (Mẫu Sơn, SAMU, đồi Mộc Sương,
Lau Camping Phình Hồ, Mí Pó là reel) đã nằm trong danh sách nhưng không được mở (trần 15 bài, bỏ reel). Nhãn tay 45 bài đã mở
23/28/29-11 (agent độc lập): 13 tại chỗ trong ngày, 9 bán hàng, 16 tổng hợp tin, 3 không liên quan, 4 không đọc được.
- Bộ thu: 16 truy vấn cố định (thêm 8 chuỗi vùng OR), <= 36 bài/ngày, mở cả reel/video, không mở lại bài đã mở trong 7 ngày.
- Gắn nhãn `gan_nhan_kham_pha.py`: LLM chỉ mô tả, CỔNG BẰNG CODE quyết (chi tiết README bộ thu, bước 1c). Dấu hiệu bán hàng/ảnh cũ
  đo trên mẫu: số điện thoại/Zalo, "inbox/ib/lh", giá ("1.790k"), "combo", "lịch trình 2N2Đ", tên trang Tour/Travel/Homestay,
  tít câu view ("đang viral", "tiên cảnh"), ảnh ghi nguồn người khác ("Cre:"), ảnh AI, thời gian mơ hồ ("mùa săn mây", "cuối tháng").
  Dấu hiệu tốt: ngày/giờ cụ thể trong chữ hoặc in trên ảnh, check-in "tại ...", "sáng nay" khớp giờ đăng buổi sáng.
- Nhập: `scripts/import-fb-discover.ts <nhan-kham-pha.json>` -> `data/observations/fb-discover-reports.json`. NGUỒN BÓNG:
  calibrate in riêng (đáng đi trên riêng nguồn này + độ khớp với người đi/FB_AUTO và với vệ tinh), không trộn vào số chính.
  Luật thăng hạng chốt trước (`scripts/fb-discover.ts` DISCOVER_PROMOTE, NHAT-KY 30/11): >= 15 cặp trùng, khớp >= 85%, >= 5 ngày.
- Địa danh có biển mây ngoài thư viện gom ở `dia-danh-moi.json` của bộ thu (gợi ý thêm điểm, phải xác minh theo luật 8).

## Thu nhãn ÂM (12/12/2026, phiếu g78e5, anh Phong nhờ)
Vấn đề: mọi truy vấn khám phá đều chứa "biển mây" nên gần như chỉ ra ngày CÓ biển mây; chưa có mẫu ngày mù trùm/âm u như chiều 12/12 ở Tam Đảo (bài VQG Tam Đảo: "không mưa, sương mù dày đặc").
Sửa ở bộ thu (ngoài repo, `cloudhunter-mxh/kham_pha.py`, bản cũ `.bak-20261212`): thêm 4 truy vấn cố định (20 truy vấn, trần bài 36 -> 44): "không có biển mây", "sương mù dày đặc" + vùng,
"săn mây thất bại"/"mây mù không thấy gì", "thời tiết hôm nay" + mưa/sương mù/âm u. Bộ gắn nhãn đã có `seaLevel` NONE (không mây dưới chân) và AT_EYE (trong mây), nên không đổi luật nhãn/cổng.
Chưa đo: số bài âm thật mà 4 truy vấn này gom được (chạy lần đầu 20:30 tối 12/12; xem `kham-pha/2026-12-12/ung-vien.json`). Bài âm vẫn đi qua cổng chứng cứ ngày như bài dương; nguồn vẫn là BÓNG FB_DISCOVER, không vào số chính.

## Cổng v2 và mở rộng (14/12/2026, phiếu gf580, anh Phong duyệt)
Đo trước: 617 bài khám phá chỉ ra 7 nhãn đủ tin; 350 bài bán hàng/tổng hợp bị loại dù có bài ghi rõ ngày. Nay bài loại đó được dùng khi ghi rõ ngày (code đọc, không tin LLM),
thêm 7 truy vấn (6 nơi + homestay/tour có ngày), trần mở 52 bài/đêm, và nhãn khám phá đủ tin cũng kích phiếu nhập. Luật đăng ký: NHAT-KY-HIEU-CHINH.md 14/12. Vẫn là nguồn BÓNG.

## Trang công khai đọc không đăng nhập (14/12/2026, gdf1f)

Anh Phong duyệt mở rộng nguồn, nhịp chậm. Bộ thu (ngoài repo) đọc thêm 15 trang công khai quanh miền Bắc (và Măng Đen),
không dùng nick nào: 6 trang mỗi đêm, 9 trang luân phiên, cách nhau 25-40 giây, chỉ lấy bài 3 ngày gần nhất có chữ mây/sương.
Bài đi chung cổng gắn nhãn và cùng nguồn bóng FB_DISCOVER, không đổi luật thăng hạng. Lượt đầu: 10 trang đọc được 83 bài,
9 bài mới có mây; nhóm Facebook đòi đăng nhập (3/3) nên bỏ khỏi danh sách, không tìm cách vượt.
Giới hạn: nhiều trang là nơi kinh doanh, chỉ đăng ngày đẹp, nên nhãn nghiêng về phía CÓ mây; không đăng không phải bằng chứng là không mây.
Chưa có trang dùng được cho Pha Luông, Pù Luông, Phia Oắc/Cao Bằng, Sìn Hồ.

## Mở rộng ra ngoài Facebook (27/12/2026, phiếu g521f)

Anh Phong muốn thôi phải thêm tin bằng tay. Đo trước khi sửa, lấy 103 tin anh thêm tay từ 23/11 đến 27/12 làm bộ đối chiếu:
máy tự tìm lại được 38 tin (36,9%). Trong 65 tin sót: 31 tin không hiện trong kết quả tìm, chủ yếu vì tên điểm không nằm trong truy vấn;
14 tin đã thấy nhưng vượt trần số bài mở; 14 tin chỉ tìm ra nơi gần đó; 6 tin bị cổng lọc loại vì là bài tổng hợp hoặc bán hàng không ghi ngày.

- **Facebook:** thêm lượt trưa tìm theo TÊN từng điểm trong thư viện (37 truy vấn), song song với lượt tối cũ. Một bài lỗi mạng không còn làm hỏng cả lượt.
- **Ngoài Facebook, đang quét:** YouTube và Shorts, báo điện tử và báo tỉnh (Google News, Bing News), Threads, TikTok, Instagram. Hai nguồn cuối tìm qua Google; giờ đăng đọc từ chính mã bài.
- **Đối chiếu riêng:** ảnh vệ tinh Himawari, không gộp vào số tin.
- **Đã thử mà bỏ:** danh sách và lý do nằm trong bảng nguồn của app (`nguonBo`).

Bốn hạng tin: đủ tin (rõ nơi, có bằng chứng ngày chụp, qua cổng `cong()`, độ tin >= 0,6); chỉ rõ ngày đăng (hiện để xem, KHÔNG là bằng chứng); không rõ ngày (để riêng ở bộ thu); bỏ.
Bài trùng gộp theo mã bài và theo (điểm, ngày). Nguồn đòi đăng nhập hoặc hỏi xác minh thì dừng lượt đó và ghi "Hỏng" kèm lý do, không tìm cách vượt.

Tỉ lệ tìm lại sau khi sửa có hai số, không trộn: số chạy thật đếm từ 28/12, và số chạy lại cách tìm mới trên các ngày cũ (chỉ để tham khảo, vì cách tìm được sửa sau khi đã xem các ca sót đó).

### 28/12/2026: giờ đăng Facebook từng đọc nhầm bài, đã vá (g521f)

Bộ thu cũ lấy `creation_time` đầu tiên trong trang. Có lúc Facebook nhét bài gợi ý lên trước, nên bốn bài khác nhau cùng ra 28/12 05:55 dù bài thật đăng từ 23 đến 28/11.
Nay giờ phải đi liền mã của đúng bài đang mở (`"post_id":"X","creation_time":N`). Không khớp mã mà trang có nhiều bài thì ghi là không có giờ, và cổng loại bài đó; không đoán.
Reel, ảnh và video không có cặp này nên vẫn lấy giờ đầu trang; mới đối chiếu 2 bài, đều khớp.

`soat_gio.py` (bộ thu) mở lại bài viết đã thành bằng chứng, 35 bài mỗi đêm cho tới hết. Bài đổi ngày thì cất nhãn cũ và gắn lại; giờ cũ giữ ở `gio_dang_cu`.
Cùng đợt: thêm một câu hỏi về video trực tiếp ở cả hai lượt, và tin mà bộ gắn nhãn ghi "không rõ nơi" thì không hiện trong bảng của app.

Số đo 28/12: mở lại 51 bài viết đang làm bằng chứng (8 bài trùng giờ với bài khác, 43 bài mới nhất), cả 51 đúng giờ. Lỗi mới chỉ thấy ở 8 bài của đợt chạy lại tối 27 và sáng 28/12. Còn 121 bài chưa soát.

Chạy lại cách tìm mới trên kỳ 23/11 - 27/12, chấm sau khi sửa giờ: 50/103 = 48,5% (trước khi sửa cách tìm là 38/103 = 36,9%). Đây là số ước, không thay số chạy thật đếm từ 28/12.
53 tin còn sót: 15 đã thấy mà chưa mở, 13 Google không trả bài đúng ngày, 13 chỉ ra nơi gần đó, 12 bị cổng loại (chủ yếu bài bán hàng hoặc tổng hợp không ghi ngày).

## Theo dõi 3 ngày đầu chạy theo lịch, 28-30/12/2026 (ga2ed, đo 30/12 23:35)

Các lượt 12:30 và 20:30 của ba ngày, không ai thêm tay. Mỗi ô: tin đủ tin / tin chỉ rõ ngày đăng, đếm theo ngày quét, chỉ tin rõ nơi.

| Nguồn | 28/12 | 29/12 | 30/12 |
|---|---|---|---|
| TikTok | 6 / 10 | 3 / 9 | 4 / 3 |
| Instagram | 3 / 10 | 3 / 5 | 1 / 3 |
| Threads | 0 / 0 | 3 / 0 | 2 / 2 |
| YouTube | 0 / 5 | 0 / 3 | 0 / 0 |
| Báo điện tử, báo tỉnh | 0 | 0 | 0 |

- Đủ tin cả 3 ngày quét: TikTok và Instagram. Nguồn thứ ba là Threads nếu đếm theo ngày THẤY MÂY (đủ tin cho 28, 29, 30/12); đếm theo ngày quét thì Threads chưa có ở 28/12.
  Instagram thì ngược lại: đủ tin ở cả 3 ngày quét, nhưng theo ngày thấy mây chưa có tin 30/12. Muốn chắc theo cả hai cách đếm cho Threads thì xem lượt 31/12.
- YouTube chỉ ra tin rõ ngày đăng; báo gần như không đăng tin cùng ngày. Đã soát lý do loại: chủ yếu bài tổng hợp, bán hàng không ghi ngày hoặc không liên quan, nên không nới cổng.
- Đường dẫn: mở từng đường dẫn tin mới từ 28/12 (đọc trang công khai, không đăng nhập), mở được hết.
- Lỗi đã vá: tin mà bộ gắn nhãn ghi "không rõ nơi" trong ngoặc ("Đà Lạt (đồi thông, không ghi rõ điểm)") vẫn lọt vào bảng. Bảng đẩy lúc 23:32 không còn dòng nào.
- Đối chiếu với dự báo (`calibrate.ts`, mục "web khám phá"): 13 nhãn, **7 cặp** đủ tin có bản chụp, 3 ngày độc lập. App không khuyên đi ở cả 7 (bỏ sót 7).
  Khớp có/không với người đi + FB_AUTO 4/4 ở 2 ngày, chưa đủ để thăng hạng (cần >= 15 cặp, >= 85%, >= 5 ngày); vẫn là nguồn bóng.
- Gộp trùng: 0 cặp (điểm, ngày) lặp trong `web-discover-reports.json`. Tin không rõ ngày: 0 tin lọt vào nhãn.
- Tỉ lệ máy tự tìm lại tin anh thêm tay, số chạy thật từ 28/12: 4/7 (mẫu còn rất nhỏ).

### Chốt lại theo ba ngày quét liền 29, 30, 31/12/2026 (g68d3, đo 01/01/2027 00:15)

Chỉ đếm tin ĐỦ TIN (có ngày thấy mây, rõ nơi, có đường dẫn), theo ngày quét, gồm cả lượt trưa và tối. Không ai thêm tay.

| Nguồn | 29/12 | 30/12 | 31/12 |
|---|---|---|---|
| TikTok | 3 | 4 | 8 |
| Threads | 3 | 2 | 3 |
| Instagram | 3 | 1 | 1 |

- **Đạt:** cả ba nguồn đều có ít nhất 1 tin mỗi ngày trong ba ngày liền, nên không thêm câu tìm và không đổi cổng lọc. Ngày 28/12 Threads vẫn là 0, không bù được.
- Mở lại cả 28 bài: 28/28 còn mở được. Với TikTok phải đọc mã trạng thái trong trang (`webapp.video-detail`): mã HTTP và oEmbed trả "được" cả với mã video bịa.
- Chỗ mỏng: Instagram 30/12 và 31/12 mỗi ngày đúng 1 tin, đều ở điểm ngoài thư viện (Hòn Bồ, Nha Trang). Ba bài Đồi Bò quét 29/12 trên ba mạng là cùng một buổi 28/12, nên số tin không phải số buổi độc lập.
- Ngày 31/12 lần đầu YouTube (2) và báo điện tử (1) có tin đủ tin.
- Tỉ lệ máy tự tìm lại tin anh thêm tay, số chạy thật 28-31/12: 6/13 = 46%. Vẫn còn hơn nửa số tin máy chưa tự thấy.

### Vì sao máy còn sót tin anh thêm tay, và đã sửa gì (g633f, 01/01/2027)

Đo lại 28-31/12 lúc rạng sáng 01/01: 16 điểm-ngày anh thêm tay, máy tự tìm lại 7 (44%), sót 9. Mở từng bài ra xem thì lý do thật là:

| Lý do | Tin sót |
|---|---|
| Tên điểm trong câu tìm là cụm mô tả, Google không khớp | Cao Sơn (Lào Cai) 31/12, Ngải Thầu - Tả Củ Tỷ 31/12 |
| Bài thật gọi tên khác ("3 tầng", không nhắc Khau Phạ) | Khau Phạ 31/12 |
| Google chỉ trả quảng cáo tour, cẩm nang, ảnh không liên quan; cổng loại đúng | Ngải Thầu Thượng 29/12 và 30/12, Suôi Thầu 30/12 |
| Có bài nhưng nói về ngày khác hoặc không rõ ngày chụp; cổng loại đúng | Ba Vì 31/12, Đồi Bò chiều 31/12 |
| Tin anh có từ lời nhắn, không thấy bài công khai | Mẫu Sơn 31/12 |

`do_tim_lai.py` ghi "vượt trần số bài mở" cho Khau Phạ và Mẫu Sơn, nhưng soi ra thì trần không phải nguyên nhân: các bài nhắc tên hai điểm này là quảng cáo hoặc không nói về mây.

Đã sửa trong bộ thu (không nới cổng ngày, không tăng trần bài mở):
- Mở trước mỗi điểm thư viện một bài, rồi tới bài có dấu hiệu mới đăng; bài không nhắc điểm nào còn 1 suất mỗi vòng thay vì 3.
- Thêm tên gọi khác cho Khau Phạ, Cao Sơn, Tả Củ Tỷ. "xã Cao Sơn" đã thử và bỏ vì trùng xã ở nhiều tỉnh.
- Lượt tối hỏi đích danh các điểm bị sót trong 14 ngày qua (tối đa 6 câu), trừ tin hôm nay và hôm qua để tỉ lệ không thành số ảo.

Thử thật với ngày 31/12 (kho thử, không vào nhãn app): 3 câu đích danh ra 27 bài, 25 bài có tên khớp 6 điểm sót (nhiều bài trùng tên nơi khác), mở 10 bài, **0 tin được tìm lại**. Vậy phần sửa trên chưa chứng minh được là tăng tỉ lệ.
Bài nằm trong nhóm, trang cá nhân hoặc lời nhắn mà Google không trả thì máy vẫn sót. Tỉ lệ chạy thật của bản mới tính từ 01/01/2027, mỗi tối tự ghi vào `tim-lai-2027.json` của bộ thu và bảng nguồn trong app.

### Đo ba tối 01, 02, 03/01/2027 (g10b4) - cách chấm chốt 02/01 12:30, số TẠM

Số tối 01 đã xem trước khi chốt; tối 02, 03 thì chưa chạy. Bậc tìm lại giữ nguyên `do_tim_lai.py` (chốt 27/12).

- Đối chiếu tối D: mọi tin thêm tay có mây, gán được điểm thư viện, ngày thấy mây D, có trong app lúc lập bảng.
- Số chính: nhãn máy đúng như lúc lượt tối D vừa xong (bộ thu chụp lại, `ba_toi.py`). Số phụ: tính cả lượt sau.
- Tối không chạy hoặc bước tìm Facebook hỏng: ghi thiếu, không tính.

Tối 01/01 chạy thật (20:40 - 23:04): 4 tin đối chiếu, máy tự tìm lại **0**. Sót: 2 tin máy thấy tên điểm mà không mở (vượt trần số bài),
1 tin máy chỉ gán được điểm lân cận, 1 tin ở điểm mới thêm chưa nằm trong câu tìm. Chưa kết luận: mới 1/3 tối, 4 điểm-ngày.
