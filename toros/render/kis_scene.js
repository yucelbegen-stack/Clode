// KIŞ SABAHI – Video #3 scene definitions
// Overrides window.render from scene.js with winter morning scenes.
'use strict';

// ------------------------------------------------------------------ assets
const KIS = {};
function kisImg(name, src) {
  return new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => { KIS[name] = i; res(); };
    i.onerror = () => { console.warn('KIS asset missing: ' + name); res(); };
    i.src = src;
  });
}

// ------------------------------------------------------------------ winter captions
const KIS_CAPS = [
  [0.3, 4.5, 'Kış sabahı, saat 07:40…', ['Kış', '07:40…']],
  [4.5, 6.0, 'Toros henüz uyanmadı.', ['Toros', 'uyanmadı.']],
];

function kisCaptions(g, t) {
  for (const [a, b, s, hl] of KIS_CAPS) {
    if (t < a || t > b + 0.15) continue;
    const words = s.split(' ');
    const fade = 1 - seg(t, b - 0.05, b + 0.15);
    const per = Math.min(0.32, (b - a - 0.6) / words.length);
    g.save(); g.font = '68px IBlack';
    let lines;
    if (g.measureText(s).width <= 940) lines = [words];
    else {
      let best = null;
      for (let i = 1; i < words.length; i++) {
        const la = words.slice(0, i), lb = words.slice(i);
        const m = Math.max(g.measureText(la.join(' ')).width, g.measureText(lb.join(' ')).width);
        if (!best || m < best[0]) best = [m, [la, lb]];
      }
      lines = best[1];
    }
    const lh = 84, y0 = 1470 - (lines.length - 1) * lh / 2;
    let wi = 0;
    lines.forEach((ln, li) => {
      const full = ln.join(' ');
      const tw = g.measureText(full).width;
      let x = W / 2 - tw / 2;
      for (const w of ln) {
        const ww = g.measureText(w).width, sp = g.measureText(' ').width;
        const k = seg(t, a + wi * per, a + wi * per + 0.18);
        if (k > 0) {
          const sc = 0.6 + 0.4 * easeOutBack(k);
          const isH = hl.includes(w);
          txt(g, w, x + ww / 2, y0 + li * lh, {
            size: 68, fill: isH ? '#ffd84a' : '#ffffff',
            stroke: '#111', sw: 14, scale: sc,
            alpha: fade * clamp(k * 2, 0, 1)
          });
        }
        x += ww + sp; wi++;
      }
    });
    g.restore();
  }
}

// ------------------------------------------------------------------ snowfall particle system
function drawSnow(g, t, intensity, wind) {
  const count = intensity || 120;
  const w = wind || 0.3;
  for (let i = 0; i < count; i++) {
    const seed = i * 7.31;
    const r = 1.5 + hash(seed) * 3.5;
    const speed = 40 + hash(seed + 1) * 80;
    const drift = (hash(seed + 2) - 0.5) * 60 + w * 30;
    const phase = hash(seed + 3) * 1000;
    const x = ((hash(seed + 4) * W + drift * t + phase) % (W + 100)) - 50;
    const y = ((speed * t + hash(seed + 5) * H + phase) % (H + 100)) - 50;
    const alpha = 0.3 + hash(seed + 6) * 0.5;
    g.fillStyle = `rgba(230,235,245,${alpha})`;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
}

// ------------------------------------------------------------------ blue hour overlay
function blueHour(g, strength) {
  g.save();
  g.globalCompositeOperation = 'multiply';
  g.globalAlpha = strength || 0.25;
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#3a5a8a');
  grad.addColorStop(0.4, '#5a7aaa');
  grad.addColorStop(1, '#6888b0');
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);
  g.restore();
}

// ------------------------------------------------------------------ street lamp light cone
function lampLight(g, x, y, r) {
  g.save();
  g.globalCompositeOperation = 'screen';
  const grad = g.createRadialGradient(x, y, 0, x, y, r);
  grad.addColorStop(0, 'rgba(255,220,150,0.35)');
  grad.addColorStop(0.5, 'rgba(255,220,150,0.12)');
  grad.addColorStop(1, 'rgba(255,220,150,0)');
  g.fillStyle = grad;
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  g.restore();
}

// ------------------------------------------------------------------ breath vapor
function breathVapor(g, x, y, t, seed) {
  for (let i = 0; i < 5; i++) {
    const age = (t * 0.8 + hash(seed + i) * 2) % 2;
    if (age > 1.5) continue;
    const k = age / 1.5;
    const bx = x + (hash(seed + i + 10) - 0.5) * 20 + k * 15;
    const by = y - k * 40;
    const r = 4 + k * 18;
    g.fillStyle = `rgba(220,230,240,${0.4 * (1 - k)})`;
    g.beginPath(); g.arc(bx, by, r, 0, Math.PI * 2); g.fill();
  }
}

// ================================================================== SCENES
// S1: Opening — Snowy car in front of apartment building (0–6s)
const KS1 = { a: 0, b: 6.0 };

function kisScene1(g, t) {
  const lt = t - KS1.a;

  // --- background: n_bina.png scaled to fill canvas
  if (KIS.n_bina) {
    const img = KIS.n_bina;
    const scale = Math.max(W / img.width, H / img.height);
    const dw = img.width * scale, dh = img.height * scale;
    const dx = (W - dw) / 2, dy = (H - dh) / 2;
    // slow upward pan
    const panY = lt * 3;
    g.drawImage(img, dx, dy - panY, dw, dh);
  } else {
    // fallback: deep blue gradient
    const grad = g.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#1a2a4a'); grad.addColorStop(0.5, '#3a5a7a');
    grad.addColorStop(1, '#5a7a9a');
    g.fillStyle = grad; g.fillRect(0, 0, W, H);
  }

  // --- snowy car (n_on.png) composited in lower portion
  if (KIS.n_on) {
    const img = KIS.n_on;
    const carW = 680;
    const carScale = carW / img.width;
    const carH = img.height * carScale;
    const carX = W / 2 - carW / 2 + 20;
    const carY = 1320 - carH / 2;
    // slight zoom-in entrance
    const zoom = 1 + (1 - easeOut(seg(lt, 0, 1.5))) * 0.08;
    g.save();
    g.translate(carX + carW / 2, carY + carH / 2);
    g.scale(zoom, zoom);
    g.drawImage(img, -carW / 2, -carH / 2, carW, carH);
    g.restore();
  }

  // --- blue hour color grading
  blueHour(g, 0.18);

  // --- street lamp light cone (matches n_bina lamp position)
  lampLight(g, 155, 850, 500);

  // --- snowfall
  drawSnow(g, t, 100, 0.2);

  // --- hook text
  const k1 = seg(lt, 0.2, 0.6);
  if (k1 > 0) {
    const fadeOut = 1 - seg(lt, 4.5, 5.0);
    // top hook chip
    chip(g, 'KIŞ SABAHI', W / 2, 280, {
      size: 52, bg: 'rgba(28,23,19,0.85)', fill: '#ffd84a',
      alpha: easeOut(k1) * fadeOut, border: '#ffd84a', ls: 3
    });
  }

  // --- subtitle
  const k2 = seg(lt, 0.6, 1.0);
  if (k2 > 0) {
    const fadeOut = 1 - seg(lt, 4.5, 5.0);
    txt(g, 'Video #3', W / 2, 350, {
      size: 36, font: 'IXB', fill: '#fff',
      stroke: '#1b1713', sw: 8,
      alpha: easeOut(k2) * fadeOut
    });
  }

  // --- bottom captions
  kisCaptions(g, t);

  // --- grain + vignette
  finish(g, t, 0.4);
}

// ================================================================== MASTER TIMELINE
const KIS_SCENES = [
  [KS1, kisScene1],
];

const KIS_DUR = 6;

function kisRender(t) {
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  let cur = KIS_SCENES[KIS_SCENES.length - 1];
  for (const sc of KIS_SCENES) if (t >= sc[0].a && t < sc[0].b) { cur = sc; break; }
  cur[1](ctx, t);
  // cut flash at scene boundaries
  for (const [S] of KIS_SCENES) {
    const d = t - S.a;
    if (S.a > 0 && d >= 0 && d < 0.22) {
      ctx.fillStyle = `rgba(255,250,235,${0.75 * (1 - d / 0.22)})`;
      ctx.fillRect(0, 0, W, H);
    }
  }
  ctx.restore();
}

// ------------------------------------------------------------------ init
async function kisLoadAll() {
  await loadAll();
  await Promise.all([
    kisImg('n_bina', '../assets/kis/bg/n_bina.png'),
    kisImg('n_on', '../assets/kis/car/n_on_cut.png'),
    kisImg('ch0_kadro', '../assets/kis/chars/ch0_kadro.png'),
  ]);
}

window.render = kisRender;
window.ready = kisLoadAll().then(() => true);
