/* Music and sound effects, synthesised with the Web Audio API: original, no audio files, works offline. */
const SOUND = { music: true, effects: true };
try { Object.assign(SOUND, JSON.parse(localStorage.getItem('sd_sound')) || {}); } catch (e) {}
let ac = null, musicOut = null, fxOut = null, noiseBuf = null, musicTimer = 0, step = 0, nextAt = 0;

function audio() { // browsers only allow sound after a tap, so this is first called from one
  if (!ac) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    ac = new Ctx();
    musicOut = ac.createGain(); musicOut.gain.value = 0.11; musicOut.connect(ac.destination);
    fxOut = ac.createGain(); fxOut.gain.value = 0.35; fxOut.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state == 'suspended') ac.resume();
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
function play(name) { if (SOUND.effects && !document.hidden && audio()) FX[name](); }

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
  const want = SOUND.music && !document.hidden && ac;
  if (want && !musicTimer) { nextAt = ac.currentTime + 0.1; musicOut.gain.value = 0.11; musicTimer = setInterval(schedule, 120); schedule(); }
  if (!want && musicTimer) { clearInterval(musicTimer); musicTimer = 0; musicOut.gain.value = 0; }
}

/* controls: one mute button in the header, separate switches in the menu */
function drawSound() {
  const on = SOUND.music || SOUND.effects;
  $('#muteBtn').textContent = on ? '🔊' : '🔇';
  $('#muteBtn').setAttribute('aria-label', on ? 'Mute all sound' : 'Turn sound on');
  $('#musicBtn').textContent = `Music: ${SOUND.music ? 'on' : 'off'}`;
  $('#fxBtn').textContent = `Sound effects: ${SOUND.effects ? 'on' : 'off'}`;
}
function setSound(change) {
  Object.assign(SOUND, change);
  try { localStorage.setItem('sd_sound', JSON.stringify(SOUND)); } catch (e) {}
  drawSound(); if (audio()) syncMusic();
}
$('#muteBtn').onclick = () => { const on = !(SOUND.music || SOUND.effects); setSound({ music: on, effects: on }); };
$('#musicBtn').onclick = () => setSound({ music: !SOUND.music });
$('#fxBtn').onclick = () => setSound({ effects: !SOUND.effects });
document.addEventListener('pointerdown', () => { if ((SOUND.music || SOUND.effects) && audio()) syncMusic(); });
document.addEventListener('click', e => { if (e.target.closest('button')) play('tap'); });
document.addEventListener('visibilitychange', () => { if (ac) syncMusic(); });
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
