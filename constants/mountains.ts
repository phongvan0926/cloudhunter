export interface MountainInfo {
  name: string;
  lat: number;
  lon: number;
  elevation: number;
  zone: "A_CLOUD_TRAP" | "B_WIND_TUNNEL";
  aliases?: string[];
  /**
   * Lý do điểm này CHƯA xác minh được toạ độ (DEM tại toạ độ lệch quá xa độ cao khai báo).
   * Điểm có cờ này bị LOẠI khỏi bảng xếp hạng và phải hiện cảnh báo khi phân tích —
   * thà nói "chưa chắc chỗ này" còn hơn dự báo tự tin cho nhầm một thung lũng khác.
   */
  needsReview?: string;
}

export const MOUNTAIN_DB: Record<string, MountainInfo> = {
  // --- SƠN LA ---
  // 14/10/2026: người dùng chốt "Tà Xùa chuẩn" = khu du lịch săn mây Tà Xùa (Bắc Yên), lấy 1.800m làm
  // mốc vì đó là chỗ cao nhất XE LÊN ĐƯỢC. Đo bằng OSM + DEM: đường xe cao nhất quanh Tà Xùa là
  // nhánh lên trạm phát sóng (DEM 1.770m tại 21.2764,104.4243), trùng plus code 7CGF+HH người dùng
  // gửi 03/09. Vì thế GỘP luôn điểm TA_XUA_TRAM_PHAT (1.753m, cách ~50m) vào đây — để hai mục cùng
  // một chỗ thì bảng xếp hạng đếm Tà Xùa hai lần. Trước đó điểm này ở 21.2796,104.4326 / 1.600m
  // (cụm homestay - Sống lưng KL). Bản chụp và báo cáo cũ giữ nguyên khoá: chúng là bằng chứng
  // của chỗ đứng 1.600m tại thời điểm đó, không sửa lại.
  TA_XUA_SON_LA: {
    name: "Tà Xùa (Sống lưng Khủng Long)",
    lat: 21.2764, lon: 104.4239, elevation: 1800,   // nguồn: plus code 7CGF+HH người dùng gửi + đường xe cao nhất OSM (DEM 1753-1770m); 1.800m = mốc người dùng chốt 14/10/2026
    zone: "A_CLOUD_TRAP",
    aliases: ['ta xua', 'khung long', 'song lung', 'bac yen', 'thiên đường mây', 'tà xùa', 'bắc yên', 'sống lưng khủng long', 'ta xua son la',
              'trạm phát sóng tà xùa', 'tram phat song ta xua', 'trung tâm tà xùa', 'cột phát sóng tà xùa']
  },
  // 14/11/2026 (phiếu gf7d2): điểm ngắm ven đường ở Sìn Hồ (Lai Châu), nơi có biển mây dày 14/11 (bài Facebook
  // 07:30). Toạ độ do anh Phong gửi, đọc từ định vị Google Maps: 22°17'03"N 103°12'30"E = 22.28417, 103.20833.
  // DEM (Open-Meteo) tại đúng điểm 1.503m, quanh đó 1.448-1.583m trong ~150m; độ cao = đúng DEM theo luật điểm ngắm.
  SIN_HO: {
    name: "Sìn Hồ (điểm ngắm ven đường, Lai Châu)",
    lat: 22.28417, lon: 103.20833, elevation: 1503,   // nguồn: định vị Google Maps anh Phong gửi 14/11/2026; DEM 1503m tại điểm
    zone: "A_CLOUD_TRAP",
    aliases: ['sin ho', 'sìn hồ', 'lai chau', 'lai châu', 'huyện sìn hồ', 'job make sìn hồ']
  },
  // 14/11/2026 (phiếu g7692): đỉnh Pa Phách, Mộc Châu (Sơn La), điểm thấp có biển mây dày 14/11. Toạ độ giải từ plus code
  // anh Phong gửi, lấy từ Google Maps: QM9Q+83 Chieng Son, Son La. Mã đầy đủ chọn theo ô gần Mộc Châu nhất (7PG6QM9Q+83;
  // 3 ô còn lại lệch >= 1 độ, tức >= 100km) = 20.76831, 104.68769. DEM (Open-Meteo) tại điểm 1.180m; độ cao = đúng DEM.
  PA_PHACH: {
    name: "Đỉnh Pa Phách (Mộc Châu, Sơn La)",
    lat: 20.76831, lon: 104.68769, elevation: 1180,   // nguồn: plus code QM9Q+83 Chiềng Sơn (anh Phong, Google Maps) 14/11/2026; DEM 1180m
    zone: "A_CLOUD_TRAP",
    aliases: ['pa phach', 'pa phách', 'đỉnh pa phách', 'chieng son', 'chiềng sơn', 'moc chau pa phach']
  },
  PHA_LUONG: {
    name: "Đỉnh Pha Luông",
    lat: 20.6727, lon: 104.6346, elevation: 1880,   // nguồn: OSM node "Núi Pha Luông" ele=1880 (DEM 1858m)
    zone: "A_CLOUD_TRAP",
    aliases: ['pha luong', 'moc chau', 'đỉnh pha luông', 'nóc nhà mộc châu', 'mộc châu', 'cửa khẩu lóng sập']
  },
  HANG_KIA_PA_CO: {
    // 03/09/2026: gỡ needsReview. Toạ độ cũ (20.7410, 104.9310) nằm ở DEM 983m, chỉ cao hơn
    // đáy thung lũng 185m. Toạ độ mới = node OSM "Núi Hang Kia" ele=1483 — cao điểm của cao
    // nguyên Hang Kia - Pà Cò, DEM quét được 1.406m ngay cạnh (DEM 90m luôn đọc hụt đỉnh nhọn).
    // Lưu ý trung thực: điểm ngắm "Thung Mài" KHÔNG có trong OSM lẫn nguồn tra được, nên đây là
    // cao điểm của đúng vùng đó chứ không phải chính chỗ người ta hay đứng.
    name: "Hang Kia - Pà Cò (Thung Mài)",
    lat: 20.7366, lon: 104.8833, elevation: 1483,   // nguồn: OSM node "Núi Hang Kia" ele=1483 (DEM 1406m); đáy thung lũng Mai Châu dưới 190m
    zone: "A_CLOUD_TRAP",
    aliases: ['hang kia', 'pa co', 'pa cò', 'mai chau', 'mai châu', 'hòa bình', 'thung mài', 'thung mai', 'săn mây thung mài']
  },
  XIM_VANG: {
    name: "Xím Vàng",
    lat: 21.3559, lon: 104.3204, elevation: 1250,   // nguồn: OSM ranh giới Xã Xím Vàng (DEM 1246m)
    zone: "A_CLOUD_TRAP",
    aliases: ['xim vang', 'ruong bac thang', 'xím vàng', 'bắc yên']
  },
  // 15/10/2026: người dùng giới thiệu "Đồi gió và cỏ Đỉnh Kim Bon", plus code 4JC7+C39 (bản Kim Bon,
  // xã Kim Bon, Sơn La): ô tô lên tận đỉnh. Giải mã: 7PH64JC7+C39 = 21.121038,104.612734, DEM 1.055m;
  // cực đại DEM quanh đó 1.146m cách ~450m (DEM 90m làm tù đỉnh). Đáy là lòng hồ Hòa Bình trên sông
  // Đà, DEM 116-145m trong bán kính 4-8km ⇒ chênh cao ~950m, nguồn ẩm là mặt hồ rộng ngay dưới chân.
  KIM_BON: {
    name: "Đỉnh Kim Bon (Đồi gió và cỏ)",
    lat: 21.1210, lon: 104.6127, elevation: 1100,   // nguồn: plus code 4JC7+C39 người dùng gửi (DEM 1055m, cực đại lân cận 1146m); 1.100m = độ cao đỉnh xe lên theo người dùng
    zone: "A_CLOUD_TRAP",
    aliases: ['kim bon', 'đỉnh kim bon', 'dinh kim bon', 'đồi gió kim bon', 'doi gio kim bon', 'đồi cỏ kim bon',
              'phù yên', 'phu yen', 'sông đà sơn la', 'hồ hòa bình sơn la']
  },
  // PU_NHI_FARM đã GỠ ngày 03/09/2026 theo yêu cầu người dùng: đồi Pu Nhi thấp quá (~700m,
  // chỉ cao hơn đáy thung lũng ~400m) nên không phải điểm săn mây đáng đưa vào xếp hạng.
  // Thay bằng điểm dưới đây — cùng huyện Bắc Yên nhưng cao hơn hẳn.
  // (Các bản chụp dự báo/vệ tinh cũ vẫn còn key PU_NHI_FARM: đó là BẰNG CHỨNG lịch sử, không sửa.)
  // TA_XUA_TRAM_PHAT đã GỘP vào TA_XUA_SON_LA ngày 14/10/2026 (cùng một chỗ, xem ghi chú ở trên).
  // (DINH_U_BO đã GỘP vào SA_MU_U_BO ngày 23/8/2026 — trùng một khối núi trong KBT Tà Xùa,
  //  toạ độ cũ 21.2380,104.3410 rơi xuống lòng thung lũng 253m nên mọi dự báo đều sai chỗ.)

  // --- LÀO CAI ---
  FANSIPAN: {
    name: "Fansipan (Nóc nhà Đông Dương)",
    lat: 22.3033, lon: 103.7750, elevation: 3143,
    zone: "B_WIND_TUNNEL",
    aliases: ['fansipan', 'phan xi pang', 'phanxipang', 'hoang lien son', 'nóc nhà đông dương', 'sapa', 'phan']
  },
  LAO_THAN: {
    name: "Lảo Thẩn (Y Tý)",
    lat: 22.61, lon: 103.685, elevation: 2860,   // nguồn: cực đại DEM vùng Y Tý (2749m) — OSM chưa có node
    zone: "A_CLOUD_TRAP",
    aliases: ['lao than', 'y ty', 'hau thao', 'lảo thẩn', 'mây y tý', 'đỉnh nhọn', 'y tý']
  },
  KY_QUAN_SAN: {
    name: "Ky Quan San (Bạch Mộc Lương Tử)",
    lat: 22.5050, lon: 103.5850, elevation: 3046,
    zone: "A_CLOUD_TRAP",
    aliases: ['ky quan san', 'bach moc luong tu', 'bach moc', 'sang ma sao', 'bạch mộc', 'kqs', 'bach moc lao cai']
  },
  // 14/12/2026 (phiếu ge71a): Ky Quan San là đỉnh chính, đường leo đi qua đỉnh Núi Muối ở lưng chừng. Anh Phong: đứng ở Núi
  // Muối xem được biển mây là đã đủ, không cần lên đỉnh. Nguồn số đo công bố cho Núi Muối vênh nhau (2100/2800/2840);
  // anh Phong chốt 2100 m (phiếu g7d19). Node OSM cũ nằm chỗ DEM 2809 m nên bị bỏ; 17/12 (phiếu g6913) anh gửi plus code
  // GJ49+5WR (Mường Hum, Lào Cai) = 7PJ5GJ49+5WR = 22,505487 N 103,619766 E (scripts/pluscode.ts), DEM 2194 m, khớp số 2100 m trong 400 m.
  NUI_MUOI: {
    name: "Núi Muối (đường lên Ky Quan San)",
    lat: 22.505487, lon: 103.619766, elevation: 2100,   // độ cao: anh Phong; toạ độ: plus code GJ49+5WR anh gửi (DEM 2194m)
    zone: "A_CLOUD_TRAP",
    aliases: ['núi muối', 'nui muoi', 'đỉnh muối', 'dinh muoi', 'muối']
  },
  NHIU_CO_SAN: {
    name: "Nhìu Cồ San (Sừng Trâu)",
    lat: 22.584, lon: 103.5833, elevation: 2965,   // nguồn: OSM node "Núi Nhìu Cồ San" ele=2965 (DEM 2922m)
    zone: "A_CLOUD_TRAP",
    aliases: ['nhiu co san', 'sung trau', 'trinh tuong', 'nhìu cồ san', 'nhiu cồ san']
  },
  NGU_CHI_SON: {
    name: "Ngũ Chỉ Sơn",
    lat: 22.4097, lon: 103.7426, elevation: 2858,   // nguồn: OSM node "Núi Ngũ Chỉ Sơn" ele=2858 (DEM 2639m)
    zone: "B_WIND_TUNNEL",
    aliases: ['ngu chi son', 'ban tay phat', 'ngũ chỉ sơn', 'tả giàng phình']
  },
  SAPA_HAM_RONG: {
    name: "Thị trấn Sapa (Hàm Rồng)",
    lat: 22.3364, lon: 103.8438, elevation: 1600,
    zone: "A_CLOUD_TRAP",
    aliases: ['sapa', 'sa pa', 'ham rong', 'hàm rồng', 'sân mây', 'thị trấn mờ sương']
  },
  NGAI_THAU_THUONG: {
    name: "Ngải Thầu Thượng (Y Tý)",
    lat: 22.67, lon: 103.625, elevation: 2190,   // nguồn: cực đại DEM sườn Ngải Thầu (2191m)
    zone: "A_CLOUD_TRAP",
    aliases: ['ngải thầu', 'ngải thầu thượng', 'y tý', 'bát xát', 'ngai thau']
  },
  CU_NHU_SAN: {
    name: "Đỉnh Cú Nhù San",
    lat: 22.5954, lon: 103.6204, elevation: 2662,   // nguồn: Plus Code 7PJ5HJWC+55 (Dền Sáng, Bát Xát) do người dùng định vị — đúng cực đại DEM 2519m
    zone: "A_CLOUD_TRAP",
    aliases: ['cú nhù san', 'cu nhu san', 'y tý']
  },
  NAM_KANG_HO_TAO: {
    name: "Nam Kang Ho Tao",
    lat: 22.1504, lon: 103.9704, elevation: 2881,   // nguồn: OSM node "Núi Nam Kang Ho Tao" ele=2881 (DEM 2842m)
    zone: "B_WIND_TUNNEL",
    aliases: ['nam kang ho tao', 'nam kang', 'nậm cang']
  },
  BAN_HANG_DA: {
    // 03/09/2026: người dùng gửi plus code 8VFJ+9V2 (Thôn Hang Đá, Tả Van, Lào Cai) — giải bằng
    // scripts/pluscode.ts ra 22.323388, 103.882141, DEM 1590m, khớp mô tả "cao trên 1.600m".
    // Ghi lại cái tôi đoán SAI trước đó: tôi tra nguồn du lịch ra "thôn Hầu Chư Ngài, xã Mường
    // Hoa, trên 1.800m" rồi quét DEM trong xã Mường Hoa chọn nền 1.799m. Sai cả XÃ (thực tế là
    // Tả Van) lẫn ĐỘ CAO (lệch ~200m). Bài học: nguồn du lịch tiếng Việt hay chép chéo nhau,
    // hai trang cùng sai thì trông vẫn như hai nguồn độc lập.
    name: "Bản Hang Đá (Sapa)",
    lat: 22.3234, lon: 103.8821, elevation: 1600,   // nguồn: plus code 8VFJ+9V2 người dùng cung cấp (DEM 1590m); đáy thung lũng Mường Hoa 439-1078m
    zone: "A_CLOUD_TRAP",
    aliases: ['hang đá', 'hang da', 'bản hang đá', 'ban hang da', 'sapa', 'sa pa', 'tả van', 'ta van', 'lào cai', 'lao cai']
  },

  BEST_VIEW_SAPA: {
    // 23/11/2026 (phiếu g97f6): anh Phong gửi plus code 8VCF+H6 (Sa Pa, Lào Cai), "Best View Sa Pa", phía dưới là
    // thung lũng Mường Hoa; bài FB Thịnh Sa Pa 23/11 8h00 chụp biển mây từ chỗ này. Giải bằng scripts/pluscode.ts với
    // tham chiếu Sa Pa (22.336, 103.843): 22.321437, 103.873062 (mã đầy đủ 7PJ58VCF+H6; cách bản Hang Đá ~0,9 km). DEM 1469m.
    name: "Best View Sa Pa (nhìn xuống thung lũng Mường Hoa)",
    lat: 22.3214, lon: 103.8731, elevation: 1469,   // nguồn: plus code 8VCF+H6 người dùng cung cấp; độ cao = DEM (không dùng số quảng cáo)
    zone: "A_CLOUD_TRAP",
    aliases: ['best view sapa', 'best view sa pa', 'bestview sapa', 'diem ngam best view', 'điểm ngắm best view', 'muong hoa', 'mường hoa', 'thung lũng mường hoa', 'sapa', 'sa pa']
  },
  DOI_BO_SAPA: {
    // 27/11/2026 (phiếu gc472): anh Phong gửi plus code chỗ đứng 9R98+36 (Sa Pa, Lào Cai), "Đồi Bò Sa Pa"; bài FB 26/11
    // chụp biển mây dày dưới đồi cỏ từ chỗ này. Giải bằng scripts/pluscode.ts với tham chiếu Sa Pa (22.34, 103.84):
    // 22.367687, 103.815562 (mã đầy đủ 7PJ59R98+36), DEM 2213m. Cách Hàm Rồng ~4,6 km, Ô Quy Hồ ~5,0 km.
    // Zone A (điểm ngắm sườn nhìn xuống thung lũng, như Hàm Rồng/Best View), KHÔNG lấy B của đèo Ô Quy Hồ: là quy ước, chưa đo.
    name: "Đồi Bò Sa Pa",
    lat: 22.3677, lon: 103.8156, elevation: 2213,   // nguồn: plus code 9R98+36 người dùng cung cấp; độ cao = DEM
    zone: "A_CLOUD_TRAP",
    aliases: ['đồi bò', 'doi bo', 'đồi bò sapa', 'doi bo sapa', 'đồi bò sa pa', 'doi bo sa pa', 'sapa', 'sa pa']
  },

  // --- YÊN BÁI ---
  // Đỉnh 2865m bên Yên Bái nay gọi là PHU SA PHÌN — tách hẳn tên khỏi "Tà Xùa" của Sơn La
  // để người dùng gõ "Tà Xùa" luôn ra khu du lịch Bắc Yên (Sơn La), không nhảy sang đỉnh trek.
  PHU_SA_PHIN: {
    name: "Phu Sa Phìn (Trạm Tấu - Yên Bái)",
    lat: 21.4089, lon: 104.3256, elevation: 2865,   // nguồn: OSM node "Núi Phu Sa Phìn" ele=2879 (DEM 2845m)
    zone: "A_CLOUD_TRAP",
    aliases: ['phu sa phin', 'phu sa phìn', 'ta xua trek', 'tà xùa trek', 'tram tau', 'trạm tấu',
              'tà xùa yên bái', 'ta xua yen bai', 'đỉnh tà xùa', 'dinh ta xua', 'ta xua 2865']
  },
  TA_CHI_NHU: {
    name: "Tà Chì Nhù (Đồi hoa tím)",
    lat: 21.5707, lon: 104.3065, elevation: 2979,   // nguồn: OSM node ele=2985 TRÙNG đúng cực đại DEM 2939m
    zone: "A_CLOUD_TRAP",
    aliases: ['ta chi nhu', 'phu song sung', 'doi hoa tim', 'chung chua nha', 'tà chì nhù', 'chi pâu']
  },
  LUNG_CUNG: {
    name: "Lùng Cúng",
    lat: 21.9025, lon: 104.2309, elevation: 2913,   // nguồn: OSM node "Núi Lùng Cúng" ele=2913 (DEM 2861m)
    zone: "A_CLOUD_TRAP",
    aliases: ['lung cung', 'mu cang chai', 'lùng cúng', 'mù cang chải', 'tu san']
  },
  DEO_KHAU_PHA: {
    name: "Đèo Khau Phạ",
    lat: 21.75493, lon: 104.26532, elevation: 1282, // điểm ngắm trên đèo: OSM viewpoint node 5589720638 (node 5722606180 cạnh đó ghi ele=1305); DEM cop90 1282 / SRTM 1279 / ASTER 1282. Toạ độ cũ (21.758, 104.275) ở dưới điểm ngắm, DEM 937m
    zone: "A_CLOUD_TRAP",
    aliases: ['khau phạ', 'đèo khau phạ', 'mù cang chải', 'khau pha']
  },
  DOI_MAM_XOI: {
    name: "Đồi Mâm Xôi (Mù Cang Chải)",
    lat: 21.7941, lon: 104.1519, elevation: 1225,   // nguồn: OSM viewpoint "Mam xoi" — độ cao lấy đúng DEM
    zone: "A_CLOUD_TRAP",
    aliases: ['mâm xôi', 'la pán tẩn', 'mù cang chải', 'mam xoi']
  },

  // --- LAI CHÂU ---
  PUTALENG: {
    name: "Putaleng",
    lat: 22.4232, lon: 103.6036, elevation: 3049,   // nguồn: OSM node "Núi Pu Ta Leng" ele=3049 (DEM 3037m)
    zone: "B_WIND_TUNNEL",
    aliases: ['putaleng', 'pu ta leng', 'tả lèng', 'tam đường']
  },
  PUSILUNG: {
    name: "Pusilung (Biên giới)",
    lat: 22.6280, lon: 102.7840, elevation: 3083,
    zone: "B_WIND_TUNNEL",
    aliases: ['pusilung', 'moc 42', 'pa ve su', 'biên giới', 'pu si lung']
  },
  TA_LIEN_SON: {
    name: "Tả Liên Sơn (Cổ Trâu)",
    lat: 22.4632, lon: 103.5561, elevation: 2996,   // nguồn: OSM node "Núi Tả Liên Sơn" ele=2996 (DEM 2952m)
    zone: "B_WIND_TUNNEL",
    aliases: ['ta lien son', 'co trau', 'ta leng', 'tả liên', 'tả liên sơn']
  },
  DEO_O_QUY_HO: {
    name: "Đèo Ô Quy Hồ",
    lat: 22.3550, lon: 103.7740, elevation: 2035,
    zone: "B_WIND_TUNNEL",
    aliases: ['o quy ho', 'cong troi', 'deo o quy ho', 'ô quy hồ', 'cổng trời', 'o quy ho pass']
  },
  // 14/12/2026 (phiếu g661a): anh Phong gửi plus code 9Q6R+97 (Sa Pa, Lào Cai) cho điểm săn mây "biển mây Ô Quý Hồ" trong
  // video FB quay sáng 14/12. 7PJ59Q6R+97 = 22.360938, 103.790688 (scripts/pluscode.ts, tham chiếu Sa Pa 22.336/103.843),
  // cách đèo ~1,8 km nên là điểm riêng. Biển tại chỗ ghi 2168 m nhưng DEM 1785 m (quanh đó 1706-1816 m): dùng DEM theo luật,
  // không dùng số quảng cáo. Zone theo đèo Ô Quy Hồ.
  SAN_MAY_O_QUY_HO: {
    name: "Điểm săn mây Ô Quý Hồ (Sa Pa)",
    lat: 22.360938, lon: 103.790688, elevation: 1785,   // nguồn: plus code 9Q6R+97 anh Phong gửi 14/12/2026; DEM 1785m
    zone: "B_WIND_TUNNEL",
    aliases: ['biển mây ô quý hồ', 'bien may o quy ho', 'săn mây ô quý hồ', 'san may o quy ho']
  },
  // 14/12/2026 (phiếu g718b): anh Phong gửi plus code 72GR+W8 (Mường Bo, Lào Cai) kèm bài FB "Biển mây Núi Vảy Rồng Xanh,
  // Suối Thầu - Mường Bo". 7PJ672GR+W8 = 22.277312, 104.040813 (scripts/pluscode.ts, tham chiếu 22.30/104.00), DEM 936m
  // (sườn núi, trong 2 km cao nhất ~1190m). Chưa đối chiếu địa danh độc lập. KHÁC SUOI_THAU (Xín Mần) nên không đặt bí danh
  // 'suối thầu' ở đây.
  VAY_RONG_XANH: {
    name: "Núi Vảy Rồng Xanh (Mường Bo, Sa Pa)",
    lat: 22.277312, lon: 104.040813, elevation: 936,   // nguồn: plus code 72GR+W8 anh Phong gửi 14/12/2026; DEM 936m
    zone: "A_CLOUD_TRAP",
    aliases: ['vảy rồng xanh', 'vay rong xanh', 'núi vảy rồng xanh', 'nui vay rong xanh', 'mường bo', 'muong bo']
  },
  SI_THAU_CHAI: {
    name: "Sì Thâu Chải",
    lat: 22.3616, lon: 103.6017, elevation: 1460,   // nguồn: OSM bản "Sì Thâu Chải" — độ cao lấy đúng DEM
    zone: "B_WIND_TUNNEL",
    aliases: ['sì thâu chải', 'tam đường', 'si thau chai']
  },

  // --- ĐIỆN BIÊN ---
  DEO_PHA_DIN: {
    name: "Đèo Pha Đin",
    lat: 21.5558, lon: 103.5193, elevation: 1300,   // nguồn: OSM "Pha Đin Lộng Gió" — độ cao lấy đúng DEM
    zone: "A_CLOUD_TRAP",
    aliases: ['pha đin', 'đèo pha đin', 'pha din']
  },
  CUC_TAY_A_PA_CHAI: {
    name: "Cực Tây A Pa Chải",
    lat: 22.4010, lon: 102.1430, elevation: 1864,
    zone: "A_CLOUD_TRAP",
    aliases: ['a pa chải', 'cực tây', 'mường nhé', 'a pa chai']
  },

  // --- HÒA BÌNH ---
  LUNG_VAN: {
    // 03/09/2026: gỡ needsReview. Vì sao trước đây tra không ra: xã Lũng Vân đã SÁP NHẬP thành
    // xã Vân Sơn (Tân Lạc, Hoà Bình) năm 2020 nên OSM không còn tên "Lũng Vân". Tra theo tên
    // mới ra relation "Xã Vân Sơn" (20.5420, 105.2122), quét DEM trong xã tìm được sống núi
    // 1.202m — khớp đúng con số 1.200m vẫn khai báo bấy lâu.
    name: "Lũng Vân (Nóc nhà xứ Mường)",
    lat: 20.5976, lon: 105.1529, elevation: 1202,   // nguồn: quét DEM trong ranh giới OSM "Xã Vân Sơn" (DEM 1202m); đáy thung lũng quanh vùng 83-630m
    zone: "A_CLOUD_TRAP",
    aliases: ['lũng vân', 'tân lạc', 'lung van', 'nóc nhà xứ mường']
  },
  DEO_THUNG_KHE: {
    name: "Đèo Thung Khe (Đèo Đá Trắng)",
    lat: 20.6725, lon: 105.1211, elevation: 830,   // nguồn: OSM "Đèo Thung Khe" — độ cao lấy đúng DEM
    zone: "A_CLOUD_TRAP",
    aliases: ['thung khe', 'đèo đá trắng', 'mai châu', 'thung khe pass']
  },

  // --- HÀ GIANG ---
  DEO_MA_PI_LENG: {
    name: "Đèo Mã Pí Lèng (Mèo Vạc)",
    lat: 23.2389, lon: 105.3283, elevation: 1400,
    zone: "A_CLOUD_TRAP",
    aliases: ['mã pí lèng', 'ma pi leng', 'mèo vạc', 'mã pì lèng', 'sông nho quế']
  },
  CHIEU_LAU_THI: {
    name: "Đỉnh Chiêu Lầu Thi",
    lat: 22.6611, lon: 104.6028, elevation: 2402,   // nguồn: OSM node "Núi Chiêu Lầu Thi" ele=2402 (DEM 2341m)
    zone: "A_CLOUD_TRAP",
    aliases: ['chiêu lầu thi', 'chieu lau thi', 'hoàng su phì', 'hoang su phi']
  },
  TAY_CON_LINH: {
    name: "Tây Côn Lĩnh",
    lat: 22.8019, lon: 104.8063, elevation: 2428,   // nguồn: OSM node "Núi Tây Côn Lĩnh" ele=2428 (DEM 2405m)
    zone: "B_WIND_TUNNEL",
    aliases: ['tây côn lĩnh', 'tay con linh', 'nóc nhà hà giang']
  },
  DONG_VAN: {
    // 03/09/2026: gỡ needsReview. Toạ độ cũ trỏ vào thị trấn Đồng Văn (DEM 1.059m) — chính là
    // ĐÁY thung lũng Phố Cổ trong mặt cắt địa hình. Toạ độ mới nằm trên đoạn đèo Mã Pí Lèng,
    // điểm ngắm mây kinh điển của cao nguyên đá: DEM 1.511m, nhìn thẳng xuống hẻm Nho Quế
    // đo được 477m — chênh cao 1.034m, đúng dạng bẫy mây.
    name: "Cao nguyên đá Đồng Văn (Mã Pí Lèng)",
    lat: 23.2400, lon: 105.3762, elevation: 1511,   // nguồn: quét DEM đoạn đèo Mã Pí Lèng (DEM 1511m); đáy hẻm Nho Quế 477m
    zone: "A_CLOUD_TRAP",
    aliases: ['đồng văn', 'dong van', 'mèo vạc', 'cao nguyên đá', 'mã pí lèng', 'ma pi leng', 'mã pì lèng', 'nho quế', 'hà giang']
  },

  // --- THANH HÓA ---
  PU_LUONG: {
    name: "Pù Luông",
    lat: 20.4657, lon: 105.0971, elevation: 1700,   // nguồn: cực đại DEM dãy Pù Luông, Bá Thước (1468m)
    zone: "A_CLOUD_TRAP",
    aliases: ['pù luông', 'pu luong', 'bá thước', 'đỉnh pù luông']
  },

  // --- VĨNH PHÚC & HÀ NỘI ---
  TAM_DAO: {
    name: "Tam Đảo",
    lat: 21.4583, lon: 105.6458, elevation: 970,   // độ cao lấy đúng DEM tại toạ độ cũ
    zone: "A_CLOUD_TRAP",
    aliases: ['tam đảo', 'tam dao', 'thị trấn tam đảo']
  },
  BA_VI: {
    name: "Đỉnh Ba Vì (Đỉnh Vua)",
    lat: 21.058, lon: 105.3673, elevation: 1296,   // nguồn: OSM node "Đỉnh Vua" ele=1296 (DEM 1251m)
    zone: "A_CLOUD_TRAP",
    aliases: ['ba vì', 'ba vi', 'đỉnh vua', 'núi ba vì', 'cốt 1100', 'cot 1100', 'vườn quốc gia ba vì']
  },
  MAU_SON: {
    name: "Mẫu Sơn (Lạng Sơn)",
    lat: 21.8497, lon: 106.9172, elevation: 1155,   // nguồn: OSM "Khu du lịch Mẫu Sơn" — độ cao lấy đúng DEM
    zone: "A_CLOUD_TRAP",
    aliases: ['mẫu sơn', 'mau son', 'lạng sơn', 'núi cha', 'phja pò', 'phặt chỉ', 'sống lưng khủng long mẫu sơn']
  },

  // --- BỔ SUNG 8/2026: các điểm hot 2025-2026, tọa độ xác minh qua OSM/Nominatim + DEM ---
  SA_MU_U_BO: {
    name: "Sa Mu - U Bò (2756m)",
    lat: 21.355, lon: 104.4267, elevation: 2756,   // nguồn: DEM cực đại khối Sa Mu, trùng "Sa Mu Trail" của OSM (DEM 2686m) // đường mòn Sa Mu (OSM), đỉnh 2756m KBT Tà Xùa
    zone: "A_CLOUD_TRAP",
    aliases: ['sa mu', 'samu', 'sa mu u bò', 'u bò 2756', 'háng đồng', 'khu bảo tồn tà xùa', 'sa mu u bo',
              'u bò', 'u bo', 'đỉnh u bò', 'dinh u bo']
  },
  BINH_LIEU: {
    name: "Bình Liêu - Cao Xiêm (Sống lưng khủng long)",
    lat: 21.5203, lon: 107.4883, elevation: 1429, // núi Cao Xiêm (OSM), DEM 1414m
    zone: "B_WIND_TUNNEL", // đồi trọc biên giới đón thẳng gió mùa Đông Bắc
    aliases: ['bình liêu', 'binh lieu', 'cao xiêm', 'mốc 1305', 'cột mốc 1305', 'sống lưng khủng long bình liêu', 'quảng ninh', 'cỏ lau']
  },
  PHIA_OAC: {
    name: "Phia Oắc (Cao Bằng)",
    lat: 22.6153, lon: 105.8636, elevation: 1931, // OSM "Núi Phja Oắc", DEM 1917m
    zone: "A_CLOUD_TRAP",
    aliases: ['phia oắc', 'phja oắc', 'phia oac', 'phia đén', 'nguyên bình', 'cao bằng', 'băng giá']
  },
  BACH_MA: {
    name: "Bạch Mã (Vọng Hải Đài)",
    lat: 16.1750, lon: 107.8381, elevation: 1448, // OSM "Núi Bạch Mã", DEM 1338m
    zone: "B_WIND_TUNNEL", // núi ven biển đón gió Đông, mù kéo rất nhanh
    aliases: ['bạch mã', 'bach ma', 'vọng hải đài', 'huế', 'vườn quốc gia bạch mã']
  },
  BA_DEN: {
    name: "Núi Bà Đen (Tây Ninh)",
    lat: 11.3824, lon: 106.1702, elevation: 986, // OSM, DEM 967m
    zone: "A_CLOUD_TRAP", // núi đơn độc giữa đồng bằng — mây bức xạ/mây đĩa khi lặng gió
    aliases: ['bà đen', 'ba den', 'tây ninh', 'đĩa mây', 'nóc nhà nam bộ', 'núi bà']
  },
  MANG_DEN: {
    name: "Măng Đen",
    lat: 14.5772, lon: 108.2775, elevation: 1200, // OSM trung tâm Măng Đen, DEM 1151m
    zone: "A_CLOUD_TRAP",
    aliases: ['măng đen', 'mang den', 'kon plông', 'kon tum', 'đồi đức mẹ', 'đà lạt thứ hai']
  },
  CAU_DAT: {
    name: "Đồi chè Cầu Đất (Đà Lạt)",
    lat: 11.8829, lon: 108.5519, elevation: 1500, // OSM Cầu Đất - Xuân Trường, DEM 1479m
    zone: "A_CLOUD_TRAP",
    aliases: ['cầu đất', 'cau dat', 'đồi chè cầu đất', 'xuân trường', 'săn mây đà lạt', 'cầu đất farm']
  },
  LANG_BIANG: {
    name: "Núi Lang Biang",
    lat: 12.0473, lon: 108.4406, elevation: 2167, // OSM "Núi Lang Biang", DEM 2113m
    zone: "A_CLOUD_TRAP",
    aliases: ['lang biang', 'langbiang', 'lạc dương', 'đà lạt', 'radar lang biang']
  },
  LINH_QUY_PHAP_AN: {
    name: "Linh Quy Pháp Ấn (Bảo Lộc)",
    lat: 11.4350, lon: 107.8159, elevation: 850, // OSM, DEM 840m
    zone: "A_CLOUD_TRAP",
    aliases: ['linh quy pháp ấn', 'linh quy phap an', 'cổng trời bảo lộc', 'bảo lộc', 'chùa săn mây']
  },
  TA_NANG: {
    name: "Tà Năng - Phan Dũng",
    lat: 11.5942, lon: 108.4906, elevation: 1100, // OSM xã Tà Năng, DEM 1032m
    zone: "A_CLOUD_TRAP",
    aliases: ['tà năng', 'ta nang', 'phan dũng', 'tà năng phan dũng', 'đồi cỏ', 'đức trọng']
  },

  // --- BỔ SUNG 8/2026 (đợt 2): điểm ÍT NGƯỜI BIẾT do user cung cấp, đã xác minh tọa độ ---
  PHINH_HO: {
    name: "Phình Hồ (Trạm Tấu)",
    lat: 21.5221, lon: 104.5418, elevation: 1080, // OSM đường Phình Hồ, DEM 1083m; thung lũng dưới 319m
    zone: "A_CLOUD_TRAP",
    aliases: ['phình hồ', 'phinh ho', 'trạm tấu', 'săn mây phình hồ', 'đồi chè phình hồ']
  },
  LANG_NHI: {
    name: "Làng Nhì (Trạm Tấu)",
    lat: 21.46507, lon: 104.51662, elevation: 1593, // Google Maps 'Đỉnh Săn Mây Làng Nhì' (ghim 'Săn mây vườn đào Làng Nhì' cách ~300m); DEM cop90 1593 / SRTM 1623 / ASTER 1642. Toạ độ cũ (21.4952, 104.5394) là đường sát đáy thung lũng, DEM 945m
    zone: "A_CLOUD_TRAP",
    aliases: ['làng nhì', 'lang nhi', 'đỉnh săn mây làng nhì', 'săn mây làng nhì']
  },
  TA_LENG_SAN_MAY: {
    name: "Đồi săn mây Tả Lèng (Lai Châu)",
    lat: 22.43069, lon: 103.50131, elevation: 1360, // plus code CGJ2+7G user cung cấp, DEM 1363m
    zone: "B_WIND_TUNNEL",
    aliases: ['săn mây tả lèng', 'săn mây lai châu', 'đồi săn mây tả lèng', 'tả lèng lai châu', 'san may lai chau']
  },
  NGOC_SON_LAC_SON: {
    name: "Điểm săn mây Ngọc Sơn (Lạc Sơn)",
    lat: 20.44256, lon: 105.38106, elevation: 390, // plus code C9VJ+2C user cung cấp, DEM 391m; thung lũng dưới 47m
    zone: "A_CLOUD_TRAP",
    aliases: ['ngọc sơn', 'ngoc son', 'lạc sơn', 'săn mây ngọc sơn', 'ngổ luông']
  },
  KEO_LOM: {
    name: "Kéo Lồm - Phiêng Pằn (Mai Sơn)",
    lat: 21.0542, lon: 104.0422, elevation: 860, // tọa độ trung tâm xã Phiêng Pằn (OSM), DEM 855m; đỉnh cục bộ ~1147m
    zone: "A_CLOUD_TRAP",
    aliases: ['kéo lồm', 'keo lom', 'phiêng pằn', 'phieng pan', 'mai sơn', 'săn mây kéo lồm']
  },
  DON_DEN: {
    name: "Đồn Đèn (Ba Bể)",
    lat: 22.42481, lon: 105.67906, elevation: 660, // plus code CMFH+WJ user cung cấp, DEM 659m; thung lũng Ba Bể dưới 172m
    zone: "A_CLOUD_TRAP",
    aliases: ['đồn đèn', 'don den', 'ba bể', 'ba be', 'săn mây đồn đèn', 'bắc kạn', 'khang ninh']
  },
  BAN_NA: {
    name: "Điểm săn mây Bản Nà (Tân Yên)",
    lat: 21.00219, lon: 104.55731, elevation: 740, // plus code 2H24+VWM user cung cấp (hiệu chỉnh ô OLC), DEM 737m
    zone: "A_CLOUD_TRAP",
    aliases: ['bản nà', 'ban na', 'tân yên', 'săn mây bản nà']
  },
  CHIENG_CONG: {
    name: "Điểm săn mây Chiềng Công (Mường La)",
    lat: 21.43931, lon: 104.19894, elevation: 1350, // plus code C5QX+PH6 user cung cấp, DEM 1354m; đáy thung lũng 464m
    zone: "A_CLOUD_TRAP",
    aliases: ['chiềng công', 'chieng cong', 'chiềng hoa', 'mường la', 'săn mây chiềng công']
  },
  SUOI_THAU: {
    name: "Thảo nguyên Suôi Thầu (Xín Mần)",
    lat: 22.68069, lon: 104.43956, elevation: 1200, // plus code 7PJ6MCJQ+7R user cung cấp, DEM 1199m; đáy thung lũng sông Chảy dưới 274m
    zone: "A_CLOUD_TRAP",
    aliases: ['suôi thầu', 'suoi thau', 'suối thầu', 'thảo nguyên suôi thầu', 'xín mần', 'xin man', 'pà vầy sủ', 'pa vay su', 'hà giang', 'tuyên quang']
  },

  // --- BỔ SUNG 30/11/2026 (phiếu gc0c6, từ bài FB khám phá 23-29/11 + điểm anh Phong nêu) ---
  // Anh chốt: điểm máy không chắc thì gắn needsReview (bị loại khỏi xếp hạng), anh tự xem trang xác minh
  // (/srv/data/cloudhunter-mxh/xac-minh-diem-moi.md, ngoài repo vì có link bài FB). Đã đối chiếu: "Đồi Mộc Sương"
  // của Photon/OSM thực ra là Hang Dơi -> KHÔNG thêm Mộc Sương; Na Ngoi bài chỉ ghi "miền tây Nghệ An" -> không thêm;
  // "đỉnh SAMU" = SA_MU_U_BO sẵn có (Google 9C3J+V3 cách 360m, DEM 2730m); Y Tý giữ alias cũ ở NGAI_THAU_THUONG để không
  // đổi cách calibrate ánh xạ báo cáo cũ.
  // Kết quả anh xác minh 30/11/2026 (#g942d): Mí Pó, Vọng Lạc, Lau Camping ĐÚNG -> gỡ needsReview; Đồng Phai và
  // Hồng An anh chọn BỎ (không biết chỗ đứng) -> đã xoá khỏi thư viện; 3 điểm chắc giữ nguyên.
  YEN_TU: {
    name: "Đỉnh Yên Tử (chùa Đồng, Quảng Ninh)",
    lat: 21.16078, lon: 106.71493, elevation: 1068,   // nguồn: OSM node 4886986961 "Núi Yên Tử" natural=peak; Google "Chùa Đồng Yên Tử" 5P67+9X8 lệch 15m; DEM 1011m; 1068m = số công bố
    zone: "A_CLOUD_TRAP",
    aliases: ['yên tử', 'yen tu', 'đỉnh yên tử', 'chùa đồng', 'chua dong', 'chùa đồng yên tử', 'núi yên tử']
  },
  SUOI_GIANG: {
    name: "Suối Giàng (Văn Chấn)",
    lat: 21.61615, lon: 104.59305, elevation: 952,   // nguồn: OSM node 5713397539 bản "Suối Giàng"; Google "Suối Giàng Viewpoint" cách 125m (DEM 990m); DEM 952m tại điểm
    zone: "A_CLOUD_TRAP",
    aliases: ['suối giàng', 'suoi giang', 'chè shan tuyết suối giàng', 'săn mây suối giàng', 'văn chấn', 'van chan']
  },
  Y_TY: {
    name: "Bản Y Tý (Bát Xát)",
    lat: 22.658, lon: 103.6128, elevation: 1523,   // nguồn: OSM node 6959680396 bản "Y Tý"; DEM 1523m (thấp hơn NGAI_THAU_THUONG 667m, cách 1,8km)
    zone: "A_CLOUD_TRAP",
    aliases: ['bản y tý', 'ban y ty', 'trung tâm y tý', 'homestay y tý', 'trúc mây y tý']
  },
  MI_PO: {
    name: "Coffee Mí Pó (thôn Há Súng, Mèo Vạc)",
    lat: 23.22525, lon: 105.41564, elevation: 1122,   // nguồn: Google Maps "Coffe Mí Pó, Điểm Ngắm cảnh thôn Há Súng" (máy tìm theo tên), DEM 1122m; anh Phong xác nhận đúng chỗ 30/11/2026 (#q1428)
    zone: "A_CLOUD_TRAP",
    aliases: ['mí pó', 'mi po', 'coffee mí pó', 'cafe mí pó', 'há súng', 'ha sung']
  },
  VONG_LAC: {
    name: "Đỉnh Vọng Lạc (Cao Phong)",
    lat: 20.68601, lon: 105.40120, elevation: 980,   // nguồn: Google Maps "Đỉnh Vọng Lạc" (điểm người dùng tạo) MCP2+CF4, DEM 980m (chưa có độ cao công bố); anh Phong xác nhận đúng chỗ 30/11/2026 (#q62d8)
    zone: "A_CLOUD_TRAP",
    aliases: ['vọng lạc', 'vong lac', 'đỉnh vọng lạc', 'hợp phong', 'xóm mừng']
  },
  // 12/12/2026 (phiếu g7110): anh Phong gửi plus code MCH3+5XR "Xóm Chu, Cao Phong, Phú Thọ" kèm bài FB Mừng Retreat
  // ("mây kéo từ sáng, 10h vẫn dày chưa tan"). Giải mã: 7PG7MCH3+5XR = 20.677987, 105.404891 (scripts/pluscode.ts, tham chiếu
  // Cao Phong 20.69/105.40), DEM 805m. Cách VONG_LAC ~1 km nhưng thấp hơn 175m nên là điểm riêng. CHƯA đối chiếu địa danh độc lập
  // (chỉ có địa chỉ anh gửi, toạ độ nằm trong vùng Cao Phong). Độ cao = đúng DEM.
  XOM_CHU_CAO_PHONG: {
    name: "Xóm Chu (Cao Phong, Phú Thọ)",
    lat: 20.677987, lon: 105.404891, elevation: 805,   // nguồn: plus code MCH3+5XR anh Phong gửi 12/12/2026; DEM 805m
    zone: "A_CLOUD_TRAP",
    aliases: ['xóm chu', 'xom chu', 'mừng retreat', 'mung retreat', 'xóm chu cao phong', 'xom chu cao phong']
  },
  LAU_PHINH_HO: {
    name: "Lau Camping (Phình Hồ)",
    lat: 21.58661, lon: 104.15670, elevation: 1477,   // nguồn: Google Maps "Lau Ecolodge Phình Hồ" H5P4+JMW (anh Phong gửi đúng mã này 30/11/2026, #qe6f2), DEM 1477m; KHÁC điểm PHINH_HO (Trạm Tấu) cách ~40km
    zone: "A_CLOUD_TRAP",
    aliases: ['lau camping', 'lau ecolodge', 'lau phình hồ']
  },
  // 03/12/2026 (phiếu g871d): điểm ngắm "Mù Là" ở xã Hồng Thái (Na Hang cũ, Tuyên Quang), anh Phong gửi plus code
  // GG9X+GW9 (Google Maps) kèm ảnh bài FB "Bình minh Mù Là" có biển mây dày dưới chân. Mã đầy đủ khôi phục quanh node xã
  // Hồng Thái của OSM (22.533,105.574): 7PJ7GG9X+GW9 = 22.51879, 105.54986 (cách mốc ~3km; ô liền kề lệch >= 100km).
  // DEM (Open-Meteo) tại điểm 874m; độ cao = đúng DEM theo luật điểm ngắm. Tên "Mù Là" không có trong OSM.
  MU_LA: {
    name: "Mù Là (xã Hồng Thái, Tuyên Quang)",
    lat: 22.51879, lon: 105.54986, elevation: 874,   // nguồn: plus code GG9X+GW9 anh Phong gửi 03/12/2026; DEM 874m
    zone: "A_CLOUD_TRAP",
    aliases: ['mù là', 'mu la', 'bình minh mù là', 'săn mây mù là', 'hồng thái', 'hong thai', 'săn mây hồng thái']
  },
  // 07/12/2026 (phiếu ga8aa): hai chỗ đứng anh Phong gửi plus code sau khi báo có biển mây sáng 07/12.
  // Mã đầy đủ khôi phục quanh tâm xã (OSM/Photon), ô liền kề lệch >= 95km; đảo ngược toạ độ ra đúng xã. Độ cao = đúng DEM.
  CHIENG_KHUONG: {
    name: "Chiềng Khương (Sơn La)",
    lat: 20.90476, lon: 103.93420, elevation: 648,   // nguồn: plus code WW3M+WM4 anh Phong gửi 07/12/2026 (gần bản Tiên Sơn, QL4G); DEM 648m
    zone: "A_CLOUD_TRAP",
    aliases: ['chiềng khương', 'chieng khuong', 'săn mây chiềng khương']
  },
  DEO_CON: {
    name: "Đèo Cón (Thu Cúc, Phú Thọ)",
    lat: 21.28106, lon: 104.87169, elevation: 377,   // nguồn: plus code 7VJC+CM anh Phong gửi 07/12/2026 (trên QL32B); DEM 377m
    zone: "A_CLOUD_TRAP",
    aliases: ['đèo cón', 'deo con', 'săn mây đèo cón', 'lang mây đèo cón', 'thu cúc']
  },
  // 08/12/2026 (phiếu gf04c): plus code anh Phong gửi kèm bài săn mây "Đèo Tằng Quái Mường Ảng". Mã đầy đủ khôi phục
  // quanh thị trấn Mường Ảng (OSM/Photon, lệch 4km; ô liền kề >= 99km); đảo ngược ra QL279 đúng xã. Độ cao = đúng DEM.
  DEO_TANG_QUAI: {
    name: "Đèo Tằng Quái (Mường Ảng, Điện Biên)",
    lat: 21.52396, lon: 103.18264, elevation: 913,   // nguồn: plus code G5FM+H3J anh Phong gửi 08/12/2026 (trên QL279); DEM 913m
    zone: "A_CLOUD_TRAP",
    aliases: ['tằng quái', 'tang quai', 'đèo tằng quái', 'deo tang quai', 'săn mây tằng quái', 'mường ảng', 'muong ang']
  },
  // 09/12/2026 (phiếu gb1fd): plus code anh Phong gửi kèm bài FB "Biển mây ở Bản Sưng" (Bản Sưng Heritage Village, Cao Sơn, Đà Bắc).
  // Mã đầy đủ 7PG7R49V+WWG (scripts/pluscode.ts, tham chiếu vùng Đà Bắc, ô liền kề >= 1 độ); Photon/Nominatim không tra được xã, nên
  // vị trí xã chưa đối chiếu độc lập - chỉ dựa plus code. Độ cao = đúng DEM.
  BAN_SUNG_CAO_SON: {
    name: "Bản Sưng (Cao Sơn, Đà Bắc, Hòa Bình)",
    lat: 20.819813, lon: 105.144828, elevation: 526,   // nguồn: plus code R49V+WWG anh Phong gửi 09/12/2026; DEM 526m
    zone: "A_CLOUD_TRAP",
    aliases: ['bản sưng', 'ban sung', 'bản sưng heritage', 'ban sung heritage', 'đà bắc', 'da bac', 'hang đạo tiên', 'hang dao tien']
  },
  // 09/12/2026 (phiếu gb3d3): plus code anh Phong gửi cho Pù Xèo, Thường Xuân, Thanh Hoá.
  // Mã đầy đủ 7PF7W8F7+P7 (scripts/pluscode.ts): cách TT Thường Xuân (Photon 19,9036 N 105,3465 E) ~6 km; ô 7PG7 lệch đúng 1 độ vĩ nên loại. Độ cao = đúng DEM.
  PU_XEO: {
    name: "Pù Xèo (Thường Xuân, Thanh Hoá)",
    lat: 19.924312, lon: 105.313187, elevation: 685,   // nguồn: plus code W8F7+P7 anh Phong gửi 09/12/2026; DEM 685m
    zone: "A_CLOUD_TRAP",
    aliases: ['pù xèo', 'pu xeo', 'pù xeo', 'pu xèo']
  },
  // 09/12/2026 (phiếu g156f): plus code anh Phong gửi kèm bài FB "Biển mây Mường Tuổng ngày 9/12" (xã Đức Nhàn, Phú Thọ).
  // Mã đầy đủ 7PH6XWWJ+X62 (scripts/pluscode.ts, tham chiếu xã Đức Nhàn theo Photon 21,039 N 104,906 E, cách ~5 km; ô 7PH7 lệch đúng 1 độ vĩ nên loại).
  // Độ cao = đúng DEM. Phiếu g7ad8 (09/12): anh gửi toạ độ DMS 20°59'50"N 104°55'49"E (cách điểm này 30 m) kèm bài trang 'Mường Tuổng' ghi "Thôn Mường Tuổng, xã Đức Nhàn, Phú Thọ" - xác nhận độc lập tên thôn và xã.
  MUONG_TUONG_DUC_NHAN: {
    name: "Mường Tuổng (Đức Nhàn, Phú Thọ)",
    lat: 20.997388, lon: 104.930516, elevation: 752,   // nguồn: plus code XWWJ+X62 anh Phong gửi 09/12/2026; DEM 752m
    zone: "A_CLOUD_TRAP",
    aliases: ['mường tuổng', 'muong tuong', 'mường tuống', 'đức nhàn', 'duc nhan', 'săn mây mường tuổng']
  },
  // 09/12/2026 (phiếu g8d30): toạ độ 21°04'10"N 103°47'05"E anh Phong gửi kèm bài FB "Tin Tức Sông Mã" ("Sông Mã nhưng lại rất Tà Xùa",
  // săn mây 6h30-9h, đường bản Phòng Sài xã Sông Mã lên xã Phiêng Cằm). Toạ độ do anh đưa trực tiếp (không giải plus code); nằm quanh khu
  // trung tâm huyện Sông Mã nhưng Photon/Nominatim/Overpass không trả lời nên CHƯA đối chiếu địa danh độc lập. Độ cao = đúng DEM.
  SONG_MA_PHONG_SAI: {
    name: "Đường Phòng Sài - Phiêng Cằm (Sông Mã, Sơn La)",
    lat: 21.069444, lon: 103.784722, elevation: 792,   // nguồn: toạ độ DMS anh Phong gửi 09/12/2026; DEM 792m
    zone: "A_CLOUD_TRAP",
    aliases: ['phòng sài', 'phong sai', 'bản phòng sài', 'phiêng cằm', 'phieng cam', 'sông mã', 'song ma', 'sông mã tà xùa', 'săn mây sông mã']
  },
  // 10/12/2026 (phiếu g7d86): plus code QG74+P68 "Xín Mần, Hà Giang" anh Phong gửi kèm bài FB của Nguyễn Thế Sơn (check-in "Cửa Khẩu Mốc 5 Xín Mần Hà Giang",
  // "Hôm qua lúc 08:29" tức 09/12, video biển mây). Giải mã: 7PJ6QG74+P68 = 22.764288,104.505578 (scripts/pluscode.ts, tham chiếu vùng Xín Mần;
  // ô lân cận lệch 1° bị loại), DEM 1.721m. Cách SUOI_THAU 11,5 km nên là điểm riêng. Photon không trả lời nên CHƯA đối chiếu địa danh độc lập
  // ngoài check-in trong bài. Độ cao = đúng DEM.
  MOC_5_XIN_MAN: {
    name: "Cửa khẩu Mốc 5 (Xín Mần, Hà Giang)",
    lat: 22.764288, lon: 104.505578, elevation: 1721,   // nguồn: plus code QG74+P68 anh Phong gửi 10/12/2026; DEM 1721m
    zone: "A_CLOUD_TRAP",
    aliases: ['mốc 5', 'moc 5', 'cửa khẩu mốc 5', 'cua khau moc 5', 'mốc 5 xín mần', 'moc 5 xin man', 'biển mây xín mần']
  },
  // 11/12/2026 (phiếu g5a0b): anh Phong báo sáng nay có biển mây dày tại "762P+5XC Tiến Tạp Hoá, Chăn Nưa - Sìn Hồ, Tủa Sín Chải, Lai Châu".
  // Giải mã: 7PJ5762P+5XC = 22.250438, 103.237391 (scripts/pluscode.ts, tham chiếu vùng Sìn Hồ 22.30/103.30; ô lân cận lệch 1° bị loại), DEM 1.549m.
  // Cách SIN_HO 4,8 km nên là điểm riêng. Overpass/Nominatim không trả lời nên CHƯA đối chiếu địa danh độc lập ngoài địa chỉ anh gửi
  // (toạ độ nằm trong huyện Sìn Hồ, khớp vùng tham chiếu). Độ cao = đúng DEM.
  TIEN_TAP_HOA_SIN_HO: {
    name: "Tiến Tạp Hoá (Chăn Nưa, Sìn Hồ, Lai Châu)",
    lat: 22.250438, lon: 103.237391, elevation: 1549,   // nguồn: plus code 762P+5XC anh Phong gửi 11/12/2026; DEM 1549m
    zone: "A_CLOUD_TRAP",
    aliases: ['tiến tạp hoá', 'tien tap hoa', 'tiến tạp hóa', 'tạp hoá tiến', 'chăn nưa', 'chan nua', 'tủa sín chải', 'tua sin chai', 'chăn nưa sìn hồ', 'chan nua sin ho']
  },
  // 18/12/2026 (phiếu g8738): anh Phong gửi plus code 8PMC+X4 (Bình Lư, Lai Châu) = 7PJ58PMC+X4 = 22.334938, 103.720312
  // (scripts/pluscode.ts, tham chiếu 22.32/103.62); DEM 2380m, khớp số đo đỉnh khoảng 2.403m.
  CAN_CHUA_THIA_SANG: {
    name: "Can Chua Thìa Sảng (Sơn Bình, Lai Châu)",
    lat: 22.334938, lon: 103.720312, elevation: 2403,   // nguồn: plus code anh Phong gửi 18/12/2026; độ cao công bố, DEM 2380m
    zone: "A_CLOUD_TRAP",
    aliases: ['can chua', 'can chua thìa sảng', 'can chua thia sang', 'thìa sảng', 'thia sang']
  },
  // 22/12/2026 (phiếu g1dd1): bản du lịch Sin Suối Hồ (Lai Châu), anh Phong gửi bài Facebook có biển mây dày dưới bản.
  // Toạ độ = "Chợ phiên Sin Suối Hồ" trên Google Maps (tự tra theo dặn 17/12); các homestay trong bản nằm cách đó < 250m.
  // DEM (Open-Meteo) 1.511m, khớp độ cao bản công bố khoảng 1.500m; độ cao = đúng DEM. Chưa biết chính xác chỗ đứng của video.
  SIN_SUOI_HO: {
    name: "Bản Sin Suối Hồ (Lai Châu)",
    lat: 22.483069, lon: 103.518588, elevation: 1511,   // nguồn: Google Maps "Chợ phiên Sin Suối Hồ" (tra 22/12/2026); DEM 1511m
    zone: "A_CLOUD_TRAP",
    aliases: ['sin suối hồ', 'sin suoi ho', 'bản sin suối hồ', 'ban sin suoi ho', 'xã sin suối hồ']
  },
  // 31/12/2026 (phiếu ga881): thôn Ngải Thầu, xã Tả Củ Tỷ (Lào Cai), KHÁC Ngải Thầu Thượng ở Y Tý. Toạ độ = plus code anh Phong gửi
  // HCM6+9V (mã đầy đủ 7PJ6HCM6+9V, scripts/pluscode.ts); DEM 1.091m, độ cao = đúng DEM.
  NGAI_THAU_TA_CU_TY: {
    name: "Thôn Ngải Thầu, Tả Củ Tỷ (Lào Cai)",
    lat: 22.583437, lon: 104.412188, elevation: 1091,   // nguồn: plus code anh Phong gửi 31/12/2026; DEM 1091m
    zone: "A_CLOUD_TRAP",
    aliases: ['tả củ tỷ', 'ta cu ty', 'tả củ tỉ', 'ngải thầu tả củ tỷ', 'ngai thau ta cu ty']
  },
  // 31/12/2026 (phiếu g159e): điểm săn mây ở xã Cao Sơn (Lào Cai), toạ độ anh Phong gửi 22°36'21"N 104°08'07"E;
  // địa giới theo OSM, không có tên thôn gần đó. DEM 1.465m, độ cao = đúng DEM. KHÁC Bản Sưng - Cao Sơn (Đà Bắc).
  CAO_SON_LAO_CAI: {
    name: "Điểm săn mây xã Cao Sơn (Lào Cai)",
    lat: 22.605833, lon: 104.135278, elevation: 1465,   // nguồn: toạ độ anh Phong gửi 31/12/2026; DEM 1465m
    zone: "A_CLOUD_TRAP",
    aliases: ['cao sơn lào cai', 'cao son lao cai', 'xã cao sơn lào cai', 'cao sơn mường khương']
  },
  TA_DONG: {
    name: "Đỉnh Tà Dông / Tà Rông (Ngọc Chiến, Sơn La)",
    lat: 21.599437, lon: 104.266813, elevation: 2650,   // nguồn: plus code H7X8+QP anh Phong gửi (01/01/2027, g5eda), trùng Google Maps "Đỉnh Tà rông 2650m" (21.59939, 104.266777); DEM 2498m (đỉnh bị làm tù)
    zone: "A_CLOUD_TRAP",
    aliases: ['tà dông', 'ta dong', 'tà rông', 'ta rong', 'đỉnh tà dông', 'đỉnh tà rông', 'núi tà dông']
  },
};
