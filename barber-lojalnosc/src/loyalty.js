// Logika programu lojalnościowego: pieczątki, nagrody, polecenia.
'use strict';
const { getSettings, tx } = require('./db');

class LoyaltyError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

// Pieczątki wygasają, jeśli od ostatniej wizyty minęło więcej niż X miesięcy.
function stampsExpired(client, settings, now = new Date()) {
  if (!client.last_visit_at || !settings.stamp_valid_months) return false;
  const last = new Date(client.last_visit_at.replace(' ', 'T') + 'Z');
  const limit = new Date(last);
  limit.setUTCMonth(limit.getUTCMonth() + settings.stamp_valid_months);
  return now > limit;
}

function effectiveStamps(client, settings) {
  return stampsExpired(client, settings) ? 0 : client.stamps;
}

/**
 * Barber dodaje pieczątkę za opłaconą wizytę.
 * - max 1 pieczątka na klienta dziennie (ochrona przed nadużyciami),
 * - po zebraniu `stamps_required` pieczątek powstaje nagroda,
 * - przy PIERWSZEJ wizycie poleconego klienta obie strony dostają nagrodę za polecenie.
 */
function addStamp(db, clientId, barberId) {
  return tx(db, () => {
    const settings = getSettings(db);
    const client = db.prepare('SELECT * FROM clients WHERE id = ?').get(clientId);
    if (!client) throw new LoyaltyError('Nie znaleziono klienta', 404);

    const today = db
      .prepare("SELECT COUNT(*) AS n FROM visits WHERE client_id = ? AND date(created_at, 'localtime') = date('now', 'localtime')")
      .get(clientId).n;
    if (today > 0) throw new LoyaltyError('Ten klient dostał już dziś pieczątkę', 409);

    const isFirstVisit = db.prepare('SELECT COUNT(*) AS n FROM visits WHERE client_id = ?').get(clientId).n === 0;

    db.prepare('INSERT INTO visits(client_id, barber_id) VALUES (?, ?)').run(clientId, barberId);

    let stamps = effectiveStamps(client, settings) + 1;
    const newRewards = [];
    if (stamps >= settings.stamps_required) {
      stamps -= settings.stamps_required;
      db.prepare("INSERT INTO rewards(client_id, type, description) VALUES (?, 'loyalty', ?)").run(
        clientId,
        settings.loyalty_reward
      );
      newRewards.push({ type: 'loyalty', description: settings.loyalty_reward });
    }

    db.prepare("UPDATE clients SET stamps = ?, last_visit_at = datetime('now') WHERE id = ?").run(stamps, clientId);

    if (isFirstVisit && client.referred_by) {
      const ins = db.prepare(
        "INSERT INTO rewards(client_id, type, description, source_client_id) VALUES (?, 'referral', ?, ?)"
      );
      ins.run(client.referred_by, settings.referral_reward, clientId); // polecający
      ins.run(clientId, settings.referral_reward, client.referred_by); // polecony
      newRewards.push({ type: 'referral', description: settings.referral_reward });
    }

    return { stamps, stampsRequired: settings.stamps_required, newRewards };
  });
}

function redeemReward(db, rewardId, barberId) {
  const r = db.prepare('SELECT * FROM rewards WHERE id = ?').get(rewardId);
  if (!r) throw new LoyaltyError('Nie znaleziono nagrody', 404);
  if (r.redeemed_at) throw new LoyaltyError('Nagroda została już wykorzystana', 409);
  db.prepare("UPDATE rewards SET redeemed_at = datetime('now'), redeemed_by = ? WHERE id = ?").run(barberId, rewardId);
  return { ok: true };
}

function clientCard(db, clientId) {
  const settings = getSettings(db);
  const c = db.prepare('SELECT * FROM clients WHERE id = ?').get(clientId);
  if (!c) return null;
  const rewards = db
    .prepare('SELECT id, type, description, created_at FROM rewards WHERE client_id = ? AND redeemed_at IS NULL ORDER BY id')
    .all(clientId);
  const referrals = db.prepare('SELECT COUNT(*) AS n FROM clients WHERE referred_by = ?').get(clientId).n;
  const referralsVisited = db
    .prepare("SELECT COUNT(*) AS n FROM rewards WHERE client_id = ? AND type = 'referral' AND source_client_id IN (SELECT id FROM clients WHERE referred_by = ?)")
    .get(clientId, clientId).n;
  return {
    name: c.name,
    memberCode: c.member_code,
    referralCode: c.referral_code,
    stamps: effectiveStamps(c, settings),
    stampsRequired: settings.stamps_required,
    rewards,
    referrals,
    referralsVisited,
  };
}

module.exports = { addStamp, redeemReward, clientCard, effectiveStamps, LoyaltyError };
