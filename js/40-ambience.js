'use strict';
// AMBIENT SOUNDS — 🎧 in "Open and write": a fireplace, rain, a café, a forest and a summer night, mixed to
// your liking while you write. Every sound is made right here by the phone (noise shaped by filters, little
// crackles, clinks, birds and crickets), so nothing is downloaded. Your mix is kept in set.amb.

const AMB = {
  fire: { icon: '🔥', name: 'Fireplace' },
  rain: { icon: '🌧', name: 'Rain' },
  cafe: { icon: '☕', name: 'Café' },
  forest: { icon: '🌲', name: 'Forest' },
  night: { icon: '🦗', name: 'Summer night' },
};
set.amb ||= {};
let amb = null; // { ctx, out: { fire: gain node… }, timers }

// A few seconds of noise: 'brown' (deep, like rain on a roof) or 'white' (bright, like a hiss)
function noiseBuffer(ctx, kind, secs = 4) {
  const buf = ctx.createBuffer(1, ctx.sampleRate * secs, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < d.length; i++) d[i] = kind === 'brown' ? (last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02) * 3.5 : Math.random() * 2 - 1;
  return buf;
}
function loop(ctx, buf, to, filterType, freq, q = 1) {
  const src = Object.assign(ctx.createBufferSource(), { buffer: buf, loop: true });
  const f = Object.assign(ctx.createBiquadFilter(), { type: filterType });
  f.frequency.value = freq;
  f.Q.value = q;
  src.connect(f).connect(to);
  src.start();
  return f;
}
// A short sound now: a tone that slides from one pitch to another, or a click of noise
function blip(ctx, to, { freq, to: freq2 = freq, secs = 0.1, vol = 0.3, type = 'sine' }) {
  const o = Object.assign(ctx.createOscillator(), { type });
  const g = ctx.createGain();
  const t = ctx.currentTime;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(freq2, t + secs);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.001, t + secs);
  o.connect(g).connect(to);
  o.start(t);
  o.stop(t + secs + 0.05);
}
function crackle(ctx, to, white) {
  const src = Object.assign(ctx.createBufferSource(), { buffer: white });
  const g = ctx.createGain();
  const t = ctx.currentTime;
  g.gain.setValueAtTime(0.6 + Math.random(), t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.03 + Math.random() * 0.05);
  const hp = Object.assign(ctx.createBiquadFilter(), { type: 'highpass' });
  hp.frequency.value = 1500 + Math.random() * 3000;
  src.connect(hp).connect(g).connect(to);
  src.start(t, Math.random() * 3, 0.1);
}
// A volume knob in front of `to`, set to v
function quieter(ctx, v, to) {
  const g = ctx.createGain();
  g.gain.value = v;
  g.connect(to);
  return g;
}
// Something that happens again and again at random moments, while its sound is up
function every(minMs, maxMs, what, key) {
  const go = () => {
    if (amb && (set.amb[key] || 0) > 0 && !document.hidden) what();
    amb?.timers.push(setTimeout(go, minMs + Math.random() * (maxMs - minMs)));
  };
  go();
}

function startAmbience() {
  if (amb) return amb.ctx.resume();
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const brown = noiseBuffer(ctx, 'brown');
  const white = noiseBuffer(ctx, 'white');
  const out = Object.keys(AMB).reduce((o, k) => {
    const g = ctx.createGain();
    g.gain.value = 0;
    g.connect(ctx.destination);
    return { ...o, [k]: g };
  }, {});
  amb = { ctx, out, timers: [] };
  // fireplace: a low roar and crackles
  loop(ctx, brown, out.fire, 'lowpass', 350);
  every(40, 260, () => crackle(ctx, out.fire, white), 'fire');
  // rain: steady, softened noise and a few drops
  loop(ctx, brown, out.rain, 'lowpass', 1100);
  loop(ctx, white, quieter(ctx, 0.05, out.rain), 'highpass', 5000);
  every(30, 160, () => crackle(ctx, out.rain, white), 'rain');
  // café: a murmur of voices, cups and spoons now and then
  const murmur = loop(ctx, brown, out.cafe, 'bandpass', 500, 0.8);
  every(800, 2400, () => murmur.frequency.setTargetAtTime(380 + Math.random() * 300, ctx.currentTime, 0.4), 'cafe');
  every(2500, 9000, () => blip(ctx, out.cafe, { freq: 2600 + Math.random() * 1400, secs: 0.35, vol: 0.12, type: 'triangle' }), 'cafe');
  // forest: wind in the leaves and birds
  const wind = loop(ctx, white, out.forest, 'bandpass', 700, 0.6);
  every(1500, 4000, () => wind.frequency.setTargetAtTime(400 + Math.random() * 900, ctx.currentTime, 1.2), 'forest');
  every(1800, 6000, () => {
    const base = 2200 + Math.random() * 1800;
    [0, 120, 240].slice(0, 1 + Math.floor(Math.random() * 3)).forEach((ms) =>
      setTimeout(() => blip(ctx, out.forest, { freq: base, to: base * 1.4, secs: 0.09, vol: 0.12 }), ms),
    );
  }, 'forest');
  // summer night: crickets chirping in threes, and a soft breeze
  loop(ctx, brown, quieter(ctx, 0.4, out.night), 'lowpass', 300);
  every(600, 1100, () => [0, 70, 140].forEach((ms) => setTimeout(() => blip(ctx, out.night, { freq: 4400, secs: 0.05, vol: 0.06 }), ms)), 'night');
  mixAmbience();
}

// Each sound's volume, from your mix (the app being in the background: all silent)
function mixAmbience() {
  if (!amb) return;
  Object.entries(amb.out).forEach(([k, g]) => g.gain.setTargetAtTime(document.hidden ? 0 : (set.amb[k] || 0) * 0.5, amb.ctx.currentTime, 0.4));
}
const anySound = () => Object.values(set.amb).some((v) => v > 0);

$('#wView').insertAdjacentHTML('afterbegin', '<button type="button" id="wAmb" aria-label="Ambient sounds">🎧</button>');
$('#wView').insertAdjacentHTML(
  'afterend',
  `<div id="ambMix" class="ambmix" hidden>${Object.entries(AMB).reduce(
    (h, [k, a]) => h + `<label><span>${a.icon} <span>${a.name}</span></span><input type="range" min="0" max="1" step="0.05" data-amb="${k}" value="${set.amb[k] || 0}"></label>`,
    '',
  )}</div>`,
);
// (the mix opens under the top bar of the sheet)
$('#dlgWrite .sheet-h').after($('#ambMix'));

$('#wAmb').onclick = () => {
  $('#ambMix').hidden = !$('#ambMix').hidden;
  $('#wAmb').classList.toggle('on', !$('#ambMix').hidden || anySound());
};
$('#ambMix').oninput = (e) => {
  const k = e.target.dataset.amb;
  if (!k) return;
  set.amb[k] = +e.target.value;
  saveSet();
  if (anySound()) startAmbience();
  mixAmbience();
};

// Opening the Doc: your sounds again (after a tap, as phones want); closing it: quiet
$('#dlgWrite').addEventListener('pointerdown', () => anySound() && startAmbience());
$('#dlgWrite').addEventListener('close', () => {
  amb?.ctx.suspend();
  $('#ambMix').hidden = true;
});
document.addEventListener('visibilitychange', mixAmbience);
