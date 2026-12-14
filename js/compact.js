/* Element Friends — 📱 Roomy playfield on small screens.
   When the playfield is short or narrow (small phones, phones held sideways), the corner
   buttons (Today's friend, Letter, Note, Tidy, Photo, Hide and seek, Echo, Which way?,
   Balloons) shrink to round icon buttons and line up so they never sit on top of each other
   or cover the friends. Their names stay in the accessibility tree, tap targets stay 44px,
   and a game that is running still shows its score. Layout only: nothing is saved. */
(function () {
  'use strict';
  const MIN_H = 400, MIN_W = 340, SHORT_H = 230;
  let board, ro = null, on = false, short = false;
  function check() {
    if (!board) return on;
    const w = board.clientWidth, h = board.clientHeight;
    if (!w || !h) return on;
    const c = h < MIN_H || w < MIN_W, s = c && h < SHORT_H;
    if (c !== on || s !== short) {
      on = c; short = s;
      board.classList.toggle('compact', on); board.classList.toggle('short', short);
      document.dispatchEvent(new CustomEvent('ef:compact', { detail: { on, short, w, h } }));
    }
    return on;
  }
  function init() {
    board = document.getElementById('board'); if (!board) return;
    check();
    if (window.ResizeObserver) { ro = new ResizeObserver(check); ro.observe(board); }
    window.addEventListener('resize', check);
    window.addEventListener('orientationchange', () => setTimeout(check, 200));
    window.EF_COMPACT = { check, on: () => on, short: () => short, limits: { MIN_H, MIN_W, SHORT_H } };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true }); else init();
})();
