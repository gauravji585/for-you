/* ============================================================
   For You ✨ — script.js (interactive edition)
   Music + SFX, starfield, hearts, letter, moon wishes,
   catch game, memory game, love-o-meter, scratch card,
   magnet poetry, constellation, fireworks, runaway finale.
   ============================================================ */
'use strict';

const $  = (s, c) => (c || document).querySelector(s);
const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));

const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};

/* ============================================================
   1. TOAST
   ============================================================ */
const toast = $('#toast');
let toastTimer = null;
function showToast(msg, ms) {
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), ms || 2600);
}

/* ============================================================
   2. AUDIO — generative music + sound effects
   ============================================================ */
const musicBtn = $('#music-btn');
let audioCtx = null;
let masterGain = null;
let musicOn = false;
let noteTimer = null;
let chordTimer = null;

const MELODY = [
  [0, 'C5', 1.6], [1.8, 'E5', 1.4], [3.4, 'G5', 2.0], [5.8, 'B4', 1.4],
  [7.4, 'C5', 1.8], [9.4, 'A4', 1.4], [11.0, 'G4', 2.2], [13.4, 'E5', 1.6],
  [15.0, 'G5', 1.8], [16.8, 'A5', 1.2], [18.2, 'G5', 1.8], [20.0, 'E5', 1.4],
  [21.6, 'C5', 1.4], [23.0, 'D5', 1.4], [24.4, 'C5', 2.6]
];

const NOTE_FREQS = {
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00,
  A4: 440.00, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25,
  F5: 698.46, G5: 783.99, A5: 880.00, C6: 1046.5, E6: 1318.5, G6: 1568.0
};

const CHORDS = [
  ['C4', 'E4', 'G4'],
  ['A4', 'C5', 'E5'],
  ['F4', 'A4', 'C5'],
  ['G4', 'B4', 'D5']
];

function ensureAudio() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.0;
    const comp = audioCtx.createDynamicsCompressor();
    masterGain.connect(comp);
    comp.connect(audioCtx.destination);
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

function playNote(freq, when, dur, gainVal, type) {
  const osc = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  osc.type = type || 'sine';
  osc.frequency.value = freq;

  const vibrato = audioCtx.createOscillator();
  const vGain = audioCtx.createGain();
  vibrato.frequency.value = 5;
  vGain.gain.value = freq * 0.004;
  vibrato.connect(vGain);
  vGain.connect(osc.frequency);

  g.gain.setValueAtTime(0, when);
  g.gain.linearRampToValueAtTime(gainVal, when + 0.08);
  g.gain.exponentialRampToValueAtTime(0.0001, when + dur);

  const delay = audioCtx.createDelay();
  delay.delayTime.value = 0.34;
  const fb = audioCtx.createGain();
  fb.gain.value = 0.28;
  const wet = audioCtx.createGain();
  wet.gain.value = 0.3;
  g.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(wet);

  osc.connect(g);
  g.connect(masterGain);
  wet.connect(masterGain);

  osc.start(when); osc.stop(when + dur + 0.1);
  vibrato.start(when); vibrato.stop(when + dur + 0.1);
}

function playMelodyLoop() {
  const start = audioCtx.currentTime + 0.1;
  for (const [off, note, dur] of MELODY) {
    if (NOTE_FREQS[note] !== undefined) {
      playNote(NOTE_FREQS[note], start + off, dur, 0.16, 'sine');
      playNote(NOTE_FREQS[note] / 2, start + off, dur, 0.05, 'triangle');
    }
  }
  noteTimer = setTimeout(playMelodyLoop, 27500);
}

function playChordLoop() {
  const start = audioCtx.currentTime + 0.1;
  CHORDS.forEach((chord, i) => {
    const t = start + i * 6.8;
    chord.forEach(n => playNote(NOTE_FREQS[n] / 2, t, 6.5, 0.045, 'triangle'));
  });
  chordTimer = setTimeout(playChordLoop, 27200);
}

function startMusic() {
  if (!ensureAudio()) return;
  if (musicOn) return;
  musicOn = true;
  musicBtn.classList.add('playing');
  musicBtn.setAttribute('aria-pressed', 'true');
  masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
  masterGain.gain.setValueAtTime(masterGain.gain.value, audioCtx.currentTime);
  masterGain.gain.linearRampToValueAtTime(0.5, audioCtx.currentTime + 1.5);
  playMelodyLoop();
  playChordLoop();
}

function stopMusic() {
  musicOn = false;
  musicBtn.classList.remove('playing');
  musicBtn.setAttribute('aria-pressed', 'false');
  clearTimeout(noteTimer); clearTimeout(chordTimer);
  if (audioCtx && masterGain) {
    masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
    masterGain.gain.setValueAtTime(masterGain.gain.value, audioCtx.currentTime);
    masterGain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.8);
  }
}

musicBtn.addEventListener('click', () => {
  if (musicOn) { stopMusic(); showToast('music paused — the stars hum quietly'); }
  else { startMusic(); showToast('music on ♥'); }
});

/* ---- sound effects ---- */
function blip(freq, dur, type, gainVal, when, slideTo) {
  const t = when !== undefined ? when : audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gainVal || 0.12, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g); g.connect(masterGain);
  osc.start(t); osc.stop(t + dur + 0.05);
}

function sfx(name) {
  if (!audioCtx) return;
  const t = audioCtx.currentTime;
  switch (name) {
    case 'pop':
      blip(520 + Math.random() * 200, 0.09, 'sine', 0.14, t, 980);
      break;
    case 'flip':
      blip(300, 0.06, 'triangle', 0.08, t, 420);
      break;
    case 'match':
      blip(NOTE_FREQS.E6, 0.18, 'triangle', 0.1, t);
      blip(NOTE_FREQS.G6, 0.22, 'triangle', 0.09, t + 0.09);
      break;
    case 'sparkle':
      blip(NOTE_FREQS.G6, 0.1, 'sine', 0.07, t, NOTE_FREQS.C6 * 1.5);
      blip(NOTE_FREQS.E6, 0.14, 'sine', 0.06, t + 0.07);
      break;
    case 'win':
      ['C5', 'E5', 'G5', 'C6'].forEach((n, i) => blip(NOTE_FREQS[n], 0.3, 'triangle', 0.12, t + i * 0.12));
      break;
    case 'slide':
      blip(240, 0.05, 'sine', 0.05, t, 240 + Math.random() * 160);
      break;
  }
}

/* ============================================================
   3. STARFIELD + shooting stars
   ============================================================ */
const sky = $('#sky');
const skyCtx = sky.getContext('2d');
let stars = [];
let skyW = 0, skyH = 0;
let shootingStars = [];
let lastShoot = 0;

function buildSky() {
  skyW = sky.width = window.innerWidth;
  skyH = sky.height = window.innerHeight;
  const count = Math.min(260, Math.floor((skyW * skyH) / 6500));
  stars = Array.from({ length: count }, () => ({
    x: Math.random() * skyW,
    y: Math.random() * skyH,
    r: Math.random() * 1.6 + 0.4,
    base: Math.random() * 0.5 + 0.25,
    phase: Math.random() * Math.PI * 2,
    speed: Math.random() * 0.8 + 0.3,
    hue: Math.random() < 0.18 ? 'gold' : 'white'
  }));
}

function spawnShootingStar() {
  shootingStars.push({
    x: Math.random() * skyW * 0.7,
    y: Math.random() * skyH * 0.3,
    vx: 7 + Math.random() * 4,
    vy: 3 + Math.random() * 2,
    life: 1
  });
}

function drawSky(t) {
  skyCtx.clearRect(0, 0, skyW, skyH);
  for (const s of stars) {
    const tw = s.base + Math.sin(t * 0.001 * s.speed + s.phase) * 0.35;
    const a = Math.max(0.05, Math.min(1, tw));
    skyCtx.beginPath();
    skyCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    skyCtx.fillStyle = s.hue === 'gold' ? 'rgba(255, 214, 130, ' + a + ')' : 'rgba(255, 255, 255, ' + a + ')';
    skyCtx.fill();
  }
  if (t - lastShoot > 5000 + Math.random() * 4000) {
    lastShoot = t;
    spawnShootingStar();
  }
  shootingStars = shootingStars.filter(st => st.life > 0);
  for (const st of shootingStars) {
    st.x += st.vx; st.y += st.vy; st.life -= 0.012;
    const grad = skyCtx.createLinearGradient(st.x, st.y, st.x - st.vx * 12, st.y - st.vy * 12);
    grad.addColorStop(0, 'rgba(255,255,255,' + (0.9 * st.life) + ')');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    skyCtx.strokeStyle = grad;
    skyCtx.lineWidth = 2;
    skyCtx.beginPath();
    skyCtx.moveTo(st.x, st.y);
    skyCtx.lineTo(st.x - st.vx * 12, st.y - st.vy * 12);
    skyCtx.stroke();
  }
  requestAnimationFrame(drawSky);
}

window.addEventListener('resize', buildSky);
buildSky();
requestAnimationFrame(drawSky);

/* ============================================================
   4. FLOATING HEARTS + cursor glow
   ============================================================ */
const heartsLayer = $('#hearts-layer');
const HEART_GLYPHS = ['♥', '💖', '💗', '✦', '💛', '🌸'];

function spawnHeart(x, y, big) {
  const el = document.createElement('span');
  el.className = 'float-heart';
  el.textContent = HEART_GLYPHS[(Math.random() * HEART_GLYPHS.length) | 0];
  const size = big ? 26 + Math.random() * 16 : 12 + Math.random() * 12;
  el.style.left = (x !== undefined ? x : Math.random() * window.innerWidth) + 'px';
  el.style.bottom = (y !== undefined ? y : -40) + 'px';
  el.style.fontSize = size + 'px';
  el.style.setProperty('--dur', (big ? 2.6 : 4.5 + Math.random() * 3) + 's');
  el.style.setProperty('--drift', (Math.random() * 160 - 80) + 'px');
  el.style.setProperty('--spin', (Math.random() * 80 - 40) + 'deg');
  heartsLayer.appendChild(el);
  setTimeout(() => el.remove(), big ? 3200 : 8200);
}

setInterval(() => {
  if (document.hidden || document.body.classList.contains('locked')) return;
  spawnHeart();
}, 1100);

document.addEventListener('pointerdown', (e) => {
  if (document.body.classList.contains('locked')) return;
  spawnHeart(e.clientX, window.innerHeight - e.clientY, true);
  sfx('pop');
});

const glow = $('#cursor-glow');
let glowX = 0, glowY = 0, glowOn = false;
document.addEventListener('pointermove', (e) => {
  glowX = e.clientX; glowY = e.clientY;
  if (!glowOn) { glowOn = true; glow.style.opacity = '1'; }
});
(function moveGlow() {
  glow.style.transform = 'translate(' + glowX + 'px, ' + glowY + 'px)';
  requestAnimationFrame(moveGlow);
})();

/* ============================================================
   5. FIREWORKS
   ============================================================ */
const fwCanvas = $('#fireworks');
const fwCtx = fwCanvas.getContext('2d');
let fwParticles = [];
let fwActive = false;

function sizeFw() {
  fwCanvas.width = window.innerWidth;
  fwCanvas.height = window.innerHeight;
}
window.addEventListener('resize', sizeFw);
sizeFw();

const FW_COLORS = ['#ff8fb2', '#ffd166', '#a78bfa', '#7ee8e0', '#fff'];

function burst(x, y) {
  const hue = FW_COLORS[(Math.random() * FW_COLORS.length) | 0];
  const n = 46 + ((Math.random() * 20) | 0);
  for (let i = 0; i < n; i++) {
    const ang = (Math.PI * 2 * i) / n + Math.random() * 0.2;
    const sp = 2 + Math.random() * 4.2;
    fwParticles.push({
      x, y,
      vx: Math.cos(ang) * sp,
      vy: Math.sin(ang) * sp,
      life: 1,
      decay: 0.008 + Math.random() * 0.012,
      hue: Math.random() < 0.6 ? hue : FW_COLORS[(Math.random() * FW_COLORS.length) | 0],
      r: 1.2 + Math.random() * 2.2
    });
  }
}

function launchFireworks(count) {
  for (let i = 0; i < (count || 5); i++) {
    setTimeout(() => {
      burst(
        window.innerWidth * (0.18 + Math.random() * 0.64),
        window.innerHeight * (0.12 + Math.random() * 0.35)
      );
      sfx('pop');
    }, i * 320);
  }
  if (!fwActive) { fwActive = true; requestAnimationFrame(fwLoop); }
}

function fwLoop() {
  fwCtx.clearRect(0, 0, fwCanvas.width, fwCanvas.height);
  fwParticles = fwParticles.filter(p => p.life > 0);
  for (const p of fwParticles) {
    p.x += p.vx; p.y += p.vy;
    p.vy += 0.045;
    p.vx *= 0.985; p.vy *= 0.985;
    p.life -= p.decay;
    fwCtx.globalAlpha = Math.max(0, p.life);
    fwCtx.fillStyle = p.hue;
    fwCtx.beginPath();
    fwCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    fwCtx.fill();
  }
  fwCtx.globalAlpha = 1;
  if (fwParticles.length > 0) {
    requestAnimationFrame(fwLoop);
  } else {
    fwActive = false;
    fwCtx.clearRect(0, 0, fwCanvas.width, fwCanvas.height);
  }
}

/* ============================================================
   6. INTRO GATE
   ============================================================ */
const intro = $('#intro');
const beginBtn = $('#begin-btn');

beginBtn.addEventListener('click', () => {
  ensureAudio();
  startMusic();
  intro.classList.add('gone');
  document.body.classList.remove('locked');
  for (let i = 0; i < 12; i++) {
    setTimeout(() => spawnHeart(undefined, undefined, i % 3 === 0), i * 130);
  }
  showToast('welcome in. take the long way around ♥');
  setTimeout(() => intro.remove(), 900);
});

/* ============================================================
   7. REVEAL ON SCROLL
   ============================================================ */
const io = new IntersectionObserver((entries) => {
  entries.forEach((en) => {
    if (en.isIntersecting) {
      const siblings = $$('.reveal', en.target.parentElement);
      const idx = siblings.indexOf(en.target);
      en.target.style.transitionDelay = (idx > 0 ? Math.min(idx * 90, 450) : 0) + 'ms';
      en.target.classList.add('visible');
      io.unobserve(en.target);
    }
  });
}, { threshold: 0.15 });
$$('.reveal').forEach(el => io.observe(el));

/* ============================================================
   8. ENVELOPE + TYPEWRITER LETTER
   ============================================================ */
const envelope = $('#envelope');
const letterPaper = $('#letter-paper');
const tapHint = $('#tap-hint');
const typeTarget = $('#typewriter');
const caret = $('.type-caret');

const LETTER =
  "Dear you,\n\n" +
  "I don't actually know how to say this out loud, so I built you a small " +
  "corner of the internet instead. (Classic move, I know.)\n\n" +
  "Somewhere between your laugh, your terrible-in-a-good-way taste in memes, " +
  "and the way you talk about the things you love — I fell for you. Quietly, " +
  "then not so quietly.\n\n" +
  "There are games in here because I love the sound of your laugh when you win, " +
  "and even when you lose. There's music because silence is louder when you're " +
  "not around. And there's one question at the bottom that took me three " +
  "sleepless nights and an embarrassing number of drafts.\n\n" +
  "Whatever you answer — this sky is yours.\n\n" +
  "Yours, genuinely —\n" +
  "the one who made you a universe.";

let letterOpened = false;
let typed = false;

function typeLetter() {
  if (typed) return;
  typed = true;
  caret.classList.add('on');
  let i = 0;
  (function step() {
    if (i <= LETTER.length) {
      typeTarget.textContent = LETTER.slice(0, i);
      i++;
      const ch = LETTER[i - 1];
      let delay = 30;
      if (ch === ',' || ch === ';') delay = 140;
      else if (ch === '.' || ch === '!' || ch === '?') delay = 260;
      else if (ch === '\n') delay = 240;
      setTimeout(step, delay);
    } else {
      caret.classList.remove('on');
    }
  })();
}

function openLetter() {
  if (letterOpened) return;
  letterOpened = true;
  envelope.classList.add('open');
  envelope.setAttribute('aria-expanded', 'true');
  tapHint.textContent = 'for you ♥';
  sfx('sparkle');
  if (!musicOn) startMusic();
  setTimeout(() => {
    letterPaper.classList.remove('hidden');
    letterPaper.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(typeLetter, 650);
  }, 600);
}

envelope.addEventListener('click', openLetter);
envelope.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLetter(); }
});

/* ============================================================
   9. MOON WISHES + hero parallax
   ============================================================ */
const moon = $('#moon');
const WISHES = [
  'wish received. the stars are on it ✨',
  'wish noted in the constellation ledger 🌙',
  'careful — that one might come true 💫',
  'the moon says: same. 🌙',
  'wish logged. delivery estimate: soon-ish ⭐',
  'that wish just made the sky blush 💖'
];
let moonWishes = 0;

moon.addEventListener('click', () => {
  moonWishes++;
  moon.classList.remove('wish');
  void moon.offsetWidth;
  moon.classList.add('wish');
  showToast(WISHES[(moonWishes - 1) % WISHES.length]);
  spawnShootingStar();
  sfx('sparkle');
  for (let i = 0; i < 6; i++) {
    setTimeout(() => spawnHeart(window.innerWidth * 0.75 + (Math.random() * 120 - 60), window.innerHeight - window.innerHeight * 0.2 - Math.random() * 120, false), i * 90);
  }
  if (moonWishes === 3) showToast('three wishes. the moon is officially invested in you now 🌙');
});

moon.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); moon.click(); }
});

const plxEls = $$('.plx');
window.addEventListener('pointermove', (e) => {
  if (window.innerWidth < 700) return;
  const nx = e.clientX / window.innerWidth - 0.5;
  const ny = e.clientY / window.innerHeight - 0.5;
  for (const el of plxEls) {
    const d = parseFloat(el.dataset.depth || '0.015');
    el.style.transform = 'translate3d(' + (nx * d * 2000) + 'px,' + (ny * d * 1200) + 'px,0)';
  }
});

/* ============================================================
   10. GAME: CATCH THE HEARTS
   ============================================================ */
const catchCanvas = $('#catch-canvas');
const cctx2 = catchCanvas.getContext('2d');
const catchStage = $('#catch-stage');
const catchOverlay = $('#catch-overlay');
const catchOverlayTitle = $('#catch-overlay-title');
const catchOverlaySub = $('#catch-overlay-sub');
const catchStartBtn = $('#catch-start');
const catchScoreEl = $('#catch-score');
const catchTimeEl = $('#catch-time');
const catchBestEl = $('#catch-best');

let catchRunning = false;
let catchItems = [];
let catchScore = 0;
let catchTime = 30;
let catchTimer = null;
let catchLastSpawn = 0;
let catchDpr = 1;

function sizeCatch() {
  catchDpr = Math.min(window.devicePixelRatio || 1, 2);
  const rect = catchCanvas.getBoundingClientRect();
  catchCanvas.width = rect.width * catchDpr;
  catchCanvas.height = rect.height * catchDpr;
}
window.addEventListener('resize', sizeCatch);

function drawHeartShape(ctx, x, y, s, color, rot) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot || 0);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(0, -0.25);
  ctx.bezierCurveTo(-0.55, -0.85, -1.15, -0.1, 0, 0.8);
  ctx.bezierCurveTo(1.15, -0.1, 0.55, -0.85, 0, -0.25);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 14;
  ctx.fill();
  ctx.restore();
}

const CATCH_COLORS = ['#ff5e8a', '#ff8fb2', '#ffd166', '#a78bfa', '#7ee8e0'];

function catchLoop(ts) {
  if (!catchRunning) return;
  const w = catchCanvas.width / catchDpr;
  const h = catchCanvas.height / catchDpr;
  const ctx = cctx2;
  ctx.setTransform(catchDpr, 0, 0, catchDpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  // spawn
  const spawnEvery = Math.max(320, 620 - (30 - catchTime) * 10);
  if (ts - catchLastSpawn > spawnEvery) {
    catchLastSpawn = ts;
    const r = 15 + Math.random() * 12;
    catchItems.push({
      x: r + Math.random() * (w - r * 2),
      y: -r * 2,
      r,
      vy: (2.1 + (30 - catchTime) * 0.075) * (0.85 + Math.random() * 0.4),
      color: CATCH_COLORS[(Math.random() * CATCH_COLORS.length) | 0],
      phase: Math.random() * Math.PI * 2,
      gold: Math.random() < 0.14
    });
  }

  catchItems = catchItems.filter(it => it.y < h + it.r * 2 && !it.dead);
  for (const it of catchItems) {
    it.y += it.vy;
    it.x += Math.sin(ts * 0.002 + it.phase) * 0.6;
    const s = it.gold ? it.r * 1.25 : it.r;
    drawHeartShape(ctx, it.x, it.y, s, it.gold ? '#ffd166' : it.color, Math.sin(ts * 0.003 + it.phase) * 0.15);
    if (it.gold) {
      ctx.globalAlpha = 0.9;
      ctx.font = (it.r * 0.9) + 'px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#7a4c00';
      ctx.fillText('★', it.x, it.y + 2);
      ctx.globalAlpha = 1;
    }
  }
  requestAnimationFrame(catchLoop);
}

catchCanvas.addEventListener('pointerdown', (e) => {
  if (!catchRunning) return;
  const rect = catchCanvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (catchCanvas.width / catchDpr / rect.width);
  const y = (e.clientY - rect.top) * (catchCanvas.height / catchDpr / rect.height);
  for (const it of catchItems) {
    const dx = it.x - x, dy = it.y - y;
    if (dx * dx + dy * dy <= (it.r * 1.5) * (it.r * 1.5)) {
      it.dead = true;
      catchScore += it.gold ? 3 : 1;
      catchScoreEl.textContent = catchScore;
      sfx('pop');
      for (let i = 0; i < 3; i++) {
        spawnHeart(rect.left + it.x * (rect.width / (catchCanvas.width / catchDpr)) + (Math.random() * 30 - 15), window.innerHeight - rect.top - it.y * (rect.height / (catchCanvas.height / catchDpr)) + 20, false);
      }
      break;
    }
  }
});

function updateCatchHud() {
  catchTimeEl.textContent = catchTime;
}

function endCatch() {
  catchRunning = false;
  clearInterval(catchTimer);
  const best = store.get('foryou_catch_best', 0);
  const isRecord = catchScore > best;
  if (isRecord) store.set('foryou_catch_best', catchScore);
  catchBestEl.textContent = Math.max(best, catchScore);
  catchOverlayTitle.textContent = isRecord ? 'New record! 🏆' : "Time's up!";
  catchOverlaySub.textContent = 'You caught ' + catchScore + (catchScore === 1 ? ' heart. ' : ' hearts. ') + (catchScore >= 25 ? 'Certified heart-catcher.' : catchScore >= 12 ? 'Not bad at all.' : 'The hearts forgive you. Rematch?');
  catchStartBtn.textContent = 'Play again ♥';
  catchOverlay.classList.remove('hidden');
  sfx('win');
  if (isRecord) launchFireworks(3);
}

function startCatch() {
  if (catchRunning) return;
  sizeCatch();
  catchRunning = true;
  catchItems = [];
  catchScore = 0;
  catchTime = 30;
  catchScoreEl.textContent = '0';
  updateCatchHud();
  catchBestEl.textContent = store.get('foryou_catch_best', 0);
  catchOverlay.classList.add('hidden');
  catchLastSpawn = 0;
  requestAnimationFrame(catchLoop);
  clearInterval(catchTimer);
  catchTimer = setInterval(() => {
    catchTime--;
    updateCatchHud();
    if (catchTime <= 5 && catchTime > 0) sfx('slide');
    if (catchTime <= 0) endCatch();
  }, 1000);
  sfx('sparkle');
}

catchStartBtn.addEventListener('click', startCatch);
catchBestEl.textContent = store.get('foryou_catch_best', 0);

/* ============================================================
   11. GAME: MEMORY MATCH
   ============================================================ */
const MEM_EMOJI = ['💖', '🌙', '⭐', '🌹', '🎀', '☕', '🎧', '✨'];
const memoryGrid = $('#memory-grid');
const memMovesEl = $('#mem-moves');
const memPairsEl = $('#mem-pairs');
const memBestEl = $('#mem-best');
const memMsg = $('#mem-msg');

let memFirst = null;
let memLock = false;
let memMoves = 0;
let memPairs = 0;

function updateMemBest() {
  const best = store.get('foryou_mem_best', null);
  memBestEl.textContent = best === null ? '—' : best + ' moves';
}
updateMemBest();

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildMemory() {
  memoryGrid.innerHTML = '';
  memFirst = null;
  memLock = false;
  memMoves = 0;
  memPairs = 0;
  memMovesEl.textContent = '0';
  memPairsEl.textContent = '0';
  memMsg.textContent = '';
  const deck = shuffle(MEM_EMOJI.concat(MEM_EMOJI));
  deck.forEach((sym) => {
    const btn = document.createElement('button');
    btn.className = 'mem-card';
    btn.setAttribute('aria-label', 'Hidden card');
    btn.dataset.sym = sym;
    btn.innerHTML = '<div class="mem-inner"><div class="mem-front">✦</div><div class="mem-back">' + sym + '</div></div>';
    btn.addEventListener('click', () => flipCard(btn));
    memoryGrid.appendChild(btn);
  });
}

function flipCard(card) {
  if (memLock || card.classList.contains('flipped') || card.classList.contains('matched')) return;
  sfx('flip');
  card.classList.add('flipped');
  card.setAttribute('aria-label', 'Card: ' + card.dataset.sym);
  if (!memFirst) { memFirst = card; return; }
  memMoves++;
  memMovesEl.textContent = memMoves;
  const a = memFirst, b = card;
  memFirst = null;
  if (a.dataset.sym === b.dataset.sym) {
    a.classList.add('matched');
    b.classList.add('matched');
    memPairs++;
    memPairsEl.textContent = memPairs;
    sfx('match');
    if (memPairs === MEM_EMOJI.length) {
      const best = store.get('foryou_mem_best', null);
      const isRecord = best === null || memMoves < best;
      if (isRecord) store.set('foryou_mem_best', memMoves);
      updateMemBest();
      memMsg.textContent = (isRecord ? 'New best! ' : 'Cleared in ') + memMoves + ' moves. Your memory is as good as your taste. 💖';
      sfx('win');
      launchFireworks(3);
    }
  } else {
    memLock = true;
    setTimeout(() => {
      a.classList.remove('flipped');
      b.classList.remove('flipped');
      a.setAttribute('aria-label', 'Hidden card');
      b.setAttribute('aria-label', 'Hidden card');
      memLock = false;
    }, 750);
  }
}

$('#mem-restart').addEventListener('click', () => { buildMemory(); showToast('reshuffled. pretend you forgot everything.'); });
buildMemory();

/* ============================================================
   12. LOVE-O-METER
   ============================================================ */
const meterRange = $('#meter-range');
const meterFill = $('#meter-heart-fill');
const meterPercent = $('#meter-percent');
const meterMsg = $('#meter-msg');

const METER_MSGS = [
  [0, '…crickets'],
  [10, 'hmm. suspicious.'],
  [30, 'getting warmer…'],
  [50, 'okay okay okay 👀'],
  [70, 'blushing detected'],
  [90, 'the machine is overheating—'],
  [100, 'INFINITE. same, honestly. 💖']
];

let lastMeterSlide = 0;
meterRange.addEventListener('input', () => {
  const pct = parseInt(meterRange.value, 10);
  meterPercent.textContent = pct + '%';
  meterFill.style.setProperty('--clip', (100 - pct) + '%');
  let msg = METER_MSGS[0][1];
  for (const [th, m] of METER_MSGS) if (pct >= th) msg = m;
  meterMsg.textContent = msg;
  const now = performance.now();
  if (now - lastMeterSlide > 90) {
    lastMeterSlide = now;
    sfx('slide');
    if (pct % 10 === 0 && pct > 0) {
      const rect = meterRange.getBoundingClientRect();
      spawnHeart(rect.left + (pct / 100) * rect.width, window.innerHeight - rect.top, pct >= 90);
    }
  }
  if (pct === 100 && !meterRange.dataset.maxed) {
    meterRange.dataset.maxed = '1';
    launchFireworks(4);
    sfx('win');
    showToast('100%. the meter was calibrated by someone who adores you.');
  }
  if (pct < 100) delete meterRange.dataset.maxed;
});

/* ============================================================
   13. SCRATCH CARD
   ============================================================ */
const scratchCanvas = $('#scratch-canvas');
const scratchWrap = $('#scratch-wrap');
const scratchMsg = $('#scratch-msg');
const scratchHint = $('#scratch-hint');
const sctx = scratchCanvas.getContext('2d');

const SCRATCH_LINES = [
  'Your laugh could end wars. Probably has, historically.',
  'Official study: rooms are 40% brighter with you in them.',
  'You have main-character energy without even trying.',
  'Somewhere, a song exists because of the way you smile.',
  'You make ordinary Tuesdays feel like plot twists.',
  '10/10 would build you another universe. And another.',
  'Your name is my favorite word I never get to say enough.',
  'If overthinking were a sport you’d still be my favorite athlete.',
  'You are the human version of golden hour.',
  'Fun fact: this card was scratched by someone who adores you.'
];
let scratchIdx = ((Math.random() * SCRATCH_LINES.length) | 0);
let scratchRevealed = false;
let scratchDown = false;
let scratchEraseEvents = 0;
let scratchDpr = 1;

function fillScratch() {
  const rect = scratchWrap.getBoundingClientRect();
  if (rect.width < 10) return;
  scratchDpr = Math.min(window.devicePixelRatio || 1, 2);
  scratchCanvas.width = rect.width * scratchDpr;
  scratchCanvas.height = rect.height * scratchDpr;
  sctx.setTransform(scratchDpr, 0, 0, scratchDpr, 0, 0);
  const w = rect.width, h = rect.height;
  const grad = sctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#c9c9d4');
  grad.addColorStop(0.5, '#e8e8f0');
  grad.addColorStop(1, '#b9b9c8');
  sctx.globalCompositeOperation = 'source-over';
  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, w, h);
  sctx.fillStyle = 'rgba(90,90,120,0.5)';
  sctx.font = '600 15px Quicksand, sans-serif';
  sctx.textAlign = 'center';
  sctx.textBaseline = 'middle';
  sctx.fillText('✦ scratch me ✦', w / 2, h / 2);
  for (let i = 0; i < 140; i++) {
    sctx.fillStyle = 'rgba(255,255,255,' + (Math.random() * 0.25) + ')';
    sctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  }
  scratchCanvas.style.opacity = '1';
  scratchRevealed = false;
  scratchEraseEvents = 0;
}

function newScratchCard() {
  scratchIdx = (scratchIdx + 1 + ((Math.random() * 3) | 0)) % SCRATCH_LINES.length;
  scratchMsg.textContent = SCRATCH_LINES[scratchIdx];
  scratchHint.textContent = 'scratch here ✦';
  fillScratch();
}

function scratchPercent() {
  const w = scratchCanvas.width, h = scratchCanvas.height;
  const data = sctx.getImageData(0, 0, w, h).data;
  let clear = 0, total = 0;
  const stepPx = 16 * scratchDpr * 4;
  for (let i = 3; i < data.length; i += stepPx) {
    total++;
    if (data[i] < 40) clear++;
  }
  return total ? clear / total : 0;
}

function scratchAt(e) {
  if (scratchRevealed || !scratchDown) return;
  const rect = scratchCanvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (scratchCanvas.width / scratchDpr / rect.width) / scratchDpr;
  const y = (e.clientY - rect.top) * (scratchCanvas.height / scratchDpr / rect.height) / scratchDpr;
  sctx.globalCompositeOperation = 'destination-out';
  sctx.beginPath();
  sctx.arc(x, y, 26, 0, Math.PI * 2);
  sctx.fill();
  scratchEraseEvents++;
  if (scratchEraseEvents % 10 === 0) {
    if (scratchPercent() > 0.42) {
      scratchRevealed = true;
      scratchCanvas.style.transition = 'opacity 0.9s ease';
      scratchCanvas.style.opacity = '0';
      scratchHint.textContent = 'revealed ♥ — want another?';
      sfx('chime' in {} ? 'chime' : 'match');
      launchFireworks(1);
    }
  }
}

scratchWrap.addEventListener('pointerdown', (e) => { scratchDown = true; scratchWrap.setPointerCapture(e.pointerId); scratchAt(e); });
scratchWrap.addEventListener('pointermove', scratchAt);
window.addEventListener('pointerup', () => { scratchDown = false; });
$('#scratch-reset').addEventListener('click', () => { newScratchCard(); showToast('fresh card, fresh compliment.'); });
window.addEventListener('resize', () => { if (!scratchRevealed) fillScratch(); });
scratchMsg.textContent = SCRATCH_LINES[scratchIdx];
requestAnimationFrame(fillScratch);

/* ============================================================
   14. MAGNET POETRY
   ============================================================ */
const poetryBoard = $('#poetry-board');
const POETRY_WORDS = [
  'you', 'me', 'us', 'love', 'moon', 'stars', 'kiss', 'hold', 'stay',
  'forever', 'please', 'maybe', 'yes', 'sparkle', 'midnight', 'hands',
  'eyes', 'smile', 'home', 'always', 'again', 'more', 'heartbeat', 'butterflies'
];
let magnetZ = 2;

function scatterPoetry() {
  poetryBoard.innerHTML = '';
  const rect = poetryBoard.getBoundingClientRect();
  const bw = Math.max(rect.width, 300), bh = Math.max(rect.height, 260);
  const words = shuffle(POETRY_WORDS.slice()).slice(0, 16);
  words.forEach((w) => {
    const m = document.createElement('span');
    m.className = 'magnet' + (Math.random() < 0.18 ? ' gold' : Math.random() < 0.3 ? ' pink' : '');
    m.textContent = w;
    const mw = w.length * 10 + 40;
    m.style.left = Math.random() * Math.max(10, bw - mw - 10) + 'px';
    m.style.top = Math.random() * Math.max(10, bh - 70) + 'px';
    poetryBoard.appendChild(m);
    m.addEventListener('pointerdown', startMagnetDrag);
  });
}

function startMagnetDrag(e) {
  const m = e.currentTarget;
  e.preventDefault();
  m.classList.add('dragging');
  m.style.zIndex = ++magnetZ;
  const boardRect = poetryBoard.getBoundingClientRect();
  const mRect = m.getBoundingClientRect();
  const offX = e.clientX - mRect.left;
  const offY = e.clientY - mRect.top;
  sfx('flip');
  function onMove(ev) {
    let x = ev.clientX - boardRect.left - offX;
    let y = ev.clientY - boardRect.top - offY;
    x = Math.max(0, Math.min(x, boardRect.width - mRect.width));
    y = Math.max(0, Math.min(y, boardRect.height - mRect.height));
    m.style.left = x + 'px';
    m.style.top = y + 'px';
  }
  function onUp() {
    m.classList.remove('dragging');
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
  }
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
}

$('#poetry-reset').addEventListener('click', () => { scatterPoetry(); showToast('scattered. go write something dangerous.'); });
requestAnimationFrame(scatterPoetry);

/* ============================================================
   15. CONSTELLATION
   ============================================================ */
const canvas = $('#constellation');
const cctx = canvas.getContext('2d');
let constStars = [];
let DPR = Math.min(window.devicePixelRatio || 1, 2);

function sizeConstellation() {
  const rect = canvas.getBoundingClientRect();
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = rect.width * DPR;
  canvas.height = rect.height * DPR;
  cctx.setTransform(DPR, 0, 0, DPR, 0, 0);
}

function paintConstellation(t) {
  const w = canvas.width / DPR, h = canvas.height / DPR;
  cctx.clearRect(0, 0, w, h);
  const bg = cctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#0a0618');
  bg.addColorStop(1, '#1b0f33');
  cctx.fillStyle = bg;
  cctx.fillRect(0, 0, w, h);

  for (let i = 0; i < constStars.length; i++) {
    for (let j = i + 1; j < constStars.length; j++) {
      const a = constStars[i], b = constStars[j];
      const dx = a.x - b.x, dy = a.y - b.y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < 130) {
        const alpha = (1 - d / 130) * 0.65;
        const line = cctx.createLinearGradient(a.x, a.y, b.x, b.y);
        line.addColorStop(0, 'rgba(255, 143, 178,' + alpha + ')');
        line.addColorStop(1, 'rgba(255, 209, 102,' + alpha + ')');
        cctx.strokeStyle = line;
        cctx.lineWidth = 1.2;
        cctx.beginPath();
        cctx.moveTo(a.x, a.y);
        cctx.lineTo(b.x, b.y);
        cctx.stroke();
      }
    }
  }

  for (const s of constStars) {
    const tw = 0.6 + Math.sin(t * 0.003 + s.phase) * 0.4;
    const pulse = 1 + Math.sin(t * 0.002 + s.phase) * 0.25;
    const g2 = cctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r * 4);
    g2.addColorStop(0, 'rgba(255,255,255,' + (0.95 * tw) + ')');
    g2.addColorStop(0.4, 'rgba(255, 200, 220,' + (0.5 * tw) + ')');
    g2.addColorStop(1, 'rgba(255, 200, 220, 0)');
    cctx.fillStyle = g2;
    cctx.beginPath();
    cctx.arc(s.x, s.y, s.r * 4, 0, Math.PI * 2);
    cctx.fill();
    cctx.fillStyle = '#fff';
    cctx.beginPath();
    cctx.arc(s.x, s.y, s.r * pulse, 0, Math.PI * 2);
    cctx.fill();
  }
  requestAnimationFrame(paintConstellation);
}

canvas.addEventListener('pointerdown', (e) => {
  const rect = canvas.getBoundingClientRect();
  constStars.push({
    x: e.clientX - rect.left,
    y: e.clientY - rect.top,
    r: 2.2 + Math.random() * 1.6,
    phase: Math.random() * Math.PI * 2
  });
  sfx('sparkle');
  spawnHeart(e.clientX, window.innerHeight - e.clientY, false);
  if (constStars.length === 10) showToast('ten stars. this constellation is now legally yours.');
});

$('#heart-shape-btn').addEventListener('click', () => {
  constStars = [];
  const w = canvas.width / DPR, h = canvas.height / DPR;
  const cx = w / 2, cy = h / 2 - 10, scale = Math.min(w, h) / 46;
  for (let t = 0; t < Math.PI * 2; t += Math.PI / 24) {
    const x = cx + 16 * Math.pow(Math.sin(t), 3) * scale;
    const y = cy - (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * scale;
    constStars.push({ x, y, r: 2.4, phase: Math.random() * Math.PI * 2 });
  }
  sfx('match');
});

$('#clear-stars').addEventListener('click', () => { constStars = []; });

window.addEventListener('resize', sizeConstellation);
requestAnimationFrame(sizeConstellation);
requestAnimationFrame(paintConstellation);

/* ============================================================
   16. TILT CARDS
   ============================================================ */
$$('.tilt').forEach((card) => {
  card.addEventListener('pointermove', (e) => {
    const rect = card.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    card.style.transform = 'perspective(700px) rotateY(' + (px * 10) + 'deg) rotateX(' + (-py * 10) + 'deg) translateY(-4px)';
  });
  card.addEventListener('pointerleave', () => {
    card.style.transform = '';
  });
});

/* ============================================================
   17. FINALE — the bravest buttons
   ============================================================ */
const noBtn = $('#no-btn');
const yesBtn = $('#yes-btn');
const yesMsg = $('#yes-message');
const choice = $('#choice');
const question = $('#question-text');

const NO_TEXTS = [
  'No', 'Are you sure? 🥺', 'Really sure??', 'Think again!',
  'The stars disagree ✨', 'Wrong answer, try again',
  'That button is broken 💔', 'Try the pink one 💖',
  'The moon wrote a whole speech 🌙', 'Just click yes already 😌'
];
let noCount = 0;

function runaway() {
  noCount++;
  noBtn.textContent = NO_TEXTS[Math.min(noCount, NO_TEXTS.length - 1)];
  yesBtn.style.transform = 'scale(' + (1 + Math.min(noCount, 8) * 0.09) + ')';
  const dx = (Math.random() * 2 - 1) * 190;
  const dy = (Math.random() * 2 - 1) * 130;
  noBtn.style.position = 'relative';
  noBtn.style.left = dx + 'px';
  noBtn.style.top = dy + 'px';
  sfx('slide');
  const rect = noBtn.getBoundingClientRect();
  for (let i = 0; i < 4; i++) {
    setTimeout(() => spawnHeart(
      rect.left + Math.random() * rect.width,
      window.innerHeight - rect.top + Math.random() * 40,
      false), i * 80);
  }
  if (noCount === 4) showToast('the No button is legally required to keep fleeing. sorry.');
  if (noCount === 8) showToast('okay, the No button has unionized. it cannot be pressed.');
}

noBtn.addEventListener('click', runaway);
noBtn.addEventListener('pointerenter', () => {
  if (noCount >= 3) runaway();
});

yesBtn.addEventListener('click', () => {
  choice.classList.add('hidden');
  question.textContent = 'It\u2019s a date, then. 💫';
  yesMsg.classList.remove('hidden');
  if (!musicOn) startMusic();
  sfx('win');
  launchFireworks(7);
  const rect = yesBtn.getBoundingClientRect();
  for (let i = 0; i < 40; i++) {
    setTimeout(() => spawnHeart(
      Math.random() * window.innerWidth,
      window.innerHeight - rect.top - Math.random() * 300,
      true), i * 90);
  }
  for (let i = 0; i < 3; i++) spawnShootingStar();
  setTimeout(() => yesMsg.scrollIntoView({ behavior: 'smooth', block: 'center' }), 100);
});
