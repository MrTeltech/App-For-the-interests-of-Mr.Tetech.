// Testy całego przepływu: rejestracja, polecenie, pieczątki, nagrody, panel.
// Uruchom: npm test   (wymaga Node.js 22+)
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { createApp } = require('../src/server');
const { setSender } = require('../src/sms');
const { getSettings } = require('../src/db');
const { checkSecret } = require('../src/auth');

const sent = [];
setSender((phone, msg) => sent.push({ phone, code: msg.match(/\d{6}/)[0] }));

const { server, db } = createApp({ dbPath: ':memory:', secret: 'x'.repeat(40), adminPassword: 'haslo-testowe-123' });
let base;

test.before(async () => {
  await new Promise((r) => server.listen(0, r));
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => server.close());

test('domyślne ustawienia i barber startowy', () => {
  const settings = getSettings(db);
  assert.equal(settings.salon_name, 'Barber SHOP Piła');
  assert.equal(settings.stamps_required, 9);
  const jhon = db.prepare('SELECT pin_hash FROM barbers WHERE name = ?').get('Jhon');
  assert.ok(jhon);
  assert.equal(checkSecret('1234', jhon.pin_hash), true);
});

async function call(path, { method = 'GET', body, token } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: await res.json().catch(() => null) };
}

async function register(phone, name, referralCode) {
  const r1 = await call('/api/auth/request-code', { method: 'POST', body: { phone } });
  assert.equal(r1.status, 200, JSON.stringify(r1.data));
  if (process.env.SMS_PROVIDER === 'console') {
    assert.match(r1.data.demoCode, /^\d{6}$/);
    assert.equal(r1.data.demoCode, sent.at(-1).code);
  }
  const code = sent.at(-1).code;
  const r2 = await call('/api/auth/verify', {
    method: 'POST',
    body: { phone, code, name, referralCode, acceptTerms: true },
  });
  assert.equal(r2.status, 200, JSON.stringify(r2.data));
  return r2.data.token;
}

test('pełny przepływ programu', async () => {
  // Właściciel: logowanie, ustawienia, barber
  assert.equal((await call('/api/admin/login', { method: 'POST', body: { password: 'zle' } })).status, 401);
  const owner = (await call('/api/admin/login', { method: 'POST', body: { password: 'haslo-testowe-123' } })).data.token;
  const s = await call('/api/admin/settings', {
    method: 'PUT', token: owner,
    body: { stamps_required: 3, booking_url: 'https://booksy.com/pl-pl/test' },
  });
  assert.equal(s.data.stamps_required, 3);
  await call('/api/admin/barbers', { method: 'POST', token: owner, body: { name: 'Kuba', pin: '1234' } });
  const barbers = (await call('/api/barbers')).data;
  const kuba = barbers.find((barber) => barber.name === 'Kuba');
  assert.ok(kuba);

  // Barber: zły i dobry PIN
  assert.equal((await call('/api/barber/login', { method: 'POST', body: { barberId: kuba.id, pin: '0000' } })).status, 401);
  const barber = (await call('/api/barber/login', { method: 'POST', body: { barberId: kuba.id, pin: '1234' } })).data.token;

  // Klient A rejestruje się, klient B z jego kodem polecającym
  const tokenA = await register('500 600 700', 'Adam');
  const meA = (await call('/api/me', { token: tokenA })).data;
  assert.equal(meA.stamps, 0);
  const tokenB = await register('501601701', 'Bartek', meA.referralCode.toLowerCase());
  const meB = (await call('/api/me', { token: tokenB })).data;

  // Błędny kod polecający
  await call('/api/auth/request-code', { method: 'POST', body: { phone: '502602702' } });
  const bad = await call('/api/auth/verify', {
    method: 'POST', body: { phone: '502602702', code: sent.at(-1).code, name: 'X', referralCode: 'ZZZZZZ', acceptTerms: true },
  });
  assert.equal(bad.status, 400);

  // Barber szuka po kodzie i po końcówce numeru
  const found = (await call(`/api/barber/find?q=${meB.memberCode}`, { token: barber })).data;
  assert.equal(found[0].name, 'Bartek');
  assert.match(found[0].phone, /\*\*\*/);
  assert.equal((await call('/api/barber/find?q=700', { token: barber })).data[0].name, 'Adam');

  // Pierwsza wizyta B -> nagroda za polecenie dla A i B
  const st = await call('/api/barber/stamp', { method: 'POST', token: barber, body: { clientId: found[0].id } });
  assert.equal(st.data.stamps, 1);
  assert.equal(st.data.newRewards[0].type, 'referral');
  assert.equal((await call('/api/me', { token: tokenA })).data.rewards.length, 1);
  assert.equal((await call('/api/me', { token: tokenA })).data.referralsVisited, 1);

  // Druga pieczątka tego samego dnia -> blokada
  assert.equal((await call('/api/barber/stamp', { method: 'POST', token: barber, body: { clientId: found[0].id } })).status, 409);

  // Symulacja 3 wizyt w różne dni -> nagroda za pełną kartę, licznik od zera
  db.prepare("UPDATE visits SET created_at = datetime('now','-1 day')").run();
  await call('/api/barber/stamp', { method: 'POST', token: barber, body: { clientId: found[0].id } });
  db.prepare("UPDATE visits SET created_at = datetime('now','-2 day')").run();
  const third = await call('/api/barber/stamp', { method: 'POST', token: barber, body: { clientId: found[0].id } });
  assert.equal(third.data.stamps, 0);
  assert.equal(third.data.newRewards[0].type, 'loyalty');

  // Realizacja nagrody (i blokada podwójnej realizacji)
  const card = (await call('/api/me', { token: tokenB })).data;
  const loyalty = card.rewards.find((r) => r.type === 'loyalty');
  assert.equal((await call('/api/barber/redeem', { method: 'POST', token: barber, body: { rewardId: loyalty.id } })).status, 200);
  assert.equal((await call('/api/barber/redeem', { method: 'POST', token: barber, body: { rewardId: loyalty.id } })).status, 409);

  // Statystyki i uprawnienia
  const stats = (await call('/api/admin/stats', { token: owner })).data;
  assert.equal(stats.clients, 2);
  assert.equal(stats.referredVisited, 1);
  assert.equal(stats.rewardsRedeemed, 1);
  assert.equal((await call('/api/admin/stats', { token: barber })).status, 401);
  assert.equal((await call('/api/barber/find?q=700', { token: tokenA })).status, 401);
});

test('wygaśnięcie pieczątek po okresie ważności', () => {
  const { effectiveStamps } = require('../src/loyalty');
  const settings = { stamp_valid_months: 12 };
  assert.equal(effectiveStamps({ stamps: 5, last_visit_at: '2020-01-01 10:00:00' }, settings), 0);
  const recent = new Date().toISOString().slice(0, 19).replace('T', ' ');
  assert.equal(effectiveStamps({ stamps: 5, last_visit_at: recent }, settings), 5);
});

test('kod SMS: limit ponownej wysyłki i błędny kod', async () => {
  await call('/api/auth/request-code', { method: 'POST', body: { phone: '600700800' } });
  assert.equal((await call('/api/auth/request-code', { method: 'POST', body: { phone: '600700800' } })).status, 429);
  const wrong = await call('/api/auth/verify', { method: 'POST', body: { phone: '600700800', code: '000000', name: 'T', acceptTerms: true } });
  // 1 na milion, że wylosowano 000000 – wtedy test zgłosi 200
  assert.equal(wrong.status, 400);
});

test('pliki statyczne i ochrona przed wyjściem z katalogu', async () => {
  const res = await fetch(base + '/');
  assert.equal(res.status, 200);
  assert.match(await res.text(), /Karta stałego klienta/);
  assert.equal((await fetch(base + '/barber')).status, 200);
  assert.equal((await fetch(base + '/admin')).status, 200);
  assert.equal((await fetch(base + '/..%2fsrc%2fserver.js')).status, 404);
});
