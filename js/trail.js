/* Element Friends — ✨ Sparkle trail.
   While you drag a friend across the playfield (or drag a new one in from your friends list),
   a little rainbow of stars and hearts sprinkles out behind them and twinkles away.
   Purely decorative: it never blocks a tap, never touches the save (the On/Off switch is kept
   under its own key), and in Gentle mode or with reduced motion the sparkles just fade in place. */
(function () {
  'use strict';
  const KEY = 'element-friends-trail-v1', STEP = 22, MAX = 40, LIFE = 1000;
  const COLORS = ['#ff7eb6', '#ffb35c', '#ffe066', '#7ee0a0', '#7cc8ff', '#b79cff'];
  const SHAPES = ['★', '♥', '✦', '★', '●'];
  let G, board, layer, btn, on = true, lastX = null, lastY = null, hue = 0, count = 0, made = 0;
  try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); if (s && s.on === false) on = false; } catch (e) { on = true; }
  function remember() { try { localStorage.setItem(KEY, JSON.stringify({ on })); } catch (e) { /* ignore */ } }
  function calm() {
    try { if (G && G.isCalm && G.isCalm()) return true; } catch (e) { /* ignore */ }
    try { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
  }
  function paint() {
    if (!btn) return;
    btn.setAttribute('aria-checked', String(on)); btn.classList.toggle('active', on);
    btn.querySelector('.state').textContent = on ? 'On' : 'Off';
  }
  function set(v) {
    on = !!v; remember(); paint();
    if (!on) clear();
    try { G.ui.toast(on ? '✨ Sparkle trail on: drag a friend to see it!' : 'Sparkle trail off', 1800); } catch (e) { /* ignore */ }
    document.dispatchEvent(new CustomEvent('ef:trail', { detail: { on } }));
  }
  function clear() { if (layer) layer.innerHTML = ''; count = 0; lastX = lastY = null; }
  // board-local centre of whatever is being dragged right now
  function where() {
    const b = document.body;
    let el = null;
    if (b.classList.contains('drag-board')) el = board.querySelector('.piece.dragging');
    else if (b.classList.contains('drag-inv')) el = document.querySelector('.ghost');
    if (!el) return null;
    const r = el.getBoundingClientRect(), br = board.getBoundingClientRect();
    const x = r.left + r.width / 2 - br.left, y = r.top + r.height * 0.62 - br.top;
    if (x < 0 || y < 0 || x > br.width || y > br.height) return null;
    return [x, y];
  }
  function spark(x, y) {
    if (count >= MAX) return null;
    const s = document.createElement('span');
    const still = calm();
    s.className = 'trail-spark' + (still ? ' still' : '');
    s.textContent = SHAPES[made % SHAPES.length];
    s.style.left = (x + (Math.random() * 16 - 8)) + 'px';
    s.style.top = (y + (Math.random() * 12 - 6)) + 'px';
    s.style.color = COLORS[hue % COLORS.length]; hue++;
    s.style.setProperty('--dx', (Math.random() * 24 - 12).toFixed(1) + 'px');
    s.style.setProperty('--sz', (16 + Math.random() * 10).toFixed(1) + 'px');
    layer.appendChild(s); count++; made++;
    setTimeout(() => { s.remove(); count = Math.max(0, count - 1); }, still ? LIFE * 0.7 : LIFE);
    return s;
  }
  function onMove() {
    if (!on || !layer) return;
    const p = where();
    if (!p) { lastX = lastY = null; return; }
    const [x, y] = p;
    if (lastX == null) { lastX = x; lastY = y; return; }
    const d = Math.hypot(x - lastX, y - lastY);
    if (d < STEP) return;
    // fill long jumps with a few sparkles so fast swipes still leave a line
    const n = Math.min(3, Math.floor(d / STEP));
    for (let i = 1; i <= n; i++) spark(lastX + (x - lastX) * i / n, lastY + (y - lastY) * i / n);
    lastX = x; lastY = y;
  }
  function init() {
    G = window.EF_GAME; board = document.getElementById('board'); if (!board) return;
    layer = document.createElement('div');
    layer.className = 'trail-layer'; layer.id = 'trailLayer'; layer.setAttribute('aria-hidden', 'true');
    board.appendChild(layer);
    btn = document.getElementById('btnTrail');
    if (btn) btn.addEventListener('click', () => set(!on));
    paint();
    // run after the game has moved the friend for this pointer move
    document.addEventListener('pointermove', () => requestAnimationFrame(onMove), { passive: true });
    document.addEventListener('pointerup', () => { lastX = lastY = null; }, { passive: true });
    document.addEventListener('pointercancel', () => { lastX = lastY = null; }, { passive: true });
    window.EF_TRAIL = { on: () => on, set, spark: (x, y) => spark(x, y), live: () => layer.querySelectorAll('.trail-spark').length, made: () => made, clear, key: KEY };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true }); else init();
})();
