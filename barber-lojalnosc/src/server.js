// Serwer HTTP: API + pliki aplikacji (PWA). Bez zewnętrznych bibliotek.
'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { openDb, getSettings } = require('./db');
const auth = require('./auth');
const { sendSms } = require('./sms');
const { addStamp, redeemReward, clientCard, effectiveStamps, LoyaltyError } = require('./loyalty');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

const OTP_TTL_MS = 10 * 60 * 1000;
const OTP_RESEND_MS = 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;

// Normalizacja numeru: 9 cyfr -> +48XXXXXXXXX
function normalizePhone(input) {
  const digits = String(input || '').replace(/\D/g, '');
  if (digits.length === 9) return `+48${digits}`;
  if (digits.length === 11 && digits.startsWith('48')) return `+${digits}`;
  return null;
}

function maskPhone(p) {
  return p.slice(0, -6) + '***' + p.slice(-3);
}

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Prosty limiter prób logowania (pamięć procesu).
function makeLimiter(max, windowMs) {
  const hits = new Map();
  return (key) => {
    const now = Date.now();
    const arr = (hits.get(key) || []).filter((t) => now - t < windowMs);
    arr.push(now);
    hits.set(key, arr);
    if (arr.length > max) throw new HttpError(429, 'Za dużo prób, spróbuj za kilka minut');
  };
}

function createApp(config = {}) {
  const cfg = {
    dbPath: config.dbPath || process.env.DB_PATH || './data/barber.db',
    secret: config.secret || process.env.SESSION_SECRET,
    adminPassword: config.adminPassword || process.env.ADMIN_PASSWORD,
  };
  if (!cfg.secret || cfg.secret.length < 40) throw new Error('Ustaw SESSION_SECRET (min. 40 znaków)');
  if (!cfg.adminPassword || cfg.adminPassword.length < 10) throw new Error('Ustaw ADMIN_PASSWORD (min. 10 znaków)');

  const db = openDb(cfg.dbPath);
  const loginLimit = makeLimiter(10, 10 * 60 * 1000);

  // ---------- pomocnicze ----------
  async function readJson(req) {
    let size = 0;
    const chunks = [];
    for await (const c of req) {
      size += c.length;
      if (size > 50_000) throw new HttpError(413, 'Za duże zapytanie');
      chunks.push(c);
    }
    if (!chunks.length) return {};
    try {
      return JSON.parse(Buffer.concat(chunks).toString());
    } catch {
      throw new HttpError(400, 'Niepoprawny JSON');
    }
  }

  function requireRole(req, role) {
    const h = req.headers.authorization || '';
    const payload = auth.verifyToken(cfg.secret, h.replace(/^Bearer\s+/i, ''));
    if (!payload || payload.role !== role) throw new HttpError(401, 'Zaloguj się ponownie');
    return payload;
  }

  function uniqueCode(column, len) {
    for (let i = 0; i < 20; i++) {
      const code = auth.randomCode(len);
      if (!db.prepare(`SELECT 1 FROM clients WHERE ${column} = ?`).get(code)) return code;
    }
    throw new Error('Nie udało się wygenerować kodu');
  }

  // ---------- trasy ----------
  const routes = {
    // Publiczne
    'GET /api/public/settings': () => {
      const s = getSettings(db);
      return {
        salonName: s.salon_name,
        bookingUrl: s.booking_url,
        stampsRequired: s.stamps_required,
        loyaltyReward: s.loyalty_reward,
        referralReward: s.referral_reward,
      };
    },

    'GET /api/barbers': () => db.prepare('SELECT id, name FROM barbers WHERE active = 1 ORDER BY name').all(),

    // Klient: logowanie kodem SMS
    'POST /api/auth/request-code': async (req) => {
      const { phone: raw } = await readJson(req);
      const phone = normalizePhone(raw);
      if (!phone) throw new HttpError(400, 'Podaj poprawny numer telefonu (9 cyfr)');
      loginLimit(`otp:${phone}`);

      const prev = db.prepare('SELECT sent_at FROM otp_codes WHERE phone = ?').get(phone);
      if (prev && Date.now() - prev.sent_at < OTP_RESEND_MS) {
        throw new HttpError(429, 'Kod został już wysłany, poczekaj minutę');
      }
      const code = auth.randomDigits(6);
      db.prepare(
        'INSERT OR REPLACE INTO otp_codes(phone, code_hash, expires_at, attempts, sent_at) VALUES (?, ?, ?, 0, ?)'
      ).run(phone, auth.hashSecret(code), Date.now() + OTP_TTL_MS, Date.now());

      const salon = getSettings(db).salon_name;
      await sendSms(phone, `${salon}: Twój kod logowania to ${code}. Ważny 10 minut.`);
      const isNew = !db.prepare('SELECT 1 FROM clients WHERE phone = ?').get(phone);
      return {
        ok: true,
        isNew,
        ...(process.env.SMS_PROVIDER === 'console' ? { demoCode: code } : {}),
      };
    },

    'POST /api/auth/verify': async (req) => {
      const body = await readJson(req);
      const phone = normalizePhone(body.phone);
      if (!phone) throw new HttpError(400, 'Niepoprawny numer');
      const otp = db.prepare('SELECT * FROM otp_codes WHERE phone = ?').get(phone);
      if (!otp || otp.expires_at < Date.now()) throw new HttpError(400, 'Kod wygasł, poproś o nowy');
      if (otp.attempts >= OTP_MAX_ATTEMPTS) throw new HttpError(429, 'Za dużo prób, poproś o nowy kod');
      if (!auth.checkSecret(String(body.code || '').trim(), otp.code_hash)) {
        db.prepare('UPDATE otp_codes SET attempts = attempts + 1 WHERE phone = ?').run(phone);
        throw new HttpError(400, 'Błędny kod');
      }

      let client = db.prepare('SELECT * FROM clients WHERE phone = ?').get(phone);
      if (!client) {
        const name = String(body.name || '').trim().slice(0, 60);
        if (!name) throw new HttpError(400, 'Podaj imię');
        if (!body.acceptTerms) throw new HttpError(400, 'Zaakceptuj regulamin i politykę prywatności');
        let referredBy = null;
        if (body.referralCode) {
          const ref = db
            .prepare('SELECT id FROM clients WHERE referral_code = ?')
            .get(String(body.referralCode).trim().toUpperCase());
          if (!ref) throw new HttpError(400, 'Nie ma takiego kodu polecającego');
          referredBy = ref.id;
        }
        const r = db
          .prepare(
            'INSERT INTO clients(phone, name, member_code, referral_code, referred_by, marketing_consent) VALUES (?, ?, ?, ?, ?, ?)'
          )
          .run(phone, name, uniqueCode('member_code', 6), uniqueCode('referral_code', 6), referredBy, body.marketingConsent ? 1 : 0);
        client = { id: Number(r.lastInsertRowid) };
      }
      db.prepare('DELETE FROM otp_codes WHERE phone = ?').run(phone);
      return { token: auth.signToken(cfg.secret, { role: 'client', id: client.id }, 180 * 24 * 3600) };
    },

    'GET /api/me': (req) => {
      const { id } = requireRole(req, 'client');
      const card = clientCard(db, id);
      if (!card) throw new HttpError(401, 'Konto nie istnieje');
      return card;
    },

    // Barber
    'POST /api/barber/login': async (req) => {
      const { barberId, pin } = await readJson(req);
      loginLimit(`barber:${barberId}`);
      const b = db.prepare('SELECT * FROM barbers WHERE id = ? AND active = 1').get(barberId);
      if (!b || !auth.checkSecret(String(pin || ''), b.pin_hash)) throw new HttpError(401, 'Błędny PIN');
      return { token: auth.signToken(cfg.secret, { role: 'barber', id: b.id }, 14 * 3600), name: b.name };
    },

    'GET /api/barber/find': (req, url) => {
      requireRole(req, 'barber');
      const q = (url.searchParams.get('q') || '').trim().toUpperCase();
      if (q.length < 3) throw new HttpError(400, 'Wpisz min. 3 znaki: kod klienta lub końcówkę numeru');
      const digits = q.replace(/\D/g, '');
      const rows = db
        .prepare(
          `SELECT * FROM clients WHERE member_code = ? ${digits.length >= 3 ? 'OR phone LIKE ?' : ''} ORDER BY name LIMIT 20`
        )
        .all(...(digits.length >= 3 ? [q, `%${digits}`] : [q]));
      const settings = getSettings(db);
      const rewardsStmt = db.prepare(
        'SELECT id, type, description FROM rewards WHERE client_id = ? AND redeemed_at IS NULL'
      );
      return rows.map((c) => ({
        id: c.id,
        name: c.name,
        phone: maskPhone(c.phone),
        memberCode: c.member_code,
        stamps: effectiveStamps(c, settings),
        stampsRequired: settings.stamps_required,
        rewards: rewardsStmt.all(c.id),
      }));
    },

    'POST /api/barber/stamp': async (req) => {
      const { id } = requireRole(req, 'barber');
      const { clientId } = await readJson(req);
      return addStamp(db, Number(clientId), id);
    },

    'POST /api/barber/redeem': async (req) => {
      const { id } = requireRole(req, 'barber');
      const { rewardId } = await readJson(req);
      return redeemReward(db, Number(rewardId), id);
    },

    // Właściciel
    'POST /api/admin/login': async (req) => {
      loginLimit('admin');
      const { password } = await readJson(req);
      if (!auth.safeEqual(password || '', cfg.adminPassword)) throw new HttpError(401, 'Błędne hasło');
      return { token: auth.signToken(cfg.secret, { role: 'owner', id: 0 }, 12 * 3600) };
    },

    'GET /api/admin/settings': (req) => {
      requireRole(req, 'owner');
      return getSettings(db);
    },

    'PUT /api/admin/settings': async (req) => {
      requireRole(req, 'owner');
      const body = await readJson(req);
      const allowed = ['salon_name', 'stamps_required', 'loyalty_reward', 'referral_reward', 'booking_url', 'stamp_valid_months'];
      const upd = db.prepare('UPDATE settings SET value = ? WHERE key = ?');
      for (const k of allowed) {
        if (body[k] === undefined) continue;
        let v = String(body[k]).trim();
        if (k === 'stamps_required' && !(Number(v) >= 2 && Number(v) <= 50)) throw new HttpError(400, 'Liczba pieczątek: 2–50');
        if (k === 'stamp_valid_months' && !(Number(v) >= 0 && Number(v) <= 60)) throw new HttpError(400, 'Ważność: 0–60 miesięcy (0 = bez limitu)');
        if (k === 'booking_url' && v && !/^https:\/\//.test(v)) throw new HttpError(400, 'Link musi zaczynać się od https://');
        upd.run(v.slice(0, 300), k);
      }
      return getSettings(db);
    },

    'GET /api/admin/clients': (req) => {
      requireRole(req, 'owner');
      const settings = getSettings(db);
      return db
        .prepare(
          `SELECT c.*, r.name AS referred_by_name,
             (SELECT COUNT(*) FROM visits v WHERE v.client_id = c.id) AS visits
           FROM clients c LEFT JOIN clients r ON r.id = c.referred_by
           ORDER BY c.last_visit_at DESC NULLS LAST, c.id DESC`
        )
        .all()
        .map((c) => ({
          id: c.id,
          name: c.name,
          phone: c.phone,
          memberCode: c.member_code,
          stamps: effectiveStamps(c, settings),
          visits: c.visits,
          referredBy: c.referred_by_name,
          marketingConsent: !!c.marketing_consent,
          createdAt: c.created_at,
          lastVisitAt: c.last_visit_at,
        }));
    },

    'GET /api/admin/stats': (req) => {
      requireRole(req, 'owner');
      const one = (sql, ...a) => db.prepare(sql).get(...a).n;
      return {
        clients: one('SELECT COUNT(*) AS n FROM clients'),
        newClients30d: one("SELECT COUNT(*) AS n FROM clients WHERE created_at >= datetime('now','-30 days')"),
        visits30d: one("SELECT COUNT(*) AS n FROM visits WHERE created_at >= datetime('now','-30 days')"),
        referredClients: one('SELECT COUNT(*) AS n FROM clients WHERE referred_by IS NOT NULL'),
        referredVisited: one(
          'SELECT COUNT(*) AS n FROM clients c WHERE referred_by IS NOT NULL AND EXISTS (SELECT 1 FROM visits v WHERE v.client_id = c.id)'
        ),
        rewardsIssued: one('SELECT COUNT(*) AS n FROM rewards'),
        rewardsRedeemed: one('SELECT COUNT(*) AS n FROM rewards WHERE redeemed_at IS NOT NULL'),
        inactive60d: one(
          "SELECT COUNT(*) AS n FROM clients WHERE last_visit_at IS NOT NULL AND last_visit_at < datetime('now','-60 days')"
        ),
        perBarber30d: db
          .prepare(
            `SELECT b.name, COUNT(v.id) AS visits FROM barbers b
             LEFT JOIN visits v ON v.barber_id = b.id AND v.created_at >= datetime('now','-30 days')
             GROUP BY b.id ORDER BY visits DESC`
          )
          .all(),
      };
    },

    'GET /api/admin/barbers': (req) => {
      requireRole(req, 'owner');
      return db.prepare('SELECT id, name, active FROM barbers ORDER BY name').all();
    },

    'POST /api/admin/barbers': async (req) => {
      requireRole(req, 'owner');
      const { name, pin } = await readJson(req);
      if (!String(name || '').trim()) throw new HttpError(400, 'Podaj imię barbera');
      if (!/^\d{4,8}$/.test(String(pin || ''))) throw new HttpError(400, 'PIN: 4–8 cyfr');
      const r = db.prepare('INSERT INTO barbers(name, pin_hash) VALUES (?, ?)').run(String(name).trim(), auth.hashSecret(pin));
      return { id: Number(r.lastInsertRowid) };
    },

    'PUT /api/admin/barber': async (req) => {
      requireRole(req, 'owner');
      const { id, active, pin } = await readJson(req);
      if (active !== undefined) db.prepare('UPDATE barbers SET active = ? WHERE id = ?').run(active ? 1 : 0, id);
      if (pin !== undefined) {
        if (!/^\d{4,8}$/.test(String(pin))) throw new HttpError(400, 'PIN: 4–8 cyfr');
        db.prepare('UPDATE barbers SET pin_hash = ? WHERE id = ?').run(auth.hashSecret(pin), id);
      }
      return { ok: true };
    },
  };

  // Eksport CSV (osobno, bo nie zwraca JSON-a)
  function exportCsv(req, res) {
    requireRole(req, 'owner');
    const rows = db.prepare('SELECT name, phone, member_code, stamps, marketing_consent, created_at, last_visit_at FROM clients').all();
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = ['imie;telefon;kod;pieczatki;zgoda_marketing;utworzono;ostatnia_wizyta'];
    for (const r of rows) lines.push([r.name, r.phone, r.member_code, r.stamps, r.marketing_consent, r.created_at, r.last_visit_at].map(esc).join(';'));
    res.writeHead(200, {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="klienci.csv"',
    });
    res.end('﻿' + lines.join('\n'));
  }

  function serveStatic(url, res) {
    let rel = decodeURIComponent(url.pathname);
    if (rel === '/') rel = '/index.html';
    if (rel === '/barber') rel = '/barber.html';
    if (rel === '/admin') rel = '/admin.html';
    const file = path.normalize(path.join(PUBLIC_DIR, rel));
    if (!file.startsWith(PUBLIC_DIR) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Nie znaleziono');
    }
    const headers = { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' };
    if (rel === '/sw.js') headers['Cache-Control'] = 'no-cache';
    res.writeHead(200, headers);
    fs.createReadStream(file).pipe(res);
  }

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'same-origin');
    try {
      if (req.method === 'GET' && url.pathname === '/api/admin/export.csv') return exportCsv(req, res);
      const handler = routes[`${req.method} ${url.pathname}`];
      if (handler) {
        const data = await handler(req, url);
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
        return res.end(JSON.stringify(data));
      }
      if (url.pathname.startsWith('/api/')) throw new HttpError(404, 'Nie ma takiego adresu API');
      if (req.method !== 'GET') throw new HttpError(405, 'Metoda niedozwolona');
      return serveStatic(url, res);
    } catch (e) {
      const status = e instanceof HttpError || e instanceof LoyaltyError ? e.status : 500;
      if (status === 500) console.error(e);
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: status === 500 ? 'Błąd serwera' : e.message }));
    }
  });

  return { server, db };
}

module.exports = { createApp, normalizePhone };

if (require.main === module) {
  const { server } = createApp();
  const port = Number(process.env.PORT || 3000);
  server.listen(port, () => console.log(`Aplikacja działa na http://localhost:${port}`));
}
