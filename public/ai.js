/* The computer opponent. Loaded after the game script and shares its globals.
   Levels: easy, medium, hard, expert (looks ahead), three personalities, and learner (copies your picks). */
const SKIP = 'Skipped';
const factorOf = f => f == 'main' ? 1 : f == 'second' ? .8 : .5;

/* ---- what a team offers ---- */
let PAR = null;
function par(t) { // average value of a player whose main position is t
  if (!PAR) { const sum = {}, n = {}; for (const k in POS) for (const c of POS[k][0]) { sum[c] = (sum[c] || 0) + priceOf(k); n[c] = (n[c] || 0) + 1; }
    PAR = Object.fromEntries(Object.keys(sum).map(c => [c, sum[c] / n[c]])); }
  return PAR[t] || 4;
}
const POOLS = new Map();
function pool_(team) { // the team's players as compact records, best first
  const key = `${S.era}|${team.k}|${team.n}`;
  if (!POOLS.has(key)) POOLS.set(key, squadOf(team).map(x => ({ name: x[0], k: plain(x[0]), v: priceOf(x[0]), pos: posOf(x[0]) })).sort((a, b) => b.v - a.v));
  return POOLS.get(key);
}
const fitAt = (x, t) => x.pos[0].includes(t) ? 'main' : x.pos[1].includes(t) ? 'second' : '';
const openSlots = p => p.squad.map((v, i) => v ? null : i).filter(i => i != null);
const takenNow = () => new Set(S.players.flatMap(q => q.squad).filter(Boolean).map(plain));
/* best value x fit a team offers for one position */
function bestFor(list, t, taken, cap) {
  let best = 0;
  for (const x of list) { if (x.v <= best) break; if (taken.has(x.k) || x.v > cap) continue; const f = fitAt(x, t); if (f) best = Math.max(best, x.v * factorOf(f)); }
  return best;
}
/* expected best player a random spin offers for each position */
function outlook(slots, taken) {
  const teams = S.labs.map(pool_).filter(l => l.length);
  const out = {};
  for (const t of new Set(slots)) out[t] = teams.reduce((s, l) => s + bestFor(l, t, taken, 99), 0) / (teams.length || 1);
  return out;
}

/* ---- budget plan: share the money by where big players are likely to turn up ---- */
function budgetPlan(p, taken) {
  if (!S.budget) return null;
  const types = openSlots(p).map(i => p.slots[i]), like = outlook(types, taken);
  const total = types.reduce((s, t) => s + (like[t] || 3), 0), money = moneyLeft(p);
  return Object.fromEntries(types.map(t => [t, money * (like[t] || 3) / total]));
}

/* ---- blocking: how much would this player raise an opponent's rating over their next best choice here? ---- */
function blockValue(name, list, taken) {
  let most = 0;
  S.players.forEach((q, i) => {
    if (i == who()) return;
    for (const j of openSlots(q)) {
      const t = q.slots[j], f = fitOf(name, t); if (!f) continue;
      const without = new Set(taken).add(plain(name));
      most = Math.max(most, priceOf(name) * factorOf(f) - bestFor(list, t, without, S.budget ? maxSpend(q) : 99));
    }
  });
  return most;
}

/* ---- learner: a small softmax (conditional logit) model trained on your own picks ---- */
const LKEY = 'sd_learn', FEATURES = 5;
let BRAIN = { w: [2, 1, .3, .2, .2], n: 0 };
try { const m = JSON.parse(localStorage.getItem(LKEY)); if (m && m.w.length == FEATURES && m.w.every(Number.isFinite)) BRAIN = m; } catch (e) {}
const features = (name, t, taken, list) => { const v = priceOf(name), f = fitOf(name, t);
  return [v / 10, f == 'main' ? 1 : 0, f == 'second' ? 1 : 0, (v - par(t)) / 10, blockValue(name, list, taken) / 10]; };
const dot = x => x.reduce((s, v, i) => s + v * BRAIN.w[i], 0);
/* called for every pick a person makes on this device */
function aiLearn(p, slot, name) {
  if (!S.cur || !Object.keys(POS).length) return;
  const taken = takenNow(), list = pool_(S.cur), t = p.slots[slot];
  const options = list.filter(x => !taken.has(x.k) && (!S.budget || x.v <= maxSpend(p)));
  const chosen = options.findIndex(x => x.k == plain(name));
  if (chosen < 0 || options.length < 2) return;
  const X = options.map(x => features(x.name, t, taken, list)), z = X.map(dot), top = Math.max(...z);
  const e = z.map(v => Math.exp(v - top)), sum = e.reduce((a, b) => a + b, 0);
  for (let i = 0; i < FEATURES; i++) BRAIN.w[i] += .05 * (X[chosen][i] - X.reduce((s, x, k) => s + x[i] * e[k] / sum, 0));
  BRAIN.n++;
  try { localStorage.setItem(LKEY, JSON.stringify(BRAIN)); } catch (err) {}
  aiNote();
}
function aiNote() { const el = $('#aiLearned'); if (el) el.textContent = `Learner has studied ${BRAIN.n} of your picks${BRAIN.n < 50 ? ' (it needs about 50 to pick up your style)' : ''}.`; }

/* ---- look ahead: finish the draft many times with random spins and count wins ---- */
const seatAt = t => { const keep = S.t; S.t = t; const s = who(); S.t = keep; return s; };
function rollout(move, me) {
  const sq = S.players.map(q => ({ slots: q.slots, open: openSlots(q), score: strength(q), money: S.budget ? moneyLeft(q) : Infinity, clubs: q.squad.reduce((o, v) => { if (v && v != SKIP) for (const c of tr(v).c || []) o[c] = (o[c] || 0) + 1; return o; }, {}), links: links(q) }));
  const taken = takenNow(), teams = S.labs.map(pool_).filter(l => l.length), n = S.players.length;
  const give = (s, x, slot) => { const q = sq[s]; q.score += x.v * factorOf(fitAt(x, q.slots[slot])); q.money -= x.v; q.open.splice(q.open.indexOf(slot), 1); taken.add(x.k);
    for (const c of tr(x.name).c || []) { q.links += q.clubs[c] || 0; q.clubs[c] = (q.clubs[c] || 0) + 1; } };
  give(me, move.x, move.slot);
  let list = pool_(S.cur);
  for (let t = S.t + 1, guard = 0; sq.some(q => q.open.length) && guard < 200; t++, guard++) {
    if (t % n == 0 || !list.length) list = teams[Math.random() * teams.length | 0];
    const s = seatAt(t), q = sq[s]; if (!q.open.length) continue;
    const cap = q.money - 3 * (q.open.length - 1);
    let pick = null, slot = null, val = -1;
    for (const x of list) { // quick, slightly noisy greedy pick
      if (x.v <= val) break; if (taken.has(x.k) || x.v > cap) continue;
      for (const i of q.open) { const f = fitAt(x, q.slots[i]); if (!f) continue; const v = x.v * factorOf(f) * (.7 + Math.random() * .6); if (v > val) { val = v; pick = x; slot = i; } }
    }
    if (pick) give(s, pick, slot); else { q.score += 1.5; q.money -= 3; q.open.pop(); }
  }
  const rank = q => Math.round(q.score) * 1000 + q.links, mine = sq[me], rival = sq.filter((_, i) => i != me).sort((a, b) => rank(b) - rank(a))[0];
  return (rank(mine) > rank(rival) ? 1 : rank(mine) == rank(rival) ? .5 : 0) + (mine.score - rival.score) / 400;
}

/* team-mates this pick would add (the tie-breaker) */
const linkGain = (p, name) => p.squad.reduce((n, v) => n + (v && v != SKIP ? (tr(v).c || []).filter(c => (tr(name).c || []).includes(c)).length : 0), 0);
var PARW = 0, BLOCKW = .3, LINKW = .15, SPINW = .7;

/* ---- the decision ---- */
function aiChoose(p) {
  const c = S.cur, level = p.ai, slots = S.sel != null ? [S.sel] : openSlots(p), taken = takenNow(), list = pool_(c);
  const open2 = list.filter(x => !taken.has(x.k) && (!S.budget || x.v <= maxSpend(p)));
  const check = c.ch && (S.challenges || []).length > 1 ? CHECKS[c.ch] : null, meets = check ? open2.filter(x => check(x.name)) : open2;
  const canSpin = p.rr > 0 && (S.rrAny || S.t % S.players.length == 0);
  if (check && !meets.length && canSpin && open2.length) return { respin: true };
  const free = meets.length ? meets : open2;
  const note = !c.ch || c.ch == 'Free pick' ? '' : !CHECKS[c.ch] ? ' It cannot check your own challenges.' : meets.length ? ` Meets "${c.ch}".` : ` Nobody left could be shown to meet "${c.ch}".`;

  const tier = (match, fit) => free.flatMap(x => slots.filter(i => match(x, p.slots[i])).map(i => ({ x, name: x.name, slot: i, cost: x.v, fit })));
  let all = tier((x, t) => fitAt(x, t) == 'main', 'main');
  if (!all.length) all = tier((x, t) => fitAt(x, t) == 'second', 'second');
  if (!all.length) {
    if (canSpin && free.length) return { respin: true };
    all = tier((x, t) => x.pos[0].some(k => (NEAR[t] || []).includes(k)), 'near');
    if (!all.length) all = tier(() => true, 'none');
  }
  if (!all.length) return { name: `${c.n} squad player ${S.t + 1}`, slot: slots[0] };

  const plan = ['hard', 'expert', 'blocker', 'bargain'].includes(level) ? budgetPlan(p, taken) : null;
  const flat = S.budget ? moneyLeft(p) / openSlots(p).length : 0;
  for (const m of all) {
    const t = p.slots[m.slot], value = m.cost * factorOf(m.fit == 'near' || m.fit == 'none' ? '' : m.fit);
    const over = S.budget && level != 'star' ? .6 * Math.max(0, m.cost - (plan ? 1.3 * plan[t] : 1.5 * flat)) : 0;
    if (level == 'learner') m.score = dot(features(m.name, t, taken, list)) - over / 10;
    else if (level == 'bargain') m.score = value - 1.5 * Math.max(0, m.cost - (plan ? .9 * plan[t] : .8 * par(t)));
    else if (level == 'blocker') m.score = value - over + .8 * blockValue(m.name, list, taken);
    else if (level == 'hard' || level == 'expert') m.score = value - PARW * par(t) - over + BLOCKW * blockValue(m.name, list, taken) + LINKW * linkGain(p, m.name);
    else m.score = value - over;
  }
  all.sort((a, b) => b.score - a.score || Math.random() - .5);
  let best = all[level == 'easy' ? Math.floor(Math.random() * Math.min(10, all.length)) : 0];

  if (level == 'expert' && all.length > 1) { // try the strongest candidates many times each
    const me = who(), shortlist = [...all.slice(0, 6), ...[...all].sort((a, b) => b.cost - a.cost).slice(0, 3)];
    let top = -Infinity;
    for (const m of new Set(shortlist)) { let total = 0; for (let k = 0; k < 150; k++) total += rollout(m, me);
      total += m.score / 100; // the Hard score breaks near-equal results
      if (total > top) { top = total; best = m; } }
  }
  // re-spin when this team is clearly worse than a typical spin
  if ((level == 'hard' || level == 'expert' || level == 'star') && canSpin && openSlots(p).length > 2) {
    const types = slots.map(i => p.slots[i]), like = outlook(types, taken);
    const usual = Math.max(...types.map(t => Math.min(like[t] || 0, S.budget ? maxSpend(p) : 99)));
    if (best.cost * factorOf(best.fit) < (level == 'star' ? 1 : SPINW) * usual) return { respin: true, weak: true };
  }
  return { name: best.name, slot: best.slot, cost: best.cost, fit: best.fit, note };
}
aiNote();
