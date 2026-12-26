/* AI Lab: shows how the computer decided, how the learner is doing, and runs level-vs-level matches. */
const pct = v => Math.round(v * 100) + '%';

function labWhy() {
  const d = AI.last, box = $('#labWhy');
  if (!d) { box.innerHTML = '<p class="hint">Play a match against the computer, then come back to see its last decision.</p>'; return; }
  const sim = d.rows.some(r => r.win != null);
  box.innerHTML = `<p><b>${esc(d.level)}</b> took <b>${esc(d.pick)}</b> from ${esc(d.team)}.</p>
  <div class="labScroll"><table><thead><tr><th>Candidate</th><th>Spot</th><th>Value</th><th>Score</th>${sim ? '<th>Simulated win rate</th>' : ''}</tr></thead><tbody>${d.rows.map(r => `<tr class="${r.name == d.pick ? 'on' : ''}"><td>${esc(r.name)}</td><td>${esc(r.pos)}</td><td>${r.value}</td><td>${r.score}</td>${sim ? `<td>${r.runs ? `${Math.max(0, Math.min(100, r.win))}% <small>(${r.runs} runs)</small>` : '—'}</td>` : ''}</tr>`).join('')}</tbody></table></div>
  <p class="hint">${sim ? 'Win rates include a small bonus or penalty for the rating margin, and assume simplified opponents. ' : ''}The top eight candidates are shown.</p>`;
}

const bar = (label, share, text) => `<div class="labBar"><span>${label}</span><div><i style="width:${Math.max(0, Math.min(100, share * 100))}%"></i></div><b>${text}</b></div>`;
function labLearner() {
  const log = BRAIN.log || [], avg = i => log.reduce((s, r) => s + r[i], 0) / (log.length || 1);
  const names = ['Player value', 'Main position', 'Second position', 'Rarity', 'Blocking'], top = Math.max(1, ...BRAIN.w.map(Math.abs));
  $('#labLearn').innerHTML = `<p>${BRAIN.n} picks studied.</p>` + (log.length ? `<p class="sub2">Predicting your pick (last ${log.length}), checked before it learns from that pick:</p>
    ${bar('Exact pick', avg(0), pct(avg(0)))}${bar('Random guess', avg(2), pct(avg(2)))}${bar('In its top 3', avg(1), pct(avg(1)))}${bar('Random top 3', avg(3), pct(avg(3)))}` : '<p class="hint">Make picks in a single-device match and its accuracy appears here.</p>')
    + '<p class="sub2">Weights (what it thinks you care about)</p>' + BRAIN.w.map((w, i) => bar(names[i], Math.abs(w) / top, w.toFixed(2))).join('');
}
$('#labReset').onclick = () => { if (!confirm('Forget everything the learner has studied?')) return; BRAIN = { w: [2, 1, .3, .2, .2], n: 0 }; try { localStorage.removeItem(LKEY); } catch (e) {} labLearner(); aiNote(); };

/* one whole match between two levels, without touching the screen or the current match */
function simulate(levels, budget) {
  const keep = S, seats = levels.map((l, i) => ({ name: l + i, ai: l, color: '#000', squad: Array(11).fill(null), rr: 1, ...mk('4-3-3') }));
  S = { src: 'both', posOn: false, snake: true, used: [], noRepeat: false, squadOnly: false, era: 'current', budget, wheel: null, challenges: [], respins: 1, rrAny: false, t: 0, cur: null, sel: null, done: false, busy: false, heldCh: null, order: [0, 1], players: seats };
  AI.quiet = true;
  try {
    newLabels();
    const spin = () => S.labs[Math.random() * S.labs.length | 0];
    let team = null;
    for (let guard = 0; S.t < 22 && guard < 100; guard++) {
      const p = S.players[who()];
      if (S.t % 2 == 0 && !team) team = spin();
      S.cur = { ...team }; S.sel = null;
      const m = aiChoose(p);
      if (m.respin) { p.rr--; team = spin(); continue; }
      p.squad[m.slot] = m.name; S.t++;
      if (S.t % 2 == 0) team = null;
    }
    const w = winners();
    return { first: w.length > 1 ? null : S.players.indexOf(w[0]) };
  } finally { S = keep; AI.quiet = false; }
}
let labRun = 0;
async function labCompare() {
  const run = ++labRun, a = $('#labA').value, b = $('#labB').value, budget = +$('#labBudget').value, games = +$('#labGames').value;
  let wa = 0, wb = 0, draw = 0;
  for (let n = 0; n < games && run == labRun; n++) {
    const swap = n % 2 == 1, r = simulate(swap ? [b, a] : [a, b], budget); // take turns going first
    if (r.first == null) draw++; else if ((r.first == 0) != swap) wa++; else wb++;
    const done = n + 1;
    $('#labOut').innerHTML = bar(`A: ${esc(a)}`, wa / done, wa) + bar(`B: ${esc(b)}`, wb / done, wb) + bar('Draws', draw / done, draw) + `<p class="hint">${done} of ${games} matches, current squads, 4-3-3. Small runs vary a lot.</p>`;
    await new Promise(res => setTimeout(res, 20));
  }
}
const ready = () => [SQUADS.club, POS, TRAITS].every(d => Object.keys(d).length);
$('#labGo').onclick = () => { if (ready()) labCompare(); else $('#labOut').textContent = 'Player data is still loading. Try again in a moment.'; };
$('#labStop').onclick = () => { labRun++; };

let labFrom = 'setup';
function openLab(from) { labFrom = from; $('#' + from).hidden = true; $('#labPage').hidden = false; labWhy(); labLearner(); scrollTo(0, 0); }
$('#openLab').onclick = () => openLab('setup');
$('#gameWhy').onclick = () => openLab('game'); // allowed mid-spin: the spin finishes behind the Lab
$('#labBack').onclick = () => { labRun++; $('#labPage').hidden = true; $('#' + labFrom).hidden = false; if (labFrom == 'game') render(); };
