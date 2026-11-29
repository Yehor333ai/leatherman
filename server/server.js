/* ПОЛІГОН // ПЛАН — сервер + база даних
 *
 * Роздає статичний сайт і надає API для спільного зберігання даних.
 *  - DATABASE_URL задано → PostgreSQL (Render Postgres)
 *  - DATABASE_URL не задано → файл data/db.json (локальна розробка)
 *
 * Змінні оточення:
 *  PORT             порт (Render задає сам)
 *  DATABASE_URL     рядок підключення до PostgreSQL
 *  ACCESS_TOKEN     ключ доступу; якщо задано — API вимагає заголовок X-Access-Token
 *  ALLOWED_ORIGINS  через кому, напр. https://user.github.io — для доступу з GitHub Pages
 */
"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = Number(process.env.PORT) || 3000;
const ROOT = path.resolve(__dirname, "..");
const ACCESS_TOKEN = process.env.ACCESS_TOKEN || "";
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
const MAX_BODY = 5 * 1024 * 1024;
const HISTORY_KEEP = 200;

/* ---------- STORAGE ---------- */
function fileStore() {
  const dir = path.join(ROOT, "data");
  const file = path.join(dir, "db.json");
  const read = () => {
    try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch { return { version: 0, updatedAt: null, data: null, history: [] }; }
  };
  const write = (db) => {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(file + ".tmp", JSON.stringify(db));
    fs.renameSync(file + ".tmp", file);
  };
  return {
    kind: "file",
    async init() {},
    async get() { const { version, updatedAt, data } = read(); return { version, updatedAt, data }; },
    async put(expected, data) {
      const db = read();
      if (db.version !== expected) return null;
      db.history = [{ version: db.version, savedAt: db.updatedAt, data: db.data }, ...(db.history || [])].filter((h) => h.data).slice(0, HISTORY_KEEP);
      db.version += 1; db.updatedAt = new Date().toISOString(); db.data = data;
      write(db);
      return { version: db.version, updatedAt: db.updatedAt };
    },
    async history() { return (read().history || []).map(({ version, savedAt }) => ({ version, savedAt })); },
    async historyItem(v) { return (read().history || []).find((h) => h.version === v) || null; },
  };
}

function pgStore(url) {
  const { Pool } = require("pg");
  const needSsl = /sslmode=require/.test(url) || /\.render\.com/.test(url) || process.env.PGSSL === "true";
  const pool = new Pool({ connectionString: url, ssl: needSsl ? { rejectUnauthorized: false } : false, max: 5 });
  return {
    kind: "postgres",
    async init() {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS app_state (
          id         INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
          version    INTEGER NOT NULL DEFAULT 0,
          data       JSONB,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE TABLE IF NOT EXISTS app_state_history (
          id       SERIAL PRIMARY KEY,
          version  INTEGER NOT NULL,
          data     JSONB NOT NULL,
          saved_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        INSERT INTO app_state (id, version, data) VALUES (1, 0, NULL) ON CONFLICT (id) DO NOTHING;
      `);
    },
    async get() {
      const { rows } = await pool.query("SELECT version, updated_at, data FROM app_state WHERE id = 1");
      const r = rows[0] || { version: 0, updated_at: null, data: null };
      return { version: r.version, updatedAt: r.updated_at, data: r.data };
    },
    async put(expected, data) {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const prev = await client.query("SELECT version, data FROM app_state WHERE id = 1 FOR UPDATE");
        if (!prev.rows[0] || prev.rows[0].version !== expected) { await client.query("ROLLBACK"); return null; }
        if (prev.rows[0].data) {
          await client.query("INSERT INTO app_state_history (version, data) VALUES ($1, $2)", [prev.rows[0].version, prev.rows[0].data]);
        }
        const { rows } = await client.query(
          "UPDATE app_state SET data = $1, version = version + 1, updated_at = now() WHERE id = 1 RETURNING version, updated_at",
          [JSON.stringify(data)],
        );
        await client.query(
          "DELETE FROM app_state_history WHERE id NOT IN (SELECT id FROM app_state_history ORDER BY id DESC LIMIT $1)",
          [HISTORY_KEEP],
        );
        await client.query("COMMIT");
        return { version: rows[0].version, updatedAt: rows[0].updated_at };
      } catch (e) {
        await client.query("ROLLBACK").catch(() => {});
        throw e;
      } finally {
        client.release();
      }
    },
    async history() {
      const { rows } = await pool.query("SELECT version, saved_at FROM app_state_history ORDER BY id DESC LIMIT $1", [HISTORY_KEEP]);
      return rows.map((r) => ({ version: r.version, savedAt: r.saved_at }));
    },
    async historyItem(v) {
      const { rows } = await pool.query("SELECT version, saved_at, data FROM app_state_history WHERE version = $1 ORDER BY id DESC LIMIT 1", [v]);
      return rows[0] ? { version: rows[0].version, savedAt: rows[0].saved_at, data: rows[0].data } : null;
    },
  };
}

const store = process.env.DATABASE_URL ? pgStore(process.env.DATABASE_URL) : fileStore();

/* ---------- HTTP HELPERS ---------- */
const MIME = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".ico": "image/x-icon",
};

function cors(req, res) {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "GET, PUT, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-Access-Token");
    res.setHeader("Access-Control-Max-Age", "600");
  }
}

function send(res, code, obj) {
  res.writeHead(code, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(obj));
}

function authorized(req) {
  if (!ACCESS_TOKEN) return true;
  const got = Buffer.from(String(req.headers["x-access-token"] || ""));
  const want = Buffer.from(ACCESS_TOKEN);
  return got.length === want.length && crypto.timingSafeEqual(got, want);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on("data", (c) => {
      size += c.length;
      if (size > MAX_BODY) { reject(Object.assign(new Error("too large"), { status: 413 })); req.destroy(); return; }
      chunks.push(c);
    });
    req.on("end", () => {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}")); }
      catch { reject(Object.assign(new Error("bad json"), { status: 400 })); }
    });
    req.on("error", reject);
  });
}

function validState(d) {
  return d && typeof d === "object" && Array.isArray(d.sessions) && Array.isArray(d.people) && Array.isArray(d.ranges);
}

/* ---------- API ---------- */
async function api(req, res, url) {
  if (url.pathname === "/api/health") {
    return send(res, 200, { ok: true, db: store.kind, auth: Boolean(ACCESS_TOKEN) });
  }
  if (!authorized(req)) return send(res, 401, { error: "unauthorized" });

  if (url.pathname === "/api/state" && req.method === "GET") {
    const st = await store.get();
    const since = Number(url.searchParams.get("since"));
    if (Number.isFinite(since) && url.searchParams.has("since") && since === st.version) return send(res, 200, { version: st.version, unchanged: true });
    return send(res, 200, st);
  }
  if (url.pathname === "/api/state" && req.method === "PUT") {
    const body = await readBody(req);
    if (!Number.isInteger(body.version) || !validState(body.data)) return send(res, 400, { error: "bad payload" });
    const r = await store.put(body.version, body.data);
    if (!r) return send(res, 409, { error: "conflict", ...(await store.get()) });
    return send(res, 200, r);
  }
  if (url.pathname === "/api/history" && req.method === "GET") {
    return send(res, 200, { items: await store.history() });
  }
  const m = url.pathname.match(/^\/api\/history\/(\d+)$/);
  if (m && req.method === "GET") {
    const it = await store.historyItem(Number(m[1]));
    return it ? send(res, 200, it) : send(res, 404, { error: "not found" });
  }
  return send(res, 404, { error: "not found" });
}

/* ---------- STATIC ---------- */
function serveStatic(req, res, url) {
  let rel = decodeURIComponent(url.pathname);
  if (rel === "/") rel = "/index.html";
  // роздаємо лише сам сайт: index.html та assets/
  if (!(rel === "/index.html" || rel.startsWith("/assets/"))) { res.writeHead(404); return res.end("Not found"); }
  const file = path.resolve(ROOT, "." + rel);
  if (!file.startsWith(path.join(ROOT, "assets")) && file !== path.join(ROOT, "index.html")) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404); return res.end("Not found"); }
    res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream", "Cache-Control": rel === "/index.html" ? "no-cache" : "public, max-age=300" });
    res.end(buf);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  try {
    if (url.pathname.startsWith("/api/")) {
      cors(req, res);
      if (req.method === "OPTIONS") { res.writeHead(204); return res.end(); }
      return await api(req, res, url);
    }
    if (req.method !== "GET" && req.method !== "HEAD") { res.writeHead(405); return res.end(); }
    serveStatic(req, res, url);
  } catch (e) {
    console.error(e);
    if (!res.headersSent) send(res, e.status || 500, { error: e.status ? e.message : "server error" });
  }
});

store.init().then(() => {
  server.listen(PORT, () => console.log(`ПОЛІГОН//ПЛАН: http://localhost:${PORT} · БД: ${store.kind} · доступ: ${ACCESS_TOKEN ? "з ключем" : "відкритий"}`));
}).catch((e) => { console.error("DB init failed:", e); process.exit(1); });
