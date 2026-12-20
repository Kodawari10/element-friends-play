/* Element Friends — 🎨 Colour hunt. A tiny colours game in the Friend Collection.
   Tap 🎨 Colours next to 🔤 Letters: a big paint splat appears ("Red! あか") with up to four friends you
   have found. Tap the friend that is that colour. A wrong tap never loses: it names that friend's own
   colour. Five stars to win. Session-only, never saved. Offline. */
(function () {
  'use strict';
  const GOAL = 5;
  const COLS = {
    red: { n: 'Red', jp: 'あか', hex: '#ff5a5a' }, orange: { n: 'Orange', jp: 'オレンジ', hex: '#ff9f43' },
    yellow: { n: 'Yellow', jp: 'きいろ', hex: '#ffd84a' }, green: { n: 'Green', jp: 'みどり', hex: '#5fcf6b' },
    blue: { n: 'Blue', jp: 'あお', hex: '#4aa8ff' }, purple: { n: 'Purple', jp: 'むらさき', hex: '#a47cf0' },
    pink: { n: 'Pink', jp: 'ピンク', hex: '#ff8fc8' }, brown: { n: 'Brown', jp: 'ちゃいろ', hex: '#9b6b45' },
    white: { n: 'White', jp: 'しろ', hex: '#ffffff' }, grey: { n: 'Grey', jp: 'はいいろ', hex: '#9aa0a8' }
  };
  let G, btn, modal, round = 0, stars = 0, items = [], ans = -1, col = '', answered = false, done = false, last = '';
  const rnd = k => Math.floor(Math.random() * k), pick = a => a[rnd(a.length)];
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function nameOf(x) { try { return EF_DATA.byId[x].name; } catch (e) { return String(x); } }
  /* Hex → one simple colour word a child knows. */
  function colourOfHex(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim()); if (!m) return '';
    const v = parseInt(m[1], 16), r = (v >> 16) / 255, g = ((v >> 8) & 255) / 255, b = (v & 255) / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
    let h = 0;
    if (d) { if (mx === r) h = 60 * (((g - b) / d) % 6); else if (mx === g) h = 60 * ((b - r) / d + 2); else h = 60 * ((r - g) / d + 4); }
    if (h < 0) h += 360;
    if (l > 0.86 && (s < 0.75 || l > 0.92)) return 'white';
    if (s < 0.18) return 'grey';
    if (h >= 12 && h < 50 && l < 0.62) return 'brown';
    if (h < 8 || h >= 345) return l > 0.72 ? 'pink' : 'red';
    if (h < 40) return 'orange';
    if (h < 68) return 'yellow';
    if (h < 165) return 'green';
    if (h < 250) return 'blue';
    if (h < 300) return 'purple';
    return 'pink';
  }
  function colourOf(x) { try { return colourOfHex(EF_DATA.byId[x].color); } catch (e) { return ''; } }
  function foundIds() { try { return [...G.found].filter(x => window.EF_DATA && EF_DATA.byId[x] && colourOf(x)); } catch (e) { return []; } }
  function sfx(s) { try { window.EF_AUDIO && EF_AUDIO.play(s); } catch (e) { /* ignore */ } }
  function emit(d) { document.dispatchEvent(new CustomEvent('ef:colours', { detail: d })); }
  const $ = s => modal.querySelector(s);
  function build() {
    btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'btn odd-btn colour-btn'; btn.id = 'btnColours';
    btn.setAttribute('aria-label', 'Colour hunt: find the friend that is the colour of the paint');
    btn.title = 'Colour hunt 🎨';
    btn.innerHTML = '<span aria-hidden="true">🎨</span><span class="odd-lbl">Colours</span>';
    const anchor = document.getElementById('btnLetters') || document.getElementById('btnOddOne');
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(btn, anchor); else return false;
    modal = document.createElement('div');
    modal.className = 'modal colours'; modal.id = 'colourGame'; modal.hidden = true;
    modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true'); modal.setAttribute('aria-labelledby', 'colTitle');
    modal.innerHTML = '<div class="sheet small odd-sheet">' +
      '<button class="btn icon close" type="button" data-col-close aria-label="Close Colour hunt"><span aria-hidden="true">✕</span></button>' +
      '<h2 id="colTitle">🎨 Colour hunt!</h2>' +
      '<p class="odd-stars" id="colStars" aria-live="polite"></p>' +
      '<div class="col-splat" id="colSplat" aria-hidden="true"></div>' +
      '<p class="odd-q" id="colQ"></p>' +
      '<div class="odd-grid" id="colGrid" role="group" aria-label="Friends"></div>' +
      '<p class="odd-fb" id="colFb" role="status" aria-live="polite"></p>' +
      '<button type="button" class="btn primary odd-next" id="colNext" hidden>Next ➜</button></div>';
    document.body.appendChild(modal);
    btn.addEventListener('click', open);
    modal.addEventListener('click', ev => { if (ev.target === modal || ev.target.closest('[data-col-close]')) close(); });
    modal.addEventListener('keydown', ev => { if (ev.key === 'Escape') { ev.stopPropagation(); close(); } });
    $('#colNext').addEventListener('click', () => { if (done) start(); else next(); });
    return true;
  }
  function paintStars() { const el = $('#colStars'); el.textContent = '⭐'.repeat(stars) + '☆'.repeat(Math.max(0, GOAL - stars)); el.setAttribute('aria-label', stars + ' of ' + GOAL + ' stars'); }
  function makeRound() {
    const ids = foundIds(), by = {};
    ids.forEach(x => { (by[colourOf(x)] = by[colourOf(x)] || []).push(x); });
    let cs = Object.keys(by).filter(c => ids.some(x => colourOf(x) !== c));
    if (!cs.length) return null;
    if (cs.length > 1) cs = cs.filter(c => c !== last);
    const C = pick(cs), a = pick(by[C]);
    const pool = shuffle(ids.filter(x => colourOf(x) !== C)), others = [], used = new Set();
    pool.forEach(x => { if (others.length < 3 && !used.has(colourOf(x))) { used.add(colourOf(x)); others.push(x); } });
    const list = shuffle([a].concat(others));
    return { col: C, items: list, ans: list.indexOf(a) };
  }
  function cw(c) { const k = COLS[c]; return '<b class="col-word" style="--cw:' + k.hex + '">' + k.n + '</b>'; }
  function next() {
    const r = makeRound(); if (!r) { $('#colQ').textContent = 'Find a few more friends first! 🔍'; return; }
    round++; answered = false; done = false; col = r.col; items = r.items; ans = r.ans; last = col;
    const k = COLS[col], sp = $('#colSplat');
    sp.style.setProperty('--splat', k.hex); sp.dataset.col = col;
    $('#colQ').innerHTML = 'Who is ' + cw(col) + '? <span class="col-jp" lang="ja">' + k.jp + '</span>';
    const grid = $('#colGrid'); grid.innerHTML = '';
    grid.style.gridTemplateColumns = 'repeat(' + items.length + ', minmax(0, 1fr))';
    items.forEach((id, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'odd-friend'; b.dataset.i = String(i);
      let art = ''; try { art = EF_ART.render(EF_DATA.byId[id], { label: false }); } catch (e) { art = '🙂'; }
      b.innerHTML = '<span class="odd-art">' + art + '</span><span class="odd-name">' + nameOf(id) + '</span><b class="odd-tag" aria-hidden="true"></b>';
      b.setAttribute('aria-label', nameOf(id));
      b.addEventListener('click', () => answer(i));
      grid.appendChild(b);
    });
    $('#colFb').textContent = ''; $('#colFb').className = 'odd-fb'; $('#colNext').hidden = true;
    paintStars();
    try { G.ui.announce('Round ' + round + '. Who is ' + k.n + '?'); } catch (e) { /* ignore */ }
    emit({ type: 'round', col, items: items.slice(), ans });
  }
  function answer(i) {
    if (answered || done || i < 0 || i >= items.length) return stars;
    const fs = [...modal.querySelectorAll('.odd-friend')], b = fs[i], fb = $('#colFb'), mine = colourOf(items[i]);
    const t = b.querySelector('.odd-tag'); t.textContent = COLS[mine].n; b.classList.add('hinted');
    if (i === ans) {
      answered = true; stars++; b.classList.add('right'); fs.forEach(x => { x.disabled = true; });
      fb.className = 'odd-fb good';
      fb.innerHTML = 'Yes! ' + nameOf(items[i]) + ' is ' + cw(col) + '! ' + COLS[col].jp + ' ⭐';
      sfx('discover'); paintStars();
      const nx = $('#colNext');
      if (stars >= GOAL) {
        done = true; nx.textContent = 'Play again 🔁'; fb.innerHTML += '<br>You know your colours! 🌈';
        try { G.ui.confetti(40); } catch (e) { /* ignore */ }
        emit({ type: 'win', stars });
      } else nx.textContent = 'Next ➜';
      nx.hidden = false;
      try { G.ui.announce(fb.textContent); } catch (e) { /* ignore */ }
      setTimeout(() => nx.focus({ preventScroll: true }), 50);
      emit({ type: 'right', stars });
    } else {
      b.classList.add('wrong'); b.disabled = true; fb.className = 'odd-fb again';
      fb.innerHTML = 'Try again! ' + nameOf(items[i]) + ' is ' + cw(mine) + '. Look for ' + cw(col) + ' 👀';
      sfx('tap');
      try { G.ui.announce(fb.textContent); } catch (e) { /* ignore */ }
      emit({ type: 'wrong', picked: i });
    }
    return stars;
  }
  function start() { stars = 0; round = 0; done = false; next(); emit({ type: 'start' }); }
  function open() {
    if (!modal) return; start(); modal.hidden = false; modal._ret = btn;
    setTimeout(() => { const f = modal.querySelector('.odd-friend'); if (f) f.focus({ preventScroll: true }); }, 30);
    emit({ type: 'open' });
  }
  function close() { if (!modal || modal.hidden) return; modal.hidden = true; if (modal._ret && modal._ret.focus) modal._ret.focus({ preventScroll: true }); emit({ type: 'close' }); }
  function init() {
    G = window.EF_GAME; if (!G || !document.getElementById('btnSurprise')) return;
    if (!build()) return;
    window.EF_COLOURS = { open, close, start, answer, ans: () => ans, col: () => col, items: () => items.slice(), colourOf, colourOfHex, COLS,
      stars: () => stars, round: () => round, done: () => done, isOpen: () => !!modal && !modal.hidden, goal: GOAL };
  }
  if (window.EF_GAME) init(); else document.addEventListener('ef:ready', init, { once: true });
})();
