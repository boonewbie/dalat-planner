const { useState, useEffect, useMemo, useRef, useCallback } = React;

// ───────── Lucide Icon Wrapper (renders window.lucide ["svg", attrs, children] nodes cleanly in React) ─────────
function renderIconNode(node, key) {
  if (!Array.isArray(node)) return null;
  const [tag, attrs, sub] = node;
  return React.createElement(
    tag,
    { ...(attrs || {}), key },
    Array.isArray(sub) ? sub.map((c, i) => renderIconNode(c, i)) : undefined
  );
}

function Icon({ name, size = 16, strokeWidth = 2, className = "" }) {
  const iconData = (window.lucide && (window.lucide[name] || (window.lucide.icons && window.lucide.icons[name]))) || null;
  if (!iconData || !Array.isArray(iconData)) return null;
  const nodes = iconData[0] === "svg" && Array.isArray(iconData[2]) ? iconData[2] : (Array.isArray(iconData[0]) ? iconData : []);
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {nodes.map((node, idx) => renderIconNode(node, idx))}
    </svg>
  );
}

// ───────── Domain Helpers & Vietnamese Formatters ─────────
const RAW_PLACES = Array.isArray(window.PLACES) ? window.PLACES : [];
const PLACE_IMAGES = window.PLACE_IMAGES || {};
const DEFAULT_START = {
  lat: 11.9425,
  lng: 108.4400,
  name: "Trung tâm Đà Lạt (Khu Hòa Bình – Hồ Xuân Hương)",
};

const START_PRESETS = [
  { lat: 11.9425, lng: 108.4400, name: "Trung tâm Đà Lạt (Hồ Xuân Hương – Chợ Đêm)" },
  { lat: 11.9380, lng: 108.4470, name: "Khu Quảng trường Lâm Viên / Yersin" },
  { lat: 11.9310, lng: 108.4410, name: "Khu đầu đèo Prenn / Đống Đa" },
  { lat: 11.9490, lng: 108.4580, name: "Khu Ga Đà Lạt / Nguyễn Trãi" },
  { lat: 11.9465, lng: 108.4265, name: "Khu Nhà thờ Domaine / Hoàng Diệu" },
];

const CATEGORY_META = {
  an: { label: "Ăn uống", pill: "bg-amber-50 text-amber-700 border-amber-200" },
  nuong: { label: "Ăn uống", pill: "bg-orange-50 text-orange-700 border-orange-200" },
  dem: { label: "Ăn uống", pill: "bg-purple-50 text-purple-700 border-purple-200" },
  cafe: { label: "Cà phê", pill: "bg-stone-100 text-stone-700 border-stone-200" },
  checkin: { label: "Tham quan", pill: "bg-teal-50 text-[#0D9488] border-teal-200" },
  thiennhien: { label: "Tham quan", pill: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  may: { label: "Săn mây", pill: "bg-sky-50 text-[#0284C7] border-sky-200" },
  tuonghoa: { label: "Tường hoa", pill: "bg-rose-50 text-[#FF5A5F] border-rose-200" },
  dacsan: { label: "Đặc sản", pill: "bg-pink-50 text-pink-700 border-pink-200" },
  bar: { label: "Bar & Chill", pill: "bg-indigo-50 text-indigo-700 border-indigo-200" },
};

const FILTER_GROUPS = [
  { id: "all", label: "Tất cả" },
  { id: "eat", label: "Ăn uống", cats: ["an", "nuong", "dem"] },
  { id: "sight", label: "Tham quan", cats: ["checkin", "thiennhien", "may", "dacsan"] },
  { id: "cafe", label: "Cà phê", cats: ["cafe"] },
  { id: "flower", label: "Tường hoa & Góc phố", cats: ["tuonghoa"] },
  { id: "bar", label: "Bar & Chill", cats: ["bar"] },
];

const isFlowerWall = (p) => !!p && (p.id.startsWith("tuong-hoa-") || /tường hoa/i.test(p.name));

function formatVND(num) {
  const n = Math.max(0, Math.round(Number(num) || 0));
  return n.toLocaleString("vi-VN") + " ₫";
}

function formatKmVi(val) {
  return (Math.round(val * 10) / 10).toFixed(1).replace(".", ",");
}

function toMin(hhmm) {
  const [h, m] = String(hhmm || "08:00").split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

function toHHMM(min) {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return `${String(h).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

function haversineKm(a, b) {
  if (!a || !b) return 0;
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

function roadKm(a, b) {
  const straight = haversineKm(a, b);
  return Math.max(0.2, straight * 1.32);
}

function driveMinutes(kmVal) {
  return Math.max(3, Math.round((kmVal / 24) * 60 + 2));
}

function parseDefaultCost(p) {
  if (!p) return 100000;
  if (/Miễn phí/i.test(p.price || "")) return 0;
  const nums = (p.price || "").match(/\d+/g);
  if (!nums || !nums.length) return 100000;
  const val = Number(nums[0]) * 1000;
  return p.cat === "an" || p.cat === "nuong" ? val * 2 : val * 2;
}

function getPlacePhotos(p) {
  if (!p) return [];
  const rec = PLACE_IMAGES[p.id];
  if (rec && Array.isArray(rec.images) && rec.images.length) return rec.images;
  if (rec && rec.src) return [rec.src];
  return ["images/hero.jpg"];
}

function getGoogleMapsUrl(p) {
  if (!p) return "https://maps.google.com";
  const q = p.gmap || `${p.name}, ${p.addr}, Đà Lạt`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

// ───────── Shortest-Route Optimizer (preserves meal phases: Sunrise → Morning → Lunch → Afternoon → Dinner/Night) ─────────
function stopPhaseRank(place) {
  if (!place) return 1;
  if (place.slot === "sunrise") return 0;
  if (place.slot === "breakfast") return 1;
  if (place.slot === "lunch") return 3;
  if (place.slot === "dinner" || place.cat === "nuong") return 5;
  if (place.slot === "night" || place.cat === "bar" || place.cat === "dem") return 6;
  if (place.slot === "afternoon" || place.slot === "sunset" || place.cat === "cafe") return 4;
  return 2; // morning / checkin / tuonghoa
}

function tspOrderSegment(list, fromPt, toPt, placeMap) {
  if (list.length <= 1) return [...list];
  if (list.length <= 6) {
    let best = [...list];
    let bestLen = Infinity;
    const perm = (arr, k) => {
      if (k === arr.length) {
        let d = roadKm(fromPt, placeMap[arr[0].placeId]);
        for (let i = 0; i < arr.length - 1; i++) d += roadKm(placeMap[arr[i].placeId], placeMap[arr[i + 1].placeId]);
        if (toPt) d += roadKm(placeMap[arr[arr.length - 1].placeId], toPt);
        if (d < bestLen) { bestLen = d; best = [...arr]; }
        return;
      }
      for (let i = k; i < arr.length; i++) {
        [arr[k], arr[i]] = [arr[i], arr[k]];
        perm(arr, k + 1);
        [arr[k], arr[i]] = [arr[i], arr[k]];
      }
    };
    perm([...list], 0);
    return best;
  }
  const rest = [...list], out = [];
  let cur = fromPt;
  while (rest.length) {
    let bi = 0, bd = Infinity;
    rest.forEach((s, idx) => {
      const d = roadKm(cur, placeMap[s.placeId]);
      if (d < bd) { bd = d; bi = idx; }
    });
    const picked = rest.splice(bi, 1)[0];
    out.push(picked);
    cur = placeMap[picked.placeId];
  }
  return out;
}

function optimizeStopsByDistance(stops, placeMap, startPt) {
  if (stops.length <= 1) return stops;
  const sun = [], bf = [], morn = [], lunch = [], aft = [], dinner = [], night = [];
  stops.forEach((s) => {
    const r = stopPhaseRank(placeMap[s.placeId]);
    if (r === 0) sun.push(s);
    else if (r === 1) bf.push(s);
    else if (r === 2) morn.push(s);
    else if (r === 3) lunch.push(s);
    else if (r === 4) aft.push(s);
    else if (r === 5) dinner.push(s);
    else night.push(s);
  });
  const lunchAnchor = lunch.length ? placeMap[lunch[0].placeId] : startPt;
  const sunOrd = tspOrderSegment(sun, startPt, startPt, placeMap);
  const pAfterSun = sunOrd.length ? placeMap[sunOrd[sunOrd.length - 1].placeId] : startPt;
  const bfOrd = tspOrderSegment(bf, pAfterSun, morn.length ? placeMap[morn[0].placeId] : lunchAnchor, placeMap);
  const pAfterBf = bfOrd.length ? placeMap[bfOrd[bfOrd.length - 1].placeId] : pAfterSun;
  const mornOrd = tspOrderSegment(morn, pAfterBf, lunchAnchor, placeMap);
  const pAfterMorn = mornOrd.length ? placeMap[mornOrd[mornOrd.length - 1].placeId] : pAfterBf;
  const lunchOrd = tspOrderSegment(lunch, pAfterMorn, aft.length ? placeMap[aft[0].placeId] : startPt, placeMap);
  const pAfterLunch = lunchOrd.length ? placeMap[lunchOrd[lunchOrd.length - 1].placeId] : pAfterMorn;
  const dinnerAnchor = dinner.length ? placeMap[dinner[0].placeId] : startPt;
  const aftOrd = tspOrderSegment(aft, pAfterLunch, dinnerAnchor, placeMap);
  const pAfterAft = aftOrd.length ? placeMap[aftOrd[aftOrd.length - 1].placeId] : pAfterLunch;
  const dinnerOrd = tspOrderSegment(dinner, pAfterAft, night.length ? placeMap[night[0].placeId] : startPt, placeMap);
  const pAfterDinner = dinnerOrd.length ? placeMap[dinnerOrd[dinnerOrd.length - 1].placeId] : pAfterAft;
  const nightOrd = tspOrderSegment(night, pAfterDinner, startPt, placeMap);
  return [...sunOrd, ...bfOrd, ...mornOrd, ...lunchOrd, ...aftOrd, ...dinnerOrd, ...nightOrd];
}

// Recompute realistic sequential times anchoring Lunch (>= 11:00), Afternoon (>= 13:30), Dinner (>= 17:30)
function computeDaySchedule(stops, placeMap, startPt) {
  let cursorMin = toMin("07:30");
  if (stops[0] && placeMap[stops[0].placeId]?.slot === "sunrise") {
    cursorMin = toMin("05:00");
  }
  let prevPt = startPt;
  let totalKm = 0;

  const items = stops.map((stop, idx) => {
    const place = placeMap[stop.placeId];
    if (!place) return null;
    const legKm = roadKm(prevPt, place);
    const legMin = driveMinutes(legKm);
    totalKm += legKm;

    let startMin = idx === 0 ? cursorMin : cursorMin + legMin;
    if (place.slot === "lunch") startMin = Math.max(startMin, toMin("11:15"));
    else if (place.slot === "afternoon" || (place.cat === "cafe" && idx >= 3)) startMin = Math.max(startMin, toMin("13:30"));
    else if (place.slot === "sunset") startMin = Math.max(startMin, toMin("16:15"));
    else if (place.slot === "dinner" || place.cat === "nuong") startMin = Math.max(startMin, toMin("17:30"));
    else if (place.slot === "night") startMin = Math.max(startMin, toMin("19:30"));

    const stay = stop.stay || place.stay || 55;
    const endMin = startMin + stay;
    cursorMin = endMin;
    prevPt = place;

    return {
      ...stop,
      place,
      legKm,
      legMin,
      startStr: toHHMM(startMin),
      endStr: toHHMM(endMin),
    };
  }).filter(Boolean);

  if (items.length) {
    totalKm += roadKm(items[items.length - 1].place, startPt);
  }
  return { items, totalKm };
}

// ───────── Initial 3N2Đ Showcase Data (totals 3.250.000 ₫ / 5.000.000 ₫) ─────────
const STORAGE_KEY = "dalat_modern_planner_v1";

function buildDefaultState() {
  return {
    title: "Chuyến đi Đà Lạt 3N2Đ",
    dateRange: "12/12 - 14/12/2026",
    budgetCap: 5000000,
    startPoint: DEFAULT_START,
    collaborators: [
      { initials: "MA", name: "Minh Anh", bg: "bg-[#0D9488]" },
      { initials: "KH", name: "Khánh Huy", bg: "bg-[#0284C7]" },
      { initials: "TN", name: "Thảo Nhi", bg: "bg-[#FF5A5F]" },
    ],
    days: [
      {
        id: "day-1",
        label: "Ngày 1 (T6, 12/12)",
        subtitle: "Trung tâm & Hoàng hôn thung lũng",
        stops: [
          { uid: "d1-1", placeId: "banh-can-nha-chung", cost: 120000, note: "Gọi thêm chén xíu mại nóng" },
          { uid: "d1-2", placeId: "quang-truong-lam-vien", cost: 50000, note: "Check-in nụ hoa Atiso & hồ" },
          { uid: "d1-3", placeId: "tuong-hoa-cf-doi-cu", cost: 60000, note: "Chụp tường hoa sát Đồi Cù" },
          { uid: "d1-4", placeId: "com-nieu-nhu-ngoc", cost: 320000, note: "Bữa trưa cơm niêu gia đình" },
          { uid: "d1-5", placeId: "tui-mo-to", cost: 180000, note: "Ngắm nhà lồng kính lúc 15:30" },
          { uid: "d1-6", placeId: "tiem-nuong-xom-leo", cost: 450000, note: "Đặt bàn lan can ngắm đèn đêm" },
        ],
      },
      {
        id: "day-2",
        label: "Ngày 2 (T7, 13/12)",
        subtitle: "Săn mây Cầu Đất & Góc phố cổ",
        stops: [
          { uid: "d2-1", placeId: "cau-dat", cost: 180000, note: "Săn mây cùng cụm tua bin gió" },
          { uid: "d2-2", placeId: "vuon-hong-nha-tom", cost: 100000, note: "Mùa hồng chín đỏ tháng 12" },
          { uid: "d2-3", placeId: "com-nha-linh", cost: 300000, note: "Mâm cơm nhà ấm cúng" },
          { uid: "d2-4", placeId: "nha-tho-don-bosco", cost: 0, note: "Chụp hàng cột trắng châu Âu" },
          { uid: "d2-5", placeId: "still-cafe", cost: 150000, note: "Ghé tổ hợp Ghibli đường Nguyễn Trãi" },
          { uid: "d2-6", placeId: "fungi-chingu", cost: 420000, note: "Thịt nướng Hàn Quốc khu Chợ Đêm" },
        ],
      },
      {
        id: "day-3",
        label: "Ngày 3 (CN, 14/12)",
        subtitle: "Cung đèo Tà Nung xanh mát",
        stops: [
          { uid: "d3-1", placeId: "xiu-mai-hoang-dieu", cost: 80000, note: "Ăn sáng bánh mì xíu mại chén" },
          { uid: "d3-2", placeId: "mongo-land", cost: 240000, note: "Trượt phao khô & chơi với thú" },
          { uid: "d3-3", placeId: "tiem-com-nha-gach", cost: 200000, note: "Ăn trưa ngay tuyến Tà Nung" },
          { uid: "d3-4", placeId: "the-florest", cost: 200000, note: "Cánh đồng hoa giữa rừng thông" },
          { uid: "d3-5", placeId: "me-linh", cost: 200000, note: "Uống cafe chồn view hồ trước khi về" },
        ],
      },
    ],
    customPlaces: [],
  };
}

function loadSavedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildDefaultState();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.days) || !parsed.days.length) return buildDefaultState();
    return parsed;
  } catch (e) {
    return buildDefaultState();
  }
}

// ───────── Interactive Leaflet Map Component ─────────
function TripMap({ items, startPoint, activeUid, onSelectStop, totalKm, className = "" }) {
  const mapElRef = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);

  useEffect(() => {
    if (!mapElRef.current || mapRef.current || !window.L) return;
    const map = window.L.map(mapElRef.current, {
      zoomControl: false,
      attributionControl: true,
    }).setView([startPoint.lat, startPoint.lng], 13);

    window.L.control.zoom({ position: "bottomright" }).addTo(map);
    window.L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap",
      maxZoom: 19,
    }).addTo(map);

    layerRef.current = window.L.layerGroup().addTo(map);
    mapRef.current = map;

    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 350);
    return () => clearTimeout(timer);
  }, []);

  // Re-sync resize transitions & re-frame pins cleanly when mobile bottom-sheet opens/expands
  useEffect(() => {
    if (!mapRef.current || !window.L) return;
    const t = setTimeout(() => {
      const map = mapRef.current;
      if (!map) return;
      map.invalidateSize();
      if (!activeUid && items.length) {
        const pts = [[startPoint.lat, startPoint.lng], ...items.map((x) => [x.place.lat, x.place.lng])];
        map.fitBounds(window.L.latLngBounds(pts), {
          paddingTopLeft: [36, 58],
          paddingBottomRight: [36, 48],
          maxZoom: 15,
        });
      }
    }, 360);
    return () => clearTimeout(t);
  }, [className, items.length, startPoint, activeUid]);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer || !window.L) return;

    layer.clearLayers();
    const boundsPts = [[startPoint.lat, startPoint.lng]];

    // Start hotel pin
    const startIcon = window.L.divIcon({
      className: "dalat-pin-wrap",
      html: `<div class="dalat-start-pin" title="${startPoint.name}">🏨</div>`,
      iconSize: [30, 30],
      iconAnchor: [15, 15],
    });
    window.L.marker([startPoint.lat, startPoint.lng], { icon: startIcon, zIndexOffset: 200 })
      .bindPopup(`<div class="p-3 text-xs"><b class="text-[#0F172A] block">${startPoint.name}</b><span class="text-[#475569]">Điểm xuất phát</span></div>`)
      .addTo(layer);

    if (items.length) {
      const routePts = [[startPoint.lat, startPoint.lng], ...items.map((it) => [it.place.lat, it.place.lng])];
      window.L.polyline(routePts, {
        color: "#0D9488",
        weight: 3.5,
        opacity: 0.85,
        dashArray: "7 6",
      }).addTo(layer);

      items.forEach((it, idx) => {
        const isActive = it.uid === activeUid;
        boundsPts.push([it.place.lat, it.place.lng]);

        const pinIcon = window.L.divIcon({
          className: "dalat-pin-wrap",
          html: `<div class="dalat-pin ${isActive ? "active" : ""}">${idx + 1}</div>`,
          iconSize: [32, 32],
          iconAnchor: [16, 16],
        });

        const marker = window.L.marker([it.place.lat, it.place.lng], {
          icon: pinIcon,
          zIndexOffset: isActive ? 1000 : 500 + idx,
        }).addTo(layer);

        marker.on("click", () => {
          onSelectStop(it.uid, true);
        });
      });
    }

    if (boundsPts.length > 1 && !activeUid) {
      map.invalidateSize();
      map.fitBounds(window.L.latLngBounds(boundsPts), {
        paddingTopLeft: [36, 58],
        paddingBottomRight: [36, 48],
        maxZoom: 15,
      });
    }
  }, [items, startPoint, activeUid, onSelectStop]);

  // Smooth pan when active stop changes
  useEffect(() => {
    if (!mapRef.current || !activeUid) return;
    const found = items.find((it) => it.uid === activeUid);
    if (found) {
      mapRef.current.panTo([found.place.lat, found.place.lng], { animate: true, duration: 0.45 });
    }
  }, [activeUid]);

  const activeItem = items.find((it) => it.uid === activeUid) || null;
  const activeIndex = activeItem ? items.findIndex((it) => it.uid === activeUid) + 1 : 0;

  return (
    <div className={`relative w-full h-full bg-[#E2E8F0] ${className}`}>
      <div ref={mapElRef} className="w-full h-full z-0" />

      {/* Floating Map Top Summary Pill */}
      <div className="pointer-events-none absolute top-3.5 left-3.5 right-3.5 z-[400] flex items-center justify-between gap-2">
        <div className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-white/95 backdrop-blur px-3.5 py-1.5 text-xs font-semibold text-[#0F172A] border border-[#E2E8F0] shadow-card tabular-nums">
          <span className="w-2.5 h-2.5 rounded-full bg-[#0D9488]" />
          <span>{items.length} điểm ghim</span>
          <span className="text-[#94A3B8]">•</span>
          <span className="text-[#0284C7]">{formatKmVi(totalKm)} km cả vòng</span>
        </div>
        {activeItem && (
          <button
            type="button"
            onClick={() => {
              onSelectStop(null);
              if (mapRef.current && window.L && items.length) {
                const pts = [[startPoint.lat, startPoint.lng], ...items.map((x) => [x.place.lat, x.place.lng])];
                mapRef.current.invalidateSize();
                mapRef.current.fitBounds(window.L.latLngBounds(pts), {
                  paddingTopLeft: [36, 58],
                  paddingBottomRight: [36, 48],
                  maxZoom: 15,
                });
              }
            }}
            className="pointer-events-auto inline-flex items-center gap-1 rounded-full bg-white/95 backdrop-blur px-3 py-1.5 text-xs font-semibold text-[#475569] hover:text-[#0F172A] border border-[#E2E8F0] shadow-card transition"
          >
            <Icon name="Compass" size={13} />
            Xem toàn tuyến
          </button>
        )}
      </div>

      {/* Airbnb-style Floating Card Preview when a pin/stop is selected */}
      {activeItem && (
        <div className="absolute bottom-4 left-4 right-14 sm:right-auto sm:w-[340px] z-[400] bg-white rounded-[14px] border border-[#E2E8F0] shadow-cardhover p-3 flex items-center gap-3">
          <img
            src={getPlacePhotos(activeItem.place)[0]}
            alt={activeItem.place.name}
            className="w-16 h-16 rounded-[10px] object-cover flex-shrink-0 bg-slate-100"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 mb-0.5">
              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#FF5A5F] text-white text-[11px] font-bold tabular-nums">
                {activeIndex}
              </span>
              <span className="text-[11px] font-medium text-[#94A3B8] tabular-nums">
                {activeItem.startStr} – {activeItem.endStr}
              </span>
            </div>
            <h4 className="font-heading font-bold text-sm text-[#0F172A] truncate">
              {activeItem.place.name}
            </h4>
            <p className="text-xs text-[#475569] truncate">{activeItem.place.addr}</p>
            <div className="mt-1.5 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#0D9488] tabular-nums">
                {activeItem.cost > 0 ? formatVND(activeItem.cost) : "Miễn phí"}
              </span>
              <a
                href={getGoogleMapsUrl(activeItem.place)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0284C7] hover:underline"
              >
                Google Maps
                <Icon name="ExternalLink" size={12} />
              </a>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onSelectStop(null)}
            className="self-start p-1 rounded-full text-[#94A3B8] hover:text-[#0F172A] hover:bg-slate-100"
            aria-label="Đóng xem nhanh"
          >
            <Icon name="X" size={14} />
          </button>
        </div>
      )}
    </div>
  );
}

// ───────── Main Application ─────────
function TravelPlannerApp() {
  const [trip, setTrip] = useState(loadSavedState);
  const [activeDayIdx, setActiveDayIdx] = useState(0);
  const [activeUid, setActiveUid] = useState(null);
  const [mobileSheet, setMobileSheet] = useState("collapsed"); // collapsed | half | full

  // Interactive UI modals & inline editing state
  const [editingTitle, setEditingTitle] = useState(false);
  const [editingBudget, setEditingBudget] = useState(false);
  const [editingDate, setEditingDate] = useState(false);
  const [editingCostUid, setEditingCostUid] = useState(null);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showStartModal, setShowStartModal] = useState(false);
  const [pickerState, setPickerState] = useState(null); // { mode: 'add' | 'replace', replaceUid?: string }
  const [galleryPlace, setGalleryPlace] = useState(null);
  const [toastMsg, setToastMsg] = useState(null);

  // Picker search & filter state
  const [searchQ, setSearchQ] = useState("");
  const [catFilter, setCatFilter] = useState("all");
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customForm, setCustomForm] = useState({ name: "", addr: "", cat: "cafe", cost: 120000, lat: "11.9425", lng: "108.4400" });

  // Drag & drop state
  const [dragIdx, setDragIdx] = useState(null);
  const [dragOverIdx, setDragOverIdx] = useState(null);
  const cardRefs = useRef({});

  // Persist changes
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(trip));
    } catch (e) {}
  }, [trip]);

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 3200);
    return () => clearTimeout(t);
  }, [toastMsg]);

  // Combined place map (base 171 + user custom places)
  const allPlaces = useMemo(() => [...(trip.customPlaces || []), ...RAW_PLACES], [trip.customPlaces]);
  const placeMap = useMemo(() => {
    const m = {};
    allPlaces.forEach((p) => { m[p.id] = p; });
    return m;
  }, [allPlaces]);

  const activeDay = trip.days[activeDayIdx] || trip.days[0];
  const { items: dayItems, totalKm: dayTotalKm } = useMemo(
    () => computeDaySchedule(activeDay.stops, placeMap, trip.startPoint),
    [activeDay, placeMap, trip.startPoint]
  );

  // Compute day summaries & total trip budget
  const dayStats = useMemo(() => {
    return trip.days.map((d) => {
      const sched = computeDaySchedule(d.stops, placeMap, trip.startPoint);
      const dayCost = d.stops.reduce((sum, s) => sum + (Number(s.cost) || 0), 0);
      return { totalKm: sched.totalKm, count: d.stops.length, cost: dayCost };
    });
  }, [trip.days, placeMap, trip.startPoint]);

  const totalSpent = useMemo(() => dayStats.reduce((sum, x) => sum + x.cost, 0), [dayStats]);
  const budgetPct = Math.min(100, Math.round((totalSpent / Math.max(1, trip.budgetCap)) * 100));
  const overBudget = totalSpent > trip.budgetCap;

  const dayHasFlowerWall = useMemo(
    () => activeDay.stops.some((s) => isFlowerWall(placeMap[s.placeId])),
    [activeDay, placeMap]
  );

  const usedAcrossTrip = useMemo(() => {
    const set = new Set();
    trip.days.forEach((d) => d.stops.forEach((s) => set.add(s.placeId)));
    return set;
  }, [trip.days]);

  const handleSelectStop = useCallback((uid, shouldScroll = false) => {
    setActiveUid(uid);
    if (shouldScroll && uid && cardRefs.current[uid]) {
      cardRefs.current[uid].scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, []);

  // Reorder stops (drag-drop or mobile arrow button)
  const moveStop = (fromIdx, toIdx) => {
    if (fromIdx === toIdx || toIdx < 0 || toIdx >= activeDay.stops.length) return;
    setTrip((prev) => {
      const nextDays = prev.days.map((d, di) => {
        if (di !== activeDayIdx) return d;
        const arr = [...d.stops];
        const [moved] = arr.splice(fromIdx, 1);
        arr.splice(toIdx, 0, moved);
        return { ...d, stops: arr };
      });
      return { ...prev, days: nextDays };
    });
  };

  // Distance optimization for active day
  const handleOptimizeRoute = () => {
    const beforeKm = dayTotalKm;
    const optimizedStops = optimizeStopsByDistance(activeDay.stops, placeMap, trip.startPoint);
    const afterSched = computeDaySchedule(optimizedStops, placeMap, trip.startPoint);
    const saved = beforeKm - afterSched.totalKm;

    setTrip((prev) => ({
      ...prev,
      days: prev.days.map((d, di) => (di === activeDayIdx ? { ...d, stops: optimizedStops } : d)),
    }));

    if (saved > 0.25) {
      showToast(`✨ Đã tối ưu lộ trình! Tiết kiệm được ${formatKmVi(saved)} km (còn ${formatKmVi(afterSched.totalKm)} km)`);
    } else {
      showToast(`✅ Lộ trình Ngày ${activeDayIdx + 1} đã ở mức ngắn nhất (${formatKmVi(afterSched.totalKm)} km)`);
    }
  };

  // Add or replace place (enforcing <= 1 flower wall per day)
  const handlePickPlace = (place) => {
    if (!pickerState) return;
    const isReplace = pickerState.mode === "replace";
    const otherStops = isReplace
      ? activeDay.stops.filter((s) => s.uid !== pickerState.replaceUid)
      : activeDay.stops;

    if (isFlowerWall(place) && otherStops.some((s) => isFlowerWall(placeMap[s.placeId]))) {
      showToast("🌸 Mỗi ngày chỉ nên ghé tối đa 1 điểm tường hoa thôi nha!");
      return;
    }

    const newUid = `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const estCost = parseDefaultCost(place);

    setTrip((prev) => ({
      ...prev,
      days: prev.days.map((d, di) => {
        if (di !== activeDayIdx) return d;
        if (isReplace) {
          return {
            ...d,
            stops: d.stops.map((s) =>
              s.uid === pickerState.replaceUid
                ? { ...s, placeId: place.id, cost: estCost, note: place.tip || "" }
                : s
            ),
          };
        }
        return {
          ...d,
          stops: [...d.stops, { uid: newUid, placeId: place.id, cost: estCost, note: "" }],
        };
      }),
    }));

    setPickerState(null);
    setSearchQ("");
    setShowCustomForm(false);
    showToast(isReplace ? `🔄 Đã đổi sang “${place.name}”` : `💗 Đã thêm “${place.name}” vào Ngày ${activeDayIdx + 1}`);
  };

  const handleDeleteStop = (uid, name) => {
    setTrip((prev) => ({
      ...prev,
      days: prev.days.map((d, di) =>
        di !== activeDayIdx ? d : { ...d, stops: d.stops.filter((s) => s.uid !== uid) }
      ),
    }));
    if (activeUid === uid) setActiveUid(null);
    showToast(`Đã xóa “${name}” khỏi lịch trình`);
  };

  const handleUpdateCost = (uid, val) => {
    const clean = Math.max(0, parseInt(String(val).replace(/\D/g, ""), 10) || 0);
    setTrip((prev) => ({
      ...prev,
      days: prev.days.map((d, di) =>
        di !== activeDayIdx
          ? d
          : { ...d, stops: d.stops.map((s) => (s.uid === uid ? { ...s, cost: clean } : s)) }
      ),
    }));
  };

  const handleCreateCustomPlace = (ev) => {
    ev.preventDefault();
    if (!customForm.name.trim() || !customForm.addr.trim()) return;
    const newPlace = {
      id: "custom-" + Date.now().toString(36),
      name: customForm.name.trim(),
      addr: customForm.addr.trim(),
      cat: customForm.cat,
      slot: "any",
      lat: parseFloat(customForm.lat) || 11.9425,
      lng: parseFloat(customForm.lng) || 108.4400,
      stay: 55,
      price: formatVND(customForm.cost),
      hot: true,
      desc: "Địa điểm tự thêm vào kế hoạch chuyến đi.",
      tip: "Địa điểm do nhóm tự thêm.",
    };
    setTrip((prev) => ({ ...prev, customPlaces: [newPlace, ...(prev.customPlaces || [])] }));
    handlePickPlace({ ...newPlace });
    setCustomForm({ name: "", addr: "", cat: "cafe", cost: 120000, lat: "11.9425", lng: "108.4400" });
  };

  // Filtered candidates in Place Picker Modal
  const pickerCandidates = useMemo(() => {
    const q = searchQ.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
    const grp = FILTER_GROUPS.find((g) => g.id === catFilter);
    const excludeFlower =
      pickerState?.mode === "replace"
        ? activeDay.stops.some((s) => s.uid !== pickerState.replaceUid && isFlowerWall(placeMap[s.placeId]))
        : dayHasFlowerWall;

    return allPlaces
      .filter((p) => {
        if (grp && grp.cats && !grp.cats.includes(p.cat)) return false;
        if (excludeFlower && isFlowerWall(p)) return false;
        if (q) {
          const hay = (p.name + " " + p.addr + " " + (p.desc || ""))
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/đ/g, "d");
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const aUsed = usedAcrossTrip.has(a.id) ? 1 : 0;
        const bUsed = usedAcrossTrip.has(b.id) ? 1 : 0;
        if (aUsed !== bUsed) return aUsed - bUsed;
        return (b.pick ? 2 : 0) + (b.hot ? 1 : 0) - ((a.pick ? 2 : 0) + (a.hot ? 1 : 0));
      });
  }, [allPlaces, searchQ, catFilter, pickerState, activeDay, dayHasFlowerWall, placeMap, usedAcrossTrip]);

  const buildShareText = () => {
    const lines = [`📍 ${trip.title} (${trip.dateRange})`, `💰 Ngân sách dự kiến: ${formatVND(totalSpent)} / ${formatVND(trip.budgetCap)}`, ""];
    trip.days.forEach((d) => {
      const sched = computeDaySchedule(d.stops, placeMap, trip.startPoint);
      lines.push(`🗓️ ${d.label} · ${formatKmVi(sched.totalKm)} km`);
      sched.items.forEach((it, idx) => {
        lines.push(`  ${idx + 1}. [${it.startStr}-${it.endStr}] ${it.place.name} (${formatVND(it.cost)})`);
      });
      lines.push("");
    });
    return lines.join("\n");
  };

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* ───────── TOP HEADER BAR ───────── */}
      <header className="sticky top-0 z-30 bg-white border-b border-[#E2E8F0]">
        <div className="max-w-[1600px] mx-auto px-3 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
          {/* Brand + Editable Trip Title + Date Pill */}
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#0D9488] text-white flex items-center justify-center shadow-sm flex-shrink-0">
              <Icon name="Compass" size={19} strokeWidth={2.2} />
            </div>

            <div className="min-w-0">
              {editingTitle ? (
                <input
                  type="text"
                  autoFocus
                  value={trip.title}
                  onChange={(e) => setTrip((p) => ({ ...p, title: e.target.value }))}
                  onBlur={() => setEditingTitle(false)}
                  onKeyDown={(e) => e.key === "Enter" && setEditingTitle(false)}
                  className="font-heading font-extrabold text-base sm:text-lg text-[#0F172A] bg-[#F8FAFC] border border-[#0D9488] rounded-lg px-2 py-0.5 outline-none w-56 sm:w-72"
                />
              ) : (
                <button
                  type="button"
                  onClick={() => setEditingTitle(true)}
                  className="group inline-flex items-center gap-1.5 text-left"
                  title="Bấm để đổi tên chuyến đi"
                >
                  <h1 className="font-heading font-extrabold text-base sm:text-[19px] text-[#0F172A] truncate">
                    {trip.title}
                  </h1>
                  <Icon name="Pencil" size={13} className="text-[#94A3B8] opacity-0 group-hover:opacity-100 transition" />
                </button>
              )}

              <div className="flex flex-wrap items-center gap-2 mt-0.5">
                {editingDate ? (
                  <input
                    type="text"
                    autoFocus
                    value={trip.dateRange}
                    onChange={(e) => setTrip((p) => ({ ...p, dateRange: e.target.value }))}
                    onBlur={() => setEditingDate(false)}
                    onKeyDown={(e) => e.key === "Enter" && setEditingDate(false)}
                    className="text-xs font-medium text-[#0F172A] bg-[#F8FAFC] border border-[#0D9488] rounded-full px-2.5 py-0.5 outline-none tabular-nums w-36"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setEditingDate(true)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#F8FAFC] hover:bg-slate-100 border border-[#E2E8F0] px-2.5 py-0.5 text-xs font-medium text-[#475569] tabular-nums transition"
                  >
                    <Icon name="Calendar" size={12} className="text-[#0D9488]" />
                    <span>{trip.dateRange}</span>
                  </button>
                )}
                <span className="hidden sm:inline text-xs text-[#94A3B8]">• Đà Lạt, Lâm Đồng</span>
              </div>
            </div>
          </div>

          {/* Right Controls: Budget Tracker Pill + Collaborators + Share */}
          <div className="flex items-center gap-2 sm:gap-3 ml-auto">
            {/* Budget Tracker Pill */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setEditingBudget((v) => !v)}
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold tabular-nums transition ${
                  overBudget
                    ? "bg-[#FFF1F2] border-[#FF5A5F]/40 text-[#FF5A5F]"
                    : "bg-white hover:bg-[#F8FAFC] border-[#E2E8F0] text-[#0F172A]"
                }`}
                title="Bấm để chỉnh hạn mức ngân sách"
              >
                <Icon name="Wallet" size={14} className={overBudget ? "text-[#FF5A5F]" : "text-[#0D9488]"} />
                <span className="hidden md:inline">Ngân sách:</span>
                <span>
                  <b className={overBudget ? "text-[#FF5A5F]" : "text-[#0D9488]"}>{formatVND(totalSpent)}</b>
                  <span className="text-[#94A3B8] font-normal"> / {formatVND(trip.budgetCap)}</span>
                </span>
                <span className="hidden sm:inline-block w-12 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                  <span
                    className={`block h-full rounded-full ${overBudget ? "bg-[#FF5A5F]" : "bg-[#0D9488]"}`}
                    style={{ width: `${budgetPct}%` }}
                  />
                </span>
              </button>

              {editingBudget && (
                <div className="absolute right-0 mt-2 w-64 bg-white rounded-[14px] border border-[#E2E8F0] shadow-cardhover p-3.5 z-50">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-heading font-bold text-xs text-[#0F172A]">Hạn mức ngân sách (₫)</span>
                    <button type="button" onClick={() => setEditingBudget(false)} className="text-[#94A3B8] hover:text-[#0F172A]">
                      <Icon name="X" size={14} />
                    </button>
                  </div>
                  <input
                    type="number"
                    step="100000"
                    value={trip.budgetCap}
                    onChange={(e) => setTrip((p) => ({ ...p, budgetCap: Math.max(0, Number(e.target.value) || 0) }))}
                    className="w-full rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 text-sm font-semibold tabular-nums focus:border-[#0D9488] outline-none"
                  />
                  <div className="flex gap-1.5 mt-2">
                    {[3000000, 5000000, 8000000].map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => { setTrip((p) => ({ ...p, budgetCap: v })); setEditingBudget(false); }}
                        className="flex-1 text-[11px] font-medium py-1 rounded-md bg-[#F8FAFC] hover:bg-[#F0FDFA] hover:text-[#0D9488] border border-[#E2E8F0] tabular-nums"
                      >
                        {(v / 1000000)}tr
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Collaborator Avatars */}
            <div className="hidden sm:flex items-center -space-x-2">
              {trip.collaborators.map((c) => (
                <div
                  key={c.initials}
                  title={c.name}
                  className={`w-8 h-8 rounded-full ${c.bg} text-white text-[11px] font-bold flex items-center justify-center ring-2 ring-white`}
                >
                  {c.initials}
                </div>
              ))}
              <div className="w-8 h-8 rounded-full bg-[#F8FAFC] text-[#475569] border border-[#E2E8F0] text-[11px] font-semibold flex items-center justify-center ring-2 ring-white">
                +2
              </div>
            </div>

            {/* Share Button */}
            <button
              type="button"
              onClick={() => setShowShareModal(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#F0FDFA] hover:bg-[#CCFBF1] text-[#0D9488] border border-[#99F6E4] px-3.5 py-1.5 text-xs sm:text-sm font-semibold transition"
            >
              <Icon name="Share2" size={14} />
              <span>Chia sẻ</span>
            </button>

            <a
              href="classic.html"
              className="hidden xl:inline-flex items-center gap-1 text-xs font-medium text-[#94A3B8] hover:text-[#475569]"
              title="Mở giao diện bản cũ có tài khoản & chọn vibe"
            >
              Bản cũ
            </a>
          </div>
        </div>
      </header>

      {/* ───────── SPLIT-SCREEN WORKSPACE (Desktop) / TIMELINE + BOTTOM SHEET (Mobile) ───────── */}
      <div className="flex-1 min-h-0 lg:grid lg:grid-cols-12">
        {/* LEFT SIDE: Scrollable Daily Itinerary Timeline */}
        <section className="lg:col-span-6 h-full lg:overflow-y-auto nice-scroll pb-24 lg:pb-8">
          {/* Sticky Day Tabs & Primary Actions */}
          <div className="sticky top-0 z-20 bg-[#F8FAFC]/95 backdrop-blur border-b border-[#E2E8F0] px-3.5 sm:px-6 pt-3 pb-3">
            {/* Day Tabs */}
            <div className="flex items-center gap-2 overflow-x-auto nice-scroll pb-2">
              {trip.days.map((d, idx) => {
                const isActive = idx === activeDayIdx;
                const st = dayStats[idx];
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => { setActiveDayIdx(idx); setActiveUid(null); }}
                    className={`flex-shrink-0 rounded-xl px-3.5 py-2 text-left border transition ${
                      isActive
                        ? "bg-[#0D9488] text-white border-[#0D9488] shadow-sm"
                        : "bg-white text-[#475569] hover:text-[#0F172A] border-[#E2E8F0] hover:border-slate-300"
                    }`}
                  >
                    <div className="font-heading font-bold text-xs sm:text-[13px] whitespace-nowrap">{d.label}</div>
                    <div className={`text-[11px] tabular-nums mt-0.5 ${isActive ? "text-teal-50" : "text-[#94A3B8]"}`}>
                      {st.count} điểm • {formatKmVi(st.totalKm)} km
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Action Toolbar + Origin Pill */}
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowStartModal(true)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#E0F2FE] hover:bg-sky-200/70 text-[#0284C7] px-3 py-1.5 text-xs font-semibold transition max-w-full"
              >
                <Icon name="Hotel" size={13} className="flex-shrink-0" />
                <span className="truncate max-w-[210px] sm:max-w-[260px]">Xuất phát: {trip.startPoint.name}</span>
              </button>

              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={handleOptimizeRoute}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white hover:bg-[#F0FDFA] text-[#0D9488] border border-[#0D9488] px-3 py-2 text-xs sm:text-sm font-semibold transition"
                >
                  <Icon name="Sparkles" size={15} />
                  <span>Tối ưu lộ trình</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setPickerState({ mode: "add" }); setSearchQ(""); setCatFilter("all"); }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white px-3.5 py-2 text-xs sm:text-sm font-semibold shadow-sm transition"
                >
                  <Icon name="Plus" size={16} />
                  <span>+ Thêm địa điểm</span>
                </button>
              </div>
            </div>
          </div>

          {/* Day Header Summary */}
          <div className="px-3.5 sm:px-6 pt-4 pb-2 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-heading font-bold text-base sm:text-lg text-[#0F172A]">
                {activeDay.subtitle || activeDay.label}
              </h2>
              <p className="text-xs text-[#475569] tabular-nums mt-0.5">
                Tổng quãng đường: <b className="text-[#0F172A]">{formatKmVi(dayTotalKm)} km</b> · Dự kiến ngày:{" "}
                <b className="text-[#0D9488]">{formatVND(dayStats[activeDayIdx].cost)}</b>
                {dayHasFlowerWall && (
                  <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-rose-50 text-[#FF5A5F] px-2 py-0.5 text-[11px] font-semibold">
                    🌸 1/1 tường hoa hôm nay
                  </span>
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setTrip(buildDefaultState());
                setActiveDayIdx(0);
                setActiveUid(null);
                showToast("↺ Đã khôi phục lịch trình mẫu 3N2Đ");
              }}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#94A3B8] hover:text-[#475569]"
            >
              <Icon name="RotateCcw" size={12} />
              Khôi phục mẫu
            </button>
          </div>

          {/* Itinerary Timeline List */}
          <div className="px-3.5 sm:px-6 py-2">
            {dayItems.length === 0 ? (
              <div className="bg-white rounded-[14px] border border-dashed border-[#CBD5E1] p-8 text-center">
                <div className="w-12 h-12 rounded-full bg-[#F0FDFA] text-[#0D9488] flex items-center justify-center mx-auto mb-3">
                  <Icon name="MapPin" size={22} />
                </div>
                <h3 className="font-heading font-bold text-base text-[#0F172A]">Chưa có địa điểm nào trong ngày này</h3>
                <p className="text-sm text-[#475569] mt-1 mb-4">Bấm nút bên dưới để chọn từ 171+ quán ăn, cafe & điểm check-in Đà Lạt.</p>
                <button
                  type="button"
                  onClick={() => setPickerState({ mode: "add" })}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white px-4 py-2.5 text-sm font-semibold"
                >
                  <Icon name="Plus" size={16} />
                  + Thêm địa điểm ngay
                </button>
              </div>
            ) : (
              <div>
                {dayItems.map((it, idx) => {
                  const catInfo = CATEGORY_META[it.place.cat] || { label: "Tham quan", pill: "bg-slate-100 text-slate-700 border-slate-200" };
                  const isActive = it.uid === activeUid;
                  const photo = getPlacePhotos(it.place)[0];
                  const isDragging = dragIdx === idx;
                  const isDragTarget = dragOverIdx === idx && dragIdx !== idx;

                  return (
                    <React.Fragment key={it.uid}>
                      {/* Route Connector from previous stop (or from hotel for stop #1) */}
                      <div className="relative pl-6 sm:pl-7 py-2.5 flex items-center">
                        <span className="absolute left-[15px] sm:left-[17px] top-0 bottom-0 w-px border-l-2 border-dashed border-[#CBD5E1]" aria-hidden="true" />
                        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#E0F2FE] text-[#0284C7] px-3 py-1 text-xs font-semibold tabular-nums">
                          <span>🚗 {it.legMin} phút lái xe</span>
                          <span className="opacity-60">•</span>
                          <span>{formatKmVi(it.legKm)} km</span>
                          {idx === 0 && <span className="opacity-75 font-normal">(từ điểm xuất phát)</span>}
                        </div>
                      </div>

                      {/* Itinerary Card (rounded 14px, 1px #E2E8F0, shadow 0 4px 12px rgba(15,23,42,0.05)) */}
                      <div
                        ref={(el) => { cardRefs.current[it.uid] = el; }}
                        draggable
                        onDragStart={() => setDragIdx(idx)}
                        onDragOver={(e) => { e.preventDefault(); setDragOverIdx(idx); }}
                        onDrop={(e) => {
                          e.preventDefault();
                          if (dragIdx !== null) moveStop(dragIdx, idx);
                          setDragIdx(null);
                          setDragOverIdx(null);
                        }}
                        onDragEnd={() => { setDragIdx(null); setDragOverIdx(null); }}
                        onClick={() => handleSelectStop(it.uid, false)}
                        className={`group bg-white rounded-[14px] border p-3 sm:p-3.5 transition-all cursor-pointer ${
                          isActive
                            ? "border-[#FF5A5F] ring-2 ring-[#FF5A5F]/15 shadow-cardhover"
                            : "border-[#E2E8F0] shadow-card hover:shadow-cardhover hover:border-[#CBD5E1]"
                        } ${isDragging ? "opacity-50 scale-[0.99]" : ""} ${isDragTarget ? "ring-2 ring-[#0D9488]" : ""}`}
                      >
                        <div className="flex items-start gap-2.5 sm:gap-3.5">
                          {/* Drag Handle + Numbered Pin Badge */}
                          <div className="flex flex-col items-center gap-1.5 pt-0.5 flex-shrink-0">
                            <span
                              className={`w-7 h-7 rounded-full flex items-center justify-center font-heading font-extrabold text-xs text-white tabular-nums transition ${
                                isActive ? "bg-[#FF5A5F]" : "bg-[#0D9488]"
                              }`}
                            >
                              {idx + 1}
                            </span>
                            <div
                              className="text-[#94A3B8] hover:text-[#475569] cursor-grab active:cursor-grabbing p-0.5 hidden sm:block"
                              title="Kéo để sắp lại thứ tự"
                            >
                              <Icon name="GripVertical" size={16} />
                            </div>
                            {/* Touch-friendly reorder buttons on mobile */}
                            <div className="flex flex-col sm:hidden">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={(e) => { e.stopPropagation(); moveStop(idx, idx - 1); }}
                                className="p-0.5 text-[#94A3B8] disabled:opacity-25"
                                aria-label="Đưa lên"
                              >
                                <Icon name="ArrowUp" size={13} />
                              </button>
                              <button
                                type="button"
                                disabled={idx === dayItems.length - 1}
                                onClick={(e) => { e.stopPropagation(); moveStop(idx, idx + 1); }}
                                className="p-0.5 text-[#94A3B8] disabled:opacity-25"
                                aria-label="Đưa xuống"
                              >
                                <Icon name="ArrowDown" size={13} />
                              </button>
                            </div>
                          </div>

                          {/* Place Photo Thumbnail */}
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); setGalleryPlace(it.place); }}
                            className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-[10px] overflow-hidden flex-shrink-0 bg-slate-100 border border-[#E2E8F0]"
                            title="Xem thêm ảnh địa điểm"
                          >
                            <img src={photo} alt={it.place.name} className="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
                            {getPlacePhotos(it.place).length > 1 && (
                              <span className="absolute bottom-1 right-1 rounded-md bg-black/60 text-white text-[10px] font-semibold px-1.5 py-0.5 tabular-nums">
                                +{getPlacePhotos(it.place).length} ảnh
                              </span>
                            )}
                          </button>

                          {/* Card Body */}
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center justify-between gap-1.5">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${catInfo.pill}`}>
                                  {catInfo.label}
                                </span>
                                {it.place.pick && (
                                  <span className="inline-flex items-center rounded-full bg-[#FFF1F2] text-[#FF5A5F] px-2 py-0.5 text-[11px] font-semibold">
                                    Nổi bật
                                  </span>
                                )}
                              </div>
                              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#94A3B8] tabular-nums">
                                <Icon name="Clock" size={12} />
                                {it.startStr} – {it.endStr}
                              </span>
                            </div>

                            <h3 className="font-heading font-bold text-[15px] sm:text-base text-[#0F172A] mt-1 leading-snug">
                              {it.place.name}
                            </h3>

                            <p className="text-xs text-[#475569] mt-0.5 flex items-start gap-1">
                              <Icon name="MapPin" size={12} className="text-[#94A3B8] mt-0.5 flex-shrink-0" />
                              <span className="line-clamp-1">{it.place.addr}</span>
                            </p>

                            {it.note && (
                              <p className="text-xs text-[#475569] bg-[#F8FAFC] rounded-lg px-2 py-1 mt-1.5 line-clamp-1">
                                💡 {it.note}
                              </p>
                            )}

                            {/* Footer: Cost + Quick Actions */}
                            <div className="mt-2.5 pt-2 border-t border-[#F1F5F9] flex flex-wrap items-center justify-between gap-2">
                              {editingCostUid === it.uid ? (
                                <input
                                  type="number"
                                  step="10000"
                                  autoFocus
                                  defaultValue={it.cost}
                                  onClick={(e) => e.stopPropagation()}
                                  onBlur={(e) => { handleUpdateCost(it.uid, e.target.value); setEditingCostUid(null); }}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      handleUpdateCost(it.uid, e.currentTarget.value);
                                      setEditingCostUid(null);
                                    }
                                  }}
                                  className="w-28 rounded-md border border-[#0D9488] px-2 py-0.5 text-xs font-bold tabular-nums outline-none"
                                />
                              ) : (
                                <button
                                  type="button"
                                  onClick={(e) => { e.stopPropagation(); setEditingCostUid(it.uid); }}
                                  className="inline-flex items-center gap-1 text-xs sm:text-[13px] font-bold text-[#0F172A] hover:text-[#0D9488] tabular-nums"
                                  title="Bấm để sửa chi phí dự kiến"
                                >
                                  <span>{it.cost > 0 ? formatVND(it.cost) : "Miễn phí"}</span>
                                  <Icon name="Pencil" size={11} className="text-[#94A3B8]" />
                                </button>
                              )}

                              <div className="flex items-center gap-1">
                                <a
                                  href={getGoogleMapsUrl(it.place)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(e) => e.stopPropagation()}
                                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[#0284C7] hover:bg-[#E0F2FE] transition"
                                >
                                  <Icon name="Navigation" size={12} />
                                  <span className="hidden sm:inline">Chỉ đường</span>
                                </a>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setPickerState({ mode: "replace", replaceUid: it.uid });
                                    setSearchQ("");
                                    setCatFilter("all");
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[#475569] hover:bg-slate-100 transition"
                                >
                                  <Icon name="RefreshCw" size={12} />
                                  <span>Đổi</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => { e.stopPropagation(); handleDeleteStop(it.uid, it.place.name); }}
                                  className="inline-flex items-center rounded-lg p-1.5 text-[#94A3B8] hover:text-[#FF5A5F] hover:bg-rose-50 transition"
                                  aria-label="Xóa địa điểm"
                                >
                                  <Icon name="Trash2" size={13} />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </React.Fragment>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* RIGHT SIDE (Desktop): Interactive Numbered Map */}
        <aside className="hidden lg:block lg:col-span-6 h-full min-h-[460px] relative isolate z-0 border-l border-[#E2E8F0]">
          <TripMap
            items={dayItems}
            startPoint={trip.startPoint}
            activeUid={activeUid}
            onSelectStop={handleSelectStop}
            totalKm={dayTotalKm}
          />
        </aside>
      </div>

      {/* MOBILE BOTTOM-SHEET MAP (< 1024px) */}
      <div
        className={`lg:hidden fixed left-0 right-0 bottom-0 z-40 isolate bg-white rounded-t-[18px] border-t border-[#E2E8F0] shadow-sheet transition-all duration-300 flex flex-col ${
          mobileSheet === "full" ? "h-[86vh]" : mobileSheet === "half" ? "h-[52vh]" : "h-[62px]"
        }`}
      >
        <div
          onClick={() => setMobileSheet((s) => (s === "collapsed" ? "half" : s === "half" ? "full" : "collapsed"))}
          className="px-4 py-2.5 flex items-center justify-between cursor-pointer select-none border-b border-[#F1F5F9]"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-[#0D9488] text-white flex items-center justify-center">
              <Icon name="Map" size={16} />
            </div>
            <div>
              <div className="font-heading font-bold text-sm text-[#0F172A]">Bản đồ lộ trình</div>
              <div className="text-[11px] text-[#475569] tabular-nums">
                {dayItems.length} điểm ghim • {formatKmVi(dayTotalKm)} km
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#F0FDFA] text-[#0D9488] px-3 py-1 text-xs font-semibold">
              {mobileSheet === "collapsed" ? "Mở bản đồ" : mobileSheet === "half" ? "Phóng to" : "Thu gọn"}
              <Icon name={mobileSheet === "full" ? "ChevronDown" : "ChevronUp"} size={14} />
            </span>
          </div>
        </div>

        {mobileSheet !== "collapsed" && (
          <div className="flex-1 min-h-0">
            <TripMap
              items={dayItems}
              startPoint={trip.startPoint}
              activeUid={activeUid}
              onSelectStop={handleSelectStop}
              totalKm={dayTotalKm}
              className={mobileSheet}
            />
          </div>
        )}
      </div>

      {/* ───────── MODAL: THÊM / ĐỔI ĐỊA ĐIỂM ───────── */}
      {pickerState && (
        <div className="fixed inset-0 z-[1000] bg-slate-900/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={() => setPickerState(null)}>
          <div
            className="bg-white w-full sm:max-w-2xl max-h-[90vh] rounded-t-[20px] sm:rounded-[18px] border border-[#E2E8F0] shadow-cardhover flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <div>
                <h3 className="font-heading font-bold text-base sm:text-lg text-[#0F172A]">
                  {pickerState.mode === "replace" ? "🔄 Đổi địa điểm khác" : `➕ Thêm vào ${activeDay.label}`}
                </h3>
                <p className="text-xs text-[#475569]">
                  171+ tọa độ Đà Lạt đã rà soát chuẩn xác
                  {dayHasFlowerWall && " · Đã ẩn các tường hoa khác (tối đa 1 tường hoa/ngày)"}
                </p>
              </div>
              <button type="button" onClick={() => setPickerState(null)} className="p-1.5 rounded-full hover:bg-slate-100 text-[#475569]">
                <Icon name="X" size={18} />
              </button>
            </div>

            <div className="px-5 py-3 bg-[#F8FAFC] border-b border-[#E2E8F0] space-y-2.5">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Icon name="Search" size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
                  <input
                    type="text"
                    autoFocus
                    value={searchQ}
                    onChange={(e) => setSearchQ(e.target.value)}
                    placeholder="Tìm tên quán ăn, cafe, vườn hoa, đường..."
                    className="w-full rounded-xl bg-white border border-[#E2E8F0] pl-9 pr-3 py-2 text-sm focus:border-[#0D9488] outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setShowCustomForm((v) => !v)}
                  className="rounded-xl bg-white border border-[#E2E8F0] hover:border-[#0D9488] px-3 py-2 text-xs font-semibold text-[#0D9488] whitespace-nowrap"
                >
                  {showCustomForm ? "← Chọn từ kho" : "+ Tự nhập điểm mới"}
                </button>
              </div>

              {!showCustomForm && (
                <div className="flex items-center gap-1.5 overflow-x-auto nice-scroll pb-0.5">
                  {FILTER_GROUPS.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setCatFilter(g.id)}
                      className={`flex-shrink-0 rounded-full px-3 py-1 text-xs font-semibold border transition ${
                        catFilter === g.id
                          ? "bg-[#0D9488] text-white border-[#0D9488]"
                          : "bg-white text-[#475569] border-[#E2E8F0] hover:border-slate-300"
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {showCustomForm ? (
              <form onSubmit={handleCreateCustomPlace} className="p-5 space-y-3 overflow-y-auto">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-xs font-semibold text-[#475569]">Tên địa điểm *</span>
                    <input
                      required
                      value={customForm.name}
                      onChange={(e) => setCustomForm((f) => ({ ...f, name: e.target.value }))}
                      placeholder="vd: Tiệm Trà Chiều Đường Hồng"
                      className="mt-1 w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#0D9488] outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-semibold text-[#475569]">Danh mục</span>
                    <select
                      value={customForm.cat}
                      onChange={(e) => setCustomForm((f) => ({ ...f, cat: e.target.value }))}
                      className="mt-1 w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#0D9488] outline-none bg-white"
                    >
                      <option value="an">Ăn uống</option>
                      <option value="cafe">Cà phê</option>
                      <option value="checkin">Tham quan</option>
                      <option value="tuonghoa">Tường hoa & Góc phố</option>
                      <option value="nuong">Nướng BBQ & Lẩu</option>
                    </select>
                  </label>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-xs font-semibold text-[#475569]">Địa chỉ Đà Lạt *</span>
                    <input
                      required
                      value={customForm.addr}
                      onChange={(e) => setCustomForm((f) => ({ ...f, addr: e.target.value }))}
                      placeholder="vd: 15 Hùng Vương, P.10"
                      className="mt-1 w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#0D9488] outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-semibold text-[#475569]">Chi phí dự kiến (₫)</span>
                    <input
                      type="number"
                      step="10000"
                      value={customForm.cost}
                      onChange={(e) => setCustomForm((f) => ({ ...f, cost: e.target.value }))}
                      className="mt-1 w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm tabular-nums focus:border-[#0D9488] outline-none"
                    />
                  </label>
                </div>
                <button type="submit" className="w-full rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white py-2.5 text-sm font-semibold">
                  Lưu & Thêm vào lịch trình
                </button>
              </form>
            ) : (
              <div className="flex-1 overflow-y-auto nice-scroll p-4 space-y-2.5">
                {pickerCandidates.slice(0, 50).map((p) => {
                  const catInfo = CATEGORY_META[p.cat] || { label: "Tham quan", pill: "bg-slate-100 text-slate-700 border-slate-200" };
                  const alreadyInTrip = usedAcrossTrip.has(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handlePickPlace(p)}
                      className="w-full text-left bg-white hover:bg-[#F0FDFA]/50 border border-[#E2E8F0] hover:border-[#0D9488] rounded-[14px] p-2.5 flex items-center gap-3 transition"
                    >
                      <img
                        src={getPlacePhotos(p)[0]}
                        alt={p.name}
                        className="w-16 h-16 rounded-[10px] object-cover flex-shrink-0 bg-slate-100"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${catInfo.pill}`}>
                            {catInfo.label}
                          </span>
                          {alreadyInTrip && (
                            <span className="inline-flex rounded-full bg-slate-100 text-[#475569] px-2 py-0.5 text-[10px] font-medium">
                              Đã có trong lịch
                            </span>
                          )}
                        </div>
                        <div className="font-heading font-bold text-sm text-[#0F172A] truncate mt-0.5">{p.name}</div>
                        <div className="text-xs text-[#475569] truncate">{p.addr} · {p.price}</div>
                      </div>
                      <span className="inline-flex items-center justify-center rounded-xl bg-[#0D9488] text-white px-3 py-1.5 text-xs font-semibold flex-shrink-0">
                        {pickerState.mode === "replace" ? "Chọn đổi" : "Thêm"}
                      </span>
                    </button>
                  );
                })}
                {pickerCandidates.length === 0 && (
                  <p className="text-center text-sm text-[#475569] py-8">Không tìm thấy địa điểm phù hợp. Thử bấm "+ Tự nhập điểm mới" ở góc trên nha!</p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ───────── MODAL: ĐIỂM XUẤT PHÁT / KHÁCH SẠN ───────── */}
      {showStartModal && (
        <div className="fixed inset-0 z-[1000] bg-slate-900/50 flex items-center justify-center p-4" onClick={() => setShowStartModal(false)}>
          <div className="bg-white w-full max-w-md rounded-[18px] border border-[#E2E8F0] shadow-cardhover p-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-heading font-bold text-base text-[#0F172A]">🏨 Chọn khách sạn / điểm xuất phát</h3>
              <button type="button" onClick={() => setShowStartModal(false)} className="text-[#94A3B8] hover:text-[#0F172A]">
                <Icon name="X" size={18} />
              </button>
            </div>
            <div className="space-y-2">
              {START_PRESETS.map((sp) => (
                <button
                  key={sp.name}
                  type="button"
                  onClick={() => {
                    setTrip((prev) => ({ ...prev, startPoint: sp }));
                    setShowStartModal(false);
                    showToast(`🏨 Đã đổi điểm xuất phát: ${sp.name}`);
                  }}
                  className={`w-full text-left rounded-xl border p-3 text-sm transition flex items-center justify-between ${
                    trip.startPoint.name === sp.name
                      ? "bg-[#F0FDFA] border-[#0D9488] text-[#0D9488] font-semibold"
                      : "bg-white border-[#E2E8F0] hover:border-slate-300 text-[#0F172A]"
                  }`}
                >
                  <span>{sp.name}</span>
                  {trip.startPoint.name === sp.name && <Icon name="Check" size={16} />}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ───────── MODAL: CHIA SẺ LỊCH TRÌNH ───────── */}
      {showShareModal && (
        <div className="fixed inset-0 z-[1000] bg-slate-900/50 flex items-center justify-center p-4" onClick={() => setShowShareModal(false)}>
          <div className="bg-white w-full max-w-lg rounded-[18px] border border-[#E2E8F0] shadow-cardhover p-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-heading font-bold text-base text-[#0F172A]">🔗 Chia sẻ lịch trình cùng nhóm</h3>
              <button type="button" onClick={() => setShowShareModal(false)} className="text-[#94A3B8] hover:text-[#0F172A]">
                <Icon name="X" size={18} />
              </button>
            </div>
            <p className="text-xs text-[#475569] mb-3">
              Sao chép tóm tắt lộ trình kèm giờ đi và dự toán ngân sách để gửi nhanh qua Zalo hoặc Messenger cho bạn đồng hành.
            </p>
            <textarea
              readOnly
              rows={8}
              value={buildShareText()}
              className="w-full rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3 text-xs text-[#0F172A] tabular-nums outline-none"
            />
            <div className="mt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowShareModal(false)}
                className="rounded-xl border border-[#E2E8F0] px-4 py-2 text-xs font-semibold text-[#475569]"
              >
                Đóng
              </button>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(buildShareText());
                  showToast("📋 Đã sao chép toàn bộ lịch trình vào bộ nhớ tạm!");
                  setShowShareModal(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white px-4 py-2 text-xs font-semibold"
              >
                <Icon name="Copy" size={14} />
                Sao chép lịch trình
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ───────── MODAL: THƯ VIỆN ẢNH ĐỊA ĐIỂM ───────── */}
      {galleryPlace && (
        <div className="fixed inset-0 z-[1000] bg-slate-900/75 flex items-center justify-center p-4" onClick={() => setGalleryPlace(null)}>
          <div className="bg-white w-full max-w-2xl rounded-[18px] overflow-hidden shadow-cardhover" onClick={(e) => e.stopPropagation()}>
            <div className="px-5 py-3.5 border-b border-[#E2E8F0] flex items-center justify-between">
              <div>
                <h3 className="font-heading font-bold text-base text-[#0F172A]">{galleryPlace.name}</h3>
                <p className="text-xs text-[#475569]">{galleryPlace.addr} · {galleryPlace.open || "07:00-21:00"}</p>
              </div>
              <button type="button" onClick={() => setGalleryPlace(null)} className="p-1.5 rounded-full hover:bg-slate-100 text-[#475569]">
                <Icon name="X" size={18} />
              </button>
            </div>
            <div className="p-4 grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-[65vh] overflow-y-auto">
              {getPlacePhotos(galleryPlace).map((src, i) => (
                <img key={i} src={src} alt={`${galleryPlace.name} ${i + 1}`} className="w-full h-40 object-cover rounded-[12px] border border-[#E2E8F0]" />
              ))}
            </div>
            {galleryPlace.desc && (
              <div className="px-5 pb-4 text-xs text-[#475569]">{galleryPlace.desc}</div>
            )}
          </div>
        </div>
      )}

      {/* ───────── TOAST NOTIFICATION ───────── */}
      {toastMsg && (
        <div className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-[1100] bg-[#0F172A] text-white px-4 py-2.5 rounded-full text-xs sm:text-sm font-medium shadow-cardhover flex items-center gap-2 whitespace-nowrap">
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
}

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
          <div className="bg-white rounded-[14px] border border-[#E2E8F0] shadow-card p-6 max-w-md w-full text-center">
            <h2 className="font-heading font-bold text-lg text-[#0F172A]">Đã xảy ra sự cố tải giao diện</h2>
            <p className="text-sm text-[#475569] mt-2">{String(this.state.error?.message || this.state.error)}</p>
            <button
              type="button"
              onClick={() => { localStorage.removeItem(STORAGE_KEY); location.reload(); }}
              className="mt-4 rounded-xl bg-[#0D9488] text-white px-4 py-2 text-sm font-semibold"
            >
              Tải lại trang
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <AppErrorBoundary>
    <TravelPlannerApp />
  </AppErrorBoundary>
);
