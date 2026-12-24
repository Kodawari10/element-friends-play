/* Element Friends — 🗼 Friend tower: a gentle stacking / timing game in the Friend Collection.
   Tap 🗼 Tower next to ✏️ Trace: a friend you have found slides back and forth above the tower.
   Tap, click or press Space to drop it. If it lands on the friend below (forgiving overlap) it stacks up with a cute
   bounce and says its name; if it misses it just floats away and you try again (no fail, the tower stays).
   Each friend stacked = 1 star, 5 friends = 5 stars. Session-only, never saved. Offline. */
(function () {
  'use strict';
  const GOAL = 5, FW = 64, FH = 58, TOL = 46, BASE_W = 150;
  let G, btn, modal, stage, mover, stars = 0, stack = [], cur = null, cx = 0, dir = 1, speed = 70, raf = 0, lastT = 0, falling = false, done = false, last = '', timers = [];
  const rnd = k => Math.floor(Math.random() * k);
  const $ = s => modal.querySelector(s);
  function nameOf(x) { try { return EF_DATA.byId[x].name; } catch (e) { return String(x); } }
  function pool() { try { return [...G.found].filter(x => window.EF_DATA && EF_DATA.byId[x]); } catch (e) { return []; } }
  function sfx(s) { try { window.EF_AUDIO && EF_AUDIO.play(s); } catch (e) { /* ignore */ } }
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function clearT() { timers.forEach(clearTimeout); timers = []; }
  function art(x) { try { return EF_ART.render(EF_DATA.byId[x], { label: false }); } catch (e) { return '🙂'; } }
  function jp(x) { try { const w = window.EF_JP && EF_JP.word(x); return w ? w.kana : ''; } catch (e) { return ''; } }
  function say(x) {
    try {
      if ((G.state && G.state.muted) || !window.speechSynthesis || !window.SpeechSynthesisUtterance) return false;
      const k = jp(x), u = new SpeechSynthesisUtterance(k || nameOf(x));
      u.lang = k ? 'ja-JP' : 'en-US'; u.rate = 0.9; u.pitch = 1.2;
      speechSynthesis.cancel(); speechSynthesis.speak(u); return true;
    } catch (e) { return false; }
  }
  function size() { const r = stage.getBoundingClientRect(); return { w: r.width, h: r.height }; }
  function topX() { return stack.length ? stack[stack.length - 1].x : size().w / 2; }
  function build() {
    btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'btn odd-btn tower-btn'; btn.id = 'btnTower';
    btn.setAttribute('aria-label', 'Friend tower: drop friends to stack them up');
    btn.title = 'Friend tower 🗼';
    btn.innerHTML = '<span aria-hidden="true">🗼</span><span class="odd-lbl">Tower</span>';
    const anchor = document.getElementById('btnTrace') || document.getElementById('btnFriendEcho') || document.getElementById('btnSortIt');
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(btn, anchor); else return false;
    modal = document.createElement('div');
    modal.className = 'modal tower'; modal.id = 'towerGame'; modal.hidden = true;
    modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true'); modal.setAttribute('aria-labelledby', 'towerTitle');
    modal.innerHTML = '<div class="sheet small odd-sheet">' +
      '<button class="btn icon close" type="button" data-tw-close aria-label="Close Friend tower"><span aria-hidden="true">✕</span></button>' +
      '<h2 id="towerTitle">🗼 Friend tower</h2>' +
      '<p class="odd-stars" id="twStars"></p>' +
      '<p class="odd-q" id="twQ">Tap, click or press <b>Space</b> to drop your friend on the tower!</p>' +
      '<div class="tw-stage" id="twStage" tabindex="0" role="button" aria-label="Drop the friend"><div class="tw-base" aria-hidden="true">🌈</div><div class="tw-stack" id="twStack"></div><div class="tw-mover" id="twMover" aria-hidden="true"></div></div>' +
      '<p class="odd-fb" id="twFb" role="status" aria-live="polite"></p>' +
      '<div class="fe-acts"><button type="button" class="btn primary" id="twDrop">Drop! ⬇️</button>' +
      '<button type="button" class="btn primary odd-next" id="twNext" hidden>Play again ↻</button></div></div>';
    document.body.appendChild(modal);
    stage = $('#twStage'); mover = $('#twMover');
    btn.addEventListener('click', open);
    modal.addEventListener('click', ev => { if (ev.target === modal || ev.target.closest('[data-tw-close]')) close(); });
    stage.addEventListener('pointerdown', ev => { ev.preventDefault(); drop(); });
    $('#twDrop').addEventListener('click', ev => { ev.stopPropagation(); drop(); });
    modal.addEventListener('keydown', ev => {
      if (ev.key === 'Escape') { ev.stopPropagation(); close(); return; }
      if ((ev.key === ' ' || ev.key === 'Spacebar' || ev.key === 'Enter') && ev.target.id !== 'twNext' && !ev.target.closest('[data-tw-close]')) { ev.preventDefault(); drop(); }
    });
    $('#twNext').addEventListener('click', start);
    return true;
  }
  function paintStars() { const el = $('#twStars'); el.textContent = '⭐'.repeat(stars) + '☆'.repeat(Math.max(0, GOAL - stars)); el.setAttribute('aria-label', stars + ' of ' + GOAL + ' stars'); }
  function placeMover() { mover.style.left = (cx - FW / 2) + 'px'; }
  function tick(t) {
    raf = 0;
    if (!modal || modal.hidden) return;
    const dt = Math.min(0.05, (t - lastT) / 1000 || 0); lastT = t;
    if (!falling && !done && cur) {
      const { w } = size(), lo = FW / 2 + 4, hi = w - FW / 2 - 4;
      cx += dir * speed * dt;
      if (cx > hi) { cx = hi; dir = -1; } if (cx < lo) { cx = lo; dir = 1; }
      placeMover();
    }
    raf = requestAnimationFrame(tick);
  }
  function run() { if (!raf) { lastT = performance.now(); raf = requestAnimationFrame(tick); } }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  function newMover() {
    const p = pool(); falling = false;
    if (!p.length) { cur = null; mover.innerHTML = ''; $('#twFb').textContent = 'Find a friend first! Try mixing two things 🔍'; return; }
    let c = p.length > 1 ? p.filter(x => x !== last) : p;
    cur = c[rnd(c.length)]; last = cur;
    mover.innerHTML = art(cur); mover.className = 'tw-mover'; mover.hidden = false;
    const { w } = size(); cx = dir > 0 ? FW / 2 + 4 : w - FW / 2 - 4; placeMover();
  }
  function paintStack() {
    const box = $('#twStack'); box.innerHTML = '';
    stack.forEach((s, k) => {
      const d = document.createElement('div'); d.className = 'tw-piece';
      d.style.left = (s.x - FW / 2) + 'px'; d.style.bottom = (26 + k * (FH - 8)) + 'px';
      d.style.setProperty('--tilt', ((k % 2 ? 1 : -1) * Math.min(4, k)) + 'deg');
      d.innerHTML = art(s.id); box.appendChild(d);
    });
  }
  function drop() {
    if (!modal || modal.hidden || falling || done || !cur) return false;
    falling = true;
    const id = cur, x = cx, { h } = size();
    const target = topX();
    const landBottom = 26 + stack.length * (FH - 8);
    mover.style.transition = 'top .35s ease-in';
    mover.style.top = (h - landBottom - FH) + 'px';
    later(() => {
      mover.style.transition = '';
      if (Math.abs(x - target) <= TOL) {
        const nx = stack.length ? x * 0.5 + target * 0.5 : target; // gently snap toward the middle: forgiving
        stack.push({ id, x: nx }); stars = stack.length; paintStack(); paintStars();
        sfx('pop'); say(id);
        const k = jp(id);
        $('#twFb').innerHTML = '💕 ' + nameOf(id) + (k ? ' <span lang="ja">' + k + '</span>' : '') + ' landed! ' + (stars < GOAL ? 'Keep going!' : '');
        mover.hidden = true; mover.style.top = '';
        if (stack.length >= GOAL) win();
        else { speed = 70 + stack.length * 12; later(newMover, 450); }
      } else {
        sfx('poof');
        mover.classList.add('tw-miss'); mover.classList.add(x < target ? 'left' : 'right');
        $('#twFb').textContent = 'Whoops, ' + nameOf(id) + ' floated away! 🎈 Try again — your tower is safe 💕';
        later(() => { mover.style.top = ''; newMover(); }, 900);
      }
    }, 360);
    return true;
  }
  function win() {
    done = true; stars = GOAL; paintStars(); sfx('reveal');
    $('#twFb').textContent = '🎉 Yay! Your friend tower is 5 friends tall! 🌟';
    stage.classList.add('tw-win');
    $('#twDrop').hidden = true; $('#twNext').hidden = false;
    try { $('#twNext').focus(); } catch (e) { /* ignore */ }
  }
  function start() {
    clearT(); stars = 0; stack = []; done = false; speed = 70; falling = false;
    stage.classList.remove('tw-win'); $('#twNext').hidden = true; $('#twDrop').hidden = false; $('#twFb').textContent = '';
    mover.style.top = ''; paintStack(); paintStars(); newMover(); run();
    try { stage.focus(); } catch (e) { /* ignore */ }
  }
  function open() { if (!modal) return; modal.hidden = false; start(); }
  function close() { clearT(); stop(); if (modal) modal.hidden = true; try { speechSynthesis.cancel(); } catch (e) { /* ignore */ } try { btn.focus(); } catch (e) { /* ignore */ } }
  // test helpers
  function setX(x) { cx = x; placeMover(); }
  function init() {
    G = window.EF_GAME; if (!G || !document.getElementById('btnSurprise')) return;
    if (!build()) return;
    window.EF_TOWER = { open, close, start, drop, setX, isOpen: () => !!modal && !modal.hidden, stars: () => stars, done: () => done, height: () => stack.length, current: () => cur, x: () => cx, topX: () => topX(), falling: () => falling, goal: GOAL, tol: TOL, pool };
  }
  if (window.EF_GAME) init(); else document.addEventListener('ef:ready', init, { once: true });
})();
