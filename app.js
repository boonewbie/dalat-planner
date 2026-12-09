/* Đà Lạt Đi Đâu – lập lịch trình tối ưu theo quãng đường di chuyển
 * Thuật toán:
 *  1) Gom các điểm tham quan theo CỤM KHOẢNG CÁCH (Farthest-First + Relocate/Swap tối ưu tổng km cả chuyến), không chia mù theo góc hướng.
 *  2) Mỗi ngày không quá 1 điểm tường hoa (tường hoa tách đều giữa các ngày); tối đa 1 điểm săn mây/ngày.
 *  3) Trong từng ngày: tối ưu thứ tự bằng hoán vị chính xác / 2-opt theo 5 chặng (Sáng → Trưa → Chiều → Tối → Dạo đêm) để tổng km ngắn nhất.
 *  4) Quán ăn sáng, ăn trưa, cafe, BBQ tối & dạo đêm chọn quán làm TỔNG QUÃNG ĐƯỜNG PHÁT SINH (detour km) nhỏ nhất dọc tuyến.
 */
(() => {
  "use strict";
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const BASE_IDS = new Set(PLACES.map(p => p.id));
  const P = Object.fromEntries(PLACES.map(p => [p.id, p]));
  const IMG = window.PLACE_IMAGES || {};
  const CAT_IMG = {
    may: "images/cloud.jpg",
    tuonghoa: "images/flowerwall.jpg",
    an: "images/food.jpg",
    nuong: "images/food.jpg",
    cafe: "images/cafe.jpg",
    checkin: "images/checkin.jpg",
    thiennhien: "images/places/thien-nhien-ho-thac/suoi-tia/1.jpg",
    dem: "images/places/an-vat-cho-dem/cho-dem/1.jpg",
    dacsan: "images/places/dac-san-dau-tay/langfarm-bui-thi-xuan/1.jpg",
    bar: "images/places/cocktail-bar-vang/on-the-rocks/1.jpg"
  };
  const TRIP_VIBES = {
    balanced: { label: "Cân bằng",       emoji: "⚖️", desc: "6–8 điểm/ngày · săn mây, ăn ngon, cafe & dạo đêm" },
    chill:    { label: "Chill chữa lành", emoji: "🌿", desc: "Nhịp chậm 6 điểm · cafe rừng thông, cơm nhà, không chạy show" },
    photo:    { label: "Săn ảnh & Trend", emoji: "📸", desc: "Tường hoa hot, góc Ghiền ĐL & cafe view hoàng hôn" },
    food:     { label: "Foodtour ăn sập", emoji: "🍜", desc: "Quán 4.8★, gà nướng cơm lam, ăn xế, BBQ & xiên đêm" }
  };
  const ROUTE_PRESETS = [
    {
      title: "🌿 Tuyến Chill Chữa Lành – Không Chạy Show (Gen Z Viral)",
      desc: "Nhịp chậm đúng gu Gen Z: Cà phê Tùng sáng → Don Bosco → Cơm Nhà Linh → Lưng Chừng Cafe → Nướng Mậu Dịch → Sữa nóng.",
      ids: ["banh-can-nha-chung", "tung-cafe", "nha-tho-don-bosco", "com-nha-linh", "lung-chung", "nuong-mau-dich", "sua-dau-nanh-tbh"]
    },
    {
      title: "🌅 Tuyến Hoàng Hôn Acoustic & Hidden Bar Đêm",
      desc: "SUP sương sớm Suối Tía → Bánh mì chảo → Bếp 1985 → 1/2 Circle bên suối → Hoàng hôn Lululola → Nướng Chiếc Rương → On The Rocks Bar.",
      ids: ["suoi-tia", "banh-mi-chao-icolor", "bep-1985-da-lat", "half-circle", "lululola", "tiem-nuong-chiec-ruong", "on-the-rocks"]
    },
    {
      title: "🍜 Tuyến Foodtour Ăn Sập Phố Núi (Top 4.8★ G.Maps)",
      desc: "Xíu mại Hoàng Diệu → Nhà thờ Hồng → Nem nướng Bà Hùng → Still Cafe → Kem bơ Thanh Thảo → Fungi Chingu BBQ → Sữa Cô Lan.",
      ids: ["xiu-mai-hoang-dieu", "domaine-de-marie", "nem-nuong-ba-hung", "still-cafe", "kem-bo-thanh-thao", "fungi-chingu", "sua-dau-nanh-co-lan"]
    },
    {
      title: "🍓 Tuyến Ngày Cuối Thư Thả: Hái Dâu Sạch & Mua Quà Chuẩn Gốc",
      desc: "Phở thố đá → Vườn dâu Chú Hùng → Cơm Nhà Linh → Blue Dream Bread → L'angfarm Flagship → Lẩu gà lá é → Tiệm Trà Phụng.",
      ids: ["pho-tho-chu-gia", "vuon-dau-chu-hung", "com-nha-linh", "blue-dream-bread", "langfarm-bui-thi-xuan", "lau-ga-tao-ngo", "tiem-tra-phung"]
    },
    {
      title: "📸 Tuyến Sống Ảo Ghiền Đà Lạt (Don Bosco – Nguyễn Khuyến – Hàn Thuyên – Đồi Ngô Quyền – Persimmon – Tháp Vinaphone)",
      desc: "Gom trọn các góc chụp mới từ bộ ảnh Ghiền Đà Lạt theo cung đường từ P.5/P.6 qua trung tâm tới Hùng Vương.",
      ids: ["banh-can-nha-chung", "duong-nguyen-khuyen", "duong-han-thuyen", "doi-ngo-quyen", "nha-tho-don-bosco", "duong-ray-tran-quy-cap", "doc-persimmon", "lau-ga-tao-ngo", "thap-vinaphone"]
    },
    {
      title: "🌸 Tuyến Săn Trọn 7 Tường Hoa Đang Sốt & Nướng Chill",
      desc: "Hẻm 63 & 19 Đống Đa → Cafe Tháng 3 → Tường hoa Stillus Pool → CF Đồi Cù → Mai anh đào Cô Giang → Tường hoa & Nướng 4:20 Lữ Gia.",
      ids: ["banh-can-nha-chung", "tuong-hoa-hem-63-dong-da", "tuong-hoa-19-dong-da", "ca-phe-thang-3", "tuong-hoa-stillus-pool", "tuong-hoa-cf-doi-cu", "mai-anh-dao-co-giang", "tuong-hoa-103-lu-gia", "quan-4h20-grill-chill"]
    },
    {
      title: "☁️ Tuyến Tây Bắc: Đồi Đa Phú → Xíu mại Hoàng Diệu → Nhà thờ Hồng → Túk Túk",
      desc: "Săn mây Đa Phú đổ thẳng về trục Hoàng Diệu – Ngô Quyền – Nguyễn Công Trứ, không vòng vèo.",
      ids: ["da-phu", "xiu-mai-hoang-dieu", "domaine-de-marie", "la-viet", "tiem-ga-tuk-tuk", "blue-dream-bread", "lau-bo-quan-go", "banh-trang-di-dinh"]
    },
    {
      title: "🍵 Tuyến Đông Nam: Cầu Đất → Vườn Hồng Nhà Tom → Chika Farm → Xóm Lèo",
      desc: "Đi xa nhất sáng sớm rồi tạt dần về dọc trục Xuân Trường – Xuân Thọ – Trại Mát – Xóm Lèo ngắm đèn.",
      ids: ["cau-dat", "vuon-hong-nha-tom", "chika-farm", "linh-phuoc", "tui-mo-to", "loi-cua-gio", "tiem-nuong-xom-leo"]
    },
    {
      title: "🌼 Tuyến Tây (Đèo Tà Nung): Fresh Garden → Mongo Land → The Florest → Chùa Linh Ẩn",
      desc: "Gom trọn cung đường hoa & thảo nguyên Tà Nung đang viral TikTok trong 1 hướng duy nhất.",
      ids: ["pho-tho-chu-gia", "fresh-garden", "mongo-land", "the-florest", "me-linh", "chua-linh-an-thac-voi", "lau-ga-tu-beo", "sua-dau-nanh-tbh"]
    },
    {
      title: "🚣 Tuyến Nam (Tuyền Lâm – Prenn): SUP Suối Tía → 1/2 Circle → Datanla → Tiệm Trà Phụng",
      desc: "Sương sớm trên Hồ Tuyền Lâm, cafe bên bờ suối, trượt thác Datanla, tối uống trà ấm ở Tiệm Trà Phụng.",
      ids: ["suoi-tia", "banh-mi-chao-icolor", "truc-lam", "half-circle", "datanla", "lululola", "lau-ga-tao-ngo", "tiem-tra-phung"]
    },
    {
      title: "📸 Tuyến Top Ghiền Đà Lạt (Đông Bắc – Ga Cổ): Thiên Phúc Đức → Vườn dâu → Hội quán Ghiền ĐL",
      desc: "Săn mây Thiên Phúc Đức, hái dâu Nhật tại vườn, chiều ghé Ga Đà Lạt – Still Cafe – Hội quán Ghiền Đà Lạt.",
      ids: ["thien-phuc-duc", "banh-uot-long-ga-long", "vuon-dau-biofresh", "ga-da-lat", "hoi-quan-ghien-da-lat", "still-cafe", "oc-nhoi-thit-33", "kem-bo-thanh-thao"]
    }
  ];
  const TREND_HIGHLIGHTS = [
    { id: "cai-coc-me", tag: "☕ Sáng P.5 · Nghỉ T4", note: "Cái Cốc Mẻ 15 Ngô Huy Diễn (07:00–13:00) – cà phê vỏ chanh mặn & những chiếc cốc mẻ độc bản." },
    { id: "ryuu-cafe", tag: "🎨 Vẽ ly · 53 T.C.Định", note: "Ryuu Cafe lầu 1, 53 Trương Công Định – tự tay vẽ trang trí ly, uống Matcha & flan kem." },
    { id: "ca-rem-bong-bong", tag: "🍨 Kem thủ công", note: "Cà Rem Bông Bông cuối hẻm 202 Phan Đình Phùng – kem gelato trái cây Đà Lạt cực mịn." },
    { id: "tiem-tra-phung", tag: "🍵 Chill tối hẻm 59", note: "Tiệm Trà Phụng cuối hẻm 59 Đống Đa – uống trà sữa nướng, nướng khoai bắp ấm áp buổi tối." },
    { id: "hoang-hon-chieu", tag: "🌅 Chiều tối Trại Mát", note: "Tiệm cà phê Hoàng Hôn Chiều (Dốc số 9) ngắm thung lũng lên đèn cực chill lúc chập tối." },
    { id: "nha-tho-don-bosco", tag: "📸 Ghiền Đà Lạt", note: "Hàng cột trắng châu Âu cực sang tại 36 Bùi Thị Xuân ngay trung tâm." },
    { id: "fungi-chingu", tag: "🥩 BBQ Hàn Quốc", note: "Fungi Chingu nướng bàn đá ngay Chợ Đêm – top review Google Maps Đà Lạt." },
    { id: "nuong-mau-dich", tag: "🔥 Nướng Bao Cấp", note: "Cửa Hàng Nướng Mậu Dịch 28B Trần Hưng Đạo – nướng giấy bạc cực ấm cúng." },
    { id: "kaki-ramen", tag: "🍜 4.9★ G.Maps", note: "Kaki Ramen 1/4 Nguyễn Đình Chiểu – tô ramen nóng hổi siêu ngon giữa trời lạnh." },
    { id: "com-nha-linh", tag: "🍚 4.8★ Cơm Nhà", note: "Quán Cơm Linh chuẩn mâm cơm mẹ nấu ấm lòng buổi trưa Đà Lạt." },
    { id: "langfarm-bui-thi-xuan", tag: "🍓 Đặc sản làm quà", note: "L'angfarm Flagship 51 Bùi Thị Xuân – hồng treo gió, dâu sấy niêm yết giá rõ." },
    { id: "on-the-rocks", tag: "🍸 Cocktail Bar", note: "On The Rocks tầng hầm 69 Trương Công Định – bespoke cocktail cực chill." },
    { id: "the-milla-ba-trieu", tag: "🥂 Chill 28 Bà Triệu", note: "The Milla 28 Bà Triệu – quán bar trendy ấm cúng ngay trung tâm phố núi." },
    { id: "no-bar-da-lat", tag: "🍹 Modern Cocktails", note: "NO.bar 63 Trương Công Định – cocktail pha chế từ nguyên liệu hữu cơ Đà Lạt." },
    { id: "le-retour-wine-bar", tag: "🍷 4.9★ Wine Bar", note: "Le Retour 38 Phan Bội Châu – tiệm rượu vang nhỏ xinh chuẩn hẹn hò lãng mạn." },
    { id: "xien-nuong-a-u", tag: "🍢 Xiên nướng viral", note: "Thiên đường thịt xiên nướng vỉa hè 47 Phù Đổng Thiên Vương đông nghẹt giới trẻ." },
    { id: "banh-trang-112-nvt", tag: "🔥 Bánh tráng nướng", note: "112 Nguyễn Văn Trỗi – bánh giòn rụm ngập topping, review cực cao Google Maps." },
    { id: "sua-dau-nanh-co-lan", tag: "🥛 Sữa nóng vỉa hè", note: "Sữa đậu nành nóng Cô Lan 185 Phan Đình Phùng đúng chuẩn vibe đêm Đà Lạt." },
    { id: "doc-persimmon", tag: "📸 Ghiền Đà Lạt", note: "Con dốc lan can trắng view thung lũng & vườn hồng 96B Hùng Vương." },
    { id: "duong-ray-tran-quy-cap", tag: "🚂 Ghiền Đà Lạt", note: "Đoạn đường ray phủ cỏ xanh mướt chuẩn vibe phim thanh xuân." },
    { id: "doi-ngo-quyen", tag: "🌲 Ghiền Đà Lạt", note: "Đồi Lính đường Ngô Quyền ôm trọn view nhà phố Đà Lạt dưới tán thông." },
    { id: "tuong-hoa-hem-63-dong-da", tag: "🔥 Đang sốt MXH", note: "Tường hoa mắt huyền cao > 2m phủ kín hẻm 63 Đống Đa, đi sớm trước khi đông!" },
    { id: "tuong-hoa-103-lu-gia", tag: "🌸 Tường hoa + BBQ", note: "Ngay bãi đỗ xe quán 4:20 Grill & Chill Out (103 Lữ Gia) rộng thoáng." },
    { id: "mai-anh-dao-co-giang", tag: "🌸 Cô Giang", note: "Cây mai anh đào đẹp bậc nhất Đà Lạt giữa dãy biệt thự Pháp cổ." },
    { id: "tuong-hoa-cf-doi-cu", tag: "🌸 Sát Hồ Xuân Hương", note: "Tường hoa ngay bãi giữ xe CF Đồi Cù trung tâm, tiện ghé mọi khung giờ." },
    { id: "vuon-hong-nha-tom", tag: "🍅 Mùa hồng T12", note: "Vườn hồng chín đỏ rực trĩu cành trên cung đường về từ Đồi chè Cầu Đất." },
    { id: "tiem-nuong-xom-leo", tag: "🔥 Hoàng hôn & BBQ", note: "Vừa ăn nướng vừa ngắm biển đèn nhà lồng rực sáng cả thung lũng Xóm Lèo." },
    { id: "the-florest", tag: "📸 Top Ghiền ĐL", note: "Thung lũng hoa tự nhiên rộng 60ha giữa rừng thông Tà Nung nguyên sơ." },
    { id: "puppy-farm", tag: "🐶 Top Ghiền ĐL", note: "Đồi hoa + trượt phao khô cầu vồng & dàn cún Corgi, Alaska siêu quấn khách." },
    { id: "blue-dream-bread", tag: "🥐 Tiệm bánh cổ tích", note: "Nhà gỗ màu be kem ngập cẩm tú cầu & bánh bơ Pháp mới ra lò." },
    { id: "hoi-quan-ghien-da-lat", tag: "☕ Ghiền Đà Lạt", note: "Tổ hợp 'Ăn Bánh Uống Trà' & Tạp hóa cô Cúc hoài niệm tại 65 Nguyễn Trãi." }
  ];
  const EAT_CATS = ["an", "nuong", "cafe", "dem", "bar"];
  const SIGHT_CATS = ["may", "tuonghoa", "checkin", "thiennhien", "dacsan"];
  const LS_KEY = "dalat-planner-v1";
  const DAY_NAMES = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

  // ───────── State ─────────
  const tomorrow = () => { const d = new Date(); d.setDate(d.getDate() + 1); return d.toISOString().slice(0, 10); };
  const defaultState = () => ({
    days: 3, startDate: tomorrow(), start: { ...DALAT_CENTER },
    cats: ["may", "tuonghoa", "checkin", "cafe", "an", "nuong", "dem"], vibe: "balanced", sunrise: true, autofill: true,
    wish: [], plan: [[], [], []], active: 0, welcomed: false, hiddenCats: [], customPlaces: []
  });
  let state = defaultState();
  function save() {
    if (window.DalatAuth?.getSession()) window.DalatAuth.saveUserPlan(state);
  }
  function normalizePlan() {
    state.plan = state.plan.map(d => d.filter(e => P[e.id]));
    while (state.plan.length < state.days) state.plan.push([]);
    if (state.plan.length > state.days) {
      const extra = state.plan.splice(state.days).flat();
      if (extra.length) state.plan[state.days - 1].push(...extra);
    }
    state.active = Math.min(state.active, state.days - 1);
  }

  // ───────── Geo / time helpers ─────────
  const rad = d => d * Math.PI / 180;
  function km(a, b) {
    const R = 6371, dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  function bearing(a, b) {
    const y = Math.sin(rad(b.lng - a.lng)) * Math.cos(rad(b.lat));
    const x = Math.cos(rad(a.lat)) * Math.sin(rad(b.lat)) - Math.sin(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.cos(rad(b.lng - a.lng));
    return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  }
  const roadCache = {}; // "lat,lng|lat,lng" -> km (từ OSRM)
  const ptKey = p => p.lat.toFixed(5) + "," + p.lng.toFixed(5);
  function roadKm(a, b) {
    const k = ptKey(a) + "|" + ptKey(b);
    return roadCache[k] ?? km(a, b) * 1.35;
  }
  function travelMin(a, b) {
    const d = roadKm(a, b);
    if (d < 0.05) return 0;
    const speed = d > 8 ? 35 : 24; // xe máy: đường đèo ngoại ô / nội thành
    return Math.max(3, Math.round(d / speed * 60));
  }
  const toMin = s => { const [h, m] = s.split(":").map(Number); return h * 60 + m; };
  const fmt = m => { m = Math.round(m); const h = Math.floor(m / 60) % 24; return String(h).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); };
  const openRange = p => { const [a, b] = p.open.split("-"); const s = toMin(a); let e = toMin(b); if (e <= s) e += 1440; return [s, e]; };
  const isOpenAt = (p, m) => { const [a, b] = openRange(p); return (m >= a && m <= b) || (m + 1440 >= a && m + 1440 <= b); };
  const shortName = p => p.name.replace(/\s*\(.*?\)\s*/g, " ").split(" – ")[0].trim();
  const effSlot = p => (p.slot === "sunrise" && !state.sunrise) ? "morning" : p.slot;
  const isEat = p => EAT_CATS.includes(p.cat) && effSlot(p) !== "sunrise";
  const isSight = p => !isEat(p);
  const LUNCH_PRIORITY_IDS = new Set([
    "com-lam-ga-nuong-lua-hong", "tiem-ga-tuk-tuk", "com-nha-linh",
    "banh-beo-so-4", "nem-nuong-ba-hung", "com-nieu-nhu-ngoc",
    "tiem-com-nha-gach", "bep-1985-da-lat", "tiem-com-ngay-ba-bua",
    "com-nieu-vinh-ky", "kaki-ramen", "tiem-ga-lung-chung-doi"
  ]);
  const NIGHT_WALK_GROUPS = [
    ["tiem-tra-phung"],
    ["sua-dau-nanh-tbh", "sua-dau-nanh-co-lan", "che-he-da-lat"],
    ["le-retour-wine-bar", "on-the-rocks", "blue-hour-tavern"]
  ];
  const NIGHT_WALK_IDS = new Set([...NIGHT_WALK_GROUPS.flat(), "quang-truong-lam-vien", "ho-xuan-huong", "thap-vinaphone", "cho-dem"]);
  const isLunchPlace = p => LUNCH_PRIORITY_IDS.has(p.id) || (p.cat === "an" && effSlot(p) === "lunch");
  const isDinnerPlace = p => (p.cat === "nuong" && p.id !== "tiem-ga-lung-chung-doi") || (p.cat === "an" && effSlot(p) === "dinner");
  function effPhase(e) {
    if (e?.phase) return e.phase;
    const p = P[e.id], s = effSlot(p);
    if (s === "sunrise") return "sunrise";
    if (p.cat === "an" && s === "breakfast") return "breakfast";
    if (isLunchPlace(p)) return "lunch";
    if (isDinnerPlace(p)) return "dinner";
    if (s === "night" || p.id === "thap-vinaphone") return "night";
    if (s === "sunset") return "sunset";
    if (s === "afternoon") return "afternoon";
    if (p.cat === "cafe" && s === "any") return "afternoon";
    return "morning";
  }
  const PHASE_RANK = { sunrise: 0, breakfast: 1, morning: 2, lunch: 3, afternoon: 4, sunset: 5, dinner: 6, night: 7 };
  const PHASE_META = {
    sang:  "🌅 Buổi sáng · Săn mây, ăn sáng & check-in",
    trua:  "🍚 Buổi trưa · Ăn trưa nghỉ chân",
    chieu: "☕ Buổi chiều · Cafe & check-in chụp hình",
    toi:   "🔥 Buổi tối · BBQ, nướng & lẩu nóng",
    dem:   "🌙 Dạo tối · Tiệm trà, cafe chill & ăn đêm"
  };
  function phaseGroup(phase) {
    if (phase === "sunrise" || phase === "breakfast" || phase === "morning") return "sang";
    if (phase === "lunch") return "trua";
    if (phase === "afternoon" || phase === "sunset") return "chieu";
    if (phase === "dinner") return "toi";
    return "dem";
  }

  // ───────── Timeline ─────────
  const WAIT_FROM = { breakfast: "06:45", lunch: "11:15", afternoon: "13:15", sunset: "16:00", dinner: "17:45", night: "19:30" };
  function timeline(entries, start = state.start) {
    const out = [];
    let cur = start, t;
    const first = entries[0] && P[entries[0].id];
    if (first && effPhase(entries[0]) === "sunrise") t = toMin("05:00") - travelMin(start, first);
    else t = toMin("07:30");
    const departAt = t;
    let totalKm = 0;
    entries.forEach((e, i) => {
      const p = P[e.id];
      const legKm = roadKm(cur, p), legMin = travelMin(cur, p);
      let arrive = t + legMin;
      const phase = effPhase(e);
      let earliest = openRange(p)[0];
      if (WAIT_FROM[phase]) earliest = Math.max(earliest, toMin(WAIT_FROM[phase]));
      if (phase === "sunrise" && i === 0) earliest = Math.max(earliest, toMin("05:00"));
      const wait = Math.max(0, earliest - arrive);
      const begin = arrive + wait;
      const warn = [];
      const [, close] = openRange(p);
      if (begin > close) warn.push("Có thể đã đóng cửa (" + p.open + ")");
      else if (begin + p.stay > close + 15) warn.push("Đóng cửa lúc " + fmt(close));
      if (phase === "sunrise" && begin > toMin("06:30")) warn.push("Tới muộn, mây có thể đã tan");
      if (phase === "lunch" && begin > toMin("14:00")) warn.push("Ăn trưa hơi muộn");
      out.push({ e, p, phase, legKm, legMin, arrive, wait, begin, end: begin + p.stay, warn });
      totalKm += legKm;
      t = begin + p.stay; cur = p;
    });
    const backKm = entries.length ? roadKm(cur, start) : 0;
    const backMin = entries.length ? travelMin(cur, start) : 0;
    return { stops: out, departAt, backKm, backMin, endAt: t + backMin, totalKm: totalKm + backKm };
  }
  function routeKm(entries) { return timeline(entries).totalKm; }

  // ───────── Ordering one day (5 chặng: Sáng → Trưa → Chiều → Tối → Dạo đêm, tối ưu tổng km) ─────────
  function exactPathOrder(list, fromPt, toPt) {
    if (list.length <= 1) return [...list];
    if (list.length <= 5) {
      let bestOrder = list, bestKm = Infinity;
      const perm = (arr, k) => {
        if (k === arr.length) {
          let d = km(fromPt, P[arr[0].id]);
          for (let i = 0; i < arr.length - 1; i++) d += km(P[arr[i].id], P[arr[i + 1].id]);
          if (toPt) d += km(P[arr[arr.length - 1].id], toPt);
          if (d < bestKm) { bestKm = d; bestOrder = [...arr]; }
          return;
        }
        for (let i = k; i < arr.length; i++) {
          [arr[k], arr[i]] = [arr[i], arr[k]];
          perm(arr, k + 1);
          [arr[k], arr[i]] = [arr[i], arr[k]];
        }
      };
      perm([...list], 0);
      return bestOrder;
    }
    const rest = [...list], out = [];
    let cur = fromPt;
    const anchor = toPt || fromPt;
    while (rest.length) {
      let bi = 0, bs = Infinity;
      rest.forEach((e, i) => {
        const p = P[e.id];
        const s = km(cur, p) + (rest.length > 1 ? km(p, anchor) * 0.2 : 0);
        if (s < bs) { bs = s; bi = i; }
      });
      const e = rest.splice(bi, 1)[0]; out.push(e); cur = P[e.id];
    }
    // 2-opt tinh chỉnh đường đi ngắn nhất giữ nguyên điểm đầu/cuối
    const pathLen = arr => {
      let d = km(fromPt, P[arr[0].id]);
      for (let i = 0; i < arr.length - 1; i++) d += km(P[arr[i].id], P[arr[i + 1].id]);
      if (toPt) d += km(P[arr[arr.length - 1].id], toPt);
      return d;
    };
    let improved = true, curLen = pathLen(out);
    while (improved) {
      improved = false;
      for (let i = 0; i < out.length - 1; i++) {
        for (let j = i + 1; j < out.length; j++) {
          const cand = out.slice(0, i).concat(out.slice(i, j + 1).reverse(), out.slice(j + 1));
          const len = pathLen(cand);
          if (len < curLen - 0.05) {
            out.splice(0, out.length, ...cand);
            curLen = len; improved = true;
          }
        }
      }
    }
    return out;
  }
  function slotWindow(p, e) {
    const ph = e ? effPhase(e) : effSlot(p);
    if (ph === "afternoon" || (p.cat === "cafe" && effSlot(p) === "any")) return [toMin("13:15"), toMin("17:15")];
    const w = SLOTS[ph] || SLOTS.any; return [toMin(w.from), toMin(w.to)];
  }
  function insertionCost(seq, e, i, baseKm) {
    const cand = seq.slice(0, i).concat([e], seq.slice(i));
    const tl = timeline(cand);
    const st = tl.stops[i];
    const [from, to] = slotWindow(P[e.id], e);
    const late = Math.max(0, st.begin - to), early = Math.max(0, from - st.arrive);
    const r = PHASE_RANK[st.phase] ?? 2;
    let orderPen = 0;
    for (let k = 0; k < i; k++) if ((PHASE_RANK[tl.stops[k].phase] ?? 2) > r) orderPen += 60;
    for (let k = i + 1; k < tl.stops.length; k++) if ((PHASE_RANK[tl.stops[k].phase] ?? 2) < r) orderPen += 60;
    const lateAll = tl.stops.reduce((s, x) => s + (x.warn.length ? 120 : 0), 0);
    const detour = tl.totalKm - baseKm;
    return { cost: detour * 4 + late * 0.9 + early * 0.25 + orderPen + lateAll, detour, i };
  }
  function bestInsert(seq, e) {
    const baseKm = routeKm(seq);
    const lockFirst = seq[0] && effPhase(seq[0]) === "sunrise" ? 1 : 0;
    let best = { cost: Infinity, detour: 0, i: seq.length };
    for (let i = lockFirst; i <= seq.length; i++) {
      const res = insertionCost(seq, e, i, baseKm);
      if (res.cost < best.cost) best = res;
    }
    return best;
  }
  function buildPhaseSeq(S, buckets, morningSights, afternoonSights, morningCafes, afternoonCafes, firstSun) {
    const lunchAnchor = buckets.lunch.length ? centroid(buckets.lunch.map(e => e.id)) : S;
    const afterSunrisePt = firstSun.length ? P[firstSun[0].id] : S;
    const bfOrdered = exactPathOrder(buckets.breakfast, afterSunrisePt, morningSights.length ? P[morningSights[0].id] : lunchAnchor);
    const afterBfPt = bfOrdered.length ? P[bfOrdered[bfOrdered.length - 1].id] : afterSunrisePt;
    const tag = (list, ph) => list.map(e => (e.phase === ph ? e : { ...e, phase: ph }));
    const mItemsRaw = [];
    if (!firstSun.length && !bfOrdered.length && morningCafes.length) {
      const cOrd = exactPathOrder(morningCafes, afterBfPt, morningSights.length ? P[morningSights[0].id] : lunchAnchor);
      mItemsRaw.push(...tag(cOrd, "morning"), ...tag(exactPathOrder(morningSights, P[cOrd[cOrd.length - 1].id], lunchAnchor), "morning"));
    } else {
      mItemsRaw.push(...tag(exactPathOrder([...morningCafes, ...morningSights], afterBfPt, lunchAnchor), "morning"));
    }
    const morningNormal = [...tag(firstSun, "sunrise"), ...tag(bfOrdered, "breakfast"), ...mItemsRaw];
    let morningSeq = morningNormal;
    if (firstSun.length && bfOrdered.length && mItemsRaw.length) {
      const mItemsAlt = tag(exactPathOrder([...morningCafes, ...morningSights], P[firstSun[0].id], P[bfOrdered[0].id]), "morning");
      const mAlt = [...tag(firstSun, "sunrise"), ...mItemsAlt, ...tag(bfOrdered, "breakfast")];
      const pathKm = arr => {
        let d = km(S, P[arr[0].id]) + km(P[arr[arr.length - 1].id], lunchAnchor);
        for (let k = 0; k < arr.length - 1; k++) d += km(P[arr[k].id], P[arr[k + 1].id]);
        return d;
      };
      if (pathKm(mAlt) + 6 < pathKm(morningNormal)) {
        const wNorm = timeline(morningNormal).stops.reduce((s, x) => s + x.warn.length, 0);
        const wAlt = timeline(mAlt).stops.reduce((s, x) => s + x.warn.length, 0);
        if (wAlt <= wNorm) morningSeq = mAlt;
      }
    }
    const lastMorningPt = morningSeq.length ? P[morningSeq[morningSeq.length - 1].id] : S;
    const dinnerAnchor = buckets.dinner.length ? centroid(buckets.dinner.map(e => e.id)) : S;
    const preDinnerAnchor = buckets.sunset.length ? P[buckets.sunset[0].id] : dinnerAnchor;
    const aftPool = [...afternoonSights, ...afternoonCafes];
    const lunchSeq = exactPathOrder(buckets.lunch, lastMorningPt, aftPool.length ? P[aftPool[0].id] : preDinnerAnchor);
    const lastLunchPt = lunchSeq.length ? P[lunchSeq[lunchSeq.length - 1].id] : lastMorningPt;
    const aftEndAnchor = buckets.sunset.length ? P[buckets.sunset[0].id] : dinnerAnchor;
    // Thử cả 2 thứ tự chiều (Check-in -> Cafe vs Cafe -> Check-in) xem cách nào ít quay đầu km hơn
    const aftA_s = tag(exactPathOrder(afternoonSights, lastLunchPt, afternoonCafes.length ? P[afternoonCafes[0].id] : aftEndAnchor), "afternoon");
    const aftA_c = tag(exactPathOrder(afternoonCafes, aftA_s.length ? P[aftA_s[aftA_s.length - 1].id] : lastLunchPt, aftEndAnchor), "afternoon");
    const aftB_c = tag(exactPathOrder(afternoonCafes, lastLunchPt, afternoonSights.length ? P[afternoonSights[0].id] : aftEndAnchor), "afternoon");
    const aftB_s = tag(exactPathOrder(afternoonSights, aftB_c.length ? P[aftB_c[aftB_c.length - 1].id] : lastLunchPt, aftEndAnchor), "afternoon");
    const optA = [...aftA_s, ...aftA_c], optB = [...aftB_c, ...aftB_s];
    const subLen = arr => {
      if (!arr.length) return 0;
      let d = km(lastLunchPt, P[arr[0].id]) + km(P[arr[arr.length - 1].id], aftEndAnchor);
      for (let i = 0; i < arr.length - 1; i++) d += km(P[arr[i].id], P[arr[i + 1].id]);
      return d;
    };
    const aftOrdered = subLen(optB) + 0.5 < subLen(optA) ? optB : optA;
    const afterAftSubPt = aftOrdered.length ? P[aftOrdered[aftOrdered.length - 1].id] : lastLunchPt;
    const sunsetOrd = tag(exactPathOrder(buckets.sunset, afterAftSubPt, dinnerAnchor), "sunset");
    const afterAftPt = sunsetOrd.length ? P[sunsetOrd[sunsetOrd.length - 1].id] : afterAftSubPt;
    const nightAnchor = buckets.night.length ? P[buckets.night[0].id] : S;
    const dinnerSeq = tag(exactPathOrder(buckets.dinner, afterAftPt, nightAnchor), "dinner");
    const lastDinnerPt = dinnerSeq.length ? P[dinnerSeq[dinnerSeq.length - 1].id] : afterAftPt;
    const nightSeq = tag(exactPathOrder(buckets.night, lastDinnerPt, S), "night");
    return [...morningSeq, ...tag(lunchSeq, "lunch"), ...aftOrdered, ...sunsetOrd, ...dinnerSeq, ...nightSeq];
  }
  const isFlowerWall = p => !!p && (p.id.startsWith("tuong-hoa-") || /tường hoa/i.test(p.name));
  const isFarm = p => !!p && (p.farm || /mongo land|puppy farm|chika farm|dapa hill|cao nguyên hoa|dalat milk farm|zoodoo|thôn 13/i.test(p.name));

  function orderDay(entries) {
    const S = state.start;
    const buckets = { sun: [], breakfast: [], lunch: [], dinner: [], night: [], sunset: [], cafes: [], sights: [] };
    entries.forEach(e => {
      const p = P[e.id], ph = effPhase(e);
      if (ph === "sunrise") buckets.sun.push(e);
      else if (ph === "breakfast") buckets.breakfast.push(e);
      else if (ph === "lunch") buckets.lunch.push(e);
      else if (ph === "dinner") buckets.dinner.push(e);
      else if (ph === "night") buckets.night.push(e);
      else if (ph === "sunset") buckets.sunset.push(e);
      else if (p.cat === "cafe") buckets.cafes.push(e);
      else buckets.sights.push(e);
    });
    buckets.sun.sort((a, b) => (P[b.id].pick ? 1 : 0) - (P[a.id].pick ? 1 : 0));
    const firstSun = buckets.sun[0] ? [buckets.sun[0]] : [];
    if (buckets.sun.length > 1) buckets.sights.push(...buckets.sun.slice(1));

    const scoreSeq = seq => {
      const tl = timeline(seq);
      const warns = tl.stops.reduce((s, x) => s + x.warn.length, 0);
      return tl.totalKm + warns * 40;
    };

    // Farm / khu vui chơi lớn (stay ~3h): luôn chiếm trọn 1 buổi (Sáng → Trưa HOẶC hết 1 buổi Chiều), không nhồi thêm điểm tham quan/cafe cùng buổi đó
    const farmIdx = buckets.sights.findIndex(e => isFarm(P[e.id]));
    if (farmIdx >= 0) {
      const farm = buckets.sights[farmIdx];
      const farmP = P[farm.id];
      const otherSights = buckets.sights.filter((_, idx) => idx !== farmIdx);
      const tryFarmMode = mode => {
        const mSights = mode === "morning" ? [farm] : otherSights.slice(0, 2);
        const aSights = mode === "morning" ? otherSights : [farm, ...otherSights.slice(2)];
        const mCafes = mode === "morning" ? [] : [...buckets.cafes];
        const aCafes = mode === "morning" ? [...buckets.cafes] : [];
        const seq = buildPhaseSeq(S, buckets, mSights, aSights, mCafes, aCafes, firstSun);
        const latePenalty = mode === "afternoon" && (farmP.preferMorning || openRange(farmP)[1] < toMin("17:00")) ? 50 : 0;
        const mLateLunch = mode === "morning" && firstSun.length ? 6 : 0;
        return { mode, seq, score: scoreSeq(seq) + latePenalty + mLateLunch };
      };
      const candidates = [];
      if (farm.phase !== "afternoon") candidates.push(tryFarmMode("morning"));
      if (farm.phase !== "morning" && (!farmP.preferMorning || farm.phase === "afternoon")) candidates.push(tryFarmMode("afternoon"));
      if (!candidates.length) candidates.push(tryFarmMode("morning"));
      candidates.sort((a, b) => a.score - b.score);
      return candidates[0].seq;
    }

    const morningSights = [], afternoonSights = [], flexSights = [];
    buckets.sights.forEach(e => {
      const p = P[e.id];
      if (openRange(p)[1] < toMin("15:30")) morningSights.push(e);
      else if (e.phase === "morning" && effSlot(p) === "morning") flexSights.push(e);
      else if (e.phase === "afternoon" || effSlot(p) === "afternoon") flexSights.push(e);
      else flexSights.push(e);
    });
    // Xếp các điểm xa vào cụm buổi sáng (hoặc ghép cùng buổi nếu gần nhau), kiểm tra tổng km + giờ trưa hợp lý
    const anchorOut = firstSun.length ? P[firstSun[0].id] : S;
    flexSights.sort((a, b) => km(anchorOut, P[a.id]) - km(anchorOut, P[b.id]));
    let morningMin = firstSun.length ? 85 : 0;
    morningSights.forEach(e => { morningMin += (P[e.id].stay || 50); });
    const morningBudget = firstSun.length ? 1 : 2;
    flexSights.forEach(e => {
      const st = P[e.id].stay || 50;
      const preferMorn = effSlot(P[e.id]) !== "afternoon" && e.phase !== "afternoon";
      if (preferMorn && morningSights.length < morningBudget && morningMin + st <= 165) {
        morningSights.push(e);
        morningMin += st;
      } else {
        afternoonSights.push(e);
      }
    });

    const morningCafes = [], afternoonCafes = [];
    buckets.cafes.forEach(e => {
      const p = P[e.id];
      if (e.phase === "morning" || (!e.phase && effSlot(p) === "morning")) morningCafes.push(e);
      else afternoonCafes.push(e);
    });
    if (!afternoonCafes.length && !buckets.sunset.length && morningCafes.length >= 2) {
      morningCafes.sort((a, b) => km(S, P[b.id]) - km(S, P[a.id]));
      afternoonCafes.push(morningCafes.pop());
    }

    let bestSeq = buildPhaseSeq(S, buckets, morningSights, afternoonSights, morningCafes, afternoonCafes, firstSun);
    let bestScore = scoreSeq(bestSeq);
    // Thử hoán đổi 1 điểm Sáng ↔ Chiều nếu cùng mở cửa cả ngày và giúp tổng quãng đường ngắn hơn đáng kể (tránh quay đầu)
    for (let mi = 0; mi < morningSights.length; mi++) {
      for (let ai = 0; ai < afternoonSights.length; ai++) {
        const ms = morningSights[mi], as = afternoonSights[ai];
        if (openRange(P[as.id])[1] < toMin("15:30") || openRange(P[ms.id])[1] < toMin("15:30")) continue;
        const mCand = morningSights.map((x, idx) => idx === mi ? as : x);
        const aCand = afternoonSights.map((x, idx) => idx === ai ? ms : x);
        const candSeq = buildPhaseSeq(S, buckets, mCand, aCand, morningCafes, afternoonCafes, firstSun);
        const sc = scoreSeq(candSeq);
        if (sc < bestScore - 1.2) {
          bestScore = sc;
          bestSeq = candSeq;
          morningSights[mi] = as;
          afternoonSights[ai] = ms;
        }
      }
    }
    return bestSeq;
  }

  // ───────── Vibe preference sets (Gen Z viral 2025–2026) ─────────
  const CHILL_CAFES = new Set(["tiem-tra-phung", "hoang-hon-chieu", "ryuu-cafe", "cai-coc-me", "lung-chung", "half-circle", "khu-vuon-mua-he", "tui-mo-to", "in-the-forest", "still-cafe", "tung-cafe", "binh-minh-oi", "loi-cua-gio", "doi-mot-nguoi", "cheo-veooo"]);
  const CHILL_LUNCH = new Set(["com-nha-linh", "bep-1985-da-lat", "tiem-com-ngay-ba-bua", "com-nieu-nhu-ngoc", "com-nieu-vinh-ky", "tiem-com-nha-gach"]);
  const CHILL_DINNER = new Set(["nuong-mau-dich", "tiem-nuong-chiec-ruong", "tiem-nuong-thuong-thuong", "tui-nuong-lavender", "tiem-nuong-xom-leo", "lau-ga-tao-ngo"]);
  const CHILL_NIGHT = ["tiem-tra-phung", "sua-dau-nanh-tbh", "le-retour-wine-bar", "on-the-rocks", "blue-hour-tavern", "misty-dalat-bar"];
  const PHOTO_CAFES = new Set(["hoang-hon-chieu", "ryuu-cafe", "cheo-veooo", "hoa-xuong-rong", "blue-dream-bread", "lululola", "tui-mo-to", "binh-minh-oi", "loi-cua-gio", "dalat-mountain-view", "chuyen-cua-nang"]);
  const FOOD_SNACKS = new Set(["ca-rem-bong-bong", "kem-bo-thanh-thao", "kem-bo-nari", "yaourt-pho-mai-khe-sanh", "xap-xap-ba-trieu", "tiem-banh-cui", "banh-beo-so-4"]);
  const FOOD_NIGHT = ["tiem-tra-phung", "xien-nuong-a-u", "sua-dau-nanh-co-lan", "banh-trang-112-nvt", "che-he-da-lat", "banh-trang-di-dinh"];

  // ───────── Auto plan ─────────
  const angDiff = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
  const maxFlowerForTrip = (n, vibe) => (n <= 1 || vibe === "chill" || vibe === "food") ? 1 : 2;
  function defaultWish(n) {
    const vibe = state.vibe || "balanced";
    const cats = state.cats.length ? state.cats : Object.keys(CATEGORIES);
    const sightCats = cats.filter(c => SIGHT_CATS.includes(c));
    const rank = p => {
      let s = (p.pick ? 2 : 0) + (p.hot ? 1 : 0);
      if (vibe === "photo") {
        if (p.cat === "checkin" || (p.cat === "tuonghoa" && !isFlowerWall(p))) s += 1.6;
        else if (isFlowerWall(p)) s += 1.2;
        if (p.season && /Ghiền|sốt|hồng|hoa/i.test(p.season)) s += 0.6;
      } else if (vibe === "chill") {
        if (p.cat === "thiennhien" || p.id === "suoi-tia" || p.id === "nha-tho-don-bosco" || p.id === "the-florest") s += 1.4;
        if (km(state.start, p) <= 14) s += 0.5;
      } else if (vibe === "food") {
        if (km(state.start, p) <= 8) s += 1.0;
      }
      return s;
    };
    const sights = PLACES.filter(p => (sightCats.length ? sightCats.includes(p.cat) : isSight(p)) && isSight(p) && (p.pick || p.hot))
      .sort((a, b) => rank(b) - rank(a));
    // Giới hạn số sáng dậy 4h–5h săn mây hợp lý theo nhịp chuyến đi (không ngày nào cũng dậy 4h)
    const maxSun = !state.sunrise ? 0 : (vibe === "chill" || vibe === "food" ? 1 : Math.min(2, Math.max(1, Math.ceil(n / 2))));
    const allSun = maxSun ? sights.filter(p => effSlot(p) === "sunrise") : [];
    const sun = [];
    for (const p of allSun) {
      if (sun.length >= maxSun) break;
      const b = bearing(state.start, p);
      if (sun.every(s => angDiff(b, bearing(state.start, s)) >= 45)) sun.push(p);
    }
    for (const p of allSun) { if (sun.length >= maxSun) break; if (!sun.includes(p)) sun.push(p); }

    const targetSights = vibe === "chill" ? Math.max(2, n)
      : vibe === "food" ? Math.max(2, n)
      : vibe === "photo" ? Math.max(4, n * 2)
      : Math.max(3, Math.round(n * 1.6));
    const maxFlower = maxFlowerForTrip(n, vibe);
    const maxFarm = Math.min(2, Math.max(1, Math.floor((n + 1) / 2)));
    let flowerCount = 0, farmCount = 0;
    const restPool = sights.filter(p => effSlot(p) !== "sunrise" && effSlot(p) !== "night" && !NIGHT_WALK_IDS.has(p.id));
    const rest = [];
    for (const p of restPool) {
      if (rest.length >= targetSights) break;
      if (isFlowerWall(p) && flowerCount >= maxFlower) continue;
      if (isFarm(p) && farmCount >= maxFarm) continue;
      if (rest.length < n) {
        const b = bearing(state.start, p);
        if (!rest.every(r => angDiff(b, bearing(state.start, r)) >= 35)) continue;
      }
      rest.push(p);
      if (isFlowerWall(p)) flowerCount++;
      if (isFarm(p)) farmCount++;
    }
    for (const p of restPool) {
      if (rest.length >= targetSights) break;
      if (rest.includes(p)) continue;
      if (isFlowerWall(p) && flowerCount >= maxFlower) continue;
      if (isFarm(p) && farmCount >= maxFarm) continue;
      rest.push(p);
      if (isFlowerWall(p)) flowerCount++;
      if (isFarm(p)) farmCount++;
    }
    return [...sun, ...rest].map(p => p.id);
  }

  // ───────── Auto-plan clustering by minimum travel distance (km) ─────────
  function clusterTourKm(ids) {
    if (!ids.length) return 0;
    const S = state.start;
    const ord = exactPathOrder(ids.map(id => ({ id })), S, S);
    let d = km(S, P[ord[0].id]);
    for (let i = 0; i < ord.length - 1; i++) d += km(P[ord[i].id], P[ord[i + 1].id]);
    return d + km(P[ord[ord.length - 1].id], S);
  }
  function clusterByDistance(sightIds, n) {
    const days = Array.from({ length: n }, () => []);
    if (!sightIds.length) return days;
    const S = state.start;
    const isSun = id => effSlot(P[id]) === "sunrise";
    const isFlw = id => isFlowerWall(P[id]);
    const isFrm = id => isFarm(P[id]);
    const canHold = (ids, addId, remId = null) => {
      const next = remId ? ids.filter(x => x !== remId) : [...ids];
      if (addId) next.push(addId);
      return next.filter(isFlw).length <= 1 && next.filter(isSun).length <= 1 && next.filter(isFrm).length <= 1;
    };
    const targetMax = Math.max(2, Math.ceil(sightIds.length / n));
    const groupObj = ids => {
      const tour = clusterTourKm(ids);
      let spreadPen = 0, staySum = 0;
      const hasFarm = ids.some(isFrm);
      for (let a = 0; a < ids.length; a++) {
        const pA = P[ids[a]];
        staySum += pA.stay || 55;
        for (let b = a + 1; b < ids.length; b++) {
          const pB = P[ids[b]];
          const dAB = km(pA, pB);
          // Nếu 2 điểm ngoại ô (>7km tính từ trung tâm) nằm cách nhau >16km khác cực (vd Đan Kia Bắc vs The Florest Tây Nam), tách sang ngày khác
          if (dAB > 16 && km(S, pA) > 7 && km(S, pB) > 7) spreadPen += (dAB - 16) * 2.2;
        }
      }
      const overKmPen = Math.max(0, tour - 48) * 0.9;
      const stayPen = Math.max(0, staySum - (hasFarm ? 260 : 205)) * 0.14;
      const farmCountPen = hasFarm ? Math.max(0, ids.length - 2) * 8 : 0;
      return tour + spreadPen + overKmPen + stayPen + farmCountPen + (ids.length === 0 ? 10 : 0) + Math.max(0, ids.length - targetMax) * 4.5;
    };

    // 1) Gieo mầm từ các điểm xa nhất và tách biệt nhau theo km thực tế (tránh gom 2 cực xa thành 1 ngày)
    const remaining = [...sightIds].sort((a, b) => km(S, P[b]) - km(S, P[a]));
    const seeds = [];
    for (let k = 0; k < n && remaining.length; k++) {
      let bestIdx = 0;
      if (k > 0) {
        let bestScore = -Infinity;
        remaining.forEach((id, idx) => {
          const minToSeed = Math.min(...seeds.map(sid => km(P[sid], P[id])));
          const s = minToSeed + km(S, P[id]) * 0.2;
          if (s > bestScore) { bestScore = s; bestIdx = idx; }
        });
        const candMin = Math.min(...seeds.map(sid => km(P[sid], P[remaining[bestIdx]])));
        if (candMin < 3.5 && remaining.some(id => km(S, P[id]) > 3.5)) {
          // nếu điểm xa còn lại nằm sát ngay cụm đã chọn (<3.5km), vẫn giữ quyền để tối ưu chèn vào ngày đó nếu tiết kiệm km
        }
      }
      const chosen = remaining.splice(bestIdx, 1)[0];
      seeds.push(chosen);
      days[k].push(chosen);
    }

    // 2) Phân bổ các điểm còn lại vào ngày tăng ít km vòng nhất (strict <=1 tường hoa & <=1 săn mây/ngày)
    remaining.forEach(id => {
      let bestDay = 0, bestDelta = Infinity;
      days.forEach((d, i) => {
        const penalty = canHold(d, id) ? 0 : 1e6;
        const delta = (groupObj([...d, id]) - groupObj(d)) + penalty;
        if (delta < bestDelta) { bestDelta = delta; bestDay = i; }
      });
      days[bestDay].push(id);
    });

    // 3) Tinh chỉnh liên ngày: Chuyển điểm (Relocate) & Đổi chéo (2-day Swap) để giảm tổng km toàn chuyến
    for (let pass = 0; pass < 3; pass++) {
      let changed = false;
      // 3a. Relocate 1 điểm sang ngày khác nếu tổng km giảm rõ rệt
      for (let i = 0; i < n; i++) {
        for (let idx = days[i].length - 1; idx >= 0; idx--) {
          const id = days[i][idx];
          if (days[i].length <= 1 && sightIds.length >= n) continue;
          const curI = groupObj(days[i]);
          let bestJ = -1, bestGain = 0.35;
          for (let j = 0; j < n; j++) {
            if (i === j || !canHold(days[j], id)) continue;
            const nextI = days[i].filter(x => x !== id);
            const nextJ = [...days[j], id];
            const gain = (curI + groupObj(days[j])) - (groupObj(nextI) + groupObj(nextJ));
            if (gain > bestGain) { bestGain = gain; bestJ = j; }
          }
          if (bestJ >= 0) {
            days[i].splice(idx, 1);
            days[bestJ].push(id);
            changed = true;
          }
        }
      }
      // 3b. Swap 1-1 giữa 2 ngày nếu giảm tổng km
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          for (let aIdx = 0; aIdx < days[i].length; aIdx++) {
            for (let bIdx = 0; bIdx < days[j].length; bIdx++) {
              const a = days[i][aIdx], b = days[j][bIdx];
              if (!canHold(days[i], b, a) || !canHold(days[j], a, b)) continue;
              const nextI = days[i].map((x, k) => k === aIdx ? b : x);
              const nextJ = days[j].map((x, k) => k === bIdx ? a : x);
              const gain = (groupObj(days[i]) + groupObj(days[j])) - (groupObj(nextI) + groupObj(nextJ));
              if (gain > 0.35) {
                days[i][aIdx] = b;
                days[j][bIdx] = a;
                changed = true;
              }
            }
          }
        }
      }
      if (!changed) break;
    }
    return days;
  }
  function centroid(ids) {
    if (!ids.length) return state.start;
    return { lat: ids.reduce((s, id) => s + P[id].lat, 0) / ids.length, lng: ids.reduce((s, id) => s + P[id].lng, 0) / ids.length };
  }
  function centroidDist(ids, p) {
    if (!ids.length) return km(state.start, p);
    return Math.min(...ids.map(id => km(P[id], p)));
  }

  function autoPlan(manualIds = null) {
    const n = state.days;
    const vibe = state.vibe || "balanced";
    const vInfo = TRIP_VIBES[vibe] || TRIP_VIBES.balanced;
    if (!state.wish.length) state.wish = defaultWish(n);
    const manualSet = new Set(manualIds || state.plan.flat().filter(e => e.manual).map(e => e.id));
    const wish = state.wish.filter(id => P[id]);
    const sightIds = wish.filter(id => isSight(P[id]));
    const eatIds = wish.filter(id => isEat(P[id]));
    const groups = clusterByDistance(sightIds, n);

    // Tuyệt đối không để quá 1 điểm tường hoa hoặc 1 farm lớn trong cùng 1 ngày
    groups.forEach((g, i) => {
      const flws = g.filter(id => isFlowerWall(P[id]));
      for (let k = 1; k < flws.length; k++) {
        const id = flws[k];
        g.splice(g.indexOf(id), 1);
        const tgt = groups
          .map((og, j) => ({ j, d: centroidDist(og, P[id]) + og.length * 1.5 }))
          .filter(x => x.j !== i && !groups[x.j].some(gid => isFlowerWall(P[gid])))
          .sort((a, b) => a.d - b.d)[0];
        if (tgt) groups[tgt.j].push(id);
      }
      const frms = g.filter(id => isFarm(P[id]));
      for (let k = 1; k < frms.length; k++) {
        const id = frms[k];
        g.splice(g.indexOf(id), 1);
        const tgt = groups
          .map((og, j) => ({ j, d: centroidDist(og, P[id]) + og.length * 2 }))
          .filter(x => x.j !== i && !groups[x.j].some(gid => isFarm(P[gid])))
          .sort((a, b) => a.d - b.d)[0];
        if (tgt) groups[tgt.j].push(id);
      }
    });

    const used = new Set(groups.flat().concat(eatIds));
    const maxFlower = maxFlowerForTrip(n, vibe);
    let flowerCount = groups.flat().filter(id => isFlowerWall(P[id])).length;
    const minSight = vibe === "chill" || vibe === "food" ? 1 : 2;
    if (state.autofill) {
      const cats = state.cats.filter(c => SIGHT_CATS.includes(c));
      groups.forEach(g => {
        const hasFlw = () => g.some(id => isFlowerWall(P[id]));
        const hasFrm = () => g.some(id => isFarm(P[id]));
        const pool = PLACES.filter(p => isSight(p) && !used.has(p.id) && p.hot && effSlot(p) !== "sunrise" && effSlot(p) !== "night" &&
          !NIGHT_WALK_IDS.has(p.id) && (!isFlowerWall(p) || (!hasFlw() && flowerCount < maxFlower)) && (!isFarm(p) || !hasFrm()) && (cats.length ? cats.includes(p.cat) : true));
        const dayTarget = hasFrm() ? 1 : minSight;
        while (g.length < dayTarget && pool.length) {
          const curKm = clusterTourKm(g);
          pool.sort((a, b) => (clusterTourKm([...g, a.id]) - curKm) - (clusterTourKm([...g, b.id]) - curKm));
          const idx = pool.findIndex(p => (!isFlowerWall(p) || (!hasFlw() && flowerCount < maxFlower)) && (!isFarm(p) || !hasFrm()));
          if (idx < 0) break;
          const p = pool.splice(idx, 1)[0]; g.push(p.id); used.add(p.id);
          if (isFlowerWall(p)) flowerCount++;
        }
      });
    }
    let plan = groups.map(g => g.map(id => ({ id, auto: !wish.includes(id), manual: manualSet.has(id) })));
    const phaseCount = (day, ph) => day.filter(e => effPhase(e) === ph).length;
    eatIds.forEach(id => {
      const ph = effPhase({ id });
      let best = 0, bs = Infinity;
      plan.forEach((day, i) => {
        const ins = bestInsert(day, { id, auto: false });
        const s = ins.detour * 2.5 + phaseCount(day, ph) * 8 + day.length * 0.4;
        if (s < bs) { bs = s; best = i; }
      });
      const ins = bestInsert(plan[best], { id, auto: false });
      plan[best].splice(ins.i, 0, { id, auto: false, manual: manualSet.has(id) });
    });
    plan = plan.map(day => orderDay(day));
    const tripCtx = { maxFlower, flowerCount };
    if (state.autofill) plan = plan.map((day, idx) => orderDay(autofillDay(day, used, idx, tripCtx)));
    state.plan = plan;
    state.active = 0;
    save();
    renderAll(true);
    toast(`${vInfo.emoji} Đã xếp ${n} ngày tối ưu quãng đường · ${vInfo.label}`);
  }

  function pickBestByDetour(seq, cands, phase, bonusFn) {
    if (!cands.length) return null;
    if (!seq.length) {
      let best = null, bs = Infinity;
      cands.forEach(p => {
        const s = km(state.start, p) * 2.0 + (p.pick ? -1.5 : 0) + (p.hot ? -1.0 : 0) + (bonusFn ? bonusFn(p) : 0);
        if (s < bs) { bs = s; best = { p, i: 0 }; }
      });
      return best;
    }
    let best = null, bs = Infinity;
    cands.forEach(p => {
      const ins = bestInsert(seq, { id: p.id, auto: true, phase });
      const s = ins.cost + (p.pick ? -1.5 : 0) + (p.hot ? -1.0 : 0) + (bonusFn ? bonusFn(p) : 0);
      if (s < bs) { bs = s; best = { p, i: ins.i }; }
    });
    return best;
  }
  function autofillDay(day, used, dayIdx = 0, tripCtx = { maxFlower: 2, flowerCount: 0 }) {
    let seq = orderDay(day);
    const vibe = state.vibe || "balanced";
    const hasSun = seq.some(e => effPhase(e) === "sunrise");
    const farmEntry = seq.find(e => isFarm(P[e.id]));
    const hasFarm = !!farmEntry;
    const farmMorning = hasFarm && effPhase(farmEntry) === "morning";
    const farmAfternoon = hasFarm && effPhase(farmEntry) === "afternoon";
    const sightCats = state.cats.filter(c => SIGHT_CATS.includes(c));
    const canAddFlower = () => !seq.some(e => isFlowerWall(P[e.id])) && tripCtx.flowerCount < tripCtx.maxFlower;
    const insertPick = (res, ph) => {
      if (!res) return null;
      seq.splice(res.i, 0, { id: res.p.id, auto: true, phase: ph });
      used.add(res.p.id);
      if (isFlowerWall(res.p)) tripCtx.flowerCount++;
      return res.p;
    };

    // A) Buổi sáng: ăn sáng (hoặc cafe sáng chill) + điểm check-in sáng dọc tuyến (nếu farm đi buổi sáng thì không nhồi thêm cafe/check-in sáng)
    const hasMorningFoodOrCafe = seq.some(e => {
      const ph = effPhase(e);
      return ph === "breakfast" || (P[e.id].cat === "cafe" && ph === "morning");
    });
    if (!hasMorningFoodOrCafe) {
      const allowAn = !state.cats.length || state.cats.includes("an");
      const allowCafe = (!state.cats.length || state.cats.includes("cafe")) && !farmMorning;
      let res = null, ph = "breakfast";
      if (allowAn) {
        const bfCands = PLACES.filter(p => !used.has(p.id) && p.cat === "an" && effSlot(p) === "breakfast");
        res = pickBestByDetour(seq, bfCands, "breakfast");
      }
      if (!res && allowCafe) {
        const cfCands = PLACES.filter(p => !used.has(p.id) && p.cat === "cafe" && effSlot(p) !== "sunrise" && effSlot(p) !== "sunset" && effSlot(p) !== "night");
        res = pickBestByDetour(seq, cfCands, "morning");
        ph = "morning";
      }
      insertPick(res, ph);
    }
    const morningSightCount = seq.filter(e => isSight(P[e.id]) && effPhase(e) === "morning").length;
    if (morningSightCount === 0 && !hasSun && !farmMorning) {
      const allowFlw = canAddFlower();
      const mCands = PLACES.filter(p => !used.has(p.id) && isSight(p) && !isFarm(p) && effSlot(p) !== "sunrise" && effSlot(p) !== "night" &&
        !NIGHT_WALK_IDS.has(p.id) && (!isFlowerWall(p) || allowFlw) && (sightCats.length ? sightCats.includes(p.cat) : true));
      const res = pickBestByDetour(seq, mCands, "morning", p => (vibe === "photo" && p.cat === "tuonghoa" ? -1.5 : 0));
      insertPick(res, "morning");
    }

    // B) Buổi trưa: 1 quán ăn trưa đúng tuyến đi (không bắt quay ngược về trung tâm nếu đi xa như Tà Nung/Cầu Đất)
    if (!seq.some(e => effPhase(e) === "lunch")) {
      const prioCands = PLACES.filter(p => !used.has(p.id) && LUNCH_PRIORITY_IDS.has(p.id));
      const otherCands = PLACES.filter(p => !used.has(p.id) && isLunchPlace(p));
      const lunchPool = prioCands.length || otherCands.length
        ? [...prioCands, ...otherCands]
        : PLACES.filter(p => !used.has(p.id) && p.cat === "an" && isOpenAt(p, toMin("12:00")));
      const res = pickBestByDetour(seq, lunchPool, "lunch", p => (LUNCH_PRIORITY_IDS.has(p.id) ? -2.2 : 0) + (vibe === "chill" && CHILL_LUNCH.has(p.id) ? -2.4 : 0));
      insertPick(res, "lunch");
    }

    // C) Buổi chiều: nếu farm đi hết buổi chiều thì giữ trọn buổi chiều cho farm; ngược lại ghép check-in / cafe chiều
    const hasAftSight = seq.some(e => isSight(P[e.id]) && effPhase(e) === "afternoon");
    if (!hasAftSight && vibe !== "chill" && !farmAfternoon) {
      if (vibe === "food") {
        const snCands = PLACES.filter(p => !used.has(p.id) && FOOD_SNACKS.has(p.id));
        insertPick(pickBestByDetour(seq, snCands, "afternoon"), "afternoon");
      } else {
        const allowFlw = canAddFlower();
        const aCands = PLACES.filter(p => !used.has(p.id) && isSight(p) && !isFarm(p) && effSlot(p) !== "sunrise" && effSlot(p) !== "night" &&
          !NIGHT_WALK_IDS.has(p.id) && openRange(p)[1] >= toMin("16:30") && (!isFlowerWall(p) || allowFlw) && (sightCats.length ? sightCats.includes(p.cat) : true));
        const res = pickBestByDetour(seq, aCands, "afternoon", p => (effSlot(p) === "afternoon" ? -1.8 : 0) + (vibe === "photo" && p.cat === "tuonghoa" ? -1.8 : 0));
        insertPick(res, "afternoon");
      }
    }
    const hasAftCafe = seq.some(e => P[e.id].cat === "cafe" && ["afternoon", "sunset"].includes(effPhase(e)));
    if (!hasAftCafe && !farmAfternoon) {
      const cCands = PLACES.filter(p => !used.has(p.id) && p.cat === "cafe" && effSlot(p) !== "sunrise" && effSlot(p) !== "night");
      const res = pickBestByDetour(seq, cCands, "afternoon", p => {
        let b = effSlot(p) === "sunset" || effSlot(p) === "afternoon" ? -1.4 : 0;
        if (p.id === "hoang-hon-chieu") b -= 4.5;
        if (vibe === "chill" && CHILL_CAFES.has(p.id)) b -= 2.5;
        if (vibe === "photo" && PHOTO_CAFES.has(p.id)) b -= 2.5;
        return b;
      });
      if (res) insertPick(res, effSlot(res.p) === "sunset" ? "sunset" : "afternoon");
    }

    // D) Buổi tối: 1 quán BBQ / Nướng / Lẩu nóng ít vòng vèo nhất trên đường về
    if (!seq.some(e => effPhase(e) === "dinner")) {
      const dCands = PLACES.filter(p => !used.has(p.id) && isDinnerPlace(p));
      const fallback = dCands.length ? dCands : PLACES.filter(p => !used.has(p.id) && p.cat === "nuong");
      const res = pickBestByDetour(seq, fallback, "dinner", p => (vibe === "chill" && CHILL_DINNER.has(p.id) ? -2.2 : 0));
      insertPick(res, "dinner");
    }

    // E) Dạo đêm: Xoay vòng theo vibe (Chợ đêm / Uống sữa nóng / Quảng trường / Bar nhẹ)
    if (!seq.some(e => effPhase(e) === "night")) {
      let nRes = null;
      if (vibe === "chill") {
        const list = CHILL_NIGHT.filter(x => P[x] && !used.has(x)).map(x => P[x]);
        const rotated = list.length ? [list[dayIdx % list.length]] : [];
        nRes = pickBestByDetour(seq, rotated, "night");
      } else if (vibe === "food") {
        const list = FOOD_NIGHT.filter(x => P[x] && !used.has(x)).map(x => P[x]);
        const rotated = list.length ? [list[dayIdx % list.length]] : [];
        nRes = pickBestByDetour(seq, rotated, "night");
      }
      if (!nRes && state.cats.includes("bar") && dayIdx % 4 === 3) {
        const bCands = PLACES.filter(p => !used.has(p.id) && p.cat === "bar" && effSlot(p) === "night");
        nRes = pickBestByDetour(seq, bCands, "night");
      }
      if (!nRes) {
        const grp = NIGHT_WALK_GROUPS[dayIdx % NIGHT_WALK_GROUPS.length].filter(x => P[x] && !used.has(x)).map(x => P[x]);
        nRes = pickBestByDetour(seq, grp, "night");
      }
      if (!nRes) {
        const anyPool = [...NIGHT_WALK_IDS].filter(x => P[x] && !used.has(x)).map(x => P[x]);
        nRes = pickBestByDetour(seq, anyPool, "night");
      }
      if (!nRes) {
        const fallback = PLACES.filter(p => !used.has(p.id) && p.cat === "dem" && effSlot(p) === "night");
        nRes = pickBestByDetour(seq, fallback, "night");
      }
      insertPick(nRes, "night");
    }
    return seq;
  }

  // ───────── Day naming ─────────
  const DIRS = ["Bắc", "Đông Bắc", "Đông", "Đông Nam", "Nam", "Tây Nam", "Tây", "Tây Bắc"];
  function dayTitle(day) {
    const S = state.start;
    const far = day.map(e => P[e.id]).filter(p => km(S, p) > 3.2).sort((a, b) => km(S, b) - km(S, a));
    if (!far.length) return { dir: "Trung tâm", sub: day.length ? "Dạo quanh trung tâm thành phố" : "Chưa có điểm nào" };
    const c = centroid(far.map(p => p.id));
    const dir = DIRS[Math.round(bearing(S, c) / 45) % 8];
    const names = [...new Set(far.slice(0, 2).map(shortName))].join(" – ");
    return { dir: "Hướng " + dir, sub: names };
  }
  function dayDate(i) {
    if (!state.startDate) return null;
    const d = new Date(state.startDate + "T00:00:00"); d.setDate(d.getDate() + i);
    return d;
  }
  const dateLabel = d => d ? `${DAY_NAMES[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}` : "";
  const isoDate = d => d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` : "";

  // ───────── Google Maps links ─────────
  function gq(p) {
    if (p.gmap) return p.gmap;
    const addr = /\d/.test(p.addr) && !/tìm/.test(p.addr) ? ", " + p.addr.replace(/\(.*?\)/g, "") : "";
    return p.name.replace(/\(.*?\)/g, "").trim() + addr + ", Đà Lạt";
  }
  const gSearch = p => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(gq(p));
  const gDir = (p, from) => "https://www.google.com/maps/dir/?api=1" + (from ? "&origin=" + (from.id ? encodeURIComponent(gq(from)) : from.lat + "," + from.lng) : "") +
    "&destination=" + encodeURIComponent(gq(p)) + "&travelmode=driving";
  function gDay(day) {
    const ps = day.map(e => P[e.id]);
    if (!ps.length) return "#";
    const S = state.start;
    const wps = ps.slice(0, 9);
    return "https://www.google.com/maps/dir/?api=1&origin=" + S.lat + "," + S.lng +
      "&destination=" + S.lat + "," + S.lng +
      "&waypoints=" + encodeURIComponent(wps.map(gq).join("|")) + "&travelmode=driving";
  }


  // ───────── Theme colours (Sakura Berry · Lavender · Peach Pastel) ─────────
  const CAT_COLORS = { may: "#3B9EFF", tuonghoa: "#FF5E94", checkin: "#8B6BFF", cafe: "#FF8A5B", an: "#F59E0B", nuong: "#FF4E7A", thiennhien: "#16B885", dem: "#7B61FF", dacsan: "#EC4899", bar: "#A855F7" };
  Object.entries(CAT_COLORS).forEach(([k, v]) => { if (CATEGORIES[k]) CATEGORIES[k].color = v; });
  const DAY_GRADS = [["#FF5E94", "#9D7BFF"], ["#FF8A5B", "#FF5E94"], ["#7B61FF", "#4DA8FF"], ["#16B885", "#3B9EFF"], ["#EC4899", "#F472B6"], ["#8B6BFF", "#EC4899"], ["#F59E0B", "#FF5E94"]];
  const DAY_COLORS = DAY_GRADS.map(g => g[0]);
  const DAY_BACKDROPS = [
    "images/places/san-may/cau-dat/1.jpg",
    "images/places/tham-quan-vuon-hoa/quang-truong-lam-vien/1.jpg",
    "images/places/tuong-hoa/mai-anh-dao-co-giang/1.jpg",
    "images/places/thien-nhien-ho-thac/ho-xuan-huong/1.jpg",
    "images/cloud.jpg",
    "images/places/thien-nhien-ho-thac/suoi-tia/1.jpg"
  ];
  function ic(name, size = 15, cls = "") {
    const Lc = window.lucide;
    const data = Lc?.icons?.[name] || Lc?.[name];
    if (!Lc?.createElement || !data) return "";
    const svg = Lc.createElement(data);
    svg.setAttribute("width", String(size));
    svg.setAttribute("height", String(size));
    svg.setAttribute("class", `lucide-ic${cls ? " " + cls : ""}`);
    svg.setAttribute("aria-hidden", "true");
    return svg.outerHTML;
  }

  // ───────── Images & Lightbox Gallery ─────────
  function imgsOf(p) {
    const entry = IMG[p.id];
    if (entry?.images?.length) return entry.images;
    if (entry?.src) return [entry.src];
    return CAT_IMG[p.cat] ? [CAT_IMG[p.cat]] : [];
  }
  function imgOf(p) { return imgsOf(p)[0] || null; }
  function imgStyle(p, idx = 0) {
    const imgs = imgsOf(p), src = imgs[idx] || imgs[0], c = CATEGORIES[p.cat].color;
    return src ? `background-image:url('${src}')` : `background:linear-gradient(135deg, ${c}, ${c}99)`;
  }
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  let galState = { pid: null, idx: 0 };
  function renderGalleryModal() {
    const p = P[galState.pid];
    if (!p) return;
    const imgs = imgsOf(p);
    if (!imgs.length) return;
    galState.idx = ((galState.idx % imgs.length) + imgs.length) % imgs.length;
    $("#gal-title").textContent = p.name;
    $("#gal-addr").textContent = "📍 " + p.addr;
    $("#gal-count").textContent = `${galState.idx + 1} / ${imgs.length}`;
    const galImg = $("#gal-img");
    galImg.classList.remove("img-fade");
    void galImg.offsetWidth;
    galImg.src = imgs[galState.idx];
    galImg.classList.add("img-fade");
    $("#gal-prev").classList.toggle("hidden", imgs.length < 2);
    $("#gal-next").classList.toggle("hidden", imgs.length < 2);
    $("#gal-thumbs").classList.toggle("hidden", imgs.length < 2);
    $("#gal-thumbs").innerHTML = imgs.map((src, k) =>
      `<img class="gal-thumb ${k === galState.idx ? "active" : ""}" src="${src}" data-gidx="${k}" alt="Ảnh ${k + 1}" loading="lazy" />`
    ).join("");
    $$("#gal-thumbs .gal-thumb").forEach(el => el.onclick = () => { galState.idx = +el.dataset.gidx; renderGalleryModal(); });
    $("#gal-thumbs .gal-thumb.active")?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }
  function openGallery(pid, startIdx = 0) {
    const p = P[pid];
    if (!p || !imgsOf(p).length) return;
    galState = { pid, idx: startIdx };
    renderGalleryModal();
    $("#gallery-modal").classList.remove("hidden");
  }
  function closeGallery() { $("#gallery-modal").classList.add("hidden"); }

  // ───────── Action sheet dùng chung ─────────
  let sheetItems = [];
  function openSheet(title, items, sub) {
    sheetItems = items;
    $("#as-title").textContent = title;
    $("#as-sub").textContent = sub || "";
    $("#as-sub").classList.toggle("hidden", !sub);
    $("#as-body").innerHTML = items.map((it, k) => {
      const inner = `<span class="as-ic">${it.icon || ""}</span><span class="as-txt"><b>${esc(it.label)}</b>${it.sub ? `<small>${esc(it.sub)}</small>` : ""}</span>${it.active ? '<span class="as-check">●</span>' : ""}`;
      const cls = `as-item ${it.danger ? "danger" : ""} ${it.active ? "active" : ""} ${it.primary ? "primary" : ""}`;
      return it.href
        ? `<a class="${cls}" href="${it.href}" target="_blank" rel="noopener" data-k="${k}">${inner}</a>`
        : `<button type="button" class="${cls}" data-k="${k}">${inner}</button>`;
    }).join("");
    $$("#as-body .as-item").forEach(b => b.addEventListener("click", () => {
      const it = sheetItems[+b.dataset.k];
      closeSheet();
      if (it && it.onClick) it.onClick();
    }));
    $("#sheet").classList.remove("hidden");
  }
  function closeSheet() { $("#sheet").classList.add("hidden"); }
  function confirmSheet(title, sub, okLabel, onOk, danger = true) {
    openSheet(title, [{ icon: danger ? "🗑️" : "✨", label: okLabel, danger, primary: !danger, onClick: onOk }], sub);
  }

  // ───────── Map ─────────
  let map, placeLayer, dayLayer, startMarker, meMarker, routeLine;
  const markers = {};
  let picking = false;
  let me = null;
  let cardPid = null;
  function makeMarker(p) {
    const m = L.marker([p.lat, p.lng], { icon: pinIcon(p, false), riseOnHover: true });
    m.on("click", () => openMapCard(p.id));
    return m;
  }
  function initMap() {
    map = L.map("map", { zoomControl: false }).setView([state.start.lat, state.start.lng], 12);
    if (innerWidth > 900) L.control.zoom({ position: "topright" }).addTo(map);
    const osm = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19, attribution: '&copy; OpenStreetMap'
    }).addTo(map);
    const topo = L.tileLayer("https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png", {
      maxZoom: 17, subdomains: "abc", attribution: '&copy; OpenTopoMap'
    });
    const sat = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
      maxZoom: 18, attribution: '&copy; Esri'
    });
    L.control.layers({ "🌸 Đường phố": osm, "⛰️ Đồi núi": topo, "🛰️ Vệ tinh": sat }, null, { position: "topright" }).addTo(map);
    placeLayer = L.layerGroup().addTo(map);
    dayLayer = L.layerGroup().addTo(map);
    PLACES.forEach(p => { markers[p.id] = makeMarker(p); });
    map.on("click", ev => {
      if (!picking) { closeMapCard(); return; }
      if (picking === "custom") {
        $("#cp-lat").value = ev.latlng.lat.toFixed(5);
        $("#cp-lng").value = ev.latlng.lng.toFixed(5);
        const st = $("#cp-coord-status");
        if (st) st.textContent = `✓ Đã chấm toạ độ mới (${ev.latlng.lat.toFixed(4)}, ${ev.latlng.lng.toFixed(4)})`;
        picking = false;
        $("#map-hint").classList.add("hidden");
        if (innerWidth <= 900) setMobileMap(false);
        $("#custom-place-modal").classList.remove("hidden");
        toast("📍 Đã lấy toạ độ từ bản đồ!");
        return;
      }
      const name = prompt("Đặt tên cho chỗ ở của bạn:", "Homestay của tôi") || "Homestay của tôi";
      setStart({ lat: ev.latlng.lat, lng: ev.latlng.lng, name });
      stopPicking();
    });
    renderLegend();
  }
  function pinIcon(p, dim) {
    const c = CATEGORIES[p.cat];
    return L.divIcon({ className: "", iconSize: [32, 32], iconAnchor: [16, 32],
      html: `<div class="marker-pin ${dim ? "dim" : ""}" style="background:${c.color}"><span>${c.emoji}</span></div>` });
  }
  function numIcon(n, color) {
    return L.divIcon({ className: "", iconSize: [30, 30], iconAnchor: [15, 15],
      html: `<div class="marker-num" style="background:${color}">${n}</div>` });
  }

  // Thẻ thông tin gọn ở đáy bản đồ (thay cho popup to)
  function openMapCard(id) {
    const p = P[id];
    if (!p) return closeMapCard();
    cardPid = id;
    const c = CATEGORIES[p.cat], imgs = imgsOf(p), d = dayOf(id), wished = state.wish.includes(id);
    const el = $("#map-card");
    el.innerHTML = `
      <button type="button" class="mc-close" aria-label="Đóng">${ic("X", 15) || "✕"}</button>
      <div class="mc-row">
        <div class="mc-img" data-gal="${p.id}" style="${imgStyle(p)}">${imgOf(p) ? "" : c.emoji}${imgs.length > 1 ? `<span>📷 ${imgs.length}</span>` : ""}</div>
        <div class="mc-info">
          <div class="mc-tags"><span class="tag" style="--c:${c.color}">${c.emoji} ${esc(c.label.split(" & ")[0].split(",")[0])}</span>${isFarm(p) ? `<span class="tag" style="--c:#16B885">🌾 Đi trọn 1 buổi</span>` : ""}${p.hot ? `<span class="tag hot">🔥 Hot</span>` : ""}</div>
          <h4>${esc(p.name)}</h4>
          <div class="mc-meta">🕒 ${p.open} · ${esc(p.price)}</div>
        </div>
      </div>
      <p class="mc-desc">${esc(p.desc)}</p>
      <div class="mc-actions">
        ${d >= 0
          ? `<span class="in-plan-pill grow">✅ Đã có trong Ngày ${d + 1}</span><button class="btn ghost" data-act="remove" data-id="${p.id}">Bỏ</button>`
          : `<button class="btn primary grow" data-act="add" data-id="${p.id}">➕ Thêm vào lịch</button>`}
        <button class="icon-lbl ${wished ? "on" : ""}" data-act="wish" data-id="${p.id}"><span>${wished ? "💖" : "🤍"}</span><small>${wished ? "Đã thích" : "Thích"}</small></button>
        <a class="icon-lbl" target="_blank" rel="noopener" href="${gDir(p)}"><span>🧭</span><small>Đường đi</small></a>
      </div>`;
    el.classList.remove("hidden");
    document.body.classList.add("card-open");
    el.querySelector(".mc-close").onclick = closeMapCard;
    el.querySelector("[data-gal]").onclick = () => openGallery(p.id, 0);
    el.querySelectorAll("[data-act]").forEach(b => b.addEventListener("click", onAction));
  }
  function closeMapCard() {
    cardPid = null;
    $("#map-card").classList.add("hidden");
    document.body.classList.remove("card-open");
  }

  function renderLegend() {
    $("#legend").innerHTML = Object.entries(CATEGORIES).map(([k, c]) =>
      `<button type="button" data-cat="${k}" class="${state.hiddenCats.includes(k) ? "off" : ""}" style="--c:${c.color}">${c.emoji} ${esc(c.label.split(" & ")[0].split(",")[0])}</button>`).join("");
    $$("#legend [data-cat]").forEach(s => s.onclick = () => {
      const k = s.dataset.cat;
      state.hiddenCats = state.hiddenCats.includes(k) ? state.hiddenCats.filter(x => x !== k) : [...state.hiddenCats, k];
      save(); renderLegend(); renderMap(false);
    });
  }
  let routeReq = 0;
  function renderMap(fit) {
    const day = state.plan[state.active] || [];
    const inDay = new Set(day.map(e => e.id));
    placeLayer.clearLayers(); dayLayer.clearLayers();
    PLACES.forEach(p => {
      if (inDay.has(p.id)) return;
      if (state.hiddenCats.includes(p.cat)) return;
      markers[p.id].setIcon(pinIcon(p, day.length > 0));
      placeLayer.addLayer(markers[p.id]);
    });
    const S = state.start;
    startMarker = L.marker([S.lat, S.lng], { icon: L.divIcon({ className: "", iconSize: [36, 36], iconAnchor: [18, 18], html: `<div class="marker-start">🏡</div>` }), zIndexOffset: 1000 });
    startMarker.on("click", chooseStart);
    dayLayer.addLayer(startMarker);
    const color = DAY_COLORS[state.active % DAY_COLORS.length];
    day.forEach((e, i) => {
      const p = P[e.id];
      const m = L.marker([p.lat, p.lng], { icon: numIcon(i + 1, color), zIndexOffset: 500 + i });
      m.on("click", () => openMapCard(p.id));
      markers[p.id + "#day"] = m;
      dayLayer.addLayer(m);
    });
    const pts = [S, ...day.map(e => P[e.id]), S];
    if (day.length) {
      routeLine = L.polyline(pts.map(p => [p.lat, p.lng]), { color, weight: 4, opacity: .55, dashArray: "6 8" }).addTo(dayLayer);
      fetchRoute(pts, color, ++routeReq);
      if (fit) map.fitBounds(L.latLngBounds(pts.map(p => [p.lat, p.lng])).pad(0.15), { maxZoom: 14 });
    } else if (fit) map.setView([S.lat, S.lng], 12);
    if (me) updateMe();
  }
  const osrmCache = {};
  async function fetchRoute(pts, color, reqId) {
    const coords = pts.map(p => p.lng.toFixed(5) + "," + p.lat.toFixed(5)).join(";");
    try {
      let data = osrmCache[coords];
      if (!data) {
        const r = await fetch(`https://router.project-osrm.org/route/v1/driving/${coords}?overview=full&geometries=geojson`);
        data = await r.json();
        if (data.code !== "Ok") throw new Error(data.code);
        osrmCache[coords] = data;
      }
      if (reqId !== routeReq) return;
      const route = data.routes[0];
      let changed = false;
      route.legs.forEach((leg, i) => {
        const k = ptKey(pts[i]) + "|" + ptKey(pts[i + 1]);
        const v = leg.distance / 1000;
        if (Math.abs((roadCache[k] ?? -1) - v) > 0.05) { roadCache[k] = v; changed = true; }
      });
      if (routeLine) dayLayer.removeLayer(routeLine);
      routeLine = L.geoJSON(route.geometry, { style: { color, weight: 5, opacity: .85 } }).addTo(dayLayer);
      if (changed) renderDay();
    } catch (err) { /* giữ đường nét đứt nếu không lấy được tuyến */ }
  }
  function focusPlace(id) {
    const p = P[id];
    if (!p) return;
    const mobile = innerWidth <= 900;
    if (mobile) setMobileMap(true);
    setTimeout(() => {
      map.invalidateSize();
      map.setView([p.lat, p.lng], 15, { animate: false });
      if (mobile) map.panBy([0, 110], { animate: false });
      const m = markers[id];
      if (m && !dayLayer.hasLayer(markers[id + "#day"]) && !placeLayer.hasLayer(m)) placeLayer.addLayer(m);
      openMapCard(id);
    }, 90);
  }

  // ───────── Geolocation ─────────
  let watchId = null;
  function locate(cb) {
    if (!navigator.geolocation) return toast("Trình duyệt không hỗ trợ định vị");
    toast("📍 Đang lấy vị trí…");
    const ok = pos => {
      me = { lat: pos.coords.latitude, lng: pos.coords.longitude, acc: pos.coords.accuracy };
      updateMe();
      if (cb) { cb(me); cb = null; }
    };
    const fail = err => toast("Không lấy được vị trí: " + (err.code === 1 ? "bạn chưa cho phép định vị" : err.message));
    if (watchId === null) watchId = navigator.geolocation.watchPosition(ok, fail, { enableHighAccuracy: true, maximumAge: 15000 });
    else navigator.geolocation.getCurrentPosition(ok, fail, { enableHighAccuracy: true });
  }
  function updateMe() {
    if (!me) return;
    if (!meMarker) meMarker = L.marker([me.lat, me.lng], { icon: L.divIcon({ className: "", iconSize: [18, 18], iconAnchor: [9, 9], html: '<div class="me-dot"></div>' }), zIndexOffset: 2000 });
    meMarker.setLatLng([me.lat, me.lng]);
    if (!map.hasLayer(meMarker)) meMarker.addTo(map);
    if ($("#f-sort").value === "me" && $("#tab-explore").classList.contains("active")) renderExplore();
  }

  // ───────── Plan editing ─────────
  function dayOf(id) { return state.plan.findIndex(d => d.some(e => e.id === id)); }
  function hasFlowerWallInDay(day, excludeIdx = -1) {
    return (day || []).some((e, idx) => idx !== excludeIdx && isFlowerWall(P[e.id]));
  }
  function hasFarmInDay(day, excludeIdx = -1) {
    return (day || []).some((e, idx) => idx !== excludeIdx && isFarm(P[e.id]));
  }
  function addToDay(id, d = state.active) {
    const cur = dayOf(id);
    if (cur >= 0) { toast(`Đã có trong Ngày ${cur + 1} rồi nha`); return false; }
    if (isFlowerWall(P[id]) && hasFlowerWallInDay(state.plan[d])) {
      toast("🌸 Mỗi ngày chỉ nên ghé 1 điểm tường hoa thôi nha — hãy chọn ngày khác!");
      return false;
    }
    if (isFarm(P[id]) && hasFarmInDay(state.plan[d])) {
      toast("🌾 Mỗi ngày chỉ nên đi 1 farm (mất trọn 1 buổi ~3h) — hãy chọn ngày khác nha!");
      return false;
    }
    const e = { id, auto: false, manual: true };
    const b = bestInsert(state.plan[d], e);
    state.plan[d].splice(b.i, 0, e);
    if (isFarm(P[id])) state.plan[d] = orderDay(state.plan[d]);
    if (!state.wish.includes(id)) state.wish.push(id);
    save(); renderAll(false);
    toast(isFarm(P[id]) ? `🌾 Đã thêm “${shortName(P[id])}” (xếp trọn 1 buổi) vào Ngày ${d + 1}` : `💗 Đã thêm “${shortName(P[id])}” vào Ngày ${d + 1}`);
    return true;
  }
  // Chọn ngày để thêm: gợi ý ngày tốn ít km đường vòng nhất (và chưa có tường hoa / farm nếu là tường hoa / farm)
  function pickDay(id) {
    const cur = dayOf(id);
    if (cur >= 0) { toast(`Đã có trong Ngày ${cur + 1} rồi nha`); return; }
    if (state.days === 1) return addToDay(id, 0);
    const p = P[id], isFlw = isFlowerWall(p), isFrm = isFarm(p);
    let best = -1, bd = Infinity;
    state.plan.forEach((d, i) => {
      if ((isFlw && hasFlowerWallInDay(d)) || (isFrm && hasFarmInDay(d))) return;
      const v = d.length ? bestInsert(d, { id, auto: false }).detour : km(state.start, p);
      if (v < bd) { bd = v; best = i; }
    });
    openSheet("Thêm vào ngày nào?", state.plan.map((d, i) => {
      const t = dayTitle(d), dl = dateLabel(dayDate(i));
      const blocked = (isFlw && hasFlowerWallInDay(d)) || (isFrm && hasFarmInDay(d));
      const tags = [t.dir, d.length + " điểm"];
      if (isFlw && hasFlowerWallInDay(d)) tags.push("⚠️ đã có tường hoa");
      else if (isFrm && hasFarmInDay(d)) tags.push("⚠️ đã có farm nửa ngày");
      else if (i === best) tags.push("📍 thuận đường nhất");
      return { icon: blocked ? "🚫" : (i === best ? "⭐" : "📅"), label: `Ngày ${i + 1}${dl ? " · " + dl : ""}`, sub: tags.join(" · "), active: i === state.active && !blocked, onClick: () => addToDay(id, i) };
    }), isFrm ? shortName(p) + " chơi khá lâu (~3h) nên app sẽ tự xếp trọn buổi sáng hoặc chiều" : shortName(p) + " sẽ tự chèn vào vị trí ít tốn km nhất trong ngày");
  }
  function removeFromPlan(id) {
    const d = dayOf(id);
    state.plan = state.plan.map(day => day.filter(e => e.id !== id));
    save(); renderAll(false);
    if (d >= 0) toast(`Đã bỏ “${shortName(P[id])}” khỏi Ngày ${d + 1}`);
  }
  function moveEntry(fromDay, fromIdx, toDay, toIdx) {
    const moving = state.plan[fromDay]?.[fromIdx];
    if (!moving) return;
    if (fromDay !== toDay && isFlowerWall(P[moving.id]) && hasFlowerWallInDay(state.plan[toDay])) {
      toast("🌸 Mỗi ngày chỉ nên ghé 1 điểm tường hoa thôi nha!");
      return;
    }
    if (fromDay !== toDay && isFarm(P[moving.id]) && hasFarmInDay(state.plan[toDay])) {
      toast("🌾 Mỗi ngày chỉ nên đi 1 farm (mất trọn 1 buổi) thôi nha!");
      return;
    }
    const [e] = state.plan[fromDay].splice(fromIdx, 1);
    if (toIdx == null) { const b = bestInsert(state.plan[toDay], e); toIdx = b.i; }
    if (fromDay === toDay && toIdx > fromIdx) toIdx--;
    e.auto = false;
    state.plan[toDay].splice(toIdx, 0, e);
    save(); renderAll(false);
  }
  function setStart(s) {
    state.start = s; save();
    Object.keys(roadCache).forEach(k => delete roadCache[k]);
    renderAll(true);
    if (state.plan.flat().length) {
      confirmSheet("Đã đổi chỗ ở 🏨", s.name + " – xếp lại lịch để tối ưu quãng đường từ chỗ ở mới nhé?", "✨ Xếp lại lịch tối ưu km", () => runAutoPlan(), false);
    } else toast("🏨 Đã đặt chỗ ở: " + s.name);
  }
  function chooseStart() {
    openSheet("Chỗ ở / điểm xuất phát", [
      { icon: "🗺️", label: "Chạm chọn trên bản đồ", sub: "Đánh dấu khách sạn / homestay của bạn", onClick: startPicking },
      { icon: "📍", label: "Dùng vị trí hiện tại", sub: "Cần cho phép định vị", onClick: () => locate(m => setStart({ lat: m.lat, lng: m.lng, name: "Vị trí hiện tại của tôi" })) },
      { icon: "⛲", label: "Trung tâm – Hồ Xuân Hương", onClick: () => setStart({ ...DALAT_CENTER }) }
    ], "Hiện tại: " + state.start.name);
  }
  function startPicking(mode = "start", hintTxt = "👆 Chạm bản đồ để chọn chỗ ở") {
    closeMapCard();
    picking = mode;
    if ($("#map-hint-txt")) $("#map-hint-txt").textContent = hintTxt;
    $("#map-hint").classList.remove("hidden");
    if (innerWidth <= 900) setMobileMap(true);
  }
  function stopPicking() {
    const wasCustom = picking === "custom";
    picking = false;
    $("#map-hint").classList.add("hidden");
    if (wasCustom) {
      if (innerWidth <= 900) setMobileMap(false);
      $("#custom-place-modal").classList.remove("hidden");
    }
  }

  function setWishButtons(id) {
    const on = state.wish.includes(id);
    $$(`[data-act="wish"][data-id="${id}"]`).forEach(b => {
      b.classList.toggle("on", on);
      if (b.classList.contains("heart")) b.textContent = on ? "♥" : "♡";
    });
  }
  function onAction(ev) {
    ev.stopPropagation();
    const b = ev.currentTarget, id = b.dataset.id, act = b.dataset.act;
    if (act === "add") pickDay(id);
    else if (act === "remove") removeFromPlan(id);
    else if (act === "wish") {
      state.wish = state.wish.includes(id) ? state.wish.filter(x => x !== id) : [...state.wish, id];
      save();
      if ($("#f-wish").checked && $("#tab-explore").classList.contains("active")) renderExplore();
      else setWishButtons(id);
      if (cardPid === id) openMapCard(id);
      toast(state.wish.includes(id) ? "💖 Đã lưu vào mục Đã thích" : "Đã bỏ khỏi mục Đã thích");
    } else if (act === "focus") focusPlace(id);
  }

  // ───────── Render: Plan ─────────
  function renderDayTabs() {
    $("#day-tabs").innerHTML = state.plan.map((d, i) => {
      const t = dayTitle(d), dl = dateLabel(dayDate(i));
      const c = DAY_COLORS[i % DAY_COLORS.length];
      return `<button class="day-tab ${i === state.active ? "active" : ""}" data-day="${i}" style="--c:${c}">
        <span class="dt-top"><i></i>Ngày ${i + 1}${dl ? `<em>${dl}</em>` : ""}</span>
        <small>${t.dir} · ${d.length} điểm</small></button>`;
    }).join("");
    $$(".day-tab").forEach(b => {
      b.onclick = () => { state.active = +b.dataset.day; save(); renderAll(true); };
      b.ondragover = ev => { ev.preventDefault(); b.classList.add("drop-hover"); };
      b.ondragleave = () => b.classList.remove("drop-hover");
      b.ondrop = ev => {
        ev.preventDefault(); b.classList.remove("drop-hover");
        const [fd, fi] = ev.dataTransfer.getData("text/plain").split(":").map(Number);
        const td = +b.dataset.day;
        if (fd !== td) { moveEntry(fd, fi, td, null); toast(`Đã chuyển sang Ngày ${td + 1}`); }
      };
    });
    $("#day-tabs .day-tab.active")?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }
  function renderDay() {
    const i = state.active, day = state.plan[i] || [];
    const tl = timeline(day);
    const t = dayTitle(day);
    const [g1, g2] = DAY_GRADS[i % DAY_GRADS.length];
    const color = g1;
    const wx = weatherFor(isoDate(dayDate(i)));
    const hasSun = day[0] && effSlot(P[day[0].id]) === "sunrise";
    const estCost = day.reduce((sum, e) => {
      const m = P[e.id].price.match(/(\d+)\s*[–-]\s*(\d+)/);
      if (m) return sum + (+m[1] + +m[2]) / 2;
      const m1 = P[e.id].price.match(/(\d+)k/i);
      return sum + (m1 ? +m1[1] : 0);
    }, 0);
    const doneCount = day.filter(e => e.done).length;
    const pct = day.length ? Math.round(doneCount / day.length * 100) : 0;
    const nextIdx = day.findIndex(e => !e.done);
    const nextStop = nextIdx >= 0 ? tl.stops[nextIdx] : null;
    const prevOfNext = nextIdx > 0 ? tl.stops[nextIdx - 1].p : (me || state.start);
    const dl = dateLabel(dayDate(i));
    let html = `<div class="day-head" style="--g1:${g1};--g2:${g2};--bg-img:url('${DAY_BACKDROPS[i % DAY_BACKDROPS.length]}')">
      <div class="day-head-top">
        <div style="min-width:0">
          <div class="dh-kicker">Ngày ${i + 1}${dl ? " · " + dl : ""}${day.length ? ` · ⏰ ${fmt(tl.departAt)} → ${fmt(tl.endAt)}` : ""}</div>
          <h2>${t.dir}</h2>
          ${t.sub ? `<div class="dir">${esc(t.sub)}</div>` : ""}
        </div>
        ${wx ? `<div class="day-weather"><span>${wx.icon}</span><b>${wx.tmin}–${wx.tmax}°</b>${hasSun ? `<small>Mây: ${wx.label}</small>` : ""}</div>` : ""}
      </div>
      ${day.length ? `<div class="day-stats">
        <div><b>${day.length}</b><span>điểm đến</span></div>
        <div><b>${tl.totalKm.toFixed(1)}</b><span>km xe máy</span></div>
        <div><b>~${Math.round(estCost)}k</b><span>mỗi người</span></div>
      </div>
      <div class="day-progress-wrap">
        <div class="day-progress-label"><span>Tiến độ</span><span>${doneCount}/${day.length} · ${pct}%</span></div>
        <div class="day-progress"><div class="day-progress-bar" style="width:${pct}%"></div></div>
      </div>` : ""}
    </div>`;
    if (day.length) {
      html += `<div class="day-tools">
        <a class="tool" target="_blank" rel="noopener" href="${gDay(day)}"><span class="tool-ic" style="--ic-bg:#FFE6F0">🗺️</span>Dẫn cả ngày</a>
        <button class="tool" id="btn-reorder"><span class="tool-ic" style="--ic-bg:#EFE8FF">🔀</span>Tối ưu</button>
        <button class="tool" id="btn-copy"><span class="tool-ic" style="--ic-bg:#E6F4FF">📤</span>Gửi bạn bè</button>
        <button class="tool" id="btn-clear"><span class="tool-ic" style="--ic-bg:#FFF0E5">🗑️</span>Xoá ngày</button>
      </div>`;
    }
    if (nextStop) {
      const distNext = me ? `${km(me, nextStop.p).toFixed(1)} km từ bạn` : `${nextStop.legKm.toFixed(1)} km · ~${nextStop.legMin} phút`;
      html += `<div class="next-banner">
        <div class="nb-info">
          <span class="next-label"><span class="pulse-dot"></span>Tiếp theo · ${distNext}</span>
          <b>${CATEGORIES[nextStop.p.cat].emoji} ${esc(nextStop.p.name)}</b>
        </div>
        <div class="nb-actions">
          <a class="btn small primary" target="_blank" rel="noopener" href="${gDir(nextStop.p, prevOfNext)}">🧭 Đi ngay</a>
          <button class="btn small" data-done="${nextIdx}">✅ Đã đến</button>
        </div>
      </div>`;
    }
    if (!day.length) {
      html += `<div class="empty">
        <div class="empty-ic">🌷</div>
        <b>Ngày ${i + 1} còn trống nè</b>
        <p>Chọn vài chỗ bạn thích, app sẽ tự xếp theo cung đường cho đỡ chạy vòng.</p>
        <div class="plan-add-row">
          <button class="btn primary" id="btn-goexplore">🧭 Chọn từ kho</button>
          <button class="btn" id="btn-add-custom">➕ Thêm điểm mới</button>
        </div>
        <div style="margin-top:8px"><button class="btn ghost block" id="btn-auto2">✨ Tự xếp lịch</button></div>
      </div>`;
    } else {
      html += `<ol class="timeline">
        <li class="stop start-stop"><div class="stop-main"><div class="num home">🏡</div><div class="body">
          <div class="time">${fmt(tl.departAt)} · Xuất phát</div><div class="title">${esc(state.start.name)}</div>
          ${hasSun ? `<div class="meta">⏰ Báo thức sớm, áo ấm, đổ đầy xăng nha!</div>` : ""}</div></div></li>`;
      let lastGroup = null;
      tl.stops.forEach((s, k) => {
        const p = s.p, c = CATEGORIES[p.cat], imgs = imgsOf(p);
        const prev = k === 0 ? state.start : tl.stops[k - 1].p;
        const grp = phaseGroup(s.phase);
        if (grp !== lastGroup) {
          html += `<li class="phase-sep"><span>${PHASE_META[grp]}</span></li>`;
          lastGroup = grp;
        }
        html += `<li class="leg"><span class="leg-pill">🛵 ${s.legKm.toFixed(1)} km · ~${s.legMin} phút</span>${s.wait > 40 ? `<span class="free">☕ rảnh ~${Math.round(s.wait / 60 * 10) / 10}h</span>` : ""}</li>`;
        html += `<li class="stop ${s.e.done ? "visited" : ""}" style="--i:${Math.min(k, 8)};--c:${color}" draggable="true" data-idx="${k}">
          <div class="stop-main">
            <div class="num">${s.e.done ? "✅" : k + 1}</div>
            <div class="thumb" data-gal="${p.id}" style="${imgStyle(p)}">${imgs.length > 1 ? `<span class="thumb-cnt">📷 ${imgs.length}</span>` : ""}</div>
            <div class="body">
              <div class="time">${fmt(s.begin)} – ${fmt(s.end)} · ${(SLOTS[s.phase] || SLOTS[effSlot(p)]).label}</div>
              <div class="title" data-focus="${p.id}">${c.emoji} ${esc(p.name)}</div>
              <div class="meta">${esc(p.price)}</div>
              ${p.hot || isFarm(p) || s.e.auto || s.warn.length ? `<div class="badges">${isFarm(p) ? `<span class="badge suggest">🌾 Trọn 1 buổi (~${Math.round((p.stay || 180) / 60 * 10) / 10}h)</span>` : ""}${p.hot ? `<span class="badge">🔥 Hot</span>` : ""}${s.e.auto ? `<span class="badge suggest">✨ Gợi ý tiện đường</span>` : ""}${s.warn.map(w => `<span class="badge warn">⚠️ ${esc(w)}</span>`).join("")}</div>` : ""}
            </div>
            <span class="handle" title="Kéo để đổi thứ tự">${ic("GripVertical", 16) || "⠿"}</span>
          </div>
          <div class="ctrls">
            <button class="ctl ${s.e.done ? "on" : ""}" data-done="${k}">${s.e.done ? `↩️ Chưa đến` : `✅ Đã đến`}</button>
            <button class="ctl swap" data-replace="${k}" title="Đổi quán / địa điểm khác không trùng ngày khác">🔄 Đổi</button>
            <a class="ctl" target="_blank" rel="noopener" href="${gDir(p, prev)}">🧭 Đường</a>
            <button class="ctl more" data-more="${k}" aria-label="Tuỳ chọn khác">${ic("MoreHorizontal", 15) || "•••"}</button>
          </div>
        </li>`;
      });
      html += `<li class="leg"><span class="leg-pill">🛵 ${tl.backKm.toFixed(1)} km · ~${tl.backMin} phút</span></li>
        <li class="stop start-stop"><div class="stop-main"><div class="num home">🏁</div><div class="body">
          <div class="time">~${fmt(tl.endAt)} · Về nghỉ</div><div class="title">${esc(state.start.name)}</div></div></div></li></ol>
        <div class="plan-add-row">
          <button class="btn add-more" id="btn-goexplore">🧭 Chọn từ kho</button>
          <button class="btn add-more" id="btn-add-custom">➕ Thêm điểm mới</button>
        </div>`;
    }
    $("#day-view").innerHTML = html;
    bindDay();
  }
  function stopMenu(k) {
    const i = state.active, day = state.plan[i], e = day[k];
    if (!e) return;
    const p = P[e.id];
    const items = [
      { icon: "🔄", label: "Đổi quán / địa điểm khác", sub: "Cùng loại, không trùng các ngày khác", onClick: () => openReplaceModal(i, k) },
      { icon: "🗺️", label: "Xem trên bản đồ", onClick: () => focusPlace(p.id) },
      { icon: "🖼️", label: `Xem ảnh (${imgsOf(p).length})`, onClick: () => openGallery(p.id, 0) }
    ];
    if (k > 0) items.push({ icon: "⬆️", label: "Đưa lên trước", onClick: () => moveEntry(i, k, i, k - 1) });
    if (k < day.length - 1) items.push({ icon: "⬇️", label: "Dời xuống sau", onClick: () => moveEntry(i, k, i, k + 2) });
    state.plan.forEach((d, j) => {
      if (j === i) return;
      items.push({ icon: "📅", label: `Chuyển sang Ngày ${j + 1}`, sub: dayTitle(d).dir + " · " + d.length + " điểm", onClick: () => { moveEntry(i, k, j, null); toast(`Đã chuyển sang Ngày ${j + 1}`); } });
    });
    items.push({ icon: "🗑️", label: "Xoá khỏi lịch trình", danger: true, onClick: () => { state.plan[i].splice(k, 1); save(); renderAll(false); toast(`Đã xoá “${shortName(p)}”`); } });
    openSheet(shortName(p), items, `${fmt(timeline(day).stops[k].begin)} · ${p.addr}`);
  }
  function bindDay() {
    const i = state.active;
    $("#btn-reorder") && ($("#btn-reorder").onclick = () => {
      const beforeKm = routeKm(state.plan[i]);
      state.plan[i] = orderDay(state.plan[i]);
      const afterKm = routeKm(state.plan[i]);
      save(); renderAll(true);
      const saved = beforeKm - afterKm;
      toast(saved > 0.3 ? `🔀 Đã tối ưu lại thứ tự · giảm ${saved.toFixed(1)} km (còn ${afterKm.toFixed(1)} km)` : `🔀 Đã tối ưu quãng đường ngắn nhất (${afterKm.toFixed(1)} km)`);
    });
    $("#btn-clear") && ($("#btn-clear").onclick = () => confirmSheet(`Xoá toàn bộ Ngày ${i + 1}?`, `${state.plan[i].length} điểm trong ngày này sẽ bị xoá.`, "Xoá cả ngày", () => { state.plan[i] = []; save(); renderAll(true); toast("Đã xoá ngày " + (i + 1)); }));
    $("#btn-copy") && ($("#btn-copy").onclick = copyPlan);
    $$("#btn-goexplore").forEach(b => b.onclick = () => switchTab("explore"));
    $$("#btn-add-custom").forEach(b => b.onclick = () => openCustomPlaceModal({ dayIdx: i }));
    $("#btn-auto2") && ($("#btn-auto2").onclick = () => runAutoPlan(true));
    $$("#day-view [data-focus]").forEach(el => el.onclick = () => focusPlace(el.dataset.focus));
    $$("#day-view [data-gal]").forEach(el => el.onclick = () => openGallery(el.dataset.gal, 0));
    $$("#day-view [data-replace]").forEach(b => b.onclick = () => openReplaceModal(i, +b.dataset.replace));
    $$("#day-view [data-done]").forEach(b => b.onclick = () => {
      const k = +b.dataset.done, e = state.plan[i][k];
      e.done = !e.done; save(); renderDay(); renderDayTabs();
      if (e.done) toast(`✓ Đã ghé ${shortName(P[e.id])}${state.plan[i].every(x => x.done) ? " – xong cả ngày rồi, giỏi quá! 🎉" : ""}`);
    });
    $$("#day-view [data-more]").forEach(b => b.onclick = () => stopMenu(+b.dataset.more));
    // kéo thả (máy tính)
    let dragIdx = null;
    $$(".stop[draggable]").forEach(el => {
      el.ondragstart = ev => { dragIdx = +el.dataset.idx; el.classList.add("dragging"); ev.dataTransfer.setData("text/plain", i + ":" + dragIdx); ev.dataTransfer.effectAllowed = "move"; };
      el.ondragend = () => { el.classList.remove("dragging"); $$(".drop-before").forEach(x => x.classList.remove("drop-before")); };
      el.ondragover = ev => { ev.preventDefault(); $$(".drop-before").forEach(x => x.classList.remove("drop-before")); el.classList.add("drop-before"); };
      el.ondrop = ev => {
        ev.preventDefault();
        const [fd, fi] = ev.dataTransfer.getData("text/plain").split(":").map(Number);
        const to = +el.dataset.idx;
        if (fd === i && fi === to) return;
        moveEntry(fd, fi, i, to);
      };
    });
  }
  function copyPlan() {
    let txt = "🌷 LỊCH TRÌNH ĐÀ LẠT\n";
    state.plan.forEach((d, i) => {
      const tl = timeline(d), t = dayTitle(d);
      txt += `\n📅 Ngày ${i + 1} ${dateLabel(dayDate(i))} – ${t.dir}${t.sub ? " (" + t.sub + ")" : ""}\n`;
      tl.stops.forEach((s, k) => { txt += `  ${fmt(s.begin)}  ${k + 1}. ${s.p.name} – ${s.p.addr}\n`; });
      if (d.length) txt += `  🗺️ ${gDay(d)}\n`;
    });
    if (navigator.share && innerWidth <= 900) {
      navigator.share({ title: "Lịch trình Đà Lạt", text: txt }).catch(() => {});
      return;
    }
    navigator.clipboard?.writeText(txt).then(() => toast("📋 Đã sao chép – dán vào Zalo/Messenger gửi hội bạn nha"), () => prompt("Sao chép lịch trình:", txt));
  }

  // ───────── Render: Explore ─────────
  let fCats = new Set();
  function renderExploreChips() {
    $("#f-cats").innerHTML = `<button class="chip ${fCats.size ? "" : "on"}" data-cat="">✨ Tất cả</button>` +
      Object.entries(CATEGORIES).map(([k, c]) => `<button class="chip ${fCats.has(k) ? "on" : ""}" data-cat="${k}">${c.emoji} ${esc(c.label)}</button>`).join("");
    $$("#f-cats .chip").forEach(b => b.onclick = () => {
      const k = b.dataset.cat;
      if (!k) fCats.clear(); else fCats.has(k) ? fCats.delete(k) : fCats.add(k);
      renderExploreChips(); renderExplore(true);
    });
  }
  function renderExplore(anim = false) {
    const q = $("#f-search").value.trim().toLowerCase();
    const norm = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
    const nq = norm(q);
    const hotOnly = $("#f-hot").checked, wishOnly = $("#f-wish").checked;
    const openOn = $("#f-open-on").checked, openAt = toMin($("#f-open").value || "08:00");
    $("#f-open").classList.toggle("hidden", !openOn);
    const sort = $("#f-sort").value;
    let list = PLACES.filter(p => (!fCats.size || fCats.has(p.cat)) && (!hotOnly || p.hot) && (!wishOnly || state.wish.includes(p.id)) && (!openOn || isOpenAt(p, openAt)) &&
      (!nq || norm(p.name + " " + p.desc + " " + p.addr + " " + CATEGORIES[p.cat].label).includes(nq)));
    const ref = sort === "me" ? me : state.start;
    if (sort === "me" && !me) { locate(); }
    if (sort === "hot") list.sort((a, b) => ((b.pick ? 2 : 0) + (b.hot ? 1 : 0)) - ((a.pick ? 2 : 0) + (a.hot ? 1 : 0)));
    else if (sort === "name") list.sort((a, b) => a.name.localeCompare(b.name, "vi"));
    else if (ref) list.sort((a, b) => km(ref, a) - km(ref, b));
    $("#f-count").textContent = list.length + " địa điểm" + (wishOnly ? " bạn đã thích" : "");
    const cardSlide = {};
    const listEl = $("#place-list");
    listEl.classList.toggle("anim", !!anim);
    listEl.innerHTML = list.map((p, idx) => {
      const c = CATEGORIES[p.cat], d = dayOf(p.id), wished = state.wish.includes(p.id);
      const dist = km(sort === "me" && me ? me : state.start, p);
      const credit = IMG[p.id]?.credit;
      const imgs = imgsOf(p);
      cardSlide[p.id] = 0;
      return `<article class="card place-card" style="--i:${Math.min(idx, 6)}">
        <div class="img" data-card-gal="${p.id}" style="${imgStyle(p, 0)}">${imgOf(p) ? "" : c.emoji}
          <div class="tags"><span class="tag" style="--c:${c.color}">${c.emoji} ${esc(c.label)}</span>${isFarm(p) ? '<span class="tag" style="--c:#16B885">🌾 Nửa ngày (~3h)</span>' : ""}${p.hot ? '<span class="tag hot">🔥 Hot</span>' : ""}</div>
          <button type="button" class="heart ${wished ? "on" : ""}" data-act="wish" data-id="${p.id}" aria-label="Thích">${wished ? "♥" : "♡"}</button>
          ${imgs.length > 1 ? `<button type="button" class="gal-nav prev" data-slide="${p.id}:-1" aria-label="Ảnh trước">‹</button><button type="button" class="gal-nav next" data-slide="${p.id}:1" aria-label="Ảnh sau">›</button>
          <div class="dots" id="dots-${p.id}">${imgs.slice(0, 8).map((_, k) => `<i class="${k === 0 ? "on" : ""}"></i>`).join("")}</div>` : ""}
          ${credit ? `<div class="credit" title="${esc(credit)}">📷 ${esc(credit)}</div>` : ""}
        </div>
        <div class="content">
          <h3>${esc(p.name)}</h3>
          <div class="meta-line"><span>🛵 ${dist.toFixed(1)} km</span><span>🕒 ${p.open}</span><span>🏷️ ${esc(p.price)}</span></div>
          ${p.season ? `<div class="season">🌸 ${esc(p.season)}</div>` : ""}
          <p class="desc">${esc(p.desc)}</p>
          <div class="more hidden">
            <div>📍 ${esc(p.addr)}</div>
            <div>⏱️ Nên dành ~${p.stay} phút</div>
            ${p.tip ? `<div>📝 ${esc(p.tip)}</div>` : ""}
          </div>
          <button type="button" class="link more-btn" data-expand>Xem thêm ▾</button>
          <div class="actions">
            ${d >= 0 ? `<span class="in-plan-pill grow">✅ Đã có trong Ngày ${d + 1}</span><button class="btn small ghost" data-act="remove" data-id="${p.id}">Bỏ</button>` :
              `<button class="btn primary grow" data-act="add" data-id="${p.id}">➕ Thêm vào lịch</button>`}
            <button class="icon-lbl" data-act="focus" data-id="${p.id}"><span>🗺️</span><small>Bản đồ</small></button>
            <a class="icon-lbl" target="_blank" rel="noopener" href="${gSearch(p)}"><span>📍</span><small>G.Maps</small></a>
            ${p.link ? `<a class="icon-lbl" target="_blank" rel="noopener" href="${esc(p.link)}"><span>🔗</span><small>Bài MXH</small></a>` : ""}
          </div>
        </div></article>`;
    }).join("") || `<div class="empty"><div class="empty-ic">🔍</div><b>Không tìm thấy chỗ nào</b><p>${wishOnly ? "Bạn chưa thả tim địa điểm nào – bấm ♡ trên ảnh để lưu nha." : "Thử bỏ bớt bộ lọc hoặc gõ từ khoá khác xem."}</p></div>`;
    const setCardIdx = (pid, nextIdx) => {
      const imgs = imgsOf(P[pid]);
      const idx = ((nextIdx % imgs.length) + imgs.length) % imgs.length;
      cardSlide[pid] = idx;
      const imgEl = $(`[data-card-gal="${pid}"]`);
      if (imgEl) {
        imgEl.classList.remove("img-fade");
        void imgEl.offsetWidth;
        imgEl.style.backgroundImage = `url('${imgs[idx]}')`;
        imgEl.classList.add("img-fade");
      }
      $$(`#dots-${pid} i`).forEach((t, k) => t.classList.toggle("on", k === Math.min(idx, 7)));
    };
    $$("#place-list [data-slide]").forEach(b => b.onclick = ev => {
      ev.stopPropagation();
      const [pid, delta] = b.dataset.slide.split(":");
      setCardIdx(pid, (cardSlide[pid] || 0) + (+delta));
    });
    $$("#place-list [data-card-gal]").forEach(el => {
      let sx = 0, sy = 0, swiped = false;
      el.addEventListener("touchstart", ev => {
        const t = ev.touches[0];
        sx = t.clientX; sy = t.clientY; swiped = false;
      }, { passive: true });
      el.addEventListener("touchend", ev => {
        const pid = el.dataset.cardGal;
        if (imgsOf(P[pid]).length < 2) return;
        const t = ev.changedTouches[0];
        const dx = t.clientX - sx, dy = t.clientY - sy;
        if (Math.abs(dx) > 38 && Math.abs(dx) > Math.abs(dy)) {
          swiped = true;
          setCardIdx(pid, (cardSlide[pid] || 0) + (dx < 0 ? 1 : -1));
        }
      }, { passive: true });
      el.onclick = () => {
        if (swiped) { swiped = false; return; }
        openGallery(el.dataset.cardGal, cardSlide[el.dataset.cardGal] || 0);
      };
    });
    $$("#place-list [data-expand]").forEach(b => b.onclick = () => {
      const card = b.closest(".content");
      const open = card.classList.toggle("expanded");
      card.querySelector(".more").classList.toggle("hidden", !open);
      b.textContent = open ? "Thu gọn ▴" : "Xem thêm ▾";
    });
    $$("#place-list [data-act]").forEach(b => b.addEventListener("click", onAction));
  }

  // ───────── Weather (Open-Meteo, không cần API key) ─────────
  let WX = {};
  const WCODE = c => c === 0 ? "☀️" : c <= 3 ? "⛅" : c <= 48 ? "🌫️" : c <= 67 ? "🌧️" : c <= 82 ? "🌦️" : "⛈️";
  async function loadWeather() {
    try {
      const u = "https://api.open-meteo.com/v1/forecast?latitude=11.94&longitude=108.44&hourly=relative_humidity_2m,wind_speed_10m,cloud_cover_low,temperature_2m" +
        "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FBangkok&forecast_days=16";
      const d = await (await fetch(u)).json();
      d.daily.time.forEach((date, i) => {
        const h = d.hourly.time.indexOf(date + "T05:00");
        const hum = d.hourly.relative_humidity_2m[h], wind = d.hourly.wind_speed_10m[h], low = d.hourly.cloud_cover_low[h], t5 = d.hourly.temperature_2m[h];
        let score = (hum >= 90 ? 40 : hum >= 80 ? 34 : hum >= 70 ? 24 : 8) + (wind < 6 ? 30 : wind < 12 ? 20 : wind < 18 ? 10 : 0) + Math.min(30, low * 0.5);
        score = Math.round(Math.min(100, score));
        WX[date] = { icon: WCODE(d.daily.weather_code[i]), tmin: Math.round(d.daily.temperature_2m_min[i]), tmax: Math.round(d.daily.temperature_2m_max[i]),
          rain: d.daily.precipitation_probability_max[i], hum, wind: Math.round(wind), t5: Math.round(t5), score,
          label: score >= 70 ? "Cao" : score >= 45 ? "Vừa" : "Thấp" };
      });
      renderDay();
    } catch (e) { /* không có mạng thì bỏ qua thời tiết */ }
  }
  const weatherFor = date => WX[date];

  // ───────── Welcome / setup ─────────
  function openWelcome() {
    const sess = window.DalatAuth?.getSession();
    $("#w-greeting").textContent = sess && sess.mode !== "guest" ? `Chào ${sess.displayName}, đi đâu nè?` : "Đà Lạt Đi Đâu?";
    $("#welcome").classList.remove("hidden");
    $("#w-close").classList.toggle("hidden", !state.welcomed);
    $("#w-go").textContent = state.welcomed && state.plan.flat().length ? "✨ Xếp lại lịch trình" : "✨ Tạo lịch trình tự động";
    $("#w-skip").textContent = state.welcomed ? "Chỉ lưu thiết lập" : "Tự chọn địa điểm";
    $("#w-days").value = state.days;
    $("#w-date").value = state.startDate || tomorrow();
    $("#w-sunrise").checked = state.sunrise;
    $("#w-autofill").checked = state.autofill;
    const sel = new Set(state.cats);
    const curVibe = state.vibe || "balanced";
    $("#w-vibes").innerHTML = Object.entries(TRIP_VIBES).map(([k, v]) =>
      `<button type="button" class="vibe-card ${curVibe === k ? "on" : ""}" data-wvibe="${k}"><b>${v.emoji} ${v.label}</b><small>${v.desc}</small></button>`
    ).join("");
    $$("#w-vibes .vibe-card").forEach(b => b.onclick = () => {
      $$("#w-vibes .vibe-card").forEach(x => x.classList.remove("on"));
      b.classList.add("on");
    });
    $("#w-cats").innerHTML = Object.entries(CATEGORIES).map(([k, c]) => `<button type="button" class="chip ${sel.has(k) ? "on" : ""}" data-cat="${k}">${c.emoji} ${esc(c.label)}</button>`).join("");
    $$("#w-cats .chip").forEach(b => b.onclick = () => b.classList.toggle("on"));
  }
  function readWelcome() {
    state.days = Math.max(1, Math.min(7, +$("#w-days").value || 3));
    state.startDate = $("#w-date").value;
    state.sunrise = $("#w-sunrise").checked;
    state.autofill = $("#w-autofill").checked;
    const vBtn = $("#w-vibes .vibe-card.on");
    if (vBtn) state.vibe = vBtn.dataset.wvibe;
    state.cats = $$("#w-cats .chip.on").map(b => b.dataset.cat);
    state.welcomed = true;
    normalizePlan();
    $("#welcome").classList.add("hidden");
  }
  $$(".stepper button").forEach(b => b.onclick = () => { const i = $("#w-days"); i.value = Math.max(1, Math.min(7, (+i.value || 3) + +b.dataset.step)); });
  $("#w-go").onclick = () => {
    readWelcome();
    // giữ lại các điểm bạn tự thêm, tạo lại danh sách gợi ý chuẩn theo phong cách đã chọn
    const keep = state.plan.flat().filter(e => e.manual).map(e => e.id);
    state.wish = [...new Set([...keep, ...defaultWish(state.days)])];
    autoPlan(keep); switchTab("plan");
  };
  $("#w-skip").onclick = () => { const first = !state.welcomed; readWelcome(); save(); renderAll(true); if (first) switchTab("explore"); else toast("✓ Đã lưu thiết lập chuyến đi"); };
  $("#w-close").onclick = () => $("#welcome").classList.add("hidden");

  // ───────── Tabs / misc ─────────
  function runAutoPlan(onlyManual = false) {
    const keep = state.plan.flat().filter(e => onlyManual ? e.manual : (e.manual || !e.auto)).map(e => e.id);
    state.wish = [...new Set([...keep, ...defaultWish(state.days)])];
    autoPlan(keep);
  }
  function updateTopFab() {
    const activeBody = $(".tab-body.active");
    const show = activeBody && !document.body.classList.contains("map-mode") && activeBody.scrollTop > 500;
    $("#btn-top")?.classList.toggle("show", !!show);
  }
  function switchTab(name) {
    if (name === "map") { setMobileMap(true); return; }
    setMobileMap(false);
    $$(".tab").forEach(t => t.classList.toggle("active", t.dataset.tab === name));
    $$(".tab-body").forEach(t => t.classList.toggle("active", t.id === "tab-" + name));
    if (name === "explore") renderExplore(true);
    updateTopFab();
  }
  function setMobileMap(on) {
    document.body.classList.toggle("map-mode", on);
    if (on) $$(".tab").forEach(t => t.classList.toggle("active", t.dataset.tab === "map"));
    else if ($(".tab.active")?.dataset.tab === "map") {
      const cur = $(".tab-body.active")?.id.replace("tab-", "") || "plan";
      $$(".tab").forEach(t => t.classList.toggle("active", t.dataset.tab === cur));
    }
    updateTopFab();
    setTimeout(() => map.invalidateSize(), 60);
    setTimeout(() => map.invalidateSize(), 260);
  }
  let toastT;
  function toast(msg) {
    const t = $("#toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 2800);
  }
  function renderPresets() {
    $("#route-presets").innerHTML = ROUTE_PRESETS.map((r, idx) => {
      const m = r.title.match(/^(\S+)\s+(.*?)(?:\s*[:(]|$)/);
      const emoji = m ? m[1] : "🧭", name = m ? m[2] : r.title;
      const n = r.ids.filter(id => P[id]).length;
      return `<div class="preset-item">
        <span class="pi-ic">${emoji}</span>
        <div class="pi-txt"><b>${esc(name)}</b><small>${esc(r.desc)}</small></div>
        <button class="btn small primary" data-preset="${idx}">Dùng · ${n}</button>
      </div>`;
    }).join("");
    $$("[data-preset]").forEach(b => b.onclick = () => {
      const r = ROUTE_PRESETS[+b.dataset.preset];
      const apply = () => {
        const ids = r.ids.filter(id => P[id]);
        const idSet = new Set(ids);
        state.plan = state.plan.map((d, idx) => idx === state.active
          ? orderDay(ids.map(id => ({ id, auto: false, manual: true })))
          : d.filter(e => !idSet.has(e.id)));
        save(); renderAll(true);
        $(".presets-box").open = false;
        toast(`🧭 Đã nạp ${ids.length} điểm của cung đường vào Ngày ${state.active + 1}`);
      };
      if (state.plan[state.active].length) confirmSheet(`Thay Ngày ${state.active + 1} bằng cung đường này?`, `${state.plan[state.active].length} điểm hiện có của Ngày ${state.active + 1} sẽ được thay thế.`, "🧭 Thay bằng cung đường mẫu", apply, false);
      else apply();
    });
  }
  function renderPlanVibes() {
    const el = $("#plan-vibes");
    if (!el) return;
    const cur = state.vibe || "balanced";
    el.innerHTML = Object.entries(TRIP_VIBES).map(([k, v]) =>
      `<button type="button" class="vibe-pill ${cur === k ? "on" : ""}" data-pvibe="${k}" title="${esc(v.desc)}">${v.emoji} ${v.label}</button>`
    ).join("");
    $$("#plan-vibes .vibe-pill").forEach(b => b.onclick = () => {
      state.vibe = b.dataset.pvibe;
      runAutoPlan(true);
    });
  }
  function renderTrends() {
    $("#trend-cards").innerHTML = TREND_HIGHLIGHTS.filter(t => P[t.id]).map((t, idx) => {
      const p = P[t.id], d = dayOf(p.id);
      return `<div class="trend-card" style="--i:${Math.min(idx, 6)}">
        <div class="t-img" data-tgal="${p.id}" style="${imgStyle(p)}"><span>${esc(t.tag)}</span></div>
        <div class="t-body">
          <div><b>${esc(shortName(p))}</b><span>${esc(t.note)}</span></div>
          <div class="t-actions">
            ${d >= 0 ? `<span class="in-plan-pill grow">✓ Ngày ${d + 1}</span>` : `<button class="btn small primary grow" data-act="add" data-id="${p.id}">＋ Thêm</button>`}
            <button class="btn small" data-act="focus" data-id="${p.id}" aria-label="Xem bản đồ">🗺️</button>
          </div>
        </div>
      </div>`;
    }).join("");
    $$("#trend-cards [data-act]").forEach(b => b.addEventListener("click", onAction));
    $$("#trend-cards [data-tgal]").forEach(el => el.onclick = () => openGallery(el.dataset.tgal, 0));
  }
  function changeDays(delta) {
    const next = Math.max(1, Math.min(7, state.days + delta));
    if (next === state.days) return;
    state.days = next;
    normalizePlan(); save(); renderAll(false);
    toast(`📅 Chuyến đi ${state.days} ngày`);
  }
  function renderAll(fit) {
    $("#start-name").textContent = state.start.name;
    $("#days-val").textContent = state.days;
    renderPlanVibes(); renderPresets(); renderDayTabs(); renderDay(); renderMap(fit); renderTrends();
    if ($("#tab-explore").classList.contains("active")) renderExplore();
    if (cardPid) openMapCard(cardPid);
  }

  // ───────── Replace Stop (đổi quán / điểm ngay trong ngày, không trùng ngày khác) ─────────
  let repState = { dayIdx: 0, stopIdx: 0, mode: "same" };
  function matchSameRole(curP, curPhase, candP, dayHasOtherFlower) {
    if (curPhase === "lunch" || isLunchPlace(curP)) return isLunchPlace(candP);
    if (curPhase === "breakfast") return candP.cat === "an" && effSlot(candP) === "breakfast";
    if (curPhase === "dinner" || curP.cat === "nuong") return isDinnerPlace(candP) || candP.cat === "nuong";
    if (curP.cat === "cafe") return candP.cat === "cafe" && (curPhase === "sunrise" ? true : effSlot(candP) !== "sunrise");
    if (curPhase === "night") return NIGHT_WALK_IDS.has(candP.id) || (candP.cat === "dem" && effSlot(candP) === "night") || candP.cat === "bar";
    if (curPhase === "sunrise") return effSlot(candP) === "sunrise";
    return isSight(candP) && effSlot(candP) !== "sunrise" && effSlot(candP) !== "night" && (!isFlowerWall(candP) || !dayHasOtherFlower);
  }
  function getReplaceCandidates() {
    const day = state.plan[repState.dayIdx] || [];
    const curE = day[repState.stopIdx];
    if (!curE) return [];
    const curP = P[curE.id], curPhase = effPhase(curE);
    const usedAll = new Set(state.plan.flat().map(e => e.id));
    const dayHasOtherFlower = day.some((e, idx) => idx !== repState.stopIdx && isFlowerWall(P[e.id]));
    const q = ($("#rep-search")?.value || "").trim().toLowerCase();
    const norm = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
    const nq = norm(q);
    const prevPt = repState.stopIdx > 0 ? P[day[repState.stopIdx - 1].id] : state.start;
    const nextPt = repState.stopIdx < day.length - 1 ? P[day[repState.stopIdx + 1].id] : state.start;
    const anchor = { lat: (prevPt.lat + nextPt.lat) / 2, lng: (prevPt.lng + nextPt.lng) / 2 };

    let list = PLACES.filter(p => !usedAll.has(p.id));
    // Tuyệt đối không cho phép 2 điểm tường hoa trong cùng 1 ngày (kể cả chế độ "Tất cả chưa đi")
    if (dayHasOtherFlower) list = list.filter(p => !isFlowerWall(p));
    if (repState.mode === "same") list = list.filter(p => matchSameRole(curP, curPhase, p, dayHasOtherFlower));
    if (nq) list = list.filter(p => norm(p.name + " " + p.desc + " " + p.addr + " " + CATEGORIES[p.cat].label).includes(nq));
    const baseWithout = day.filter((_, idx) => idx !== repState.stopIdx);
    const baseKm = routeKm(baseWithout);
    return list.map(p => {
      const dist = km(anchor, p);
      const candSeq = [...baseWithout];
      candSeq.splice(Math.min(repState.stopIdx, candSeq.length), 0, { id: p.id, auto: false, phase: curPhase });
      const detour = Math.max(0, routeKm(candSeq) - baseKm);
      const bonus = (p.cat === curP.cat ? -1.8 : 0) + (p.pick ? -1.0 : 0) + (p.hot ? -0.6 : 0);
      return { p, dist, score: detour * 1.4 + dist * 0.4 + bonus };
    }).sort((a, b) => a.score - b.score);
  }
  function renderReplaceList() {
    const items = getReplaceCandidates().slice(0, 40);
    const el = $("#rep-list");
    if (!items.length) {
      el.innerHTML = `<div class="empty" style="padding:20px 12px"><b>Không còn gợi ý phù hợp chưa đi</b><p style="margin:4px 0 0">Thử bấm "Tất cả chưa đi" hoặc tự thêm địa điểm mới bên dưới nha.</p></div>`;
      return;
    }
    el.innerHTML = items.map(({ p, dist }) => {
      const c = CATEGORIES[p.cat];
      return `<button type="button" class="rep-item" data-rep-id="${p.id}">
        <div class="rep-thumb" style="${imgStyle(p)}">${imgOf(p) ? "" : c.emoji}</div>
        <div class="rep-info">
          <b>${c.emoji} ${esc(p.name)}</b>
          <div class="rep-meta">${esc(p.price)} · 🕒 ${p.open} · ${esc(p.addr)}</div>
        </div>
        <span class="rep-dist">~${dist.toFixed(1)} km</span>
      </button>`;
    }).join("");
    $$("#rep-list [data-rep-id]").forEach(b => b.onclick = () => replaceStop(repState.dayIdx, repState.stopIdx, b.dataset.repId));
  }
  function openReplaceModal(dayIdx, stopIdx) {
    const day = state.plan[dayIdx] || [];
    const e = day[stopIdx];
    if (!e) return;
    const p = P[e.id], ph = effPhase(e);
    repState = { dayIdx, stopIdx, mode: "same" };
    $("#rep-title").textContent = `🔄 Đổi: ${shortName(p)}`;
    $("#rep-sub").textContent = `Ngày ${dayIdx + 1} · ${(SLOTS[ph] || SLOTS[effSlot(p)]).label} · Chỉ hiện điểm chưa trùng lịch`;
    $("#rep-search").value = "";
    $("#rep-mode-same").classList.add("on");
    $("#rep-mode-all").classList.remove("on");
    renderReplaceList();
    $("#replace-modal").classList.remove("hidden");
  }
  function closeReplaceModal() { $("#replace-modal").classList.add("hidden"); }
  function replaceStop(dayIdx, stopIdx, newId) {
    const curDay = dayOf(newId);
    if (curDay >= 0 && !(curDay === dayIdx && state.plan[dayIdx][stopIdx]?.id === newId)) {
      toast(`Địa điểm này đã có trong Ngày ${curDay + 1} rồi`);
      return false;
    }
    if (isFlowerWall(P[newId]) && hasFlowerWallInDay(state.plan[dayIdx], stopIdx)) {
      toast("🌸 Mỗi ngày chỉ nên ghé 1 điểm tường hoa thôi nha — hãy chọn điểm khác!");
      return false;
    }
    const old = state.plan[dayIdx][stopIdx];
    const phase = old ? effPhase(old) : undefined;
    state.plan[dayIdx][stopIdx] = { id: newId, auto: false, manual: true, phase };
    if (!state.wish.includes(newId)) state.wish.push(newId);
    save(); renderAll(false); closeReplaceModal();
    toast(`🔄 Đã đổi sang “${shortName(P[newId])}”`);
    return true;
  }

  // ───────── Custom Places (thêm toạ độ mới từ MXH / ngoài app lưu riêng theo user) ─────────
  let cpTarget = { dayIdx: 0, replaceIdx: null };
  const DEFAULT_STAY = { an: 45, cafe: 60, nuong: 80, dem: 55, bar: 75, tuonghoa: 35 };
  function openCustomPlaceModal(opts = {}) {
    const dayIdx = opts.dayIdx != null ? opts.dayIdx : state.active;
    cpTarget = { dayIdx, replaceIdx: opts.replaceIdx != null ? opts.replaceIdx : null };
    $("#cp-day").innerHTML = state.plan.map((_, i) => `<option value="${i}" ${i === dayIdx ? "selected" : ""}>Ngày ${i + 1}</option>`).join("");
    if (opts.cat && CATEGORIES[opts.cat]) $("#cp-cat").value = opts.cat;
    if (opts.slot && SLOTS[opts.slot]) $("#cp-slot").value = opts.slot;
    const isRep = cpTarget.replaceIdx != null;
    $("#cp-day-wrap").classList.toggle("hidden", isRep);
    $("#cp-title").textContent = isRep ? "➕ Tạo điểm mới để thay" : "➕ Thêm địa điểm mới ngoài app";
    $("#cp-sub").textContent = isRep ? `Lưu & thay vào vị trí #${cpTarget.replaceIdx + 1} · Ngày ${dayIdx + 1}` : "Lưu riêng trong tài khoản & gắn ghim ngay trên bản đồ";
    $("#cp-submit").textContent = isRep ? "💾 Lưu & thay vào vị trí này" : "💾 Lưu & thêm vào lịch";
    $("#cp-coord-status").textContent = "Mặc định gắn gần trung tâm nếu chưa tìm toạ độ.";
    $("#custom-place-modal").classList.remove("hidden");
  }
  function closeCustomPlaceModal() { $("#custom-place-modal").classList.add("hidden"); }
  function initCustomPlaceForm() {
    $("#cp-cat").innerHTML = Object.entries(CATEGORIES).map(([k, c]) => `<option value="${k}">${c.emoji} ${c.label}</option>`).join("");
    $("#cp-slot").innerHTML = Object.entries(SLOTS).map(([k, s]) => `<option value="${k}" ${k === "morning" ? "selected" : ""}>${s.label} (${s.from}–${s.to})</option>`).join("");
    $("#cp-geocode").onclick = async () => {
      const addr = $("#cp-addr").value.trim();
      if (!addr) return toast("Nhập địa chỉ trước rồi bấm lấy toạ độ nha!");
      toast("📍 Đang tìm toạ độ tại Đà Lạt…");
      $("#cp-coord-status").textContent = "Đang tìm toạ độ tại Đà Lạt…";
      try {
        const q = encodeURIComponent(addr + ", Đà Lạt, Lâm Đồng");
        let lat = null, lng = null;
        try {
          const r = await fetch(`https://photon.komoot.io/api/?q=${q}&limit=1&lat=11.94&lon=108.44`);
          const d = await r.json();
          const f = d?.features?.[0]?.geometry?.coordinates;
          if (f && f.length >= 2) { lng = +f[0]; lat = +f[1]; }
        } catch (e) {}
        if (lat == null) {
          const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${q}`);
          const d = await r.json();
          if (d?.[0]) { lat = +d[0].lat; lng = +d[0].lon; }
        }
        if (lat != null && lng != null) {
          $("#cp-lat").value = lat.toFixed(5);
          $("#cp-lng").value = lng.toFixed(5);
          $("#cp-coord-status").textContent = `✓ Đã tìm thấy toạ độ (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
          toast("✓ Đã tìm thấy toạ độ!");
        } else {
          $("#cp-coord-status").textContent = "Chưa tìm ra số nhà chính xác – có thể bấm “Chấm trên bản đồ” hoặc lưu luôn.";
          toast("Chưa tìm ra số nhà chính xác – bạn có thể chấm trên bản đồ hoặc lưu luôn.");
        }
      } catch (e) {
        $("#cp-coord-status").textContent = "Không kết nối được dịch vụ tìm toạ độ.";
        toast("Không kết nối được dịch vụ tìm toạ độ.");
      }
    };
    $("#cp-pick-map").onclick = () => {
      closeCustomPlaceModal();
      startPicking("custom", "👆 Chạm bản đồ để lấy toạ độ địa điểm mới");
    };
    $("#custom-place-form").onsubmit = ev => {
      ev.preventDefault();
      const name = $("#cp-name").value.trim();
      const addr = $("#cp-addr").value.trim();
      if (!name || !addr) return;
      const cat = $("#cp-cat").value;
      const slot = $("#cp-slot").value;
      const openRaw = ($("#cp-open")?.value || "").trim();
      const open = /^\d{1,2}:\d{2}-\d{1,2}:\d{2}$/.test(openRaw) ? openRaw : "07:00-22:00";
      const price = ($("#cp-price")?.value || "").trim() || "Tự túc";
      const p = {
        id: "user-" + Date.now().toString(36),
        name, cat, slot,
        lat: parseFloat($("#cp-lat").value) || DALAT_CENTER.lat,
        lng: parseFloat($("#cp-lng").value) || DALAT_CENTER.lng,
        addr, open,
        stay: DEFAULT_STAY[cat] || 55,
        price, hot: true,
        season: "Tự thêm",
        link: $("#cp-link").value.trim() || "",
        desc: $("#cp-desc").value.trim() || "Địa điểm mới lưu ngoài app.",
        tip: "Bấm Google Maps để dẫn đường chính xác tới " + addr + "."
      };
      state.customPlaces = [...(state.customPlaces || []), p];
      syncCustomPlaces();
      if (cpTarget.replaceIdx != null) {
        if (!replaceStop(cpTarget.dayIdx, cpTarget.replaceIdx, p.id)) return;
      } else {
        const d = +$("#cp-day").value || cpTarget.dayIdx || 0;
        if (isFlowerWall(p) && hasFlowerWallInDay(state.plan[d])) {
          if (!state.wish.includes(p.id)) state.wish.push(p.id);
          save(); renderAll(false);
          toast(`🌸 Đã lưu “${shortName(p)}”! Ngày ${d + 1} đã có tường hoa nên chưa tự thêm vào ngày này.`);
        } else {
          const entry = { id: p.id, auto: false, manual: true, phase: slot === "any" ? undefined : slot };
          const b = bestInsert(state.plan[d], entry);
          state.plan[d].splice(b.i, 0, entry);
          if (!state.wish.includes(p.id)) state.wish.push(p.id);
          state.active = d;
          save(); renderAll(true);
          toast(`✨ Đã thêm “${shortName(p)}” vào Ngày ${d + 1}`);
        }
      }
      $("#custom-place-form").reset();
      $("#cp-open").value = "07:00-22:00";
      $("#cp-lat").value = "11.9425";
      $("#cp-lng").value = "108.4400";
      closeCustomPlaceModal();
      renderExplore();
    };
  }
  function syncCustomPlaces() {
    for (let i = PLACES.length - 1; i >= 0; i--) {
      if (!BASE_IDS.has(PLACES[i].id)) {
        const old = PLACES.splice(i, 1)[0];
        if (markers[old.id]) { placeLayer?.removeLayer(markers[old.id]); delete markers[old.id]; }
        delete P[old.id];
      }
    }
    (state.customPlaces || []).forEach(p => {
      if (!CATEGORIES[p.cat]) p.cat = "checkin";
      PLACES.unshift(p);
      P[p.id] = p;
      markers[p.id] = makeMarker(p);
    });
  }

  // ───────── Init ─────────
  window.lucide?.createIcons();
  normalizePlan();
  initMap();
  initCustomPlaceForm();
  renderExploreChips();
  $$(".tab").forEach(t => t.onclick = () => switchTab(t.dataset.tab));
  $("#days-minus").onclick = () => changeDays(-1);
  $("#days-plus").onclick = () => changeDays(1);
  $("#btn-autoplan").onclick = () => {
    if (state.plan.flat().length) confirmSheet("Xếp lại toàn bộ lịch trình?", "Các điểm bạn tự thêm vẫn được giữ, app sẽ gom cụm & sắp thứ tự tối ưu theo tổng quãng đường (km) ngắn nhất.", "✨ Xếp lại tối ưu km", () => runAutoPlan(true), false);
    else runAutoPlan(true);
  };
  $("#btn-setup").onclick = openWelcome;
  $("#btn-start-change").onclick = chooseStart;
  $$("[data-focus-place]").forEach(el => el.onclick = () => focusPlace(el.dataset.focusPlace));
  $("#btn-locate").onclick = () => locate(m => { map.setView([m.lat, m.lng], 15); if (innerWidth <= 900) setMobileMap(true); });
  $("#hint-cancel").onclick = stopPicking;
  ["#f-hot", "#f-wish", "#f-open-on", "#f-open", "#f-sort"].forEach(s => $(s).addEventListener("change", () => renderExplore(true)));
  $("#f-search").addEventListener("input", () => renderExplore(false));
  $("#as-cancel").onclick = closeSheet;
  $("#sheet").onclick = ev => { if (ev.target.id === "sheet") closeSheet(); };
  ["#account-modal", "#welcome"].forEach(s => $(s).addEventListener("click", ev => {
    if (ev.target === $(s) && (s !== "#welcome" || state.welcomed)) $(s).classList.add("hidden");
  }));
  $("#gal-close").onclick = closeGallery;
  $("#gal-prev").onclick = () => { galState.idx--; renderGalleryModal(); };
  $("#gal-next").onclick = () => { galState.idx++; renderGalleryModal(); };
  $("#gallery-modal").onclick = ev => { if (ev.target.id === "gallery-modal") closeGallery(); };
  $("#btn-explore-add-custom").onclick = () => openCustomPlaceModal({ dayIdx: state.active });
  $("#rep-close").onclick = closeReplaceModal;
  $("#replace-modal").onclick = ev => { if (ev.target.id === "replace-modal") closeReplaceModal(); };
  $("#rep-search").addEventListener("input", renderReplaceList);
  $("#rep-mode-same").onclick = () => {
    repState.mode = "same";
    $("#rep-mode-same").classList.add("on"); $("#rep-mode-all").classList.remove("on");
    renderReplaceList();
  };
  $("#rep-mode-all").onclick = () => {
    repState.mode = "all";
    $("#rep-mode-all").classList.add("on"); $("#rep-mode-same").classList.remove("on");
    renderReplaceList();
  };
  $("#rep-random").onclick = () => {
    const cands = getReplaceCandidates().slice(0, 8);
    if (!cands.length) return toast("Không còn gợi ý khác chưa đi trong mục này");
    const chosen = cands[Math.floor(Math.random() * cands.length)].p;
    replaceStop(repState.dayIdx, repState.stopIdx, chosen.id);
  };
  $("#rep-create-new").onclick = () => {
    const curE = state.plan[repState.dayIdx]?.[repState.stopIdx];
    const curP = curE ? P[curE.id] : null;
    closeReplaceModal();
    openCustomPlaceModal({ dayIdx: repState.dayIdx, replaceIdx: repState.stopIdx, cat: curP?.cat, slot: curE ? effPhase(curE) : undefined });
  };
  $("#cp-close").onclick = closeCustomPlaceModal;
  $("#custom-place-modal").onclick = ev => { if (ev.target.id === "custom-place-modal") closeCustomPlaceModal(); };
  {
    let gsx = 0, gsy = 0;
    const stage = $(".gal-stage");
    stage?.addEventListener("touchstart", ev => { gsx = ev.touches[0].clientX; gsy = ev.touches[0].clientY; }, { passive: true });
    stage?.addEventListener("touchend", ev => {
      const dx = ev.changedTouches[0].clientX - gsx, dy = ev.changedTouches[0].clientY - gsy;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
        galState.idx += dx < 0 ? 1 : -1;
        renderGalleryModal();
      }
    }, { passive: true });
  }
  $$(".tab-body").forEach(tb => tb.addEventListener("scroll", updateTopFab, { passive: true }));
  $("#btn-top")?.addEventListener("click", () => $(".tab-body.active")?.scrollTo({ top: 0, behavior: "smooth" }));
  window.addEventListener("keydown", ev => {
    if (ev.key === "Escape") {
      if (!$("#replace-modal").classList.contains("hidden")) return closeReplaceModal();
      if (!$("#custom-place-modal").classList.contains("hidden")) return closeCustomPlaceModal();
      if (!$("#sheet").classList.contains("hidden")) return closeSheet();
    }
    if ($("#gallery-modal").classList.contains("hidden")) return;
    if (ev.key === "Escape") closeGallery();
    else if (ev.key === "ArrowLeft") { galState.idx--; renderGalleryModal(); }
    else if (ev.key === "ArrowRight") { galState.idx++; renderGalleryModal(); }
  });
  window.addEventListener("resize", () => map.invalidateSize());

  renderAll(true);
  loadWeather();

  window.DalatAuth.init({
    onSession: (sess, savedData) => {
      state = savedData && Array.isArray(savedData.plan) ? { ...defaultState(), ...savedData } : defaultState();
      syncCustomPlaces();
      normalizePlan();
      closeMapCard();
      renderLegend();
      renderExploreChips();
      renderAll(true);
      if (!state.welcomed) openWelcome();
      else {
        $("#welcome").classList.add("hidden");
        toast(`👋 Chào ${sess.displayName}, lịch trình của bạn đây`);
      }
    },
    getPlan: () => state,
    applyPlan: imported => {
      state = { ...defaultState(), ...imported, welcomed: true };
      syncCustomPlaces();
      normalizePlan();
      save();
      renderAll(true);
    },
    toast
  });
})();
