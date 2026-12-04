/* Đà Lạt Đi Đâu – lập lịch trình theo cung đường
 * Thuật toán:
 *  1) Gom các điểm tham quan ở xa trung tâm theo HƯỚNG (góc phương vị từ khách sạn), cắt ở các khoảng trống lớn nhất → mỗi ngày 1 hướng.
 *  2) Điểm gần trung tâm chia đều cho các ngày (ưu tiên ngày gần nhất).
 *  3) Mỗi ngày: săn mây đầu tiên → các điểm đi theo kiểu "láng giềng gần nhất" (đi xa → về gần).
 *  4) Quán ăn / cafe / chợ đêm được chèn vào vị trí ít phải đi vòng nhất mà vẫn đúng khung giờ (sáng, trưa, chiều, tối).
 *  5) Thiếu bữa nào thì tự gợi ý quán hot gần cung đường nhất.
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
  const ROUTE_PRESETS = [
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
      title: "🚣 Tuyến Nam (Tuyền Lâm – Prenn): SUP Suối Tía → 1/2 Circle → Datanla → Lululola",
      desc: "Sương sớm trên Hồ Tuyền Lâm, cafe bên bờ suối, trượt thác Datanla, chiều ngắm hoàng hôn acoustic.",
      ids: ["suoi-tia", "banh-mi-chao-icolor", "truc-lam", "half-circle", "datanla", "lululola", "lau-ga-tao-ngo", "cho-dem"]
    },
    {
      title: "📸 Tuyến Top Ghiền Đà Lạt (Đông Bắc – Ga Cổ): Thiên Phúc Đức → Vườn dâu → Hội quán Ghiền ĐL",
      desc: "Săn mây Thiên Phúc Đức, hái dâu Nhật tại vườn, chiều ghé Ga Đà Lạt – Still Cafe – Hội quán Ghiền Đà Lạt.",
      ids: ["thien-phuc-duc", "banh-uot-long-ga-long", "vuon-dau-biofresh", "ga-da-lat", "hoi-quan-ghien-da-lat", "still-cafe", "oc-nhoi-thit-33", "kem-bo-thanh-thao"]
    }
  ];
  const TREND_HIGHLIGHTS = [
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
    cats: ["may", "tuonghoa", "checkin", "cafe", "an", "nuong", "dem"], sunrise: true, autofill: true,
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

  // ───────── Timeline ─────────
  const WAIT_FROM = { breakfast: "06:30", lunch: "11:00", sunset: "16:00", dinner: "17:30", night: "19:00" };
  function timeline(entries, start = state.start) {
    const out = [];
    let cur = start, t;
    const first = entries[0] && P[entries[0].id];
    if (first && effSlot(first) === "sunrise") t = toMin("05:00") - travelMin(start, first);
    else t = toMin("07:00");
    const departAt = t;
    let totalKm = 0;
    entries.forEach((e, i) => {
      const p = P[e.id];
      const legKm = roadKm(cur, p), legMin = travelMin(cur, p);
      let arrive = t + legMin;
      const slot = effSlot(p);
      let earliest = openRange(p)[0];
      if (WAIT_FROM[slot]) earliest = Math.max(earliest, toMin(WAIT_FROM[slot]));
      if (slot === "sunrise" && i === 0) earliest = Math.max(earliest, toMin("05:00"));
      const wait = Math.max(0, earliest - arrive);
      const begin = arrive + wait;
      const warn = [];
      const [, close] = openRange(p);
      if (begin > close) warn.push("Có thể đã đóng cửa (" + p.open + ")");
      else if (begin + p.stay > close + 15) warn.push("Đóng cửa lúc " + fmt(close));
      if (slot === "sunrise" && begin > toMin("06:30")) warn.push("Tới muộn, mây có thể đã tan");
      if (slot === "lunch" && begin > toMin("14:00")) warn.push("Ăn trưa hơi muộn");
      out.push({ e, p, legKm, legMin, arrive, wait, begin, end: begin + p.stay, warn });
      totalKm += legKm;
      t = begin + p.stay; cur = p;
    });
    const backKm = entries.length ? roadKm(cur, start) : 0;
    const backMin = entries.length ? travelMin(cur, start) : 0;
    return { stops: out, departAt, backKm, backMin, endAt: t + backMin, totalKm: totalKm + backKm };
  }
  function routeKm(entries) { return timeline(entries).totalKm; }

  // ───────── Ordering one day ─────────
  function nnOrder(list, from) {
    const rest = [...list], out = [];
    let cur = from;
    while (rest.length) {
      let bi = 0, bd = Infinity;
      rest.forEach((e, i) => { const d = km(cur, P[e.id]); if (d < bd) { bd = d; bi = i; } });
      const e = rest.splice(bi, 1)[0]; out.push(e); cur = P[e.id];
    }
    return out;
  }
  function slotWindow(p) {
    const s = effSlot(p);
    if (p.cat === "cafe" && s === "any") return [toMin("07:30"), toMin("16:30")];
    const w = SLOTS[s] || SLOTS.any; return [toMin(w.from), toMin(w.to)];
  }
  function insertionCost(seq, e, i, baseKm) {
    const cand = seq.slice(0, i).concat([e], seq.slice(i));
    const tl = timeline(cand);
    const st = tl.stops[i];
    const [from, to] = slotWindow(P[e.id]);
    const late = Math.max(0, st.begin - to), early = Math.max(0, from - st.arrive);
    const lateAll = tl.stops.reduce((s, x) => s + (x.warn.length ? 30 : 0), 0);
    return (tl.totalKm - baseKm) * 3 + late * 0.9 + early * 0.25 + lateAll;
  }
  function bestInsert(seq, e) {
    const baseKm = routeKm(seq);
    const lockFirst = seq[0] && effSlot(P[seq[0].id]) === "sunrise" ? 1 : 0;
    let best = { cost: Infinity, i: seq.length };
    for (let i = lockFirst; i <= seq.length; i++) {
      const c = insertionCost(seq, e, i, baseKm);
      if (c < best.cost) best = { cost: c, i };
    }
    return best;
  }
  const EAT_ORDER = { breakfast: 0, any: 1, lunch: 2, afternoon: 3, morning: 1, sunset: 4, dinner: 5, night: 6 };
  function orderDay(entries) {
    const S = state.start;
    const sights = entries.filter(e => isSight(P[e.id]));
    const eats = entries.filter(e => isEat(P[e.id]));
    const sun = sights.filter(e => effSlot(P[e.id]) === "sunrise")
      .sort((a, b) => (P[b.id].pick ? 1 : 0) - (P[a.id].pick ? 1 : 0));
    const firstSun = sun[0];
    const others = sights.filter(e => e !== firstSun);
    let seq = firstSun ? [firstSun, ...nnOrder(others, P[firstSun.id])] : nnOrder(others, S);
    // nếu không săn mây: đảo chiều nếu đi điểm xa trước rồi về gần ngắn hơn
    if (!firstSun && seq.length > 2) {
      const rev = [...seq].reverse();
      if (routeKm(rev) < routeKm(seq) - 0.3) seq = rev;
    }
    eats.sort((a, b) => (EAT_ORDER[effSlot(P[a.id])] ?? 3) - (EAT_ORDER[effSlot(P[b.id])] ?? 3));
    for (const e of eats) { const b = bestInsert(seq, e); seq.splice(b.i, 0, e); }
    return seq;
  }

  // ───────── Auto plan ─────────
  const angDiff = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
  function defaultWish(n) {
    const cats = state.cats.length ? state.cats : Object.keys(CATEGORIES);
    const rank = p => (p.pick ? 2 : 0) + (p.hot ? 1 : 0);
    const sights = PLACES.filter(p => cats.includes(p.cat) && isSight(p) && (p.pick || p.hot))
      .sort((a, b) => rank(b) - rank(a));
    // Chọn các điểm săn mây rải đều các hướng khác nhau (cách nhau >= 45°) để mỗi ngày đi 1 hướng riêng
    const allSun = sights.filter(p => effSlot(p) === "sunrise");
    const sun = [];
    for (const p of allSun) {
      if (sun.length >= n) break;
      const b = bearing(state.start, p);
      if (sun.every(s => angDiff(b, bearing(state.start, s)) >= 45)) sun.push(p);
    }
    for (const p of allSun) { if (sun.length >= n) break; if (!sun.includes(p)) sun.push(p); }
    const rest = sights.filter(p => effSlot(p) !== "sunrise").slice(0, Math.max(2, n * 2 + 1));
    const eats = PLACES.filter(p => cats.includes(p.cat) && isEat(p) && p.pick).slice(0, n * 2);
    return [...sun, ...rest, ...eats].map(p => p.id);
  }

  function clusterByDirection(sightIds, n) {
    const S = state.start;
    const pts = sightIds.map(id => ({ id, d: km(S, P[id]), b: bearing(S, P[id]) }));
    const outer = pts.filter(x => x.d > 3.0).sort((a, b) => a.b - b.b);
    const inner = pts.filter(x => x.d <= 3.0);
    const days = Array.from({ length: n }, () => []);
    const k = Math.min(n, outer.length);
    if (k > 0) {
      const gaps = outer.map((x, i) => ({ i, g: ((outer[(i + 1) % outer.length].b - x.b) + 360) % 360 || (outer.length === 1 ? 360 : 0) }));
      const cuts = gaps.sort((a, b) => b.g - a.g).slice(0, k).map(g => g.i).sort((a, b) => a - b);
      for (let c = 0; c < k; c++) {
        const from = cuts[c] + 1, to = cuts[(c + 1) % k];
        let i = from % outer.length;
        while (true) { days[c].push(outer[i].id); if (i === to) break; i = (i + 1) % outer.length; }
      }
      // cân bằng: nhóm quá đông (> 4 điểm ngoại ô) chia sang ngày trống hoặc ngày kề góc
      for (let c = 0; c < n; c++) {
        const empty = days.findIndex(d => d.length === 0);
        if (empty < 0) break;
        const big = days.reduce((bi, d, i) => d.length > days[bi].length ? i : bi, 0);
        if (days[big].length < 4) break;
        const sorted = days[big].sort((a, b) => bearing(S, P[a]) - bearing(S, P[b]));
        days[empty] = sorted.splice(Math.ceil(sorted.length / 2));
      }
    }
    // chỉ dời điểm săn mây thừa nếu ngày nhận nằm gần cùng hướng (< 60°), tránh ghép 2 hướng ngược nhau
    const isSun = id => effSlot(P[id]) === "sunrise";
    days.forEach((d, i) => {
      const suns = d.filter(isSun);
      suns.slice(1).forEach(id => {
        const bId = bearing(S, P[id]);
        const target = days.map((dd, j) => ({ j, has: dd.some(isSun), ang: dd.length ? angDiff(bId, bearing(S, centroid(dd))) : 0 }))
          .filter(x => !x.has && x.j !== i && x.ang < 60).sort((a, b) => a.ang - b.ang)[0];
        if (target) { d.splice(d.indexOf(id), 1); days[target.j].push(id); }
      });
    });
    // điểm trung tâm: chia đều cho ngày gần + ít điểm nhất
    inner.sort((a, b) => b.d - a.d).forEach(x => {
      let best = 0, bs = Infinity;
      days.forEach((d, i) => { const s = centroidDist(d, P[x.id]) + d.length * 2.2; if (s < bs) { bs = s; best = i; } });
      days[best].push(x.id);
    });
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

  function autoPlan() {
    const n = state.days;
    if (!state.wish.length) state.wish = defaultWish(n);
    const wish = state.wish.filter(id => P[id]);
    const sightIds = wish.filter(id => isSight(P[id]));
    const eatIds = wish.filter(id => isEat(P[id]));
    const groups = clusterByDirection(sightIds, n);
    const used = new Set(wish);
    // bổ sung điểm tham quan cho ngày quá trống
    if (state.autofill) {
      groups.forEach(g => {
        const cats = state.cats.filter(c => SIGHT_CATS.includes(c));
        const pool = PLACES.filter(p => isSight(p) && !used.has(p.id) && p.hot && effSlot(p) !== "sunrise" && (cats.length ? cats.includes(p.cat) : true));
        while (g.length < 2 && pool.length) {
          const c = centroid(g);
          pool.sort((a, b) => km(c, a) - km(c, b));
          const p = pool.shift(); g.push(p.id); used.add(p.id);
        }
      });
    }
    let plan = groups.map(g => g.map(id => ({ id, auto: !wish.includes(id) })));
    // gán quán ăn bạn chọn vào ngày đi ngang gần nhất
    const slotCount = (day, slot) => day.filter(e => isEat(P[e.id]) && effSlot(P[e.id]) === slot).length;
    eatIds.forEach(id => {
      const p = P[id], slot = effSlot(p);
      let best = 0, bs = Infinity;
      plan.forEach((day, i) => {
        const s = centroidDist(day.map(e => e.id), p) + slotCount(day, slot) * 6 + day.length * 0.3;
        if (s < bs) { bs = s; best = i; }
      });
      plan[best].push({ id, auto: false });
    });
    plan = plan.map(day => orderDay(day));
    if (state.autofill) plan = plan.map(day => autofillDay(day, used));
    // ngày có săn mây xa lên trước
    state.plan = plan;
    state.active = 0;
    save();
    renderAll(true);
    toast("✨ Đã xếp " + n + " ngày theo từng hướng đi");
  }

  function hasMeal(day, kind) {
    return day.some(e => {
      const p = P[e.id], s = effSlot(p);
      if (kind === "cafe") return p.cat === "cafe";
      if (kind === "night") return p.cat === "dem" && s === "night";
      if (kind === "dinner") return (p.cat === "an" || p.cat === "nuong") && s === "dinner";
      return p.cat === "an" && s === kind;
    });
  }
  function candidatesFor(kind) {
    return PLACES.filter(p => {
      const s = effSlot(p);
      if (kind === "breakfast") return p.cat === "an" && s === "breakfast";
      if (kind === "lunch") return p.cat === "an" && (s === "lunch" || isOpenAt(p, toMin("12:00")) && s !== "dinner");
      if (kind === "cafe") return p.cat === "cafe" && s !== "sunrise";
      if (kind === "dinner") return (p.cat === "nuong" || p.cat === "an") && s === "dinner";
      if (kind === "night") return p.cat === "dem" && s === "night";
      return false;
    });
  }
  function autofillDay(day, used) {
    let seq = [...day];
    for (const kind of ["breakfast", "lunch", "cafe", "dinner", "night"]) {
      if (hasMeal(seq, kind)) continue;
      const cands = candidatesFor(kind).filter(p => !used.has(p.id));
      if (!cands.length) continue;
      const near = cands.map(p => ({ p, d: centroidDist(seq.map(e => e.id), p) })).sort((a, b) => a.d - b.d).slice(0, 6);
      let best = null;
      near.forEach(({ p }) => {
        const e = { id: p.id, auto: true, as: kind };
        const b = bestInsert(seq, e);
        const bonus = (p.hot ? -1.5 : 0) + (p.id === "cho-dem" ? -6 : 0) + (p.pick ? -1 : 0);
        if (!best || b.cost + bonus < best.cost) best = { e, cost: b.cost + bonus, i: b.i };
      });
      if (best) { seq.splice(best.i, 0, best.e); used.add(best.e.id); }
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


  // ───────── Theme colours (pastel tươi cho giới trẻ) ─────────
  const CAT_COLORS = { may: "#5b9dff", tuonghoa: "#ff5d93", checkin: "#a77bff", cafe: "#c4865a", an: "#ff8752", nuong: "#ef5a5a", thiennhien: "#2fb98f", dem: "#8a72f0", dacsan: "#e64980", bar: "#9333ea" };
  Object.entries(CAT_COLORS).forEach(([k, v]) => { if (CATEGORIES[k]) CATEGORIES[k].color = v; });
  const DAY_GRADS = [["#ff5d8f", "#ff9e7a"], ["#9a7bff", "#ff88c6"], ["#ff8a3d", "#ffc65c"], ["#1fb59c", "#76dfb6"], ["#4b97ff", "#97cdff"], ["#df5cc4", "#ffa3d8"], ["#ee9f2e", "#ffd47e"]];
  const DAY_COLORS = DAY_GRADS.map(g => g[0]);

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
      <button type="button" class="mc-close" aria-label="Đóng">✕</button>
      <div class="mc-row">
        <div class="mc-img" data-gal="${p.id}" style="${imgStyle(p)}">${imgOf(p) ? "" : c.emoji}${imgs.length > 1 ? `<span>📷 ${imgs.length}</span>` : ""}</div>
        <div class="mc-info">
          <div class="mc-tags"><span class="tag" style="--c:${c.color}">${c.emoji} ${esc(c.label.split(" & ")[0].split(",")[0])}</span>${p.hot ? '<span class="tag hot">🔥 Hot</span>' : ""}</div>
          <h4>${esc(p.name)}</h4>
          <div class="mc-meta">🕒 ${p.open} · ${esc(p.price)}</div>
        </div>
      </div>
      <p class="mc-desc">${esc(p.desc)}</p>
      <div class="mc-actions">
        ${d >= 0
          ? `<span class="in-plan-pill grow">✓ Đã có trong Ngày ${d + 1}</span><button class="btn ghost" data-act="remove" data-id="${p.id}">Bỏ</button>`
          : `<button class="btn primary grow" data-act="add" data-id="${p.id}">＋ Thêm vào lịch</button>`}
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
    startMarker = L.marker([S.lat, S.lng], { icon: L.divIcon({ className: "", iconSize: [36, 36], iconAnchor: [18, 18], html: '<div class="marker-start">🏨</div>' }), zIndexOffset: 1000 });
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
  function addToDay(id, d = state.active) {
    const cur = dayOf(id);
    if (cur >= 0) { toast(`Đã có trong Ngày ${cur + 1} rồi nha`); return; }
    const e = { id, auto: false };
    const b = bestInsert(state.plan[d], e);
    state.plan[d].splice(b.i, 0, e);
    if (!state.wish.includes(id)) state.wish.push(id);
    save(); renderAll(false);
    toast(`💗 Đã thêm “${shortName(P[id])}” vào Ngày ${d + 1}`);
  }
  // Chọn ngày để thêm: gợi ý ngày tiện đường nhất
  function pickDay(id) {
    const cur = dayOf(id);
    if (cur >= 0) { toast(`Đã có trong Ngày ${cur + 1} rồi nha`); return; }
    if (state.days === 1) return addToDay(id, 0);
    const p = P[id];
    let best = -1, bd = Infinity;
    state.plan.forEach((d, i) => {
      if (!d.length) return;
      const v = centroidDist(d.map(e => e.id), p);
      if (v < bd) { bd = v; best = i; }
    });
    openSheet("Thêm vào ngày nào?", state.plan.map((d, i) => {
      const t = dayTitle(d), dl = dateLabel(dayDate(i));
      const tags = [t.dir, d.length + " điểm"];
      if (i === best) tags.push("📍 tiện đường nhất");
      return { icon: i === best ? "⭐" : "📅", label: `Ngày ${i + 1}${dl ? " · " + dl : ""}`, sub: tags.join(" · "), active: i === state.active, onClick: () => addToDay(id, i) };
    }), shortName(p) + " sẽ tự chèn vào chỗ tiện đường nhất trong ngày");
  }
  function removeFromPlan(id) {
    const d = dayOf(id);
    state.plan = state.plan.map(day => day.filter(e => e.id !== id));
    save(); renderAll(false);
    if (d >= 0) toast(`Đã bỏ “${shortName(P[id])}” khỏi Ngày ${d + 1}`);
  }
  function moveEntry(fromDay, fromIdx, toDay, toIdx) {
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
      confirmSheet("Đã đổi chỗ ở 🏨", s.name + " – xếp lại lịch cho hợp hướng đi mới nhé?", "✨ Xếp lại lịch theo chỗ ở mới", () => runAutoPlan(), false);
    } else toast("🏨 Đã đặt chỗ ở: " + s.name);
  }
  function chooseStart() {
    openSheet("Chỗ ở / điểm xuất phát", [
      { icon: "🗺️", label: "Chạm chọn trên bản đồ", sub: "Đánh dấu khách sạn / homestay của bạn", onClick: startPicking },
      { icon: "📍", label: "Dùng vị trí hiện tại", sub: "Cần cho phép định vị", onClick: () => locate(m => setStart({ lat: m.lat, lng: m.lng, name: "Vị trí hiện tại của tôi" })) },
      { icon: "⛲", label: "Trung tâm – Hồ Xuân Hương", onClick: () => setStart({ ...DALAT_CENTER }) }
    ], "Hiện tại: " + state.start.name);
  }
  function startPicking() {
    closeMapCard();
    picking = true; $("#map-hint").classList.remove("hidden");
    if (innerWidth <= 900) setMobileMap(true);
  }
  function stopPicking() { picking = false; $("#map-hint").classList.add("hidden"); }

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
    let html = `<div class="day-head" style="--g1:${g1};--g2:${g2}">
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
        <a class="tool" target="_blank" rel="noopener" href="${gDay(day)}"><span>🗺️</span>Dẫn cả ngày</a>
        <button class="tool" id="btn-reorder"><span>🔀</span>Tối ưu</button>
        <button class="tool" id="btn-copy"><span>📋</span>Gửi bạn bè</button>
        <button class="tool" id="btn-clear"><span>🗑️</span>Xoá ngày</button>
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
          <a class="btn small primary" target="_blank" rel="noopener" href="${gDir(nextStop.p, prevOfNext)}">🛵 Đi ngay</a>
          <button class="btn small" data-done="${nextIdx}">✓ Đã đến</button>
        </div>
      </div>`;
    }
    if (!day.length) {
      html += `<div class="empty">
        <div class="empty-ic">🌷</div>
        <b>Ngày ${i + 1} còn trống nè</b>
        <p>Chọn vài chỗ bạn thích, app sẽ tự xếp theo cung đường cho đỡ chạy vòng.</p>
        <div class="row-2">
          <button class="btn primary" id="btn-goexplore">✨ Chọn địa điểm</button>
          <button class="btn" id="btn-auto2">🪄 Tự xếp lịch</button>
        </div>
      </div>`;
    } else {
      html += `<ol class="timeline">
        <li class="stop start-stop"><div class="stop-main"><div class="num home">🏨</div><div class="body">
          <div class="time">${fmt(tl.departAt)} · Xuất phát</div><div class="title">${esc(state.start.name)}</div>
          ${hasSun ? '<div class="meta">⏰ Báo thức sớm, áo ấm, đổ đầy xăng nha!</div>' : ""}</div></div></li>`;
      tl.stops.forEach((s, k) => {
        const p = s.p, c = CATEGORIES[p.cat], imgs = imgsOf(p);
        const prev = k === 0 ? state.start : tl.stops[k - 1].p;
        html += `<li class="leg"><span>🛵 ${s.legKm.toFixed(1)} km · ~${s.legMin} phút</span>${s.wait > 40 ? `<span class="free">☕ rảnh ~${Math.round(s.wait / 60 * 10) / 10}h</span>` : ""}</li>`;
        html += `<li class="stop ${s.e.done ? "visited" : ""}" style="--i:${Math.min(k, 8)};--c:${color}" draggable="true" data-idx="${k}">
          <div class="stop-main">
            <div class="num">${s.e.done ? "✓" : k + 1}</div>
            <div class="thumb" data-gal="${p.id}" style="${imgStyle(p)}">${imgs.length > 1 ? `<span class="thumb-cnt">${imgs.length}</span>` : ""}</div>
            <div class="body">
              <div class="time">${fmt(s.begin)} – ${fmt(s.end)} · ${SLOTS[effSlot(p)].label}</div>
              <div class="title" data-focus="${p.id}">${c.emoji} ${esc(p.name)}</div>
              <div class="meta">${esc(p.price)}</div>
              ${p.hot || s.e.auto || s.warn.length ? `<div class="badges">${p.hot ? '<span class="badge">🔥 Hot</span>' : ""}${s.e.auto ? '<span class="badge suggest">✨ Gợi ý tiện đường</span>' : ""}${s.warn.map(w => `<span class="badge warn">⚠️ ${esc(w)}</span>`).join("")}</div>` : ""}
            </div>
            <span class="handle" title="Kéo để đổi thứ tự">⠿</span>
          </div>
          <div class="ctrls">
            <button class="ctl ${s.e.done ? "on" : ""}" data-done="${k}">${s.e.done ? "↩ Chưa đến" : "✓ Đã đến"}</button>
            <a class="ctl" target="_blank" rel="noopener" href="${gDir(p, prev)}">🧭 Chỉ đường</a>
            <button class="ctl more" data-more="${k}" aria-label="Tuỳ chọn khác">•••</button>
          </div>
        </li>`;
      });
      html += `<li class="leg"><span>🛵 ${tl.backKm.toFixed(1)} km · ~${tl.backMin} phút</span></li>
        <li class="stop start-stop"><div class="stop-main"><div class="num home">🏁</div><div class="body">
          <div class="time">~${fmt(tl.endAt)} · Về nghỉ</div><div class="title">${esc(state.start.name)}</div></div></div></li></ol>
        <button class="btn add-more block" id="btn-goexplore">＋ Thêm địa điểm cho Ngày ${i + 1}</button>`;
    }
    $("#day-view").innerHTML = html;
    bindDay();
  }
  function stopMenu(k) {
    const i = state.active, day = state.plan[i], e = day[k];
    if (!e) return;
    const p = P[e.id];
    const items = [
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
    $("#btn-reorder") && ($("#btn-reorder").onclick = () => { state.plan[i] = orderDay(state.plan[i]); save(); renderAll(true); toast("🔀 Đã sắp lại thứ tự ít đi vòng nhất"); });
    $("#btn-clear") && ($("#btn-clear").onclick = () => confirmSheet(`Xoá toàn bộ Ngày ${i + 1}?`, `${state.plan[i].length} điểm trong ngày này sẽ bị xoá.`, "Xoá cả ngày", () => { state.plan[i] = []; save(); renderAll(true); toast("Đã xoá ngày " + (i + 1)); }));
    $("#btn-copy") && ($("#btn-copy").onclick = copyPlan);
    $$("#btn-goexplore").forEach(b => b.onclick = () => switchTab("explore"));
    $("#btn-auto2") && ($("#btn-auto2").onclick = runAutoPlan);
    $$("#day-view [data-focus]").forEach(el => el.onclick = () => focusPlace(el.dataset.focus));
    $$("#day-view [data-gal]").forEach(el => el.onclick = () => openGallery(el.dataset.gal, 0));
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
          <div class="tags"><span class="tag" style="--c:${c.color}">${c.emoji} ${esc(c.label)}</span>${p.hot ? '<span class="tag hot">🔥 Hot</span>' : ""}</div>
          <button type="button" class="heart ${wished ? "on" : ""}" data-act="wish" data-id="${p.id}" aria-label="Thích">${wished ? "♥" : "♡"}</button>
          ${imgs.length > 1 ? `<button type="button" class="gal-nav prev" data-slide="${p.id}:-1" aria-label="Ảnh trước">‹</button><button type="button" class="gal-nav next" data-slide="${p.id}:1" aria-label="Ảnh sau">›</button>
          <div class="dots" id="dots-${p.id}">${imgs.slice(0, 8).map((_, k) => `<i class="${k === 0 ? "on" : ""}"></i>`).join("")}</div>` : ""}
          ${credit ? `<div class="credit" title="${esc(credit)}">📷 ${esc(credit)}</div>` : ""}
        </div>
        <div class="content">
          <h3>${esc(p.name)}</h3>
          <div class="meta-line"><span>🛵 ${dist.toFixed(1)} km</span><span>🕒 ${p.open}</span><span>💸 ${esc(p.price)}</span></div>
          ${p.season ? `<div class="season">🌸 ${esc(p.season)}</div>` : ""}
          <p class="desc">${esc(p.desc)}</p>
          <div class="more hidden">
            <div>📍 ${esc(p.addr)}</div>
            <div>⏱️ Nên dành ~${p.stay} phút</div>
            ${p.tip ? `<div>📝 ${esc(p.tip)}</div>` : ""}
          </div>
          <button type="button" class="link more-btn" data-expand>Xem thêm ▾</button>
          <div class="actions">
            ${d >= 0 ? `<span class="in-plan-pill grow">✓ Đã có trong Ngày ${d + 1}</span><button class="btn small ghost" data-act="remove" data-id="${p.id}">Bỏ</button>` :
              `<button class="btn primary grow" data-act="add" data-id="${p.id}">＋ Thêm vào lịch</button>`}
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
    $("#w-cats").innerHTML = Object.entries(CATEGORIES).map(([k, c]) => `<button type="button" class="chip ${sel.has(k) ? "on" : ""}" data-cat="${k}">${c.emoji} ${esc(c.label)}</button>`).join("");
    $$("#w-cats .chip").forEach(b => b.onclick = () => b.classList.toggle("on"));
  }
  function readWelcome() {
    state.days = Math.max(1, Math.min(7, +$("#w-days").value || 3));
    state.startDate = $("#w-date").value;
    state.sunrise = $("#w-sunrise").checked;
    state.autofill = $("#w-autofill").checked;
    state.cats = $$("#w-cats .chip.on").map(b => b.dataset.cat);
    state.welcomed = true;
    normalizePlan();
    $("#welcome").classList.add("hidden");
  }
  $$(".stepper button").forEach(b => b.onclick = () => { const i = $("#w-days"); i.value = Math.max(1, Math.min(7, (+i.value || 3) + +b.dataset.step)); });
  $("#w-go").onclick = () => {
    readWelcome();
    // giữ lại các điểm bạn tự thêm, bổ sung điểm hot theo sở thích mới
    const keep = state.plan.flat().filter(e => !e.auto).map(e => e.id);
    state.wish = [...new Set([...keep, ...defaultWish(state.days)])];
    autoPlan(); switchTab("plan");
  };
  $("#w-skip").onclick = () => { const first = !state.welcomed; readWelcome(); save(); renderAll(true); if (first) switchTab("explore"); else toast("✓ Đã lưu thiết lập chuyến đi"); };
  $("#w-close").onclick = () => $("#welcome").classList.add("hidden");

  // ───────── Tabs / misc ─────────
  function runAutoPlan() {
    state.wish = [...new Set([...state.wish, ...state.plan.flat().filter(e => !e.auto).map(e => e.id)])];
    autoPlan();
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
        const usedOther = new Set(state.plan.flatMap((d, idx) => idx === state.active ? [] : d.map(e => e.id)));
        state.plan[state.active] = r.ids.filter(id => P[id] && !usedOther.has(id)).map(id => ({ id, auto: false }));
        save(); renderAll(true);
        $(".presets-box").open = false;
        toast(`🧭 Đã nạp cung đường vào Ngày ${state.active + 1}`);
      };
      if (state.plan[state.active].length) confirmSheet(`Thay Ngày ${state.active + 1} bằng cung đường này?`, `${state.plan[state.active].length} điểm hiện có của Ngày ${state.active + 1} sẽ được thay thế.`, "🧭 Thay bằng cung đường mẫu", apply, false);
      else apply();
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
    renderPresets(); renderDayTabs(); renderDay(); renderMap(fit); renderTrends();
    if ($("#tab-explore").classList.contains("active")) renderExplore();
    if (cardPid) openMapCard(cardPid);
  }

  // ───────── Custom Places (thêm toạ độ mới từ MXH lưu riêng theo user) ─────────
  function initCustomPlaceForm() {
    $("#cp-cat").innerHTML = Object.entries(CATEGORIES).map(([k, c]) => `<option value="${k}">${c.emoji} ${c.label}</option>`).join("");
    $("#cp-slot").innerHTML = Object.entries(SLOTS).map(([k, s]) => `<option value="${k}" ${k === "morning" ? "selected" : ""}>${s.label} (${s.from}–${s.to})</option>`).join("");
    $("#cp-geocode").onclick = async () => {
      const addr = $("#cp-addr").value.trim();
      if (!addr) return toast("Nhập địa chỉ trước rồi bấm lấy toạ độ nha!");
      toast("📍 Đang tìm toạ độ tại Đà Lạt…");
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
          toast("✓ Đã tìm thấy toạ độ!");
        } else toast("Chưa tìm ra số nhà chính xác – vẫn lưu được, nút Google Maps sẽ tìm theo tên + địa chỉ.");
      } catch (e) { toast("Không kết nối được dịch vụ tìm toạ độ."); }
    };
    $("#custom-place-form").onsubmit = ev => {
      ev.preventDefault();
      const name = $("#cp-name").value.trim();
      const addr = $("#cp-addr").value.trim();
      if (!name || !addr) return;
      const p = {
        id: "user-" + Date.now().toString(36),
        name,
        cat: $("#cp-cat").value,
        slot: $("#cp-slot").value,
        lat: parseFloat($("#cp-lat").value) || DALAT_CENTER.lat,
        lng: parseFloat($("#cp-lng").value) || DALAT_CENTER.lng,
        addr,
        open: "07:00-22:00",
        stay: 50,
        price: "Tự túc",
        hot: true,
        season: "Toạ độ của tôi",
        link: $("#cp-link").value.trim() || "",
        desc: $("#cp-desc").value.trim() || "Địa điểm mới lưu từ mạng xã hội.",
        tip: "Bấm Google Maps để dẫn đường chính xác tới " + addr + "."
      };
      state.customPlaces = [...(state.customPlaces || []), p];
      syncCustomPlaces();
      save();
      $("#custom-place-form").reset();
      $("#cp-lat").value = "11.9425";
      $("#cp-lng").value = "108.4400";
      $("#custom-place-box").open = false;
      renderExplore();
      pickDay(p.id);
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
  normalizePlan();
  initMap();
  initCustomPlaceForm();
  renderExploreChips();
  $$(".tab").forEach(t => t.onclick = () => switchTab(t.dataset.tab));
  $("#days-minus").onclick = () => changeDays(-1);
  $("#days-plus").onclick = () => changeDays(1);
  $("#btn-autoplan").onclick = () => {
    if (state.plan.flat().length) confirmSheet("Xếp lại toàn bộ lịch trình?", "Các điểm bạn tự thêm vẫn được giữ, app chỉ chia lại theo từng hướng đi cho đỡ vòng vèo.", "✨ Xếp lại ngay", runAutoPlan, false);
    else runAutoPlan();
  };
  $("#btn-setup").onclick = openWelcome;
  $("#btn-start-change").onclick = chooseStart;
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
    if (ev.key === "Escape" && !$("#sheet").classList.contains("hidden")) return closeSheet();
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
