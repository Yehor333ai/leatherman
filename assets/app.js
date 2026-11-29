/* ПОЛІГОН // ПЛАН — кабінет планування випробувань
 * Статичний застосунок для GitHub Pages. Дані зберігаються в localStorage.
 */
(() => {
  "use strict";

  const STORE_KEY = "poligon-plan-v1";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const uid = () => Math.random().toString(36).slice(2, 10);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pad = (n) => String(n).padStart(2, "0");
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseIso = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const toMin = (t) => { if (!t) return null; const [h, m] = t.split(":").map(Number); return h * 60 + m; };

  const MONTHS = ["Січень", "Лютий", "Березень", "Квітень", "Травень", "Червень", "Липень", "Серпень", "Вересень", "Жовтень", "Листопад", "Грудень"];
  const MONTHS_GEN = ["січня", "лютого", "березня", "квітня", "травня", "червня", "липня", "серпня", "вересня", "жовтня", "листопада", "грудня"];
  const WEEKDAYS = ["неділя", "понеділок", "вівторок", "середа", "четвер", "пʼятниця", "субота"];
  const STATUS = { planned: "Заплановано", confirmed: "Підтверджено", done: "Виконано", cancelled: "Скасовано" };
  const PRIORITY = { normal: "Звичайний", high: "Високий", critical: "Критичний" };
  const RESULT = { "": "—", ok: "Успіх", partial: "Частково", fail: "Відмова" };
  const ROLE_CLASS = { senior: "role-senior", pilot: "role-pilot", tuner: "role-tuner", chirp: "role-chirp" };

  const CODE_A = ["ГРАНІТ", "ЯСТРУБ", "СТЕП", "БЕРКУТ", "ГРІМ", "ВІТЕР", "КРЕМІНЬ", "СИЧ", "ЯВІР", "ОРЕЛ", "ДНІПРО", "ШЕРШЕНЬ", "ТАЙФУН", "КОБЗА", "СОКІЛ", "БУРЯ"];

  /* ---------- SEED ---------- */
  function seed() {
    const positions = [
      { id: "senior", name: "Старший" },
      { id: "pilot", name: "Пілот" },
      { id: "tuner", name: "Налаштувальник" },
      { id: "chirp", name: "Чвіркатель" },
    ];
    const aircraft = ["FPV 7\"", "FPV 10\"", "FPV 13\"", "Мультикоптер-розвідник", "Гексакоптер-бомбер", "Літаюче крило", "Літак-розвідник", "Ударний БпЛА літакового типу", "VTOL"].map((name) => ({ id: uid(), name }));
    const engines = ["Електро BLDC 2207", "Електро BLDC 2810", "Електро BLDC 4114", "ДВЗ 2-тактний", "ДВЗ 4-тактний", "Турбореактивний", "Гібрид"].map((name) => ({ id: uid(), name }));
    const launchers = seedLaunchers();
    const equipment = ["Відеопередавач 5.8 ГГц", "Відеопередавач 1.2 ГГц", "Цифровий відеолінк", "Тепловізійна камера", "Денна камера з зумом", "Модуль ELRS", "Ретранслятор", "Система скиду", "GNSS-модуль / антиджам", "Автопілот / польотний контролер", "АКБ Li-Ion 6S", "Модуль автонаведення"].map((name) => ({ id: uid(), name }));
    // Умовні навчальні точки (замініть на свої)
    const ranges = [
      { name: "ТОЧКА-01 «Ліс»", region: "Житомирська обл.", lat: 50.62, lng: 28.42 },
      { name: "ТОЧКА-02 «Поле»", region: "Київська обл.", lat: 50.05, lng: 30.12 },
      { name: "ТОЧКА-03 «Озеро»", region: "Рівненська обл.", lat: 51.12, lng: 26.05 },
      { name: "ТОЧКА-04 «Яр»", region: "Полтавська обл.", lat: 49.71, lng: 33.88 },
      { name: "ТОЧКА-05 «Пагорб»", region: "Хмельницька обл.", lat: 49.48, lng: 26.62 },
      { name: "ТОЧКА-06 «Карпати»", region: "Львівська обл.", lat: 49.05, lng: 23.62 },
      { name: "ТОЧКА-07 «Степ»", region: "Кіровоградська обл.", lat: 48.31, lng: 31.72 },
      { name: "ТОЧКА-08 «Болото»", region: "Чернігівська обл.", lat: 51.23, lng: 31.65 },
    ].map((r) => ({ id: uid(), note: "", radius: 2, ...r }));
    const people = [
      { name: "Коваленко Андрій", callsign: "ГРІМ", position: "senior" },
      { name: "Шевчук Максим", callsign: "ЛИС", position: "pilot" },
      { name: "Бондар Олег", callsign: "ЦИФРА", position: "tuner" },
      { name: "Мельник Ігор", callsign: "ЧИЖ", position: "chirp" },
      { name: "Ткаченко Дмитро", callsign: "ВОРОН", position: "pilot" },
    ].map((p) => ({ id: uid(), phone: "", unit: "", ...p }));

    const today = new Date();
    const d1 = new Date(today); d1.setDate(today.getDate() + 2);
    const d2 = new Date(today); d2.setDate(today.getDate() + 6);
    const sessions = [
      {
        id: uid(), title: "ОП-ГРАНІТ-01", date: iso(d1), start: "07:30", end: "15:00", rangeId: ranges[1].id, status: "confirmed", priority: "high",
        freq: "5.8G R4 / ELRS 868", weather: "вітер Пн 3 м/с", ceiling: 250,
        items: [
          { aircraftId: aircraft[1].id, engineId: engines[1].id, equipmentId: equipment[2].id, qty: 3, result: "" },
          { aircraftId: aircraft[1].id, engineId: engines[1].id, equipmentId: equipment[5].id, qty: 2, result: "" },
        ],
        crew: [
          { personId: people[0].id, role: "senior" }, { personId: people[1].id, role: "pilot" },
          { personId: people[2].id, role: "tuner" }, { personId: people[3].id, role: "chirp" },
        ],
        checklist: defaultChecklist(),
        notes: "Перевірка дальності цифрового лінку та стабільності ELRS на дистанції 5–8 км.",
      },
      {
        id: uid(), title: "ОП-БЕРКУТ-02", date: iso(d2), start: "09:00", end: "18:00", rangeId: ranges[0].id, status: "planned", priority: "normal",
        freq: "", weather: "", ceiling: 400,
        items: [{ aircraftId: aircraft[5].id, engineId: engines[2].id, equipmentId: equipment[3].id, qty: 1, result: "" }],
        crew: [{ personId: people[0].id, role: "senior" }, { personId: people[4].id, role: "pilot" }],
        checklist: defaultChecklist(),
        notes: "Обліт крила з тепловізором, калібрування автопілота.",
      },
    ];
    sessions[0].items.forEach((i) => (i.launcherId = launchers[0].id));
    sessions[1].items[0].launcherId = launchers[2].id;
    return { version: 1, positions, aircraft, engines, launchers, equipment, ranges, people, sessions };
  }
  function seedLaunchers() {
    return ["Ручний запуск", "Зліт із землі (мультиротор)", "Катапульта пневматична", "Катапульта гумова (банджі)", "Пускова рейка", "Вертикальний зліт (VTOL)", "Пускова на автомобілі"].map((name) => ({ id: uid(), name }));
  }

  function defaultChecklist() {
    return ["Погодити виліт / зону", "АКБ заряджені", "Пульти та окуляри перевірені", "Запасні гвинти та ЗІП", "Аптечка / турнікети", "Генератор / пальне", "Зв'язок із старшим полігону"].map((t) => ({ t, done: false }));
  }

  /* ---------- STATE ---------- */
  let S;
  function load() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      S = raw ? JSON.parse(raw) : seed();
    } catch { S = seed(); }
    normalize();
    save();
  }
  function normalize() {
    if (!Array.isArray(S.launchers)) S.launchers = seedLaunchers();
    for (const k of ["positions", "aircraft", "engines", "launchers", "equipment", "ranges", "people", "sessions"]) S[k] = Array.isArray(S[k]) ? S[k] : [];
    S.sessions.forEach((s) => { s.items ||= []; s.crew ||= []; s.checklist ||= []; });
    S.ranges.forEach((r) => { r.lat = Number(r.lat) || 0; r.lng = Number(r.lng) || 0; });
  }
  function save(fromServer) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch { /* приватний режим */ }
    updateStatusbar();
    if (!fromServer) Sync.schedule();
  }

  /* ---------- SYNC З СЕРВЕРОМ (база даних на Render) ---------- */
  const Sync = (() => {
    const base = String(window.POLIGON_API || "").replace(/\/$/, "");
    const TOKEN_KEY = "poligon-token", VER_KEY = "poligon-server-version";
    let mode = "local"; // local | online | error | auth
    let version = Number(localStorage.getItem(VER_KEY)) || 0;
    let timer = null, pushing = false, dirty = false;
    const token = () => { try { return localStorage.getItem(TOKEN_KEY) || ""; } catch { return ""; } };
    const headers = () => ({ "Content-Type": "application/json", "X-Access-Token": token() });
    const setVer = (v) => { version = v; try { localStorage.setItem(VER_KEY, String(v)); } catch {} };

    function setMode(m, msg) {
      mode = m;
      const el = $("#syncState"); if (!el) return;
      const led = el.querySelector(".led");
      led.className = "led" + (m === "online" ? "" : m === "local" ? " off" : " err");
      el.querySelector("span:last-child").textContent = msg || { online: "БД: онлайн", local: "БД: локально", error: "БД: помилка", auth: "БД: потрібен ключ" }[m];
      const ft = $("#footNote"); if (ft) ft.textContent = m === "online" ? "Дані зберігаються у спільній базі даних на сервері (+ копія в браузері)." : "Дані зберігаються локально у браузері. Для передачі — Експорт/Імпорт JSON.";
      el.title = m === "local" ? "Сервер не підключено — дані лише в цьому браузері" : m === "auth" ? "Натисніть, щоб ввести ключ доступу" : "Спільна база даних";
    }
    function askToken() {
      const t = prompt("Ключ доступу до бази даних (ACCESS_TOKEN):", token());
      if (t === null) return false;
      try { localStorage.setItem(TOKEN_KEY, t.trim()); } catch {}
      return true;
    }
    function applyServer(st) {
      S = st.data; normalize(); setVer(st.version); save(true); render();
    }
    async function pull(initial) {
      const r = await fetch(`${base}/api/state${initial ? "" : `?since=${version}`}`, { headers: headers() });
      if (r.status === 401) { setMode("auth"); return false; }
      if (!r.ok) throw new Error(r.status);
      const st = await r.json();
      if (st.unchanged) return true;
      if (!st.data) { setVer(st.version); dirty = true; await push(); return true; } // порожня БД — заливаємо поточні дані
      if (st.version !== version || initial) applyServer(st);
      return true;
    }
    async function push() {
      if (mode !== "online" && mode !== "error") return;
      if (pushing) { dirty = true; return; }
      pushing = true; dirty = false;
      try {
        const r = await fetch(`${base}/api/state`, { method: "PUT", headers: headers(), body: JSON.stringify({ version, data: S }) });
        if (r.status === 409) { applyServer(await r.json()); toast("Дані оновлено з сервера — хтось змінив їх паралельно"); }
        else if (r.status === 401) setMode("auth");
        else if (!r.ok) throw new Error(r.status);
        else { setVer((await r.json()).version); setMode("online"); }
      } catch { setMode("error", "БД: немає зв'язку"); dirty = true; }
      finally { pushing = false; if (dirty && mode === "online") schedule(); }
    }
    function schedule() {
      if (mode === "local" || mode === "auth") return;
      clearTimeout(timer); timer = setTimeout(push, 500);
    }
    async function connect() {
      try {
        const h = await fetch(`${base}/api/health`, { cache: "no-store" });
        if (!h.ok) throw new Error("no api");
        const info = await h.json();
        if (!info.ok) throw new Error("no api");
        if (info.auth && !token() && !askToken()) { setMode("auth"); return; }
        setMode("online");
        if (!(await pull(true))) { if (askToken()) return connect(); return; }
        setInterval(() => { if (mode === "online" && !pushing && !timer_pending()) pull(false).catch(() => setMode("error", "БД: немає зв'язку")); }, 20000);
      } catch {
        setMode(base ? "error" : "local", base ? "БД: недоступна" : undefined);
      }
    }
    const timer_pending = () => dirty;
    return { connect, schedule, get mode() { return mode; }, retryAuth: () => { if (askToken()) connect(); } };
  })();
  const byId = (list, id) => S[list].find((x) => x.id === id);
  const posName = (id) => byId("positions", id)?.name || "—";
  const roleTag = (id) => `<span class="tag ${ROLE_CLASS[id] || ""}">${esc(posName(id))}</span>`;
  const personLabel = (p) => (p ? `${p.callsign ? p.callsign + " · " : ""}${p.name}` : "—");

  /* ---------- UI STATE ---------- */
  const now = new Date();
  let viewYear = now.getFullYear(), viewMonth = now.getMonth();
  let selDate = iso(now);
  let editing = null; // session draft

  /* ---------- TOAST ---------- */
  let toastT;
  function toast(msg) {
    const t = $("#toast"); t.textContent = msg; t.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(() => (t.hidden = true), 2200);
  }

  /* ---------- CLOCK & STATUS ---------- */
  function tick() {
    const d = new Date();
    const f = (tz) => d.toLocaleTimeString("uk-UA", { timeZone: tz, hour12: false });
    $("#clockKyiv").textContent = f("Europe/Kyiv");
    $("#clockZulu").textContent = f("UTC") + "Z";
  }
  function updateStatusbar() {
    const t = iso(new Date());
    const upcoming = S.sessions.filter((s) => s.date >= t && s.status !== "cancelled" && s.status !== "done").length;
    $("#sbSummary").textContent = `Виїздів попереду: ${upcoming} · Особовий склад: ${S.people.length} · Точок: ${S.ranges.length}`;
  }

  /* ---------- CONFLICTS ---------- */
  function overlaps(a, b) {
    if (a.date !== b.date) return false;
    const as = toMin(a.start) ?? 0, ae = toMin(a.end) ?? 1440, bs = toMin(b.start) ?? 0, be = toMin(b.end) ?? 1440;
    return as < be && bs < ae;
  }
  function conflictsFor(sess) {
    const out = [];
    if (sess.status === "cancelled") return out;
    const others = S.sessions.filter((o) => o.id !== sess.id && o.status !== "cancelled" && overlaps(o, sess));
    for (const o of others) {
      for (const c of sess.crew || []) {
        if (c.personId && (o.crew || []).some((x) => x.personId === c.personId)) {
          out.push(`${personLabel(byId("people", c.personId))} вже задіяний у «${o.title}» (${o.start}–${o.end})`);
        }
      }
      if (o.rangeId && o.rangeId === sess.rangeId) out.push(`Точка «${byId("ranges", o.rangeId)?.name}» зайнята «${o.title}» (${o.start}–${o.end})`);
    }
    const ids = (sess.crew || []).map((c) => c.personId).filter(Boolean);
    if (new Set(ids).size !== ids.length) out.push("Один і той самий боєць доданий двічі");
    const roles = (sess.crew || []).map((c) => c.role);
    if (sess.crew?.length && !roles.includes("senior")) out.push("У розрахунку не призначено Старшого");
    return [...new Set(out)];
  }

  /* ---------- TABS ---------- */
  function switchTab(name) {
    $$(".tab").forEach((t) => t.classList.toggle("active", t.dataset.tab === name));
    $$(".view").forEach((v) => v.classList.toggle("active", v.id === "view-" + name));
    if (name === "map") initMap();
    render();
  }

  /* ---------- CALENDAR ---------- */
  function renderCalendar() {
    $("#calTitle").textContent = `${MONTHS[viewMonth]} ${viewYear}`;
    const filter = $("#calRangeFilter").value;
    const first = new Date(viewYear, viewMonth, 1);
    const startOffset = (first.getDay() + 6) % 7;
    const start = new Date(viewYear, viewMonth, 1 - startOffset);
    const todayIso = iso(new Date());
    let html = "";
    for (let i = 0; i < 42; i++) {
      const d = new Date(start); d.setDate(start.getDate() + i);
      const di = iso(d);
      const list = S.sessions.filter((s) => s.date === di && (!filter || s.rangeId === filter)).sort((a, b) => (a.start || "").localeCompare(b.start || ""));
      const hasConflict = list.some((s) => conflictsFor(s).length);
      const cls = ["day", d.getMonth() !== viewMonth && "other", di === todayIso && "today", di === selDate && "selected", (d.getDay() === 0 || d.getDay() === 6) && "weekend"].filter(Boolean).join(" ");
      const pills = list.slice(0, 2).map((s) => {
        const ac = [...new Set((s.items || []).map((i) => byId("aircraft", i.aircraftId)?.name).filter(Boolean))].join(", ");
        const rg = byId("ranges", s.rangeId)?.name || "";
        const crewN = (s.crew || []).length;
        return `<div class="pill ${s.status}" title="${esc(`${s.title}\n${ac}\n${rg}\nРозрахунок: ${crewN}`)}"><div class="p1"><span class="t">${esc(s.start || "")}</span>${esc(ac || s.title)}</div><div class="p2">${esc(rg)}${crewN ? ` · 👥${crewN}` : ""}</div></div>`;
      }).join("");
      const more = list.length > 2 ? `<div class="more">+${list.length - 2} ще</div>` : "";
      html += `<div class="${cls}" data-date="${di}"><div class="dnum"><span>${d.getDate()}</span>${hasConflict ? '<i class="warn-ico" title="Конфлікт">!</i>' : ""}</div>${pills}${more}</div>`;
    }
    $("#calGrid").innerHTML = html;
    renderDay();
  }

  function renderDay() {
    const d = parseIso(selDate);
    const qf = $("#quickForm");
    if (qf && qf.dataset.forDate !== selDate) { qf.date.value = selDate; qf.dataset.forDate = selDate; }
    $("#dayTitle").textContent = `${d.getDate()} ${MONTHS_GEN[d.getMonth()]}, ${WEEKDAYS[d.getDay()]}`;
    const list = S.sessions.filter((s) => s.date === selDate).sort((a, b) => (a.start || "").localeCompare(b.start || ""));
    if (!list.length) {
      $("#dayList").innerHTML = `<div class="empty">На цю дату виїздів немає.<br>Заповніть форму вище або двічі клікніть по даті.</div>`;
      return;
    }
    $("#dayList").innerHTML = list.map(sessionCard).join("");
  }

  function sessionCard(s) {
    const r = byId("ranges", s.rangeId);
    const items = (s.items || []).map((it) => {
      const a = byId("aircraft", it.aircraftId)?.name || "?";
      const e = byId("engines", it.engineId)?.name;
      const q = byId("equipment", it.equipmentId)?.name;
      const ln = byId("launchers", it.launcherId)?.name;
      return `<div><b>${esc(a)}</b>${it.qty > 1 ? " ×" + it.qty : ""}${ln ? ` · <span class="hint">🚀 ${esc(ln)}</span>` : ""}${e ? ` · <span class="hint">${esc(e)}</span>` : ""}${q ? ` → ${esc(q)}` : ""}${it.result ? ` <span class="badge ${it.result === "ok" ? "done" : it.result === "fail" ? "critical" : "high"}">${RESULT[it.result]}</span>` : ""}</div>`;
    }).join("") || "—";
    const crew = (s.crew || []).map((c) => { const p = byId("people", c.personId); return p ? `<div>${roleTag(c.role)} ${esc(personLabel(p))}</div>` : ""; }).join("") || "—";
    const cf = conflictsFor(s);
    const ck = s.checklist || [];
    const ckDone = ck.filter((c) => c.done).length;
    return `<div class="card ${s.status}">
      <div class="card-top">
        <div><div class="card-title">${esc(s.title)}</div><div class="card-meta">${esc(s.start || "--:--")}–${esc(s.end || "--:--")} · ${esc(r?.name || "точку не вказано")}${r?.region ? " · " + esc(r.region) : ""}</div></div>
        <div style="display:flex;flex-direction:column;gap:3px;align-items:flex-end"><span class="badge ${s.status}">${STATUS[s.status]}</span>${s.priority && s.priority !== "normal" ? `<span class="badge ${s.priority}">${PRIORITY[s.priority]}</span>` : ""}</div>
      </div>
      <dl>
        <dt>Борти</dt><dd>${items}</dd>
        <dt>Розрахунок</dt><dd>${crew}</dd>
        ${s.freq ? `<dt>Частоти</dt><dd>${esc(s.freq)}</dd>` : ""}
        ${s.ceiling ? `<dt>Стеля</dt><dd>${esc(s.ceiling)} м</dd>` : ""}
        ${s.weather ? `<dt>Погода</dt><dd>${esc(s.weather)}</dd>` : ""}
        ${s.notes ? `<dt>Задача</dt><dd>${esc(s.notes)}</dd>` : ""}
      </dl>
      ${ck.length ? `<div class="hint" style="margin-top:8px">Чек-лист: ${ckDone}/${ck.length}</div><div class="progress"><i style="width:${(ckDone / ck.length) * 100}%"></i></div>` : ""}
      ${cf.length ? `<div class="warnbox">${cf.map((x) => `<div>⚠ ${esc(x)}</div>`).join("")}</div>` : ""}
      <div class="card-actions">
        <button class="btn sm" data-act="edit" data-id="${s.id}">Редагувати</button>
        <button class="btn sm" data-act="brief" data-id="${s.id}">Розпорядження</button>
        <button class="btn sm ghost" data-act="dup" data-id="${s.id}" title="Копія на наступний день">Дублювати</button>
      </div>
    </div>`;
  }


  /* ---------- QUICK ADD ---------- */
  const NEW = "__new";
  function quickSelect(list, sel, empty, allowNew) {
    return options(list, sel, empty) + (allowNew ? `<option value="${NEW}">＋ додати новий…</option>` : "");
  }
  function fillQuick() {
    const f = $("#quickForm"); if (!f) return;
    const keep = { rangeId: f.rangeId.value, aircraftId: f.aircraftId.value, launcherId: f.launcherId.value };
    if (!S.ranges.some((r) => r.id === keep.rangeId)) keep.rangeId = S.ranges[0]?.id || "";
    f.rangeId.innerHTML = quickSelect("ranges", keep.rangeId, "— оберіть локацію —");
    f.aircraftId.innerHTML = quickSelect("aircraft", keep.aircraftId, "— тип ЛА —", true);
    f.launcherId.innerHTML = quickSelect("launchers", keep.launcherId, "— пускова —", true);
    $("#peopleList").innerHTML = S.people.map((p) => `<option value="${esc(personLabel(p))}">${esc(posName(p.position))}</option>`).join("");
    $$("#quickCrew select").forEach((sel) => { const v = sel.value; sel.innerHTML = posOptions(v); });
    if (!$("#quickCrew").children.length) ["senior", "pilot", "tuner", "chirp"].forEach(addQuickRow);
  }
  function addQuickRow(role) {
    const row = document.createElement("div");
    row.className = "q-row";
    row.innerHTML = `<select class="q-role">${posOptions(role)}</select><input class="q-name" list="peopleList" placeholder="Позивний або ПІБ" autocomplete="off"><button type="button" class="icon-btn" title="Прибрати">✕</button>`;
    $("#quickCrew").appendChild(row);
    return row;
  }
  function resolvePerson(text, role) {
    const v = text.trim(); if (!v) return null;
    const lc = v.toLowerCase();
    let p = S.people.find((x) => personLabel(x).toLowerCase() === lc || (x.callsign && x.callsign.toLowerCase() === lc) || x.name.toLowerCase() === lc);
    if (!p) {
      const m = v.match(/^([^·]+?)\s*·\s*(.+)$/);
      p = { id: uid(), name: m ? m[2] : v, callsign: m ? m[1].toUpperCase() : "", position: role, phone: "", unit: "" };
      S.people.push(p);
    }
    return p;
  }
  function quickDraft() {
    const f = $("#quickForm");
    const crew = $$("#quickCrew .q-row").map((r) => ({ name: r.querySelector(".q-name").value, role: r.querySelector(".q-role").value }))
      .map((c) => ({ personId: resolvePerson(c.name, c.role)?.id, role: c.role })).filter((c) => c.personId);
    return {
      id: null, title: genCode(), date: f.date.value || selDate, start: f.start.value || "08:00", end: f.end.value || "17:00",
      rangeId: f.rangeId.value, status: "planned", priority: "normal", freq: "", weather: "", ceiling: "", notes: "",
      items: [{ aircraftId: f.aircraftId.value === NEW ? "" : f.aircraftId.value, launcherId: f.launcherId.value === NEW ? "" : f.launcherId.value, engineId: "", equipmentId: "", qty: Number(f.qty.value) || 1, result: "" }],
      crew, checklist: defaultChecklist(),
    };
  }
  function bindQuick() {
    const f = $("#quickForm");
    f.addEventListener("change", (e) => {
      const sel = e.target;
      if (sel.value !== NEW) return;
      const key = sel.name === "aircraftId" ? "aircraft" : "launchers";
      const n = prompt(key === "aircraft" ? "Новий тип ЛА:" : "Нова пускова установка:");
      if (n && n.trim()) { const it = { id: uid(), name: n.trim() }; S[key].push(it); save(); fillQuick(); sel.value = it.id; }
      else sel.value = "";
    });
    $("#quickCrew").addEventListener("click", (e) => { if (e.target.closest(".icon-btn")) e.target.closest(".q-row").remove(); });
    $("#quickCrew").addEventListener("change", (e) => {
      if (!e.target.classList.contains("q-name")) return;
      const p = S.people.find((x) => personLabel(x) === e.target.value);
      if (p?.position) e.target.parentElement.querySelector(".q-role").value = p.position;
    });
    $("#quickAddRole").onclick = () => addQuickRow("pilot").querySelector(".q-name").focus();
    $("#quickMore").onclick = () => { const d = quickDraft(); save(); openSession(null, d.date, d); };
    f.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!f.rangeId.value) { toast("Оберіть локацію полігону"); f.rangeId.focus(); return; }
      if (!f.aircraftId.value || f.aircraftId.value === NEW) { toast("Оберіть тип ЛА"); f.aircraftId.focus(); return; }
      const d = quickDraft();
      d.id = uid();
      S.sessions.push(d);
      selDate = d.date; const dt = parseIso(selDate); viewYear = dt.getFullYear(); viewMonth = dt.getMonth();
      $$("#quickCrew .q-name").forEach((i) => (i.value = ""));
      save(); render();
      toast(`Додано: ${d.title} на ${d.date}`);
    });
  }

  /* ---------- SESSION DIALOG ---------- */
  const options = (list, sel, empty = "—") => `<option value="">${empty}</option>` + S[list].map((x) => `<option value="${x.id}" ${x.id === sel ? "selected" : ""}>${esc(x.name)}${x.region ? " — " + esc(x.region) : ""}</option>`).join("");
  const peopleOptions = (sel) => `<option value="">— оберіть —</option>` + [...S.people].sort((a, b) => (a.callsign || a.name).localeCompare(b.callsign || b.name)).map((p) => `<option value="${p.id}" ${p.id === sel ? "selected" : ""}>${esc(personLabel(p))}</option>`).join("");
  const posOptions = (sel) => S.positions.map((p) => `<option value="${p.id}" ${p.id === sel ? "selected" : ""}>${esc(p.name)}</option>`).join("");

  function genCode() {
    const w = CODE_A[Math.floor(Math.random() * CODE_A.length)];
    const n = pad(Math.floor(Math.random() * 99) + 1);
    return `ОП-${w}-${n}`;
  }

  function openSession(id, date, draft) {
    const src = id ? byId("sessions", id) : null;
    editing = src ? JSON.parse(JSON.stringify(src)) : draft || {
      id: null, title: genCode(), date: date || selDate, start: "08:00", end: "17:00", rangeId: S.ranges[0]?.id || "",
      status: "planned", priority: "normal", freq: "", weather: "", ceiling: "", notes: "",
      items: [{ aircraftId: "", engineId: "", launcherId: "", equipmentId: "", qty: 1, result: "" }], crew: [], checklist: defaultChecklist(),
    };
    const f = $("#sessionForm");
    $("#sessKicker").textContent = src ? "РЕДАГУВАННЯ" : "НОВИЙ ВИЇЗД";
    $("#sessHead").textContent = src ? src.title : "Планування випробувань";
    f.rangeId.innerHTML = options("ranges", editing.rangeId, "— оберіть точку —");
    for (const k of ["title", "date", "start", "end", "rangeId", "status", "priority", "freq", "weather", "ceiling", "notes"]) f[k].value = editing[k] ?? "";
    $("#btnDelSession").hidden = !src;
    renderItems(); renderCrew(); renderChecks();
    $("#sessionDlg").showModal();
  }

  function readForm() {
    const f = $("#sessionForm");
    for (const k of ["title", "date", "start", "end", "rangeId", "status", "priority", "freq", "weather", "ceiling", "notes"]) editing[k] = f[k].value.trim();
  }

  function renderItems() {
    $("#itemsBody").innerHTML = editing.items.map((it, i) => `<tr data-i="${i}">
      <td><select data-k="aircraftId">${options("aircraft", it.aircraftId)}</select></td>
      <td><select data-k="engineId">${options("engines", it.engineId)}</select></td>
      <td><select data-k="launcherId">${options("launchers", it.launcherId)}</select></td>
      <td><select data-k="equipmentId">${options("equipment", it.equipmentId)}</select></td>
      <td style="width:70px"><input type="number" min="1" data-k="qty" value="${esc(it.qty || 1)}"></td>
      <td style="width:120px"><select data-k="result">${Object.entries(RESULT).map(([k, v]) => `<option value="${k}" ${k === (it.result || "") ? "selected" : ""}>${v}</option>`).join("")}</select></td>
      <td style="width:32px"><button type="button" class="icon-btn" data-del="item" title="Прибрати">✕</button></td></tr>`).join("") || `<tr><td colspan="7" class="hint">Немає рядків</td></tr>`;
  }
  function renderCrew() {
    $("#crewBody").innerHTML = editing.crew.map((c, i) => `<tr data-i="${i}">
      <td><select data-k="personId">${peopleOptions(c.personId)}</select></td>
      <td style="width:220px"><select data-k="role">${posOptions(c.role)}</select></td>
      <td style="width:32px"><button type="button" class="icon-btn" data-del="crew" title="Прибрати">✕</button></td></tr>`).join("") || `<tr><td colspan="3" class="hint">Розрахунок не сформовано</td></tr>`;
    refreshCrewWarn();
  }
  function refreshCrewWarn() {
    readForm();
    const cf = conflictsFor(editing);
    const box = $("#crewWarn");
    box.hidden = !cf.length;
    box.innerHTML = cf.map((x) => `<div>⚠ ${esc(x)}</div>`).join("");
  }
  function renderChecks() {
    $("#checkList").innerHTML = editing.checklist.map((c, i) => `<div class="check ${c.done ? "done" : ""}" data-i="${i}">
      <input type="checkbox" data-k="done" ${c.done ? "checked" : ""}><input type="text" data-k="t" value="${esc(c.t)}">
      <button type="button" class="icon-btn" data-del="check">✕</button></div>`).join("");
  }

  function bindSessionDialog() {
    const dlg = $("#sessionDlg");
    const onRowChange = (arr) => (e) => {
      const tr = e.target.closest("[data-i]"); if (!tr) return;
      const k = e.target.dataset.k; if (!k) return;
      const row = editing[arr][+tr.dataset.i];
      row[k] = e.target.type === "checkbox" ? e.target.checked : e.target.type === "number" ? Number(e.target.value) : e.target.value;
      if (arr === "crew" && k === "personId") {
        const p = byId("people", row.personId);
        if (p?.position) { row.role = p.position; renderCrew(); return; }
      }
      if (arr === "checklist" && k === "done") tr.classList.toggle("done", row.done);
      if (arr === "crew") refreshCrewWarn();
    };
    $("#itemsBody").addEventListener("change", onRowChange("items"));
    $("#crewBody").addEventListener("change", onRowChange("crew"));
    $("#checkList").addEventListener("change", onRowChange("checklist"));
    $("#checkList").addEventListener("input", onRowChange("checklist"));
    dlg.addEventListener("click", (e) => {
      const del = e.target.dataset?.del; if (!del) return;
      const i = +e.target.closest("[data-i]").dataset.i;
      const map = { item: ["items", renderItems], crew: ["crew", renderCrew], check: ["checklist", renderChecks] }[del];
      editing[map[0]].splice(i, 1); map[1]();
    });
    $("#btnAddItem").onclick = () => {
      const last = editing.items[editing.items.length - 1];
      editing.items.push({ aircraftId: last?.aircraftId || "", engineId: last?.engineId || "", launcherId: last?.launcherId || "", equipmentId: "", qty: 1, result: "" });
      renderItems();
    };
    $("#btnAddCrew").onclick = () => {
      const used = new Set(editing.crew.map((c) => c.role));
      const role = ["senior", "pilot", "tuner", "chirp"].find((r) => !used.has(r)) || "pilot";
      editing.crew.push({ personId: "", role }); renderCrew();
    };
    $("#btnAddCheck").onclick = () => { editing.checklist.push({ t: "", done: false }); renderChecks(); $("#checkList .check:last-child input[type=text]").focus(); };
    $("#btnGenCode").onclick = () => { $("#sessionForm").title.value = genCode(); };
    ["date", "start", "end", "rangeId", "status"].forEach((k) => $("#sessionForm")[k].addEventListener("change", refreshCrewWarn));
    $("#btnDelSession").onclick = () => {
      if (!editing.id || !confirm(`Видалити виїзд «${editing.title}»?`)) return;
      S.sessions = S.sessions.filter((s) => s.id !== editing.id);
      save(); dlg.close(); render(); toast("Виїзд видалено");
    };
    dlg.addEventListener("close", () => {
      if (dlg.returnValue !== "save") return;
      readForm();
      editing.items = editing.items.filter((it) => it.aircraftId || it.equipmentId || it.engineId || it.launcherId);
      editing.crew = editing.crew.filter((c) => c.personId);
      editing.checklist = editing.checklist.filter((c) => c.t.trim());
      editing.ceiling = editing.ceiling ? Number(editing.ceiling) : "";
      if (editing.id) S.sessions = S.sessions.map((s) => (s.id === editing.id ? editing : s));
      else { editing.id = uid(); S.sessions.push(editing); }
      selDate = editing.date;
      const d = parseIso(selDate); viewYear = d.getFullYear(); viewMonth = d.getMonth();
      save(); render(); toast("Збережено");
    });
  }

  /* ---------- BRIEFING ---------- */
  function briefText(s) {
    const r = byId("ranges", s.rangeId);
    const d = parseIso(s.date);
    const L = [];
    L.push("═══════════════════════════════════════════");
    L.push("  ★ БРУСИЛІВСЬКІ КОВБАСИ ★");
    L.push(`  РОЗПОРЯДЖЕННЯ НА ВИЇЗД · ${s.title}`);
    L.push("═══════════════════════════════════════════");
    L.push(`ДАТА:      ${d.getDate()} ${MONTHS_GEN[d.getMonth()]} ${d.getFullYear()} (${WEEKDAYS[d.getDay()]})`);
    L.push(`ЧАС:       ${s.start || "--:--"} – ${s.end || "--:--"}`);
    L.push(`ТОЧКА:     ${r ? `${r.name}, ${r.region}` : "—"}`);
    if (r) L.push(`КООРД.:    ${r.lat.toFixed(5)}, ${r.lng.toFixed(5)}`);
    L.push(`СТАТУС:    ${STATUS[s.status]} · пріоритет: ${PRIORITY[s.priority || "normal"]}`);
    if (s.freq) L.push(`ЧАСТОТИ:   ${s.freq}`);
    if (s.ceiling) L.push(`СТЕЛЯ:     ${s.ceiling} м`);
    if (s.weather) L.push(`ПОГОДА:    ${s.weather}`);
    L.push("");
    L.push("── РОЗРАХУНОК ─────────────────────────────");
    (s.crew || []).forEach((c) => {
      const p = byId("people", c.personId); if (!p) return;
      L.push(`  [${posName(c.role).toUpperCase()}] ${p.callsign ? `«${p.callsign}» ` : ""}${p.name}${p.phone ? " · " + p.phone : ""}`);
    });
    if (!(s.crew || []).length) L.push("  —");
    L.push("");
    L.push("── БОРТИ / ВИРОБИ ─────────────────────────");
    (s.items || []).forEach((it, i) => {
      const a = byId("aircraft", it.aircraftId)?.name || "?";
      const e = byId("engines", it.engineId)?.name || "—";
      const q = byId("equipment", it.equipmentId)?.name || "—";
      L.push(`  ${i + 1}. ${a} ×${it.qty || 1}`);
      L.push(`     пуск:   ${byId("launchers", it.launcherId)?.name || "—"}`);
      L.push(`     двигун: ${e}`);
      L.push(`     тест:   ${q}${it.result ? `  [${RESULT[it.result]}]` : ""}`);
    });
    if (!(s.items || []).length) L.push("  —");
    if (s.notes) { L.push(""); L.push("── ЗАДАЧА ─────────────────────────────────"); L.push(s.notes); }
    if ((s.checklist || []).length) {
      L.push(""); L.push("── ЧЕК-ЛИСТ ───────────────────────────────");
      s.checklist.forEach((c) => L.push(`  [${c.done ? "x" : " "}] ${c.t}`));
    }
    const cf = conflictsFor(s);
    if (cf.length) { L.push(""); L.push("── УВАГА ──────────────────────────────────"); cf.forEach((x) => L.push("  ! " + x)); }
    L.push("");
    L.push(`Сформовано: ${new Date().toLocaleString("uk-UA", { timeZone: "Europe/Kyiv" })}`);
    return L.join("\n");
  }
  function openBrief(id) {
    $("#briefText").textContent = briefText(byId("sessions", id));
    $("#briefDlg").showModal();
  }

  /* ---------- MAP ---------- */
  let map, markers = {};
  function initMap() {
    if (map || !window.L) { setTimeout(() => map?.invalidateSize(), 50); return; }
    map = L.map("map", { zoomControl: true, attributionControl: true }).setView([48.9, 31.2], 6);
    L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
      maxZoom: 18, subdomains: "abcd",
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/">CARTO</a>',
    }).addTo(map);
    map.on("click", (e) => editRange(null, e.latlng));
    renderMarkers();
    setTimeout(() => map.invalidateSize(), 50);
  }
  function rangeUpcoming(rid) {
    const t = iso(new Date());
    return S.sessions.filter((s) => s.rangeId === rid && s.date >= t && s.status !== "cancelled").sort((a, b) => a.date.localeCompare(b.date));
  }
  function renderMarkers() {
    if (!map) return;
    Object.values(markers).forEach((m) => m.remove()); markers = {};
    S.ranges.forEach((r) => {
      const up = rangeUpcoming(r.id);
      const icon = L.divIcon({ className: "", html: `<div class="mk ${up.length ? "active" : ""}"></div>`, iconSize: [22, 22], iconAnchor: [11, 11] });
      const m = L.marker([r.lat, r.lng], { icon }).addTo(map);
      m.bindTooltip(r.name, { permanent: true, direction: "right", offset: [12, 0], className: "mk-label-tt" });
      m.bindPopup(`<b>${esc(r.name)}</b><br>${esc(r.region)}<br><span class="coords">${r.lat.toFixed(5)}, ${r.lng.toFixed(5)}</span>${r.note ? `<br>${esc(r.note)}` : ""}<br><br>${up.length ? up.slice(0, 5).map((s) => `${s.date} · ${esc(s.title)}`).join("<br>") : "Виїздів не заплановано"}`);
      if (r.radius) L.circle([r.lat, r.lng], { radius: r.radius * 1000, color: up.length ? "#7fbf3f" : "#c9a227", weight: 1, fillOpacity: 0.06, dashArray: "4 4" }).addTo(map).on("click", (e) => L.DomEvent.stopPropagation(e));
      markers[r.id] = m;
    });
  }
  function refreshMap() {
    if (!map) return;
    map.eachLayer((l) => { if (l instanceof L.Marker || l instanceof L.Circle) map.removeLayer(l); });
    markers = {};
    renderMarkers();
  }
  function renderRangeList() {
    $("#rangeList").innerHTML = S.ranges.map((r) => {
      const up = rangeUpcoming(r.id);
      return `<div class="li"><div class="main" data-fly="${r.id}"><div class="name">${esc(r.name)}</div><div class="sub">${esc(r.region)} · ${up.length ? `<span style="color:var(--green)">${up.length} виїзд(ів) попереду</span>` : "вільна"}</div><div class="coords">${r.lat.toFixed(4)}, ${r.lng.toFixed(4)} · R=${r.radius || 0} км</div></div>
      <button class="icon-btn edit" data-edit-range="${r.id}" title="Редагувати">✎</button><button class="icon-btn" data-del-range="${r.id}" title="Видалити">✕</button></div>`;
    }).join("") || `<div class="empty">Точок немає. Клікніть по карті.</div>`;
  }

  /* ---------- GENERIC DIALOG ---------- */
  function formDialog(title, fields, onSave) {
    $("#genTitle").textContent = title;
    $("#genBody").innerHTML = `<div class="form-grid">${fields.map((f) => `<label class="${f.span || "span2"}">${f.label}${f.type === "select"
      ? `<select name="${f.name}">${f.options.map(([v, t]) => `<option value="${v}" ${v === f.value ? "selected" : ""}>${esc(t)}</option>`).join("")}</select>`
      : `<input name="${f.name}" type="${f.type || "text"}" ${f.step ? `step="${f.step}"` : ""} ${f.required ? "required" : ""} value="${esc(f.value ?? "")}" placeholder="${esc(f.ph || "")}">`}</label>`).join("")}</div>`;
    const dlg = $("#genDlg");
    dlg.onclose = () => {
      if (dlg.returnValue !== "save") return;
      const data = Object.fromEntries(new FormData($("#genForm")));
      onSave(data);
    };
    dlg.showModal();
    $("#genBody input")?.focus();
  }

  function editRange(id, latlng) {
    const r = id ? byId("ranges", id) : { name: `ТОЧКА-${pad(S.ranges.length + 1)}`, region: "", lat: latlng?.lat ?? 49, lng: latlng?.lng ?? 31, note: "", radius: 2 };
    formDialog(id ? "Редагувати точку" : "Нова точка полігону", [
      { name: "name", label: "Назва / позначення", value: r.name, required: true, span: "span4" },
      { name: "region", label: "Область / район", value: r.region, ph: "напр. Київська обл." },
      { name: "radius", label: "Радіус зони, км", type: "number", step: "0.1", value: r.radius },
      { name: "lat", label: "Широта", type: "number", step: "any", value: r.lat.toFixed(5), required: true },
      { name: "lng", label: "Довгота", type: "number", step: "any", value: r.lng.toFixed(5), required: true },
      { name: "note", label: "Примітка (під'їзд, обмеження)", value: r.note, span: "span4" },
    ], (d) => {
      const obj = { ...r, ...d, lat: Number(d.lat), lng: Number(d.lng), radius: Number(d.radius) || 0 };
      if (id) S.ranges = S.ranges.map((x) => (x.id === id ? obj : x)); else S.ranges.push({ ...obj, id: uid() });
      save(); render(); toast("Точку збережено");
    });
  }

  /* ---------- PEOPLE ---------- */
  function renderPeople() {
    const q = $("#peopleSearch").value.trim().toLowerCase();
    const rf = $("#peopleRoleFilter").value;
    const t = iso(new Date());
    const rows = S.people
      .filter((p) => (!q || `${p.name} ${p.callsign} ${p.unit}`.toLowerCase().includes(q)) && (!rf || p.position === rf))
      .sort((a, b) => (a.callsign || a.name).localeCompare(b.callsign || b.name))
      .map((p) => {
        const mine = S.sessions.filter((s) => (s.crew || []).some((c) => c.personId === p.id));
        const next = mine.filter((s) => s.date >= t && s.status !== "cancelled").sort((a, b) => a.date.localeCompare(b.date))[0];
        return `<tr><td class="callsign">${esc(p.callsign || "—")}</td><td>${esc(p.name)}</td><td>${roleTag(p.position)}</td><td>${esc(p.unit || "—")}</td><td>${esc(p.phone || "—")}</td>
          <td>${mine.length}</td><td>${next ? `<a href="#" data-goto="${next.date}" style="color:var(--amber)">${next.date} · ${esc(next.title)}</a>` : '<span class="hint">—</span>'}</td>
          <td class="actions"><button class="icon-btn edit" data-edit-person="${p.id}">✎</button><button class="icon-btn" data-del-person="${p.id}">✕</button></td></tr>`;
      }).join("");
    $("#peopleBody").innerHTML = rows || `<tr><td colspan="8"><div class="empty">Нікого не знайдено</div></td></tr>`;
  }
  function editPerson(id) {
    const p = id ? byId("people", id) : { name: "", callsign: "", position: "pilot", phone: "", unit: "" };
    formDialog(id ? "Редагувати бійця" : "Новий боєць", [
      { name: "callsign", label: "Позивний", value: p.callsign, ph: "напр. ГРІМ" },
      { name: "position", label: "Посада на полігоні", type: "select", value: p.position, options: S.positions.map((x) => [x.id, x.name]) },
      { name: "name", label: "ПІБ", value: p.name, required: true, span: "span4" },
      { name: "unit", label: "Підрозділ", value: p.unit },
      { name: "phone", label: "Зв'язок (тел./Signal)", value: p.phone },
    ], (d) => {
      d.callsign = d.callsign.toUpperCase();
      if (id) S.people = S.people.map((x) => (x.id === id ? { ...x, ...d } : x)); else S.people.push({ id: uid(), ...d });
      save(); render(); toast("Збережено");
    });
  }

  /* ---------- REFS ---------- */
  const REFS = [
    { key: "aircraft", title: "Типи літальних апаратів", ph: "напр. FPV 8\"", usage: (id) => S.sessions.filter((s) => s.items?.some((i) => i.aircraftId === id)).length },
    { key: "launchers", title: "Пускові установки", ph: "напр. Катапульта 4 м", usage: (id) => S.sessions.filter((s) => s.items?.some((i) => i.launcherId === id)).length },
    { key: "equipment", title: "Обладнання для тестування", ph: "напр. Модуль ELRS 2.4", usage: (id) => S.sessions.filter((s) => s.items?.some((i) => i.equipmentId === id)).length },
    { key: "engines", title: "Типи двигунів", ph: "напр. BLDC 3115", usage: (id) => S.sessions.filter((s) => s.items?.some((i) => i.engineId === id)).length },
    { key: "positions", title: "Посади на полігоні", ph: "напр. Технік", usage: (id) => S.people.filter((p) => p.position === id).length + S.sessions.reduce((n, s) => n + (s.crew || []).filter((c) => c.role === id).length, 0), locked: ["senior", "pilot", "tuner", "chirp"] },
  ];
  function renderRefs() {
    $("#refsGrid").innerHTML = REFS.map((r) => `<div class="panel">
      <div class="panel-head"><h2>${r.title}</h2><span class="hint">${S[r.key].length}</span></div>
      <div class="ref-items">${S[r.key].map((x) => `<div class="ref-item">${r.key === "positions" ? roleTag(x.id) : ""}<span class="n">${r.key === "positions" ? "" : esc(x.name)}</span><span class="cnt" title="Використань">${r.usage(x.id)}</span>
        <button class="icon-btn edit" data-ref-edit="${r.key}:${x.id}" title="Перейменувати">✎</button>${r.locked?.includes(x.id) ? "" : `<button class="icon-btn" data-ref-del="${r.key}:${x.id}" title="Видалити">✕</button>`}</div>`).join("")}</div>
      <form class="ref-add" data-ref-add="${r.key}"><input name="n" placeholder="${esc(r.ph)}" required><button class="btn sm">+ Додати</button></form>
    </div>`).join("");
  }

  /* ---------- STATS ---------- */
  function bars(title, entries) {
    const max = Math.max(1, ...entries.map((e) => e[1]));
    const rows = entries.filter((e) => e[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 10)
      .map(([l, v]) => `<div class="bar-row"><span class="lab" title="${esc(l)}">${esc(l)}</span><span class="track"><span class="fill" style="display:block;width:${(v / max) * 100}%"></span></span><span class="num">${v}</span></div>`).join("");
    return `<div class="panel"><div class="panel-head"><h2>${title}</h2></div>${rows || '<div class="empty">Немає даних</div>'}</div>`;
  }
  function renderStats() {
    const ss = S.sessions;
    const t = iso(new Date());
    const items = ss.flatMap((s) => s.items || []);
    const tested = items.filter((i) => i.result);
    const okRate = tested.length ? Math.round((tested.filter((i) => i.result === "ok").length / tested.length) * 100) + "%" : "—";
    const monthKey = `${viewYear}-${pad(viewMonth + 1)}`;
    const k = [
      ["Всього виїздів", ss.length],
      ["Попереду", ss.filter((s) => s.date >= t && !["cancelled", "done"].includes(s.status)).length],
      ["Виконано", ss.filter((s) => s.status === "done").length],
      [`У ${MONTHS[viewMonth].toLowerCase()}`, ss.filter((s) => s.date.startsWith(monthKey)).length],
      ["Бортів у планах", items.reduce((n, i) => n + (Number(i.qty) || 1), 0)],
      ["Успішність тестів", okRate],
    ];
    $("#kpis").innerHTML = k.map(([l, v]) => `<div class="kpi"><div class="v">${v}</div><div class="l">${l}</div></div>`).join("");
    const count = (list, field) => S[list].map((x) => [x.name, items.filter((i) => i[field] === x.id).reduce((n, i) => n + (Number(i.qty) || 1), 0)]);
    $("#statsGrid").innerHTML = [
      bars("Навантаження точок", S.ranges.map((r) => [r.name, ss.filter((s) => s.rangeId === r.id).length])),
      bars("Типи ЛА (борти)", count("aircraft", "aircraftId")),
      bars("Обладнання на тестах", count("equipment", "equipmentId")),
      bars("Двигуни", count("engines", "engineId")),
      bars("Пускові установки", count("launchers", "launcherId")),
      bars("Найактивніші бійці", S.people.map((p) => [p.callsign || p.name, ss.filter((s) => (s.crew || []).some((c) => c.personId === p.id)).length])),
      bars("Статуси", Object.entries(STATUS).map(([id, n]) => [n, ss.filter((s) => s.status === id).length])),
    ].join("");
  }

  /* ---------- RENDER ---------- */
  function fillFilters() {
    const rf = $("#calRangeFilter"), cur = rf.value;
    rf.innerHTML = `<option value="">Всі полігони</option>` + S.ranges.map((r) => `<option value="${r.id}">${esc(r.name)}</option>`).join("");
    rf.value = S.ranges.some((r) => r.id === cur) ? cur : "";
    const pf = $("#peopleRoleFilter"), pc = pf.value;
    pf.innerHTML = `<option value="">Всі посади</option>` + S.positions.map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join("");
    pf.value = pc;
  }
  function render() {
    fillFilters();
    fillQuick();
    const active = $(".view.active").id.replace("view-", "");
    if (active === "calendar") renderCalendar();
    if (active === "map") { renderRangeList(); refreshMap(); }
    if (active === "people") renderPeople();
    if (active === "refs") renderRefs();
    if (active === "stats") renderStats();
    updateStatusbar();
  }

  /* ---------- EVENTS ---------- */
  function bind() {
    $$(".tab").forEach((t) => (t.onclick = () => switchTab(t.dataset.tab)));
    $("#calPrev").onclick = () => { viewMonth--; if (viewMonth < 0) { viewMonth = 11; viewYear--; } renderCalendar(); };
    $("#calNext").onclick = () => { viewMonth++; if (viewMonth > 11) { viewMonth = 0; viewYear++; } renderCalendar(); };
    $("#calToday").onclick = () => { const d = new Date(); viewYear = d.getFullYear(); viewMonth = d.getMonth(); selDate = iso(d); renderCalendar(); };
    $("#calRangeFilter").onchange = renderCalendar;
    $("#calGrid").addEventListener("click", (e) => {
      const day = e.target.closest(".day"); if (!day) return;
      selDate = day.dataset.date;
      const d = parseIso(selDate);
      if (d.getMonth() !== viewMonth) { viewMonth = d.getMonth(); viewYear = d.getFullYear(); }
      renderCalendar();
    });
    $("#calGrid").addEventListener("dblclick", (e) => { const day = e.target.closest(".day"); if (day) openSession(null, day.dataset.date); });
    $("#btnAddSession").onclick = () => openSession(null, selDate);
    $("#dayList").addEventListener("click", (e) => {
      const b = e.target.closest("[data-act]"); if (!b) return;
      const id = b.dataset.id;
      if (b.dataset.act === "edit") openSession(id);
      if (b.dataset.act === "brief") openBrief(id);
      if (b.dataset.act === "dup") {
        const src = byId("sessions", id);
        const d = parseIso(src.date); d.setDate(d.getDate() + 1);
        const copy = JSON.parse(JSON.stringify(src));
        Object.assign(copy, { id: uid(), date: iso(d), status: "planned", title: src.title.replace(/-(\d+)$/, (_, n) => "-" + pad(Number(n) + 1)) });
        copy.items.forEach((i) => (i.result = "")); copy.checklist.forEach((c) => (c.done = false));
        S.sessions.push(copy); selDate = copy.date; viewMonth = d.getMonth(); viewYear = d.getFullYear();
        save(); render(); toast("Копію створено на " + copy.date);
      }
    });

    bindSessionDialog();
    bindQuick();

    $("#briefClose").onclick = () => $("#briefDlg").close();
    $("#briefPrint").onclick = () => window.print();
    $("#briefCopy").onclick = async () => {
      try { await navigator.clipboard.writeText($("#briefText").textContent); toast("Скопійовано"); } catch { toast("Не вдалося скопіювати"); }
    };

    // map / ranges
    $("#btnAddRange").onclick = () => editRange(null, map ? map.getCenter() : null);
    $("#rangeList").addEventListener("click", (e) => {
      const fly = e.target.closest("[data-fly]")?.dataset.fly;
      const ed = e.target.dataset.editRange, del = e.target.dataset.delRange;
      if (ed) return editRange(ed);
      if (del) {
        const r = byId("ranges", del);
        const used = S.sessions.filter((s) => s.rangeId === del).length;
        if (!confirm(`Видалити «${r.name}»?${used ? `\nВона використовується у ${used} виїзд(ах).` : ""}`)) return;
        S.ranges = S.ranges.filter((x) => x.id !== del); save(); render(); return;
      }
      if (fly && map) { const r = byId("ranges", fly); map.flyTo([r.lat, r.lng], 11); markers[fly]?.openPopup(); }
    });

    // people
    $("#btnAddPerson").onclick = () => editPerson(null);
    $("#peopleSearch").oninput = renderPeople;
    $("#peopleRoleFilter").onchange = renderPeople;
    $("#peopleBody").addEventListener("click", (e) => {
      const g = e.target.dataset.goto;
      if (g) { e.preventDefault(); selDate = g; const d = parseIso(g); viewYear = d.getFullYear(); viewMonth = d.getMonth(); switchTab("calendar"); return; }
      if (e.target.dataset.editPerson) editPerson(e.target.dataset.editPerson);
      const del = e.target.dataset.delPerson;
      if (del && confirm(`Видалити ${personLabel(byId("people", del))}?`)) {
        S.people = S.people.filter((p) => p.id !== del);
        S.sessions.forEach((s) => (s.crew = (s.crew || []).filter((c) => c.personId !== del)));
        save(); render();
      }
    });

    // refs
    $("#refsGrid").addEventListener("submit", (e) => {
      e.preventDefault();
      const key = e.target.dataset.refAdd, n = e.target.n.value.trim();
      if (!n) return;
      S[key].push({ id: uid(), name: n }); save(); renderRefs(); toast("Додано");
    });
    $("#refsGrid").addEventListener("click", (e) => {
      const ed = e.target.dataset.refEdit, del = e.target.dataset.refDel;
      if (ed) {
        const [key, id] = ed.split(":"); const it = byId(key, id);
        const n = prompt("Нова назва:", it.name); if (n && n.trim()) { it.name = n.trim(); save(); renderRefs(); }
      }
      if (del) {
        const [key, id] = del.split(":"); const it = byId(key, id);
        if (!confirm(`Видалити «${it.name}»?`)) return;
        S[key] = S[key].filter((x) => x.id !== id); save(); renderRefs();
      }
    });

    // export / import / reset
    $("#btnExport").onclick = () => {
      const blob = new Blob([JSON.stringify(S, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = `poligon-plan-${iso(new Date())}.json`; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      toast("Експортовано");
    };
    $("#fileImport").onchange = async (e) => {
      const file = e.target.files[0]; if (!file) return;
      try {
        const data = JSON.parse(await file.text());
        if (!data || !Array.isArray(data.sessions)) throw new Error("bad");
        if (!confirm("Замінити поточні дані даними з файлу?")) return;
        S = data; normalize(); save(); render(); toast("Імпортовано");
      } catch { toast("Невірний файл"); }
      e.target.value = "";
    };
    $("#btnReset").onclick = () => {
      if (!confirm("Видалити всі дані та повернути демо-набір?")) return;
      S = seed(); save(); render(); toast("Скинуто");
    };

    document.addEventListener("keydown", (e) => {
      if (document.querySelector("dialog[open]") || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
      if (!$("#view-calendar").classList.contains("active")) return;
      if (e.key === "ArrowLeft") $("#calPrev").click();
      if (e.key === "ArrowRight") $("#calNext").click();
      if (e.key === "n" || e.key === "т") openSession(null, selDate);
    });
  }

  /* ---------- BOOT ---------- */
  setTimeout(() => $("#syncState")?.addEventListener("click", () => { if (Sync.mode === "auth" || Sync.mode === "error") Sync.retryAuth(); }), 0);
  load();
  bind();
  tick(); setInterval(tick, 1000);
  render();
  Sync.connect();
})();
