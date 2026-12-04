/* Quản lý Đăng nhập & Lưu trữ dữ liệu riêng cho từng người dùng (Hybrid Local + Supabase Cloud) */
(() => {
  "use strict";
  const USERS_KEY = "dalat-users-v1";
  const SESSION_KEY = "dalat-session-v1";
  const CLOUD_CFG_KEY = "dalat-cloud-cfg-v1";
  const PLAN_PREFIX = "dalat-plan-v2:";

  const SQL_SNIPPET = `-- Chạy lệnh này 1 lần trong mục SQL Editor của Supabase:
create table if not exists public.user_plans (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  plan_data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.user_plans enable row level security;
create policy "Moi nguoi chi doc ghi lich trinh cua minh"
  on public.user_plans for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);`;

  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];

  // ───────── Crypto hash (SHA-256 + fallback) ─────────
  async function hashPass(pass, salt) {
    const raw = salt + "::" + pass;
    if (window.crypto?.subtle) {
      const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw));
      return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
    }
    let h = 2166136261;
    for (let i = 0; i < raw.length; i++) { h ^= raw.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0).toString(16);
  }

  // ───────── Cloud (Supabase) helper ─────────
  let sb = null;
  function getCloudConfig() {
    try {
      const saved = JSON.parse(localStorage.getItem(CLOUD_CFG_KEY) || "null");
      if (saved?.url && saved?.key) return saved;
    } catch (e) {}
    if (window.APP_CONFIG?.supabaseUrl && window.APP_CONFIG?.supabaseAnonKey) {
      return { url: window.APP_CONFIG.supabaseUrl, key: window.APP_CONFIG.supabaseAnonKey };
    }
    return null;
  }
  function initSupabase() {
    const cfg = getCloudConfig();
    if (!cfg || !window.supabase?.createClient) { sb = null; return null; }
    try { sb = window.supabase.createClient(cfg.url, cfg.key); return sb; } catch (e) { sb = null; return null; }
  }

  // ───────── Local users registry ─────────
  function readUsers() {
    try { return JSON.parse(localStorage.getItem(USERS_KEY) || "{}"); } catch (e) { return {}; }
  }
  function writeUsers(u) { localStorage.setItem(USERS_KEY, JSON.stringify(u)); }
  function readSession() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY) || "null"); } catch (e) { return null; }
  }
  function writeSession(s) {
    if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
    else localStorage.removeItem(SESSION_KEY);
  }

  let currentSession = null;
  let authMode = "login";
  let saveTimer = null;
  let onChangeCb = null;

  function setSyncLabel(text) {
    const el = $("#sync-status");
    if (el) el.textContent = text;
  }

  function loadUserPlanLocal(userKey) {
    try {
      const raw = localStorage.getItem(PLAN_PREFIX + userKey);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  async function saveUserPlan(planData) {
    if (!currentSession) return;
    localStorage.setItem(PLAN_PREFIX + currentSession.userKey, JSON.stringify(planData));
    if (currentSession.mode === "cloud" && sb && currentSession.uid) {
      setSyncLabel("☁️ Đang lưu…");
      clearTimeout(saveTimer);
      saveTimer = setTimeout(async () => {
        try {
          const { error } = await sb.from("user_plans").upsert({
            user_id: currentSession.uid,
            display_name: currentSession.displayName,
            plan_data: planData,
            updated_at: new Date().toISOString()
          });
          setSyncLabel(error ? "⚠️ Lưu trên máy" : "☁️ Đã đồng bộ");
        } catch (e) { setSyncLabel("⚠️ Lưu trên máy"); }
      }, 650);
    } else {
      setSyncLabel(currentSession.mode === "guest" ? "Chế độ Khách" : "✓ Đã lưu riêng");
    }
  }

  function encodePlanCode(planData) {
    const bytes = new TextEncoder().encode(JSON.stringify(planData));
    let bin = "";
    bytes.forEach(b => bin += String.fromCharCode(b));
    return "DL1:" + btoa(bin);
  }
  function decodePlanCode(code) {
    const clean = code.trim().replace(/^DL1:/, "");
    const bin = atob(clean);
    const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  }

  // ───────── UI: Auth Modal ─────────
  function updateAuthUI() {
    const cloud = !!getCloudConfig();
    $$(".auth-tab").forEach(b => b.classList.toggle("active", b.dataset.authMode === authMode));
    $("#wrap-name").classList.toggle("hidden", authMode !== "signup");
    $("#lbl-user").textContent = cloud ? "Email đăng nhập (Cloud)" : "Tên đăng nhập (hoặc Email)";
    $("#a-user").type = cloud ? "email" : "text";
    $("#a-user").placeholder = cloud ? "vd: ban@gmail.com" : "vd: minhanh";
    $("#a-pass").minLength = cloud ? 6 : 4;
    $("#a-pass").placeholder = cloud ? "Tối thiểu 6 ký tự" : "Tối thiểu 4 ký tự";
    $("#a-submit").textContent = authMode === "signup" ? "✨ Tạo tài khoản & bắt đầu" : "Vào lịch trình của tôi";
    $("#auth-err").classList.add("hidden");

    const cfg = getCloudConfig();
    $("#c-url").value = cfg?.url || "";
    $("#c-key").value = cfg?.key || "";

    const users = Object.values(readUsers());
    if (!cloud && users.length) {
      $("#saved-users-box").classList.remove("hidden");
      $("#saved-users-list").innerHTML = users.map(u => {
        const ini = (u.displayName || u.username)[0].toUpperCase();
        return `<button type="button" class="user-chip" data-pick-user="${u.username}">
          <span class="avatar" style="width:20px;height:20px;font-size:10.5px">${ini}</span>
          <span>${u.displayName} <small class="muted">(@${u.username})</small></span>
        </button>`;
      }).join("");
      $$("[data-pick-user]").forEach(b => b.onclick = () => {
        authMode = "login";
        updateAuthUI();
        $("#a-user").value = b.dataset.pickUser;
        $("#a-pass").value = "";
        $("#a-pass").focus();
      });
    } else {
      $("#saved-users-box").classList.add("hidden");
    }
  }

  function showError(msg) {
    const el = $("#auth-err");
    el.textContent = msg;
    el.classList.remove("hidden");
  }

  function updateHeaderPill() {
    const s = currentSession;
    const name = s ? s.displayName : "Đăng nhập";
    const ini = (name[0] || "U").toUpperCase();
    $("#top-avatar").textContent = ini;
    $("#top-user").textContent = name;
    setSyncLabel(!s ? "Chưa đăng nhập" : s.mode === "cloud" ? "☁️ Đã đồng bộ" : s.mode === "guest" ? "Chế độ Khách" : "✓ Đã lưu riêng");
  }

  async function activateSession(session, planOverride = null) {
    currentSession = session;
    writeSession(session);
    updateHeaderPill();
    $("#auth-modal").classList.add("hidden");
    $("#account-modal").classList.add("hidden");

    let planData = planOverride ?? loadUserPlanLocal(session.userKey);
    if (session.mode === "cloud" && sb && session.uid && !planOverride) {
      setSyncLabel("☁️ Đang tải…");
      try {
        const { data } = await sb.from("user_plans").select("plan_data").eq("user_id", session.uid).maybeSingle();
        if (data?.plan_data && Object.keys(data.plan_data).length) {
          planData = data.plan_data;
          localStorage.setItem(PLAN_PREFIX + session.userKey, JSON.stringify(planData));
        }
        setSyncLabel("☁️ Đã đồng bộ");
      } catch (e) { setSyncLabel("⚠️ Đang dùng bản lưu máy"); }
    }
    if (onChangeCb) onChangeCb(session, planData);
  }

  function openAuthModal(defaultMode = "login") {
    authMode = defaultMode;
    updateAuthUI();
    $("#auth-modal").classList.remove("hidden");
    setTimeout(() => $("#a-user").focus(), 60);
  }

  function openAccountModal() {
    if (!currentSession) return openAuthModal("login");
    const s = currentSession;
    $("#acc-avatar").textContent = (s.displayName[0] || "U").toUpperCase();
    $("#acc-name").textContent = s.displayName + (s.username ? ` (@${s.username})` : "");
    $("#acc-mode").textContent = s.mode === "cloud"
      ? "☁️ Tài khoản Cloud (đồng bộ đa thiết bị)"
      : s.mode === "guest"
      ? "👀 Chế độ Khách trên trình duyệt này"
      : "🔒 Tài khoản riêng trên trình duyệt này";
    $("#import-box").classList.add("hidden");
    $("#account-modal").classList.remove("hidden");
  }

  async function handleSubmit(ev) {
    ev.preventDefault();
    const rawUser = $("#a-user").value.trim();
    const rawName = $("#a-name").value.trim();
    const pass = $("#a-pass").value;
    const uname = rawUser.toLowerCase();
    if (!uname || pass.length < 4) return showError("Vui lòng nhập tên đăng nhập và mật khẩu tối thiểu 4 ký tự.");

    initSupabase();
    if (sb) {
      // Cloud mode via Supabase Auth
      $("#a-submit").disabled = true;
      try {
        if (authMode === "signup") {
          const { data, error } = await sb.auth.signUp({
            email: uname,
            password: pass,
            options: { data: { display_name: rawName || rawUser.split("@")[0] } }
          });
          if (error) throw error;
          if (!data.session) {
            showError("Đã gửi email xác nhận! Hãy mở email bấm xác nhận (hoặc tắt Confirm Email trong Supabase Auth) rồi đăng nhập.");
            return;
          }
          const u = data.user;
          await activateSession({
            mode: "cloud", uid: u.id, username: u.email,
            displayName: u.user_metadata?.display_name || rawName || u.email.split("@")[0],
            userKey: "cloud:" + u.id
          });
        } else {
          const { data, error } = await sb.auth.signInWithPassword({ email: uname, password: pass });
          if (error) throw error;
          const u = data.user;
          await activateSession({
            mode: "cloud", uid: u.id, username: u.email,
            displayName: u.user_metadata?.display_name || u.email.split("@")[0],
            userKey: "cloud:" + u.id
          });
        }
      } catch (err) {
        showError("Lỗi Cloud: " + (err.message || err));
      } finally {
        $("#a-submit").disabled = false;
      }
      return;
    }

    // Local multi-account mode
    const users = readUsers();
    if (authMode === "signup") {
      if (users[uname]) return showError("Tên đăng nhập này đã tồn tại! Hãy chuyển qua tab Đăng nhập hoặc chọn tên khác.");
      const salt = Math.random().toString(36).slice(2, 10);
      const passHash = await hashPass(pass, salt);
      const displayName = rawName || rawUser;
      users[uname] = { username: uname, displayName, salt, passHash, createdAt: Date.now() };
      writeUsers(users);
      await activateSession({ mode: "local", username: uname, displayName, userKey: "local:" + uname });
    } else {
      const u = users[uname];
      if (!u) return showError("Chưa có tài khoản \"" + rawUser + "\". Bấm tab \"Tạo tài khoản\" để đăng ký mới nhé!");
      const check = await hashPass(pass, u.salt);
      if (check !== u.passHash) return showError("Mật khẩu chưa đúng, vui lòng thử lại.");
      await activateSession({ mode: "local", username: u.username, displayName: u.displayName, userKey: "local:" + u.username });
    }
  }

  async function logout() {
    if (currentSession?.mode === "cloud" && sb) {
      try { await sb.auth.signOut(); } catch (e) {}
    }
    currentSession = null;
    writeSession(null);
    updateHeaderPill();
    $("#account-modal").classList.add("hidden");
    $("#a-pass").value = "";
    openAuthModal("login");
  }

  function bindEvents(getPlanFn, applyImportedPlanFn, toastFn) {
    $$(".auth-tab").forEach(b => b.onclick = () => { authMode = b.dataset.authMode; updateAuthUI(); });
    $("#auth-form").onsubmit = handleSubmit;
    $("#a-guest").onclick = () => activateSession({ mode: "guest", username: "", displayName: "Khách", userKey: "guest" });
    $("#btn-account").onclick = openAccountModal;
    $("#acc-close").onclick = () => $("#account-modal").classList.add("hidden");
    $("#acc-switch").onclick = () => { $("#account-modal").classList.add("hidden"); $("#a-pass").value = ""; openAuthModal("login"); };
    $("#acc-logout").onclick = logout;

    $("#btn-export-code").onclick = () => {
      const code = encodePlanCode(getPlanFn());
      navigator.clipboard?.writeText(code).then(
        () => toastFn("📤 Đã sao chép mã lịch trình! Hãy gửi qua Zalo/Messenger để mở trên máy khác."),
        () => prompt("Sao chép mã lịch trình này:", code)
      );
    };
    $("#btn-toggle-import").onclick = () => $("#import-box").classList.toggle("hidden");
    $("#btn-do-import").onclick = () => {
      try {
        const data = decodePlanCode($("#import-text").value);
        if (!data || !Array.isArray(data.plan)) throw new Error("Mã không hợp lệ");
        applyImportedPlanFn(data);
        $("#account-modal").classList.add("hidden");
        toastFn("📥 Đã nhập lịch trình thành công vào tài khoản của bạn!");
      } catch (e) {
        toastFn("⚠️ Mã lịch trình không đúng định dạng, hãy kiểm tra lại.");
      }
    };

    $("#c-save").onclick = () => {
      const url = $("#c-url").value.trim(), key = $("#c-key").value.trim();
      if (!url || !key) return showError("Vui lòng nhập đủ Supabase Project URL và Anon Key.");
      localStorage.setItem(CLOUD_CFG_KEY, JSON.stringify({ url, key }));
      initSupabase();
      updateAuthUI();
      toastFn("☁️ Đã bật kết nối Supabase Cloud!");
    };
    $("#c-clear").onclick = () => {
      localStorage.removeItem(CLOUD_CFG_KEY);
      sb = null;
      updateAuthUI();
      toastFn("Đã chuyển về chế độ Tài khoản trên trình duyệt.");
    };
    $("#c-sql").onclick = () => {
      navigator.clipboard?.writeText(SQL_SNIPPET).then(
        () => toastFn("📋 Đã copy lệnh SQL tạo bảng user_plans! Dán vào Supabase SQL Editor và bấm Run."),
        () => prompt("Copy lệnh SQL sau vào Supabase SQL Editor:", SQL_SNIPPET)
      );
    };
  }

  async function init({ onSession, getPlan, applyPlan, toast }) {
    onChangeCb = onSession;
    initSupabase();
    bindEvents(getPlan, applyPlan, toast);

    // Khôi phục phiên đăng nhập cũ nếu có
    if (sb) {
      try {
        const { data } = await sb.auth.getSession();
        if (data?.session?.user) {
          const u = data.session.user;
          await activateSession({
            mode: "cloud", uid: u.id, username: u.email,
            displayName: u.user_metadata?.display_name || u.email.split("@")[0],
            userKey: "cloud:" + u.id
          });
          return;
        }
      } catch (e) {}
    }

    const saved = readSession();
    if (saved && saved.mode !== "cloud") {
      await activateSession(saved);
    } else {
      // Lần đầu mở app → yêu cầu Đăng nhập / Tạo tài khoản riêng
      const users = Object.keys(readUsers());
      openAuthModal(users.length ? "login" : "signup");
    }
  }

  window.DalatAuth = { init, saveUserPlan, getSession: () => currentSession, openAuthModal };
})();
