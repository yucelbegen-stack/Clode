// KIŞ SABAHI – Video #3 (59s, 1080x1920, 60fps)
// Full animated cartoon with sprite sheet characters, scrolling backgrounds, snow, steam.
'use strict';

// ------------------------------------------------------------------ assets
const KIS = {};
function kisImg(name, src) {
  return new Promise(res => {
    const i = new Image();
    i.onload = () => { KIS[name] = i; res(); };
    i.onerror = () => { console.warn('KIS asset missing: ' + name); res(); };
    i.src = src;
  });
}

// ------------------------------------------------------------------ chroma key: remove gray bg from sprites at load time
function chromaKeyGray(img) {
  if (!img) return null;
  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  const oc = c.getContext('2d');
  oc.drawImage(img, 0, 0);
  const id = oc.getImageData(0, 0, c.width, c.height);
  const d = id.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    const r = d[i], g = d[i + 1], b = d[i + 2];
    const avg = (r + g + b) / 3;
    const spread = Math.abs(r - avg) + Math.abs(g - avg) + Math.abs(b - avg);
    if (spread < 30 && avg > 150 && avg < 255) {
      d[i + 3] = 0;
    }
  }
  oc.putImageData(id, 0, 0);
  return c;
}

// ------------------------------------------------------------------ sprite sheet renderer
// cols/rows grid: frameIdx goes left-to-right, top-to-bottom
function drawSprite(g, img, frameIdx, cols, x, y, scale, flip, rows, inset) {
  if (!img) return;
  const r = rows || 1;
  const fw = img.width / cols;
  const fh = img.height / r;
  const col = frameIdx % cols;
  const row = Math.floor(frameIdx / cols) % r;
  const ins = inset || 0;
  const sx = col * fw + ins, sy = row * fh + ins;
  const sw = fw - ins * 2, sh = fh - ins * 2;
  const dw = sw * scale, dh = sh * scale;
  g.save();
  g.translate(x, y);
  if (flip) g.scale(-1, 1);
  g.drawImage(img, sx, sy, sw, sh, -dw / 2, -dh, dw, dh);
  g.restore();
}

// winter ground: cover villageWorld green areas with snow
function winterGround(g) {
  // cover green poplars/trees in mid-ground (y 780-1120)
  const treeGrad = g.createLinearGradient(0, 780, 0, 1120);
  treeGrad.addColorStop(0, 'rgba(210,215,210,0)');
  treeGrad.addColorStop(0.15, 'rgba(215,220,215,0.5)');
  treeGrad.addColorStop(0.5, 'rgba(225,228,222,0.75)');
  treeGrad.addColorStop(1, 'rgba(230,232,226,0.65)');
  g.fillStyle = treeGrad;
  g.fillRect(0, 780, W, 340);

  // cover field area with snow (above road)
  const fieldGrad = g.createLinearGradient(0, 920, 0, 1130);
  fieldGrad.addColorStop(0, 'rgba(235,232,225,0.55)');
  fieldGrad.addColorStop(1, 'rgba(240,238,232,0.8)');
  g.fillStyle = fieldGrad;
  g.fillRect(0, 920, W, 210);

  // cover road verge, grass tufts and hay bales below road
  const grad = g.createLinearGradient(0, 1300, 0, H);
  grad.addColorStop(0, 'rgba(230,228,220,0)');
  grad.addColorStop(0.05, 'rgba(235,232,226,0.9)');
  grad.addColorStop(0.2, 'rgba(240,238,232,0.92)');
  grad.addColorStop(1, 'rgba(235,232,225,0.95)');
  g.fillStyle = grad;
  g.fillRect(0, 1310, W, H - 1310);
}

// draw a full background image scaled to fill canvas with optional pan
function drawBg(g, img, panX, panY, zoom) {
  if (!img) return;
  const z = zoom || 1;
  const scale = Math.max(W / img.width, H / img.height) * z;
  const dw = img.width * scale, dh = img.height * scale;
  const dx = (W - dw) / 2 + (panX || 0);
  const dy = (H - dh) / 2 + (panY || 0);
  g.drawImage(img, dx, dy, dw, dh);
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

// ------------------------------------------------------------------ effects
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

function steamCloud(g, x, y, t, seed, count, spread) {
  for (let i = 0; i < (count || 12); i++) {
    const age = (t * 0.6 + hash(seed + i * 3) * 3) % 3;
    if (age > 2.5) continue;
    const k = age / 2.5;
    const sx = x + (hash(seed + i + 10) - 0.5) * (spread || 60);
    const sy = y - k * 200 - hash(seed + i + 20) * 60;
    const r = 8 + k * 45;
    g.fillStyle = `rgba(220,230,245,${0.5 * (1 - k)})`;
    g.beginPath(); g.arc(sx, sy, r, 0, Math.PI * 2); g.fill();
  }
}

function screenShake(g, t, trigger, decay) {
  const dt = t - trigger;
  if (dt < 0 || dt > 1) return;
  const amp = Math.exp(-dt * (decay || 8)) * 12;
  g.translate(Math.sin(t * 70) * amp, Math.cos(t * 53) * amp);
}

// spinning wheel particles (for patinaj)
function wheelSpray(g, x, y, t, side) {
  for (let i = 0; i < 20; i++) {
    const ph = (t * 3 + hash(i * 5.7) * 2) % 2;
    if (ph > 1.2) continue;
    const k = ph / 1.2;
    const dx = side * (10 + k * 80 + hash(i + 1) * 40);
    const dy = -k * 50 - hash(i + 2) * 30 + k * k * 80;
    const r = 3 + hash(i + 3) * 6;
    g.fillStyle = `rgba(230,235,245,${0.6 * (1 - k)})`;
    g.beginPath(); g.arc(x + dx, y + dy, r, 0, Math.PI * 2); g.fill();
  }
}

// ------------------------------------------------------------------ winter captions
const KIS_CAPS = [
  [0.5,  4.5,  'Kış sabahı, saat 07:40…',       ['Kış', '07:40…']],
  [4.5,  5.3,  'Toros henüz uyanmadı.',          ['Toros', 'uyanmadı.']],
  [6.0,  9.5,  'Kontak… çevir… bir daha…',       ['Kontak…', 'daha…']],
  [11.0, 14.5, 'Baba camı kazıyor, oğul izliyor.', ['kazıyor,', 'izliyor.']],
  [14.8, 16.5, 'Buğulu cama araba çizdi.',       ['araba', 'çizdi.']],
  [17.5, 20.5, 'Anne sıcak suyu getirdi.',       ['sıcak', 'suyu']],
  [22.0, 25.5, 'Motor çalıştı! Yola düştüler.',  ['çalıştı!', 'düştüler.']],
  [26.0, 27.8, 'Karlı yolda ilerliyorlar.',       ['Karlı', 'ilerliyorlar.']],
  [28.5, 31.5, 'Tekerlekler boşa dönüyor!',      ['boşa', 'dönüyor!']],
  [32.0, 33.5, 'Toros saplandı karda.',           ['saplandı', 'karda.']],
  [34.0, 37.5, 'Hasan Amca terlikle koştu!',     ['terlikle', 'koştu!']],
  [37.5, 39.5, 'Genç komşu da yardıma geldi.',   ['yardıma', 'geldi.']],
  [40.0, 43.0, 'Hep birlikte… bir, iki, üüüç!',  ['bir,', 'iki,', 'üüüç!']],
  [43.5, 45.5, 'Toros kurtuldu!',                 ['kurtuldu!']],
  [46.0, 49.0, 'Okula tam zamanında…',            ['zamanında…']],
  [49.5, 51.5, 'Koş oğlum, geç kalma!',          ['Koş', 'kalma!']],
  [52.0, 55.0, 'Yolda bir tilki bile izledi.',    ['tilki', 'izledi.']],
  [56.0, 58.5, 'Bu sabah bir ömür sürdü.',        ['ömür', 'sürdü.']],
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

// ================================================================== SCENES

// ------------------------------------------------------------------ KS1: Opening (0 – 5.5s)
const KS1 = { a: 0, b: 5.5 };

function kisScene1(g, t) {
  const lt = t - KS1.a;

  // background: apartment building, slow upward pan
  drawBg(g, KIS.n_bina, 0, -lt * 3, 1.05);

  // snowy car composited in lower portion
  if (KIS.n_on) {
    const img = KIS.n_on;
    const carW = 680;
    const carScale = carW / img.width;
    const carH = img.height * carScale;
    const carX = W / 2 - carW / 2 + 20;
    const carY = 1320 - carH / 2;
    const zoom = 1 + (1 - easeOut(seg(lt, 0, 1.5))) * 0.08;
    g.save();
    g.translate(carX + carW / 2, carY + carH / 2);
    g.scale(zoom, zoom);
    g.drawImage(img, -carW / 2, -carH / 2, carW, carH);
    g.restore();
  }

  blueHour(g, 0.18);
  lampLight(g, 155, 850, 500);
  drawSnow(g, t, 100, 0.2);

  // title
  const k1 = seg(lt, 0.3, 0.7);
  if (k1 > 0) {
    const fadeOut = 1 - seg(lt, 4.5, 5.0);
    chip(g, 'KIŞ SABAHI', W / 2, 280, {
      size: 52, bg: 'rgba(28,23,19,0.85)', fill: '#ffd84a',
      alpha: easeOut(k1) * fadeOut, border: '#ffd84a', ls: 3
    });
  }
  const k2 = seg(lt, 0.7, 1.1);
  if (k2 > 0) {
    const fadeOut = 1 - seg(lt, 4.5, 5.0);
    txt(g, 'Video #3', W / 2, 350, {
      size: 36, font: 'IXB', fill: '#fff',
      stroke: '#1b1713', sw: 8,
      alpha: easeOut(k2) * fadeOut
    });
  }

  kisCaptions(g, t);
  finish(g, t, 0.4);
}

// ------------------------------------------------------------------ KS2: Interior — Kontak (5.5 – 11s)
const KS2 = { a: 5.5, b: 11.0 };

function kisScene2(g, t) {
  const lt = t - KS2.a;

  // dashboard background with slow zoom
  const zoom = 1.0 + lt * 0.008;
  drawBg(g, KIS.k1_kontak, 0, 0, zoom);

  // kontak attempt shakes
  g.save();
  screenShake(g, lt, 0.8, 10);
  screenShake(g, lt, 2.3, 10);
  screenShake(g, lt, 3.8, 10);

  // frost clearing: overlay white getting transparent over time
  const frostAlpha = 0.15 * (1 - seg(lt, 0, 5));
  if (frostAlpha > 0) {
    g.fillStyle = `rgba(200,215,235,${frostAlpha})`;
    g.fillRect(0, 0, W, H);
  }

  // key turn flash on each attempt
  for (const trigT of [0.8, 2.3, 3.8]) {
    const dt = lt - trigT;
    if (dt > 0 && dt < 0.15) {
      g.fillStyle = `rgba(255,250,220,${0.3 * (1 - dt / 0.15)})`;
      g.fillRect(0, 0, W, H);
    }
  }

  g.restore();

  blueHour(g, 0.12);
  drawSnow(g, t, 40, 0.1);

  // text overlay: attempt counter
  const att1 = seg(lt, 0.5, 0.7);
  if (att1 > 0 && lt < 1.8) {
    chip(g, '1. DENEME', W / 2, 1700, {
      size: 42, bg: 'rgba(28,23,19,0.8)', fill: '#ff6b5a',
      alpha: att1 * (1 - seg(lt, 1.5, 1.8)), border: '#ff6b5a'
    });
  }
  const att2 = seg(lt, 2.0, 2.2);
  if (att2 > 0 && lt < 3.3) {
    chip(g, '2. DENEME', W / 2, 1700, {
      size: 42, bg: 'rgba(28,23,19,0.8)', fill: '#ff6b5a',
      alpha: att2 * (1 - seg(lt, 3.0, 3.3)), border: '#ff6b5a'
    });
  }
  const att3 = seg(lt, 3.5, 3.7);
  if (att3 > 0 && lt < 5.0) {
    chip(g, '3. DENEME…', W / 2, 1700, {
      size: 42, bg: 'rgba(28,23,19,0.8)', fill: '#ffd84a',
      alpha: att3 * (1 - seg(lt, 4.5, 5.0)), border: '#ffd84a'
    });
  }

  kisCaptions(g, t);
  finish(g, t, 0.5);
}

// ------------------------------------------------------------------ KS3: Father scraping + boy draws (11 – 17s)
const KS3 = { a: 11.0, b: 17.0 };

function kisScene3(g, t) {
  const lt = t - KS3.a;

  if (lt < 3.5) {
    // Part A: Father scraping ice on car
    drawBg(g, KIS.n_bina, 0, -20, 1.08);

    // car in scene
    if (KIS.n_on) {
      const img = KIS.n_on;
      const cw = 580, cs = cw / img.width, ch = img.height * cs;
      g.drawImage(img, W / 2 - cw / 2 + 40, 1250 - ch / 2, cw, ch);
    }

    // father scraping animation — feet on ground beside car
    const frame = Math.floor(lt * 3) % 4;
    drawSprite(g, KIS.c01_baba_kazima, frame, 4, 480, 1430, 0.42, false);

    // son watching from behind
    if (KIS.c02_ogul_kos) {
      drawSprite(g, KIS.c02_ogul_kos, 0, 4, 260, 1440, 0.30, false);
    }

    // breath vapor from father and son
    breathVapor(g, 500, 1170, t, 42);
    breathVapor(g, 270, 1250, t, 43);

    blueHour(g, 0.15);
    lampLight(g, 155, 850, 500);
  } else {
    // Part B: Boy draws on foggy window
    drawBg(g, KIS.n_yan_cizim, 0, 0, 1.0 + (lt - 3.5) * 0.01);

    blueHour(g, 0.12);
  }

  drawSnow(g, t, 90, 0.2);
  kisCaptions(g, t);
  finish(g, t, 0.4);
}

// ------------------------------------------------------------------ KS4: Mother brings tea + hood scene (17 – 22s)
const KS4 = { a: 17.0, b: 22.0 };

function kisScene4(g, t) {
  const lt = t - KS4.a;

  if (lt < 2.5) {
    // Part A: Mother walking toward car with teapot
    drawBg(g, KIS.n_bina, 0, -15, 1.06);

    // car in background
    if (KIS.n_on) {
      const img = KIS.n_on;
      const cw = 520, cs = cw / img.width, ch = img.height * cs;
      g.drawImage(img, W / 2 - cw / 2, 1270 - ch / 2, cw, ch);
    }

    // mother walking right toward car — feet on ground
    const anneX = 100 + lt * 160;
    const frame = Math.floor(lt * 4) % 4;
    drawSprite(g, KIS.c03_anne_yuru, frame, 4, anneX, 1420, 0.43, false);

    // steam from teapot
    steamCloud(g, anneX + 15, 1210, t, 77, 5, 20);
    breathVapor(g, anneX, 1160, t, 88);

    blueHour(g, 0.14);
    lampLight(g, 155, 850, 500);
  } else {
    // Part B: Hood open, mother pouring water
    drawBg(g, KIS.n_s6_kaput, 0, 0, 1.0 + (lt - 2.5) * 0.008);

    // animated steam from engine
    steamCloud(g, W / 2 - 30, 650, t, 99, 18, 120);

    blueHour(g, 0.1);
  }

  drawSnow(g, t, 80, 0.15);
  kisCaptions(g, t);
  finish(g, t, 0.4);
}

// ------------------------------------------------------------------ KS5: Driving on snowy road (22 – 28s)
const KS5 = { a: 22.0, b: 28.0 };
const MK5 = makeMotion(t => {
  if (t < 1.0) return lerp(0, 4.5, smooth(t / 1.0));
  return 4.5;
}, 6.5, 0);

function kisScene5(g, t) {
  const lt = t - KS5.a;
  const ppm = 200;

  if (lt < 1.5 || (lt > 3.5 && lt < 5.0)) {
    // Over-shoulder driving view — fill entire canvas
    const frameIdx = (lt > 3.5) ? 1 : 0;
    if (KIS.c16_baba) {
      const img = KIS.c16_baba;
      const fw = img.width / 2;
      const fh = img.height;
      const scale = Math.max(W / fw, H / fh);
      const dw = fw * scale, dh = fh * scale;
      const dx = (W - dw) / 2, dy = (H - dh) / 2;
      g.drawImage(img, frameIdx * fw, 0, fw, fh, dx, dy, dw, dh);
    }
    drawSnow(g, t, 60, 0.5);
  } else {
    // Side view: car on winter road
    villageWorld(g, MK5.pos(lt), ppm, t, {
      skyTop: '#8aaece', skyMid: '#c8dce8', skyBot: '#e8e4da',
      sunX: 850, sunY: 320, sunR: 50,
      fieldCols: ['#e8e4dc', '#ddd8d0', '#f0ece4', '#e0dcd4'],
      verge: '#d8d4cc', grass: '#ccc8c0', grass2: '#b8b4ac',
      mtFar: '#c8c4bc', mtNear: '#b8b4ac',
      road: { asphalt: '#6a6864' }
    });

    winterGround(g);

    // draw red Toros driving
    const camM = MK5.pos(lt) - 1.0;
    const carScreenX = W / 2 + (MK5.pos(lt) - camM) * ppm - 200;
    drawCar(g, {
      kind: 'sedan', color: 'red',
      x: carScreenX, gy: 1290, ppm,
      dist: MK5.pos(lt), v: MK5.vel(lt), t
    });

    drawSnow(g, t, 100, 0.4);
  }

  blueHour(g, 0.06);
  kisCaptions(g, t);
  finish(g, t, 0.35);
}

// ------------------------------------------------------------------ KS6: Stuck in snow! Patinaj (28 – 33s)
const KS6 = { a: 28.0, b: 33.0 };

function kisScene6(g, t) {
  const lt = t - KS6.a;

  // patinaj background with shake
  g.save();
  const shakeAmp = 3 + 2 * Math.sin(lt * 12);
  g.translate(Math.sin(t * 25) * shakeAmp, Math.cos(t * 19) * shakeAmp * 0.5);

  drawBg(g, KIS.p0_patinaj, 0, 0, 1.02 + Math.sin(lt * 0.8) * 0.01);

  // spinning wheel snow spray
  wheelSpray(g, 480, 1350, t, -1);
  wheelSpray(g, 600, 1350, t, 1);

  // exhaust cloud
  steamCloud(g, 420, 1500, t, 150, 8, 60);

  g.restore();

  // frustration flash
  if (lt > 2.0 && lt < 2.15) {
    g.fillStyle = `rgba(255,100,80,${0.2 * (1 - (lt - 2.0) / 0.15)})`;
    g.fillRect(0, 0, W, H);
  }

  drawSnow(g, t, 120, 0.3);
  kisCaptions(g, t);
  finish(g, t, 0.4);
}

// ------------------------------------------------------------------ KS7: Neighbors arrive + push (33 – 40s)
const KS7 = { a: 33.0, b: 40.0 };

function kisScene7(g, t) {
  const lt = t - KS7.a;

  // winter village background
  villageWorld(g, 0, 200, t, {
    skyTop: '#8aaece', skyMid: '#c8dce8', skyBot: '#e8e4da',
    sunX: 300, sunY: 350, sunR: 50,
    fieldCols: ['#e8e4dc', '#ddd8d0', '#f0ece4', '#e0dcd4'],
    verge: '#d8d4cc', grass: '#ccc8c0', grass2: '#b8b4ac',
    mtFar: '#c8c4bc', mtNear: '#b8b4ac',
    road: { asphalt: '#6a6864' }
  });
  winterGround(g);

  if (lt < 3.0) {
    // Part A: Neighbors walking toward stationary car
    drawCar(g, {
      kind: 'sedan', color: 'red',
      x: 540, gy: 1290, ppm: 200,
      dist: 0, v: 0, t, noExhaust: true
    });

    // Hasan Amca from left
    const hasanX = -100 + lt * 180;
    const hFrame = Math.floor(lt * 4) % 4;
    drawSprite(g, KIS.c05_hasan_yuru, hFrame, 4, hasanX, 1300, 0.42, false);
    breathVapor(g, hasanX, 1030, t, 101);

    // Young neighbor from right
    const gencX = W + 100 - lt * 200;
    const gFrame = Math.floor(lt * 5) % 4;
    drawSprite(g, KIS.c06_genc_yuru, gFrame, 4, gencX, 1300, 0.42, true);
  } else {
    // Part B: Everyone pushing from BEHIND (left/rear side)
    // Car shifted right so pushers have room at rear
    drawCar(g, {
      kind: 'sedan', color: 'red',
      x: 740, gy: 1290, ppm: 200,
      dist: 0, v: 0, t, noExhaust: true
    });

    const pushLt = lt - 3.0;
    const pushFrame = Math.floor(pushLt * 3) % 4;

    // pushers at REAR of car (left side), sprites face RIGHT
    drawSprite(g, KIS.c09_ogul_it, pushFrame, 5, 220, 1300, 0.33, false);
    breathVapor(g, 230, 1090, t, 121);

    drawSprite(g, KIS.c07_hasan_it, pushFrame, 5, 290, 1295, 0.42, false);
    breathVapor(g, 300, 1030, t, 111);

    drawSprite(g, KIS.c08_genc_it, pushFrame, 5, 365, 1290, 0.42, false);

    // effort lines behind pushers
    const effortAlpha = 0.3 + 0.2 * Math.sin(t * 8);
    g.strokeStyle = `rgba(255,255,255,${effortAlpha})`;
    g.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      const ex = 120 - i * 12 - pushLt * 15;
      const ey = 1150 + hash(i) * 150;
      g.beginPath(); g.moveTo(ex, ey); g.lineTo(ex - 40, ey); g.stroke();
    }
  }

  blueHour(g, 0.06);
  drawSnow(g, t, 80, 0.2);
  kisCaptions(g, t);
  finish(g, t, 0.35);
}

// ------------------------------------------------------------------ KS8: Car moves! Celebration (40 – 45s)
const KS8 = { a: 40.0, b: 45.0 };
const MK8 = makeMotion(t => {
  if (t < 0.5) return 0;
  if (t < 2.0) return lerp(0, 3.5, smooth((t - 0.5) / 1.5));
  return 3.5;
}, 5.5, 0);

function kisScene8(g, t) {
  const lt = t - KS8.a;
  const ppm = 200;

  // winter road scene
  villageWorld(g, 0, ppm, t, {
    skyTop: '#8aaece', skyMid: '#c8dce8', skyBot: '#e8e4da',
    sunX: 300, sunY: 350, sunR: 50,
    fieldCols: ['#e8e4dc', '#ddd8d0', '#f0ece4', '#e0dcd4'],
    verge: '#d8d4cc', grass: '#ccc8c0', grass2: '#b8b4ac',
    mtFar: '#c8c4bc', mtNear: '#b8b4ac',
    road: { asphalt: '#6a6864' }
  });
  winterGround(g);

  // car accelerating away to the right (forward)
  const carX = 580 + MK8.pos(lt) * ppm;
  if (carX > -300 && carX < W + 300) {
    drawCar(g, {
      kind: 'sedan', color: 'red',
      x: carX, gy: 1290, ppm,
      dist: MK8.pos(lt), v: MK8.vel(lt), t
    });
  }

  // celebration sprites (standing where pushers were, left side)
  if (lt > 1.0) {
    const celFrame = Math.floor((lt - 1.0) * 3) % 4;
    drawSprite(g, KIS.c15_sevinc, celFrame, 4, 300, 1340, 0.38, false, 1, 6);
  }

  // victory flash
  if (lt > 0.3 && lt < 0.5) {
    g.fillStyle = `rgba(255,250,200,${0.4 * (1 - (lt - 0.3) / 0.2)})`;
    g.fillRect(0, 0, W, H);
  }

  drawSnow(g, t, 70, 0.15);
  kisCaptions(g, t);
  finish(g, t, 0.3);
}

// ------------------------------------------------------------------ KS9: School arrival (45 – 51s)
const KS9 = { a: 45.0, b: 51.0 };
const MK9 = makeMotion(t => {
  if (t < 3.0) return lerp(4.0, 0, smooth(t / 3.0));
  return 0;
}, 6.5, -6);

function kisScene9(g, t) {
  const lt = t - KS9.a;

  // school background
  drawBg(g, KIS.m4_okul, 0, 0, 1.03);

  // arriving car (decelerating)
  if (lt < 4.0) {
    const ppm = 180;
    const carX = -200 + (MK9.pos(lt) + 6) * ppm;
    drawCar(g, {
      kind: 'sedan', color: 'red',
      x: clamp(carX, -300, 700), gy: 1420, ppm,
      dist: MK9.pos(lt) + 6, v: Math.abs(MK9.vel(lt)), t
    });
  }

  // boy jumping out and running (after car stops) — start ahead of car
  if (lt > 3.0) {
    const runLt = lt - 3.0;
    const boyX = 720 + runLt * 130;
    const frame = Math.floor(runLt * 5) % 4;
    drawSprite(g, KIS.c02_ogul_kos, frame, 4, boyX, 1450, 0.35, false);

    breathVapor(g, boyX, 1200, t, 200);
  }

  // morning light (school scene is brighter)
  g.save();
  g.globalCompositeOperation = 'overlay';
  g.globalAlpha = 0.06;
  g.fillStyle = '#ffe8c0';
  g.fillRect(0, 0, W, H);
  g.restore();

  drawSnow(g, t, 60, 0.1);
  kisCaptions(g, t);
  finish(g, t, 0.3);
}

// ------------------------------------------------------------------ KS10: Boy runs in + fox watches (51 – 56s)
const KS10 = { a: 51.0, b: 56.0 };

function kisScene10(g, t) {
  const lt = t - KS10.a;

  // school background
  drawBg(g, KIS.m4_okul, 0, 0, 1.0);

  // boy running from behind (toward school)
  const runLt = lt;
  const boyScale = 0.48 - runLt * 0.03;
  const boyY = 1460 - runLt * 50;
  const frame = Math.floor(runLt * 5) % 4;
  if (boyScale > 0.2) {
    drawSprite(g, KIS.c12_ogul_okula, frame, 4, W / 2 + 20, boyY, boyScale, false);
  }

  // fox watching from the corner
  if (lt > 1.5) {
    const foxLt = lt - 1.5;
    const foxFrame = foxLt < 1.5 ? (foxLt < 0.8 ? 0 : 1) : 2 + Math.floor((foxLt - 1.5) * 4) % 4;
    const foxX = 180;
    const foxY = 1520;
    const foxScale = 0.38;
    drawSprite(g, KIS.c13_tilki, clamp(Math.floor(foxFrame), 0, 5), 6, foxX, foxY, foxScale, false, 1, 6);
  }

  // morning warmth
  g.save();
  g.globalCompositeOperation = 'overlay';
  g.globalAlpha = 0.08;
  g.fillStyle = '#ffe8c0';
  g.fillRect(0, 0, W, H);
  g.restore();

  drawSnow(g, t, 50, 0.08);
  kisCaptions(g, t);
  finish(g, t, 0.3);
}

// ------------------------------------------------------------------ KS11: Final (56 – 59s)
const KS11 = { a: 56.0, b: 59.0 };

function kisScene11(g, t) {
  const lt = t - KS11.a;

  // warm gradient background
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#2a1a0e');
  bg.addColorStop(0.3, '#4a2a18');
  bg.addColorStop(0.6, '#6a3a22');
  bg.addColorStop(1, '#2a1a0e');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);

  // warm light glow
  g.save();
  g.globalCompositeOperation = 'screen';
  const glow = g.createRadialGradient(W / 2, H / 2, 100, W / 2, H / 2, 800);
  glow.addColorStop(0, 'rgba(255,180,80,0.25)');
  glow.addColorStop(1, 'rgba(255,180,80,0)');
  g.fillStyle = glow;
  g.fillRect(0, 0, W, H);
  g.restore();

  // blink animation (g1_goz: 3 cols x 2 rows) — crop inward to hide grid lines
  if (KIS.g1_goz) {
    const img = KIS.g1_goz;
    const blinkCycle = (lt * 0.8) % 2;
    const isBlinking = blinkCycle > 1.7 && blinkCycle < 1.9;
    const row = isBlinking ? 1 : 0;
    const fw = img.width / 3;
    const fh = img.height / 2;
    const inset = 8; // crop inset to trim cell borders

    const portraits = [
      { col: 0, x: W / 2 - 280, label: 'BABA' },
      { col: 1, x: W / 2,       label: 'ANNE' },
      { col: 2, x: W / 2 + 280, label: 'OĞUL' },
    ];

    const fadeIn = 0.3 + 0.7 * easeOut(seg(lt, 0, 0.2));
    for (const p of portraits) {
      const sx = p.col * fw + inset;
      const sy = row * fh + inset;
      const sw = fw - inset * 2;
      const sh = fh - inset * 2;
      const scale = 0.72;
      const dw = sw * scale, dh = sh * scale;
      g.save();
      g.globalAlpha = fadeIn;
      // rounded clip
      g.beginPath();
      g.roundRect(p.x - dw / 2 - 4, 750 - dh / 2 - 4, dw + 8, dh + 8, 16);
      g.clip();
      g.drawImage(img, sx, sy, sw, sh,
        p.x - dw / 2, 750 - dh / 2, dw, dh);
      g.restore();

      txt(g, p.label, p.x, 750 + dh / 2 + 40, {
        size: 32, font: 'IXB', fill: '#ffd84a',
        stroke: '#1b1713', sw: 6, alpha: fadeIn
      });
    }
  }

  // final title
  const kTitle = seg(lt, 0.1, 0.5);
  txt(g, 'KIŞ SABAHI', W / 2, 400, {
    size: 120, fill: '#ffd84a', stroke: '#1b1713', sw: 16,
    alpha: kTitle, scale: 0.8 + 0.2 * easeOutBack(kTitle), shadow: 20
  });

  txt(g, 'bir Toros hikâyesi', W / 2, 500, {
    size: 44, font: 'IXB', fill: '#fff', stroke: '#1b1713', sw: 8,
    alpha: seg(lt, 0.3, 0.6)
  });

  // CTA
  const kCta = seg(lt, 1.0, 1.4);
  if (kCta > 0) {
    const pulse = 1 + 0.03 * Math.sin(t * 8);
    g.save();
    g.translate(W / 2, 1600);
    g.scale(pulse * (0.7 + 0.3 * easeOutBack(kCta)), pulse * (0.7 + 0.3 * easeOutBack(kCta)));
    g.globalAlpha = kCta;
    g.fillStyle = '#e0312b';
    g.beginPath(); g.roundRect(-400, -60, 800, 120, 24); g.fill();
    g.lineWidth = 6; g.strokeStyle = '#000'; g.stroke();
    g.fillStyle = '#fff'; g.font = '52px IBlack'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('ABONE OL · BİLDİRİM AÇ', 0, 4);
    g.restore();

    const ay = 1700 + Math.sin(t * 9) * 10;
    g.fillStyle = '#ffd84a';
    g.beginPath();
    g.moveTo(W / 2 - 30, ay - 15);
    g.lineTo(W / 2 + 30, ay - 15);
    g.lineTo(W / 2, ay + 18);
    g.closePath(); g.fill();
  }

  drawSnow(g, t, 30, 0.05);
  kisCaptions(g, t);
  finish(g, t, 0.5);
}

// ================================================================== MASTER TIMELINE
const KIS_SCENES = [
  [KS1,  kisScene1],
  [KS2,  kisScene2],
  [KS3,  kisScene3],
  [KS4,  kisScene4],
  [KS5,  kisScene5],
  [KS6,  kisScene6],
  [KS7,  kisScene7],
  [KS8,  kisScene8],
  [KS9,  kisScene9],
  [KS10, kisScene10],
  [KS11, kisScene11],
];

function kisRender(t) {
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  let cur = KIS_SCENES[KIS_SCENES.length - 1];
  for (const sc of KIS_SCENES) if (t >= sc[0].a && t < sc[0].b) { cur = sc; break; }
  cur[1](ctx, t);
  // cut flash at scene boundaries
  for (const [S] of KIS_SCENES) {
    const d = t - S.a;
    if (S.a > 0 && d >= 0 && d < 0.12) {
      ctx.fillStyle = `rgba(255,250,235,${0.35 * (1 - d / 0.12)})`;
      ctx.fillRect(0, 0, W, H);
    }
  }
  ctx.restore();
}

// ------------------------------------------------------------------ init
async function kisLoadAll() {
  await loadAll();
  await Promise.all([
    // backgrounds
    kisImg('n_bina',      '../assets/kis/bg/n_bina.png'),
    kisImg('k1_kontak',   '../assets/kis/bg/k1_kontak.png'),
    kisImg('m3_tarla',    '../assets/kis/bg/m3_tarla.png'),
    kisImg('m4_okul',     '../assets/kis/bg/m4_okul.png'),
    // car
    kisImg('n_on',        '../assets/kis/car/n_on_cut.png'),
    // composite scenes
    kisImg('n_yan_cizim', '../assets/kis/scenes/n_yan_cizim.png'),
    kisImg('n_s6_kaput',  '../assets/kis/scenes/n_s6_kaput.png'),
    kisImg('p0_patinaj',  '../assets/kis/scenes/p0_patinaj.png'),
    // character sprites (alpha-cut)
    kisImg('g1_goz',           '../assets/kis/chars/g1_goz_cut.png'),
    kisImg('c01_baba_kazima',  '../assets/kis/chars/c01_baba_kazima_cut.png'),
    kisImg('c02_ogul_kos',     '../assets/kis/chars/c02_ogul_kos_cut.png'),
    kisImg('c03_anne_yuru',     '../assets/kis/chars/c03_anne_yuru_cut.png'),
    kisImg('c05_hasan_yuru',   '../assets/kis/chars/c05_hasan_yuru_cut.png'),
    kisImg('c06_genc_yuru',    '../assets/kis/chars/c06_genc_yuru_cut.png'),
    kisImg('c07_hasan_it',     '../assets/kis/chars/c07_hasan_it_cut.png'),
    kisImg('c08_genc_it',      '../assets/kis/chars/c08_genc_it_cut.png'),
    kisImg('c09_ogul_it',      '../assets/kis/chars/c09_ogul_it_cut.png'),
    kisImg('c12_ogul_okula',   '../assets/kis/chars/c12_ogul_okula_cut.png'),
    kisImg('c13_tilki',        '../assets/kis/chars/c13_tilki_cut.png'),
    kisImg('c14_anne_dokme',   '../assets/kis/chars/c14_anne_dokme_cut.png'),
    kisImg('c15_sevinc',       '../assets/kis/chars/c15_sevinc_cut.png'),
    kisImg('c16_baba',         '../assets/kis/chars/c16_baba_direksiyon.png'),
  ]);

  // chroma key: remove gray backgrounds from all sprite sheets
  const spriteKeys = [
    'g1_goz', 'c01_baba_kazima', 'c02_ogul_kos', 'c03_anne_yuru',
    'c05_hasan_yuru', 'c06_genc_yuru', 'c07_hasan_it', 'c08_genc_it',
    'c09_ogul_it', 'c12_ogul_okula', 'c13_tilki', 'c14_anne_dokme',
    'c15_sevinc',
  ];
  for (const k of spriteKeys) {
    if (KIS[k]) KIS[k] = chromaKeyGray(KIS[k]);
  }
}

window.render = kisRender;
window.ready = kisLoadAll().then(() => true);
