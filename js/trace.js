/* Element Friends — ✏️ Trace it: a fine-motor tracing game in the Friend Collection.
   Tap ✏️ Trace next to 🎵 Echo: a dotted shape (circle, heart, star, zigzag, wave, spiral) appears with a found friend
   in the middle. Drag a finger or the mouse along the dots; they fill in with sparkles. Wobbly lines are fine (wide
   tolerance band). When the shape is traced the friend cheers its Japanese name (まる, ハート, ほし…) out loud.
   5 shapes = 5 stars. Pointer events (touch + mouse). Session-only, never saved. Offline. */
(function () {
  'use strict';
  const GOAL = 5, TOL = 34, NEED = 0.9, VB = 300;
  const SHAPES = [
    { id: 'circle', en: 'Circle', ja: 'まる', pts: () => { const a = []; for (let k = 0; k <= 120; k++) { const t = k / 120 * Math.PI * 2 - Math.PI / 2; a.push([150 + 105 * Math.cos(t), 150 + 105 * Math.sin(t)]); } return a; } },
    { id: 'heart', en: 'Heart', ja: 'ハート', pts: () => { const a = []; for (let k = 0; k <= 160; k++) { const t = k / 160 * Math.PI * 2; a.push([150 + 7 * 16 * Math.pow(Math.sin(t), 3), 140 - 7 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]); } return a; } },
    { id: 'star', en: 'Star', ja: 'ほし', pts: () => { const v = []; for (let k = 0; k <= 10; k++) { const r = k % 2 ? 50 : 125, t = k / 10 * Math.PI * 2 - Math.PI / 2; v.push([150 + r * Math.cos(t), 160 + r * Math.sin(t)]); } return v; } },
    { id: 'zigzag', en: 'Zigzag', ja: 'ギザギザ', pts: () => [[25, 215], [87, 85], [150, 215], [212, 85], [275, 215]] },
    { id: 'wave', en: 'Wave', ja: 'なみ', pts: () => { const a = []; for (let k = 0; k <= 100; k++) { const x = 25 + k * 2.5; a.push([x, 150 + 70 * Math.sin((x - 25) / 250 * Math.PI * 4)]); } return a; } },
    { id: 'spiral', en: 'Spiral', ja: 'うずまき', pts: () => { const a = []; for (let k = 0; k <= 160; k++) { const t = k / 160 * Math.PI * 3.5; a.push([150 + (25 + 90 * k / 160) * Math.cos(t), 150 + (25 + 90 * k / 160) * Math.sin(t)]); } return a.reverse(); } }
  ];
  let G, btn, modal, svg, stars = 0, order = [], shape = null, dots = [], hit = [], friend = null, drawing = false, done = false, cleared = false, timers = [];
  const rnd = k => Math.floor(Math.random() * k);
  const $ = s => modal.querySelector(s);
  const NS = 'http://www.w3.org/2000/svg';
  function nameOf(x) { try { return EF_DATA.byId[x].name; } catch (e) { return String(x); } }
  function pool() { try { return [...G.found].filter(x => window.EF_DATA && EF_DATA.byId[x]); } catch (e) { return []; } }
  function sfx(s) { try { window.EF_AUDIO && EF_AUDIO.play(s); } catch (e) { /* ignore */ } }
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function clearT() { timers.forEach(clearTimeout); timers = []; }
  function resample(poly, step) {
    const out = [poly[0]];
    let carry = 0;
    for (let k = 1; k < poly.length; k++) {
      const [x0, y0] = poly[k - 1], [x1, y1] = poly[k], d = Math.hypot(x1 - x0, y1 - y0);
      let s = step - carry;
      while (s <= d) { out.push([x0 + (x1 - x0) * s / d, y0 + (y1 - y0) * s / d]); s += step; }
      carry = d - (s - step);
    }
    return out;
  }
  function say(text) {
    try {
      if ((G.state && G.state.muted) || !window.speechSynthesis || !window.SpeechSynthesisUtterance) return false;
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text); u.lang = 'ja-JP'; u.rate = 0.85; u.pitch = 1.2;
      speechSynthesis.speak(u); return true;
    } catch (e) { return false; }
  }
  function build() {
    btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'btn odd-btn trace-btn'; btn.id = 'btnTrace';
    btn.setAttribute('aria-label', 'Trace it: follow the dotted shape with your finger');
    btn.title = 'Trace it ✏️';
    btn.innerHTML = '<span aria-hidden="true">✏️</span><span class="odd-lbl">Trace</span>';
    const anchor = document.getElementById('btnFriendEcho') || document.getElementById('btnSortIt');
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(btn, anchor); else return false;
    modal = document.createElement('div');
    modal.className = 'modal trace'; modal.id = 'traceGame'; modal.hidden = true;
    modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true'); modal.setAttribute('aria-labelledby', 'traceTitle');
    modal.innerHTML = '<div class="sheet small odd-sheet">' +
      '<button class="btn icon close" type="button" data-tr-close aria-label="Close Trace it"><span aria-hidden="true">✕</span></button>' +
      '<h2 id="traceTitle">✏️ Trace it</h2>' +
      '<p class="odd-stars" id="trStars"></p>' +
      '<p class="odd-q" id="trQ"></p>' +
      '<div class="tr-pad" id="trPad"><svg id="trSvg" viewBox="0 0 ' + VB + ' ' + VB + '" role="img" aria-label="Dotted shape to trace"></svg><div class="tr-friend" id="trFriend" aria-hidden="true"></div></div>' +
      '<p class="odd-fb" id="trFb" role="status" aria-live="polite"></p>' +
      '<div class="fe-acts"><button type="button" class="btn" id="trSkip">Next shape ➜</button>' +
      '<button type="button" class="btn primary odd-next" id="trNext" hidden>Play again ↻</button></div></div>';
    document.body.appendChild(modal);
    svg = $('#trSvg');
    btn.addEventListener('click', open);
    modal.addEventListener('click', ev => { if (ev.target === modal || ev.target.closest('[data-tr-close]')) close(); });
    modal.addEventListener('keydown', ev => { if (ev.key === 'Escape') { ev.stopPropagation(); close(); } });
    document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && modal && !modal.hidden && !modal.contains(ev.target)) close(); });
    $('#trSkip').addEventListener('click', () => { if (!done && !cleared) nextShape(); });
    $('#trNext').addEventListener('click', start);
    svg.addEventListener('pointerdown', ev => { if (done || cleared || !shape) return; drawing = true; try { svg.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ } ev.preventDefault(); move(ev); });
    svg.addEventListener('pointermove', ev => { if (drawing) { ev.preventDefault(); move(ev); } });
    const up = () => { drawing = false; };
    svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up); svg.addEventListener('lostpointercapture', up);
    return true;
  }
  function toVB(ev) { const r = svg.getBoundingClientRect(); return [(ev.clientX - r.left) / r.width * VB, (ev.clientY - r.top) / r.height * VB]; }
  function sparkle(x, y) {
    if (document.documentElement.classList.contains('calm')) return;
    const s = document.createElementNS(NS, 'text'); s.setAttribute('x', x); s.setAttribute('y', y); s.setAttribute('class', 'tr-spark'); s.textContent = ['✨', '⭐', '💖'][rnd(3)];
    svg.appendChild(s); later(() => s.remove(), 700);
  }
  function move(ev) {
    const [x, y] = toVB(ev); let n = 0;
    dots.forEach((d, k) => { if (!hit[k] && Math.hypot(d[0] - x, d[1] - y) <= TOL) { hit[k] = true; n++; const c = svg.querySelector('[data-k="' + k + '"]'); if (c) c.classList.add('on'); } });
    if (n) { if (Math.random() < 0.5) sparkle(x, y); paintProgress(); }
  }
  function progress() { return dots.length ? hit.filter(Boolean).length / dots.length : 0; }
  function paintProgress() {
    const p = progress();
    $('#trFb').textContent = p > 0 && p < NEED ? (p < 0.5 ? 'Keep going! ✏️' : 'Almost there! 🌟') : '';
    if (p >= NEED && !cleared) win();
  }
  function win() {
    cleared = true; drawing = false; stars++; paintStars();
    dots.forEach((_, k) => { hit[k] = true; const c = svg.querySelector('[data-k="' + k + '"]'); if (c) c.classList.add('on'); });
    $('#trFriend').classList.add('cheer');
    $('#trFb').innerHTML = '🎉 ' + nameOf(friend) + ': “<span lang="ja">' + shape.ja + '</span>!” (' + shape.en + ')';
    say(shape.ja); sfx('pop');
    if (stars >= GOAL) { done = true; later(() => { $('#trQ').textContent = 'Trace it star! 🌟'; $('#trFb').textContent = '🎉 You traced 5 shapes! ⭐⭐⭐⭐⭐'; $('#trNext').hidden = false; $('#trSkip').hidden = true; sfx('reveal'); }, 1200); }
    else later(nextShape, 1600);
  }
  function paintStars() { const el = $('#trStars'); el.textContent = '⭐'.repeat(stars) + '☆'.repeat(Math.max(0, GOAL - stars)); el.setAttribute('aria-label', stars + ' of ' + GOAL + ' stars'); }
  function nextShape() {
    clearT(); cleared = false; drawing = false;
    shape = SHAPES[order[stars % order.length]];
    const raw = shape.pts();
    dots = resample(raw, 12); hit = dots.map(() => false);
    svg.innerHTML = '<polyline class="tr-guide" points="' + raw.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ') + '"/>' +
      dots.map((d, k) => '<circle class="tr-dot" data-k="' + k + '" cx="' + d[0].toFixed(1) + '" cy="' + d[1].toFixed(1) + '" r="5"/>').join('') +
      '<circle class="tr-start" cx="' + dots[0][0].toFixed(1) + '" cy="' + dots[0][1].toFixed(1) + '" r="11"/>';
    svg.setAttribute('aria-label', 'Dotted ' + shape.en.toLowerCase() + ' to trace');
    const p = pool(); friend = p.length ? p[rnd(p.length)] : null;
    let art = '🙂'; try { art = EF_ART.render(EF_DATA.byId[friend], { label: false }); } catch (e) { /* ignore */ }
    const f = $('#trFriend'); f.innerHTML = art; f.classList.remove('cheer');
    $('#trQ').innerHTML = 'Trace the ' + shape.en.toLowerCase() + '! <span lang="ja">' + shape.ja + '</span> — start at the big dot';
    $('#trFb').textContent = '';
  }
  function start() {
    clearT(); stars = 0; done = false; $('#trNext').hidden = true; $('#trSkip').hidden = false; paintStars();
    const ids = SHAPES.map((_, k) => k); order = [];
    while (ids.length) order.push(ids.splice(rnd(ids.length), 1)[0]);
    nextShape();
  }
  function open() { if (!modal) return; modal.hidden = false; start(); try { $('#trSkip').focus(); } catch (e) { /* ignore */ } }
  function close() { clearT(); drawing = false; if (modal) modal.hidden = true; try { speechSynthesis.cancel(); } catch (e) { /* ignore */ } try { btn.focus(); } catch (e) { /* ignore */ } }
  function screenPoints() { const r = svg.getBoundingClientRect(); return dots.map(d => [r.left + d[0] / VB * r.width, r.top + d[1] / VB * r.height]); }
  function init() {
    G = window.EF_GAME; if (!G || !document.getElementById('btnSurprise')) return;
    if (!build()) return;
    window.EF_TRACE = { open, close, start, isOpen: () => !!modal && !modal.hidden, stars: () => stars, done: () => done, cleared: () => cleared, progress, shape: () => shape && shape.id, ja: () => shape && shape.ja, points: screenPoints, shapes: SHAPES.map(s => s.id), goal: GOAL, tol: TOL };
  }
  if (window.EF_GAME) init(); else document.addEventListener('ef:ready', init, { once: true });
})();
