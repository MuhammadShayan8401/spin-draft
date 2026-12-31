/* Music and sound effects, synthesised with the Web Audio API: original, no audio files, works offline. */
const SOUND = { muted: false, music: 60, effects: 70 }; // volumes are 0 to 100
try {
  const saved = JSON.parse(localStorage.getItem('sd_sound')) || {};
  for (const k of ['music', 'effects']) { // older versions saved on/off
    if (typeof saved[k] == 'number' && saved[k] >= 0 && saved[k] <= 100) SOUND[k] = saved[k];
    else if (saved[k] === false) SOUND[k] = 0;
  }
  SOUND.muted = saved.muted === true || (saved.music === false && saved.effects === false);
  if (saved.music === false && saved.effects === false) { SOUND.music = 60; SOUND.effects = 70; }
} catch (e) {}
let ac = null, musicOut = null, fxOut = null, noiseBuf = null, musicTimer = 0, step = 0, nextAt = 0;
const Ctx = window.AudioContext || window.webkitAudioContext; // older Safari only has the prefixed name
const level = (kind) => (SOUND.muted ? 0 : (SOUND[kind] / 100) ** 1.5); // gentler curve: the low end stays usable
function setGains() {
  if (!ac) return;
  musicOut.gain.value = 0.22 * level('music');
  fxOut.gain.value = 0.6 * level('effects');
}

function audio() { // browsers only allow sound after a tap, so this is first called from one
  if (!Ctx) return null;
  if (!ac) {
    try { ac = new Ctx(); } catch (e) { return null; }
    musicOut = ac.createGain(); musicOut.connect(ac.destination);
    fxOut = ac.createGain(); fxOut.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    setGains();
    const silent = ac.createBufferSource(); // older iOS unlocks only when something is played inside the tap
    silent.buffer = ac.createBuffer(1, 1, ac.sampleRate); silent.connect(ac.destination); silent.start(0);
  }
  // 'suspended', or 'interrupted' on iOS after a call or switching apps
  if (ac.state != 'running') { const p = ac.resume(); if (p) p.catch(() => {}); }
  return ac;
}
function envelope(out, at, length, peak) {
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(peak, at + Math.min(0.03, length / 4));
  g.gain.exponentialRampToValueAtTime(0.0001, at + length); g.connect(out); return g;
}
function tone(freq, length, { at = ac.currentTime, type = 'sine', peak = 0.5, to = null, out = fxOut } = {}) {
  const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, at);
  if (to) o.frequency.exponentialRampToValueAtTime(to, at + length);
  o.connect(envelope(out, at, length, peak)); o.start(at); o.stop(at + length + 0.05);
}
function noise(length, freq, { at = ac.currentTime, peak = 0.3, q = 1, out = fxOut } = {}) {
  const s = ac.createBufferSource(), f = ac.createBiquadFilter();
  s.buffer = noiseBuf; s.loop = true; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  s.connect(f); f.connect(envelope(out, at, length, peak)); s.start(at); s.stop(at + length + 0.05);
}

const FX = {
  tap: () => tone(520, 0.05, { type: 'triangle', peak: 0.18 }),
  tick: () => tone(1500, 0.03, { type: 'square', peak: 0.1 }),
  land: () => { tone(660, 0.18, { type: 'triangle' }); tone(990, 0.3, { at: ac.currentTime + 0.08, type: 'triangle', peak: 0.4 }); },
  pick: () => { tone(160, 0.16, { to: 60, peak: 0.9 }); noise(0.08, 1800, { peak: 0.25 }); }, // a ball being struck
  cheer: () => { noise(2.2, 900, { peak: 0.5, q: 0.6 }); noise(1.8, 2200, { at: ac.currentTime + 0.15, peak: 0.25, q: 0.8 });
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, { at: ac.currentTime + i * 0.11, type: 'triangle', peak: 0.3 })); },
};
function play(name) { if (level('effects') && !document.hidden && audio()) FX[name](); }

/* music: a calm four-chord loop with a soft beat */
const CHORDS = [[220, 261.6, 329.6], [174.6, 220, 261.6], [261.6, 329.6, 392], [196, 246.9, 293.7]];
const BEAT = 60 / 92;
function schedule() {
  while (nextAt < ac.currentTime + 0.5) {
    const chord = CHORDS[Math.floor(step / 8) % CHORDS.length], at = nextAt;
    if (step % 8 == 0) { for (const f of chord) tone(f, BEAT * 4, { at, peak: 0.16, out: musicOut }); tone(chord[0] / 2, BEAT * 3, { at, type: 'triangle', peak: 0.3, out: musicOut }); }
    if (step % 2 == 0) tone(120, 0.14, { at, to: 48, peak: 0.45, out: musicOut });
    else noise(0.04, 7000, { at, peak: 0.1, out: musicOut });
    tone(chord[[0, 1, 2, 1][step % 4]] * 2, BEAT / 3, { at, type: 'triangle', peak: 0.09, out: musicOut });
    step++; nextAt += BEAT / 2;
  }
}
function syncMusic() {
  const want = level('music') > 0 && !document.hidden && ac;
  if (want && !musicTimer) { nextAt = ac.currentTime + 0.1; musicTimer = setInterval(schedule, 120); schedule(); }
  if (!want && musicTimer) { clearInterval(musicTimer); musicTimer = 0; }
  setGains();
}

/* controls: the header button opens a panel with mute and two sliders */
const audible = () => level('music') > 0 || level('effects') > 0;
function drawSound() {
  const v = !audible() ? 0 : Math.max(SOUND.music, SOUND.effects) < 50 ? 1 : 2;
  $('#muteBtn').dataset.level = v;
  $('#muteBtn').setAttribute('aria-label', v ? 'Sound settings' : 'Sound settings (muted)');
  $('#soundMute').textContent = SOUND.muted ? 'Turn sound on' : 'Mute all';
  $('#soundMute').setAttribute('aria-pressed', SOUND.muted);
  for (const k of ['music', 'effects']) { $(`#vol_${k}`).value = SOUND[k]; $(`#out_${k}`).textContent = SOUND.muted || !SOUND[k] ? 'Off' : `${SOUND[k]}%`; }
  $('#soundNote').textContent = Ctx ? 'No sound on a phone? Turn up the media volume and switch off silent mode.' : 'This browser cannot play game sounds.';
}
function setSound(change) {
  Object.assign(SOUND, change);
  try { localStorage.setItem('sd_sound', JSON.stringify(SOUND)); } catch (e) {}
  drawSound(); if (audio()) syncMusic();
}
$('#muteBtn').onclick = () => { drawSound(); $('#soundBox').showModal(); };
$('#soundClose').onclick = () => $('#soundBox').close();
$('#soundBox').addEventListener('click', e => { if (e.target == $('#soundBox')) $('#soundBox').close(); });
$('#soundMute').onclick = () => setSound(SOUND.muted || !audible() ? { muted: false, music: SOUND.music || 60, effects: SOUND.effects || 70 } : { muted: true });
for (const k of ['music', 'effects']) $(`#vol_${k}`).oninput = e => setSound({ [k]: +e.target.value, muted: false });
$('#soundTest').onclick = () => { if (audio()) play('land'); };
$('#menuSound').onclick = () => { $('#menu').close(); $('#muteBtn').click(); };
/* a touch counts as permission for sound only when the finger lifts, so listen for that, clicks and keys */
for (const type of ['pointerup', 'touchend', 'click', 'keydown']) document.addEventListener(type, () => { if (audible() && audio()) syncMusic(); }, { capture: true, passive: true });
document.addEventListener('click', e => { if (e.target.closest('button')) play('tap'); });
document.addEventListener('visibilitychange', () => {
  if (!ac) return;
  syncMusic();
  const p = document.hidden ? ac.suspend() : ac.resume(); if (p) p.catch(() => {}); // save battery in the background
});
drawSound();

/* hook the game's moments, without changing the screens' own code */
{
  let shuffling = false, lastPick = null, finished = false;
  const tile = showTile; showTile = function (n, landed, kind) { tile(n, landed, kind); if (shuffling) play(landed ? 'land' : 'tick'); };
  const shuffle = shuffleTo; shuffleTo = function (i) { shuffling = true; return shuffle(i).finally(() => { shuffling = false; }); };
  const wheel = chSpin; chSpin = function (list, i) { const t = setInterval(() => play('tick'), 160); return wheel(list, i).then(() => { clearInterval(t); play('land'); }); };
  const draw = render;
  render = function () {
    draw();
    if (S.done) { if (!finished && lastPick != null) play('cheer'); finished = true; lastPick = null; return; }
    if (lastPick != null && S.t == lastPick + 1) play('pick');
    finished = false; lastPick = S.t;
  };
}
