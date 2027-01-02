# Bản chụp, thử nghiệm, sửa giao diện

Chuyển nguyên văn khỏi `AGENTS.md` ngày 03/01/2027 (geee0). Sửa luật/tính năng thì sửa ở đây.

`components/SnapshotHistory.tsx` (17/11/2026): nút "Bản chụp dự báo hằng ngày" đọc `data/observations/<ngày>-forecast.json` qua raw.githubusercontent.com (kho public, CORS mở), chỉ đọc. Đổi tên kho/nhánh hoặc chuyển kho private thì tính năng này hỏng.

Kênh chụp thứ hai (17/11/2026, phiếu gb369): `tools/snapshot-local.sh` + `~/.config/systemd/user/cloudhunter-snapshot.{service,timer}` chạy trên máy anh, dùng bản clone riêng (không đụng thư mục làm việc), commit "[máy nhà]" thẳng lên main. KHÔNG bao giờ `--force`. Bản 17/11 chụp lúc ~01:23 sáng 17/11 (lead ~3,5h; GitHub nổ trễ lúc ~01:50, sau máy nhà, chỉ ghi được bản tuần vì bản chính đã có), vẫn trước rạng sáng nhưng ngắn hơn bản thường.
Nhánh 429-THEO-NGÀY (28/11/2026, phiếu g2a0b; tối 27/11 cả 19:30 lẫn 22:30 hỏng vì IP nhà hết hạn mức ngày Open-Meteo): sau mỗi lần chụp hỏng, script dò 1 lượt rẻ; thân phản hồi có "Daily API request limit" thì KHÔNG thử lại nữa mà `gh workflow run verify-loop.yml -f job=snapshot -f date=$D` (không kích trùng nếu đã có lượt verify-loop đang chạy/chờ) rồi chờ tối đa 40 phút cho `$D-forecast.json` lên origin/main; chỉ đỏ khi Actions cũng không ra tệp. 429 theo phút giữ đường thử lại cũ. Test `tests/snapshot-local.test.ts` (kho git tạm, npx/gh/lượt dò giả; đột biến bỏ nhánh thì đỏ). Script phân tích/replay chạy ở máy nhà vẫn ăn chung hạn mức ngày của IP: tránh chạy đợt lớn sau ~17:00 VN.

Bóng 6 mô hình bản chụp tuần (27/11/2026, phiếu gf1b7, đăng ký trước trong `NHAT-KY-HIEU-CHINH.md`): `scripts/snapshot-week.ts` gọi `rankSpotsForWeekWithShadow` (1 call 6 mô hình `WEEK_SHADOW_MODELS`, ~1.279 lượt quy đổi). `weekDaysFromBlock` tính trường hiển thị CHỈ từ `RANK_MODELS` (3 mô hình, y hệt app), cột `shadow` từ cả 6. Bóng lỗi -> lùi về 3 mô hình + `shadowError`. Không tham gia bảng/điểm/đáng đi; đổi bảng sang 6 mô hình là sửa lớn. Test `tests/week-shadow.test.ts`.
Nhịp gọi bóng (04/12/2026, phiếu g2efe): 28/11 - 02/12 mất bóng vì gọi chưa tới 2 giây sau bản chính (~800 lượt quy đổi, hạn mức 600/phút) nên 429.
`scripts/week-shadow-load.ts` nghỉ 75 s trước lượt đầu, thử 3 lượt, hết mới lùi về 3 mô hình (`--can-bong`: không lùi, thoát 1). `snapshot-local.sh` đẩy bản
chính trước, rồi bản tuần; hỏng thì nhờ Actions, cuối cùng mới chụp 3 mô hình; lượt 22:30 bù bản tuần còn thiếu. Đủ 21 ngày có bóng sớm nhất 22/12/2026.
Test `tests/week-shadow-load.test.ts`, `tests/snapshot-local.test.ts`.

Đợt "đếm mặt mây" luật U (26/12/2026, phiếu gc154): chấm một lần trên ngày để riêng 01-26/12 (79 nhãn): bắt 9 -> 37 trên 69, nhầm 0 -> 1 trên 10; trượt T3, T4 chốt trước nên
app GIỮ luật cũ. `services/worthRule.ts` chỉ để đo (test chặn app dùng). Vòng 2 đăng ký trước, chỉ nhãn từ 27/12/2026, đủ >= 10 KHÔNG và >= 30 CÓ, sớm nhất 15/01/2027.
Đo lại: `npx vite-node scripts/holdout-compare.ts` (nhãn đóng băng `data/holdout/`, 0 gọi mạng) -> `public/accuracy/compare-v1.json` -> trang `components/AccuracyCompare.tsx`
(nút "App đoán đúng tới đâu?" ở trang chủ, tải khi mở; đừng gõ kết quả bằng tay). Cùng đợt đã chấm và ĐÓNG: N, H, bóng 6 mô hình bản tuần, hướng A. Test `tests/accuracy.test.ts`.

Dòng "Thử nghiệm" theo luật U (26/12/2026, phiếu g5f6b, anh duyệt; vì thế câu "test chặn app dùng" ở trên nay có MỘT ngoại lệ): `services/trialVote.ts` + `components/TrialVoteNote.tsx`,
nằm ngay dưới thẻ phán quyết ở trang kết quả. Chỉ `FANSIPAN`, `TA_XUA_SON_LA` (khai một chỗ: `TRIAL_SPOTS`), chỉ sáng mai, chỉ khi U báo nên đi; còn lại KHÔNG hiện gì.
Tự tải 3 mô hình ở đáy thung lũng y như lúc chấm; đừng lấy trạng thái 6 mô hình của trang kết quả đưa vào U. Chỉ hiển thị: không vào điểm/trạng thái/đáng đi/thứ hạng/AI
(`tests/accuracy.test.ts` quét mọi tệp app). Công tắc duy nhất: `enabled` trong `data/trial-vote-flag.json`; vòng 2 trượt thì tắt và ghi `denBuoiSang`.
Nhãn từ buổi sáng 27/12/2026 ở hai điểm này là "đã có dòng thử nghiệm" (`underTrial`), khi chấm vòng 2 phải in tách ra. Test `tests/trial-vote.test.ts`.

Nguồn ngoài Facebook + bảng nguồn (27/12/2026, phiếu g521f): bộ thu (ngoài repo) quét trưa 12:30 và tối 20:30, mỗi lượt gọi `tools/nguon-local.sh` (bản clone riêng `~/.local/share/cloudhunter-nguon`,
không `--force`) để đẩy `data/observations/sources-status.json` và nhãn `web-discover-reports.json` (`scripts/import-web-discover.ts`). Nhãn WEB_DISCOVER là NGUỒN BÓNG như FB_DISCOVER: cùng cổng, cùng luật thăng hạng,
calibrate in riêng, không vào điểm/trạng thái/đáng đi. Khác FB: giữ đường dẫn bài (đã bỏ tên tài khoản), không giữ chữ người đăng. `components/SourceStatus.tsx` (nút "App lấy tin ở đâu?") đọc bảng qua raw GitHub;
không gõ số bằng tay. Tin chỉ rõ ngày ĐĂNG được hiện nhưng không là bằng chứng. Hai tệp trên do máy ghi, đừng sửa tay. Test `tests/web-sources.test.ts`. Đọc `docs/thu-thap-bang-chung-hang-ngay.md` mục 27/12.

### 🔎 Cờ theo dõi "giống sáng 14/11" (14/11/2026, phiếu g6102)

`services/capWatch.ts`: tầng thấp bão hoà + nghịch nhiệt có nắp + khô trên cao (6 điều kiện, ngưỡng đóng băng). Là GIẢ THUYẾT
chưa kiểm chứng (1/86 ngày), chỉ hiện ghi chú tím trong app và ghi vào bản chụp; KHÔNG tham gia điểm/trạng thái/đáng đi.
Đừng chỉnh ngưỡng theo kết quả chấm; đưa vào engine chỉ sau >= 5 ngày MATCH trên dự báo thật và qua Luật cổng. Chi tiết:
`docs/ca-thuc-dia-thang-10.md` (cuối tệp).
Dấu hiệu vùng D "đêm quang đầu tiên sau đợt mưa" (phiếu g1a01): chốt trước, in trong calibrate, 2/86 ngày; cùng luật đóng băng như C.
Lịch sử: `historyService` 10 lần phân tích; `rankingService.archiveRanking` lưu bảng xếp hạng 14 ngày (`ch-rank-archive-v1`), xem trong TonightRanking.

Đợt sửa lỗi người dùng thấy sau kiểm toán (02/12/2026, phiếu g65c8, anh chốt #qb28d = A): `services/dawn.ts` giữ mốc giờ VN
(`nextDawnDate`: trước 4h là hôm nay; `dawnStillAhead`: sáng hôm nay hết sau 9h) và câu chữ theo trạng thái (`isNearMiss`, `waypointNote`: không
hứa biển mây khi trạng thái ngày không phải SEA). `aggregateDayModel` trả null khi thiếu HẲN mây thấp/giữa/cao, mưa, gió 850/925 (không gán 0;
thiếu một phần giờ thì vẫn như cũ, chưa xử lý). `route-1.3`: `addPeakKms` lấy mẫu mọi đèo; `slideRiskQD18` thêm quy ước app `appRule` (có ngày
mưa trước mà văn bản không có ô tương ứng thì lấy ít nhất bằng ô 100-200 mm), phải hiện rõ là quy ước. `RouteWeather` nhận prop `dest` để nhúng
vào trang kết quả (nút `result-route-toggle`, tải lười), nhớ nơi xuất phát ở `ch-route-from-v1`. Không đổi điểm/trạng thái, không đổi
`ENGINE_VERSION`. Test `tests/dawn.test.ts`.

Đợt sửa THƯỚC ĐO (03/12/2026, g65c8 đợt 2, đăng ký trước trong `NHAT-KY-HIEU-CHINH.md`): `scripts/truth-rules.ts` giữ luật gán sự thật của
`calibrate.ts`: bản chụp phải trước 04:00 VN ngày được chấm; bảng chính chỉ vệ tinh ở điểm đứng >= 2400 m (thấp hơn = chẩn đoán);
`SEA_MARGINAL` chỉ là CÓ khi đỉnh mây <= chỗ đứng; báo cáo rạng sáng thắng bản trưa chiều. Ngày diện rộng A-D, cờ C và `score-agy-gate.ts`
GIỮ luật vệ tinh cũ theo đăng ký. Đọc số theo từng nguồn, đừng đọc số gộp. `verify_satellite.py` lấy đáy thung lũng từ `spots.json`
(hồ sơ -> DEM seed, ghi `valleySrc`; sửa toạ độ thì chạy lại `export-spots.ts`), khung 07:00/07:30 chỉ nằm ở `lateFrames`.
Thiếu độ cao thì báo lỗi, không gán 1200/1500.

Đợt soát app như người đi phượt dùng điện thoại 390px, mạng chậm (04/12/2026, phiếu g988e; chỉ phần hiển thị, không đổi điểm/ngưỡng/cờ):
(1) `handleInputSubmit` PHẢI `await runAnalysis` (thiếu thì `finally` tắt cờ đang tải sau 0,2 giây); `components/LoadingToast.tsx` báo đang tải ở đáy màn hình.
(2) Trình duyệt không cho đọc header `Date` của Open-Meteo nên cảnh báo dữ liệu cũ trước đây không bao giờ hiện. Nay service worker đóng
`x-ch-fetched-at` vào bản cất đệm (`stampCachedForecast` trong vite.config.ts: bị chép nguyên văn vào sw.js nên phải tự đứng một mình, và tự chặn
phản hồi khác 200); `services/freshness.ts` đọc; trang kết quả luôn ghi giờ tải, bảng xếp hạng/cung đường báo vàng khi dựng từ bản đã lưu và
không cất bảng đó vào bộ đệm 30 phút/lịch sử. (3) `services/errorText.ts`: 429 theo ngày/giờ/phút và mất mạng nói bằng tiếng Việt, chỉ tự thử lại
khi 429 theo phút, có nút "Thử lại"; câu `throw` giữ nguyên cho script đọc. (4) Ô "Chọn nhanh" thêm nhóm điểm thư viện thiếu preset.
(5) `services/viLabels.ts` đổi mã tiếng Anh ra tiếng Việt khi hiển thị (kể cả chữ "nghịch nhiệt ..." trong lời chiến thuật của engine). Test `tests/ui-fixes.test.ts`.

**Thẻ "Biển mây diện rộng" (thử nghiệm) + màn hình đầu gọn (05/12/2026, phiếu g7967).** `services/wideSea.ts` = luật H đăng ký trước
(4 ô núi, 02-06h, mây thấp >= 45% và RH700 < 50%, `ecmwf_ifs025`, 1 lượt gọi); `components/WideSeaCard.tsx` hiện 7 sáng tới. đã chấm 26/12, chưa hơn ngày thường:
luôn giữ nhãn "Thử nghiệm", sáng xa hơn `WIDE_SEA_FAR_DAYS` vẽ nét đứt và để dòng riêng, thiếu một ô/giờ là NO_DATA. KHÔNG vào điểm/trạng thái/đáng đi
(test chặn engine/ranking đọc cờ)). ĐÃ CHẤM 26/12/2026 (gc154): TRƯỢT, 6/10 khi bật so với 8/11 khi tắt; đừng chấm lại. Bản chụp tối ghi thêm `wideSea` (lỗi thì ghi `error`, không hỏng bản chụp;
gọi qua `scripts/wide-sea-load.ts`: nghỉ 75 s cho qua hạn mức phút, thử 2 lượt, vì tối 05/12 gọi liền sau bảng xếp hạng bị 429).
Nâng cấp thẻ (07/12/2026, g4788; anh xác nhận 06/12 đúng là ngày diện rộng - H ON cả hindcast 05/12 và 06/12, bản chụp tối 05/12 mất cờ vì 429; Long Cốc, Hang Kia cùng có biển mây): bấm vào thẻ khi có tín hiệu thì hiện "điểm nào hay có biển mây nhất ngày diện rộng" từ `public/wide-sea-spots.json` (sinh bằng `DUMP_WIDE_SPOTS=public/wide-sea-spots.json npx vite-node scripts/calibrate.ts`, chỉ ĐẾM trên ngày diện rộng thật, n >= 8; điểm đo bằng vệ tinh nên toàn điểm cao). KHÔNG đổi luật H/ngưỡng (đã chấm 26/12/2026, trượt). Chạy lại lệnh trên khi có thêm ngày.
Luật bố cục trang chủ (đo ở 390px, trước 1.847px sau ~1.150px): đầu trang một hàng; một nút chính "Đêm nay" + ba nút phụ một hàng; phần ít dùng
nằm trong `<details>` (form: độ cao đứng + mô hình AI). Thêm tính năng mới thì đừng thêm nút lớn full-width nữa.
Luật bố cục trang KẾT QUẢ ở điện thoại (05/12/2026, phiếu g52d9; đo Chromium 390px, Đỉnh Pha Luông: trang 5.584px -> 4.832px, chữ cách mép 64px -> 32px):
tối đa HAI lớp khung (thẻ ngoài + ô con). Trong thẻ tổng quan `#ch-share-card`, phần chiến thuật (`strategy-section`) và mặt cắt địa hình
(`terrain-section`) dưới md chỉ ngăn bằng `border-t`, khung/nền/bo góc chỉ bật từ `md:` (test `tests/ui-fixes.test.ts` mục g52d9). Thẻ đệm `p-4` ở
điện thoại; nhãn nhỏ một hàng; ba nút xuất là lưới 3 cột đều; vị trí đứng lưới 2 cột (tên rồi độ cao, không cắt chữ); thẻ ngày ở điện thoại không lặp
lại ngày + điểm đã có ở dòng tóm tắt; lưới chỉ số lẻ thì ô cuối kéo hết hàng. Không đổi số/điểm/trạng thái.
