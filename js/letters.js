/* Element Friends — 🔤 Letter hunt. A tiny ABC game in the Friend Collection.
   Tap 🔤 Letters next to 🧩 Odd one: a big letter appears ("W") with four friends you have found.
   Tap the friend whose name starts with that letter (W is for Water!). A wrong tap never loses:
   it shows that friend's own first letter. Five stars to win. Session-only, never saved. Offline. */
(function () {
  'use strict';
  const GOAL = 5;
  let G, btn, modal, round = 0, stars = 0, items = [], ans = -1, letter = '', answered = false, done = false, last = '';
  const rnd = k => Math.floor(Math.random() * k), pick = a => a[rnd(a.length)];
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function nameOf(x) { try { return EF_DATA.byId[x].name; } catch (e) { return String(x); } }
  function first(x) { const m = nameOf(x).toUpperCase().match(/[A-Z]/); return m ? m[0] : ''; }
  function foundIds() { try { return [...G.found].filter(x => window.EF_DATA && EF_DATA.byId[x] && first(x)); } catch (e) { return []; } }
  function sfx(s) { try { window.EF_AUDIO && EF_AUDIO.play(s); } catch (e) { /* ignore */ } }
  function emit(d) { document.dispatchEvent(new CustomEvent('ef:letters', { detail: d })); }
  const $ = s => modal.querySelector(s);
  function build() {
    btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'btn odd-btn letter-btn'; btn.id = 'btnLetters';
    btn.setAttribute('aria-label', 'Letter hunt: find the friend whose name starts with the letter');
    btn.title = 'Letter hunt 🔤';
    btn.innerHTML = '<span aria-hidden="true">🔤</span><span class="odd-lbl">Letters</span>';
    const anchor = document.getElementById('btnOddOne') || document.getElementById('btnCount');
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(btn, anchor); else return false;
    modal = document.createElement('div');
    modal.className = 'modal letters'; modal.id = 'letterGame'; modal.hidden = true;
    modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true'); modal.setAttribute('aria-labelledby', 'letTitle');
    modal.innerHTML = '<div class="sheet small odd-sheet">' +
      '<button class="btn icon close" type="button" data-let-close aria-label="Close Letter hunt"><span aria-hidden="true">✕</span></button>' +
      '<h2 id="letTitle">🔤 Letter hunt!</h2>' +
      '<p class="odd-stars" id="letStars" aria-live="polite"></p>' +
      '<button type="button" class="let-big" id="letBig" title="Tap to hear the letter 🔊"></button>' +
      '<p class="odd-q" id="letQ"></p>' +
      '<div class="odd-grid" id="letGrid" role="group" aria-label="Four friends"></div>' +
      '<p class="odd-fb" id="letFb" role="status" aria-live="polite"></p>' +
      '<button type="button" class="btn primary odd-next" id="letNext" hidden>Next ➜</button></div>';
    document.body.appendChild(modal);
    btn.addEventListener('click', open);
    modal.addEventListener('click', ev => { if (ev.target === modal || ev.target.closest('[data-let-close]')) close(); });
    modal.addEventListener('keydown', ev => { if (ev.key === 'Escape') { ev.stopPropagation(); close(); } });
    $('#letBig').addEventListener('click', () => say());
    $('#letNext').addEventListener('click', () => { if (done) start(); else next(); });
    return true;
  }
  function paintStars() { const el = $('#letStars'); el.textContent = '⭐'.repeat(stars) + '☆'.repeat(Math.max(0, GOAL - stars)); el.setAttribute('aria-label', stars + ' of ' + GOAL + ' stars'); }
  /* One round: a letter, one friend that starts with it, up to three that don't. */
  function makeRound() {
    const ids = foundIds(), by = {};
    ids.forEach(x => { (by[first(x)] = by[first(x)] || []).push(x); });
    let ls = Object.keys(by).filter(l => ids.some(x => first(x) !== l));
    if (!ls.length) return null;
    if (ls.length > 1) ls = ls.filter(l => l !== last);
    const L = pick(ls), a = pick(by[L]);
    const pool = shuffle(ids.filter(x => first(x) !== L)), others = [], used = new Set();
    pool.forEach(x => { if (others.length < 3 && !used.has(first(x))) { used.add(first(x)); others.push(x); } });
    const list = shuffle([a].concat(others));
    return { letter: L, items: list, ans: list.indexOf(a) };
  }
  function next() {
    const r = makeRound(); if (!r) return;
    round++; answered = false; done = false; letter = r.letter; items = r.items; ans = r.ans; last = letter;
    $('#letBig').innerHTML = letter + '<small>' + letter.toLowerCase() + '</small>';
    $('#letBig').setAttribute('aria-label', 'Letter ' + letter + '. Tap to hear it');
    $('#letQ').textContent = 'Who starts with ' + letter + '?';
    const grid = $('#letGrid'); grid.innerHTML = '';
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
    $('#letFb').textContent = ''; $('#letFb').className = 'odd-fb'; $('#letNext').hidden = true;
    paintStars();
    try { G.ui.announce('Round ' + round + '. Who starts with ' + letter + '?'); } catch (e) { /* ignore */ }
    emit({ type: 'round', letter, items: items.slice(), ans });
  }
  /* 🔊 Tap the big letter to hear it said out loud (English voice, quiet when the game is muted). */
  function say() {
    try {
      if (!letter || (G.state && G.state.muted) || !window.speechSynthesis || !window.SpeechSynthesisUtterance) return false;
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(letter); u.lang = 'en-US'; u.rate = 0.85; u.pitch = 1.2;
      speechSynthesis.speak(u);
      const b = $('#letBig'); b.classList.remove('saying'); void b.offsetWidth; b.classList.add('saying');
      emit({ type: 'say', letter }); return true;
    } catch (e) { return false; }
  }
  function hl(name) { return '<b class="let-hl">' + name.charAt(0) + '</b>' + name.slice(1); }
  function answer(i) {
    if (answered || done || i < 0 || i >= items.length) return stars;
    const fs = [...modal.querySelectorAll('.odd-friend')], b = fs[i], fb = $('#letFb');
    const t = b.querySelector('.odd-tag'); t.textContent = first(items[i]); b.classList.add('hinted');
    if (i === ans) {
      answered = true; stars++; b.classList.add('right'); fs.forEach(x => { x.disabled = true; });
      fb.className = 'odd-fb good';
      fb.innerHTML = 'Yes! ' + letter + ' is for ' + hl(nameOf(items[i])) + '! ⭐';
      sfx('discover'); paintStars();
      const nx = $('#letNext');
      if (stars >= GOAL) {
        done = true; nx.textContent = 'Play again 🔁'; fb.innerHTML += '<br>You know your letters! 🎉';
        try { G.ui.confetti(40); } catch (e) { /* ignore */ }
        emit({ type: 'win', stars });
      } else nx.textContent = 'Next ➜';
      nx.hidden = false;
      try { G.ui.announce(fb.textContent); } catch (e) { /* ignore */ }
      setTimeout(() => nx.focus({ preventScroll: true }), 50);
      emit({ type: 'right', stars });
    } else {
      b.classList.add('wrong'); b.disabled = true; fb.className = 'odd-fb again';
      fb.innerHTML = 'Try again! ' + hl(nameOf(items[i])) + ' starts with ' + first(items[i]) + '. Look for ' + letter + ' 👀';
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
    window.EF_LETTERS = { open, close, start, answer, ans: () => ans, say, letter: () => letter, items: () => items.slice(), first,
      stars: () => stars, round: () => round, done: () => done, isOpen: () => !!modal && !modal.hidden, goal: GOAL };
  }
  if (window.EF_GAME) init(); else document.addEventListener('ef:ready', init, { once: true });
})();
