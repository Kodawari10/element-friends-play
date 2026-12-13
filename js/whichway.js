/* Element Friends — 🧭 Which way? A tiny game about left, right, up and down.
   Tap the button and the friends on the playfield get a ring each. A question pops up:
   "Who is on the LEFT? 👈 ひだり". Tap the friend furthest that way. Right answers get a star;
   a wrong tap just shows a bouncing arrow pointing the right way. Five stars to win.
   Session-only, never written to the save. Works offline. */
(function () {
  'use strict';
  const GOAL = 5, MAXF = 8, GAP = 24;
  const DIRS = {
    left: { word: 'LEFT', jp: 'ひだり', arrow: '👈', q: 'Who is on the LEFT?', yes: 'is on the left!' },
    right: { word: 'RIGHT', jp: 'みぎ', arrow: '👉', q: 'Who is on the RIGHT?', yes: 'is on the right!' },
    up: { word: 'UP', jp: 'うえ', arrow: '👆', q: 'Who is UP at the top?', yes: 'is up at the top!' },
    down: { word: 'DOWN', jp: 'した', arrow: '👇', q: 'Who is DOWN at the bottom?', yes: 'is down at the bottom!' }
  };
  let G, board, btn, card, rings = [], state = 'idle', dir = '', stars = 0, last = '', timers = [], raf = 0;
  function calm() { try { return !!(G && G.isCalm && G.isCalm()); } catch (e) { return false; } }
  function nameOf(id) {
    let base = id;
    try { const e = window.EF_DATA && EF_DATA.byId && EF_DATA.byId[id]; if (e) base = e.name; } catch (e) { /* ignore */ }
    if (base === id) { const p = board.querySelector('.piece[data-id="' + id + '"] .lbl'); if (p) base = p.textContent; }
    let nick = ''; try { nick = (G.nickOf && G.nickOf(id)) || ''; } catch (e) { /* ignore */ }
    return nick ? nick + ' the ' + base : base;
  }
  function say(msg, ms) { try { G.ui.toast(msg, ms || 2000); G.ui.announce(msg); } catch (e) { /* ignore */ } }
  function sfx(n) { try { window.EF_AUDIO && EF_AUDIO.play(n); } catch (e) { /* ignore */ } }
  function emit(d) { document.dispatchEvent(new CustomEvent('ef:whichway', { detail: d })); }
  function later(fn, ms) { const t = setTimeout(fn, ms); timers.push(t); return t; }
  function pieces() { return [...board.querySelectorAll('.piece')].filter(p => p.dataset.id && !p.dataset.busy && !p.dataset.hiding); }
  function px(p) { return { x: p._x != null ? p._x : parseFloat(p.style.left) || 0, y: p._y != null ? p._y : parseFloat(p.style.top) || 0 }; }
  function place(r) {
    const p = r._piece;
    if (!p || !p.isConnected || p.dataset.busy) { stop('left'); return; }
    r.style.left = p.style.left; r.style.top = p.style.top;
  }
  function loop() { rings.slice().forEach(place); raf = rings.length ? requestAnimationFrame(loop) : 0; }
  function score(d, p) { const c = px(p); return d === 'left' ? -c.x : d === 'right' ? c.x : d === 'up' ? -c.y : c.y; }
  // which friend is "the answer" for a direction, if it's clearly ahead of the others
  function answer(d) {
    const s = rings.map(r => ({ r, v: score(d, r._piece) })).sort((a, b) => b.v - a.v);
    return s.length > 1 && s[0].v - s[1].v >= GAP ? s[0].r : null;
  }
  function paintBtn() {
    if (!btn) return;
    const on = state !== 'idle';
    btn.classList.toggle('on', on); btn.setAttribute('aria-pressed', String(on));
    btn.querySelector('.ww-lbl').textContent = on ? '⭐ ' + stars + '/' + GOAL : 'Which way?';
    btn.setAttribute('aria-label', on ? 'Which way game, ' + stars + ' of ' + GOAL + ' stars. Tap to stop.' : 'Which way? Learn left, right, up and down with your friends');
  }
  function showCard() {
    const D = DIRS[dir];
    card.hidden = false; card.dataset.dir = dir;
    card.innerHTML = '<span class="ww-arrow" aria-hidden="true">' + D.arrow + '</span><span class="ww-q">' + D.q + '</span><span class="ww-jp" lang="ja">' + D.jp + '</span>';
    card.classList.remove('pop'); void card.offsetWidth; card.classList.add('pop');
  }
  function ask() {
    rings.forEach(r => r.classList.remove('yes', 'no'));
    hideHint();
    const ok = Object.keys(DIRS).filter(d => answer(d));
    if (!ok.length) { stop('spread'); return; }
    const pool = ok.length > 1 ? ok.filter(d => d !== last) : ok;
    dir = window.EF_WHICHWAY_DIR && ok.includes(window.EF_WHICHWAY_DIR) ? window.EF_WHICHWAY_DIR : pool[Math.floor(Math.random() * pool.length)];
    last = dir; state = 'ask'; paintBtn(); showCard();
    try { G.ui.announce(DIRS[dir].q + ' ' + DIRS[dir].word); } catch (e) { /* ignore */ }
    sfx('open');
    emit({ state: 'ask', dir });
  }
  function hint() {
    hideHint();
    const h = document.createElement('div');
    h.className = 'ww-hint'; h.dataset.dir = dir; h.setAttribute('aria-hidden', 'true');
    h.textContent = DIRS[dir].arrow;
    board.appendChild(h);
  }
  function hideHint() { board.querySelectorAll('.ww-hint').forEach(h => h.remove()); }
  function tap(r) {
    if (state !== 'ask' || !rings.includes(r)) return;
    const right = answer(dir);
    if (r === right) {
      stars++; state = 'yay'; paintBtn(); hideHint();
      r.classList.add('yes'); sfx('pop');
      emit({ state: 'tap', ok: true, dir, stars });
      if (stars >= GOAL) { win(); return; }
      say('Yes! ' + nameOf(r._piece.dataset.id) + ' ' + DIRS[dir].yes + ' ' + DIRS[dir].arrow + ' ⭐', 1700);
      later(ask, 1500);
    } else {
      r.classList.remove('no'); void r.offsetWidth; r.classList.add('no');
      later(() => r.classList.remove('no'), 500);
      sfx('poof'); hint();
      emit({ state: 'tap', ok: false, dir, stars });
      say('Try again! Look ' + DIRS[dir].word.toLowerCase() + ' ' + DIRS[dir].arrow, 1600);
    }
  }
  function win() {
    clearTimers(); state = 'done'; paintBtn();
    card.innerHTML = '<span class="ww-arrow" aria-hidden="true">🧭</span><span class="ww-q">You know left, right, up and down!</span><span class="ww-jp" lang="ja">⭐⭐⭐⭐⭐</span>';
    card.dataset.dir = 'win';
    say('Hooray! 5 stars! You know left, right, up and down! 🧭🎉', 2800); sfx('party');
    try { if (!calm()) G.ui.confetti(40); } catch (e) { /* ignore */ }
    emit({ state: 'win', stars });
    later(() => stop('won'), 2600);
  }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }
  function stop(why) {
    if (state === 'idle' && !rings.length) return;
    clearTimers(); hideHint();
    rings.forEach(r => r.remove()); rings = [];
    card.hidden = true; card.innerHTML = '';
    const got = stars; state = 'idle'; dir = ''; stars = 0; paintBtn();
    if (why === 'left') say('A friend moved away, so the game stops. 🧭', 2200);
    else if (why === 'button') say('Good game! You got ' + got + (got === 1 ? ' star' : ' stars') + '. 🧭', 2000);
    else if (why === 'spread') say('Spread your friends out a little, then play again! 🧭', 2400);
    emit({ state: 'stop', why: why || '' });
  }
  function start() {
    if (state !== 'idle') { stop('button'); return 0; }
    const ps = pieces().slice(0, MAXF);
    if (ps.length < 2) {
      say(ps.length ? 'Bring one more friend to play Which way! 🧭' : 'Bring two friends to the playfield to play Which way! 🧭', 2600);
      return 0;
    }
    ps.forEach(p => {
      const r = document.createElement('button');
      r.type = 'button'; r.className = 'ww-ring';
      r.setAttribute('aria-label', nameOf(p.dataset.id));
      r._piece = p;
      r.addEventListener('pointerdown', ev => ev.stopPropagation());
      r.addEventListener('click', ev => { ev.stopPropagation(); tap(r); });
      board.appendChild(r); rings.push(r); place(r);
    });
    if (!Object.keys(DIRS).some(d => answer(d))) { stop('spread'); return 0; }
    stars = 0; last = '';
    emit({ state: 'start', n: rings.length });
    if (!raf) raf = requestAnimationFrame(loop);
    ask();
    return rings.length;
  }
  function init() {
    G = window.EF_GAME; board = document.getElementById('board'); if (!G || !board) return;
    btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'ww-btn'; btn.id = 'btnWhichWay'; btn.setAttribute('aria-pressed', 'false');
    btn.innerHTML = '<span aria-hidden="true">🧭</span><span class="ww-lbl">Which way?</span>';
    card = document.createElement('div');
    card.className = 'ww-card'; card.id = 'wwCard'; card.hidden = true; card.setAttribute('aria-hidden', 'true');
    board.appendChild(card); board.appendChild(btn);
    btn.addEventListener('pointerdown', ev => ev.stopPropagation());
    btn.addEventListener('click', ev => { ev.stopPropagation(); start(); });
    paintBtn();
    window.EF_WHICHWAY = {
      start, stop: () => stop('button'), state: () => state, dir: () => dir, stars: () => stars, goal: GOAL,
      rings: () => rings.length, answer: () => { const r = answer(dir); return r ? rings.indexOf(r) : -1; },
      tap: i => { if (rings[i]) tap(rings[i]); return stars; }
    };
  }
  if (window.EF_GAME) init(); else document.addEventListener('ef:ready', init, { once: true });
})();
