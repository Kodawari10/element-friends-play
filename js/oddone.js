/* Element Friends — 🧩 Odd one out. A tiny "which one is different?" game in the Friend Collection.
   Tap 🧩 Odd one next to 🔢 Count: four friends you have found appear and one doesn't belong.
   When you know three friends from one family (Nature, Animals, Treats…) and one from another,
   the question is about families ("Which one is not a 🌍 Nature friend?"); otherwise it's three
   copies of the same friend and one different friend. A wrong tap never loses: the three that
   match get a little family badge and a hint. Five stars to win, with ちがう ("different") in
   Japanese. Session-only, never written to the save. Works offline. */
(function () {
  'use strict';
  const GOAL = 5;
  let G, btn, modal, round = 0, stars = 0, items = [], odd = -1, mode = 'same', fam = '', oddFam = '', answered = false, done = false, lastKey = '', timers = [];
  function rnd(k) { return Math.floor(Math.random() * k); }
  function pick(a) { return a[rnd(a.length)]; }
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function foundIds() { try { return [...G.found].filter(x => window.EF_DATA && EF_DATA.byId[x]); } catch (e) { return []; } }
  function nameOf(x) { try { return EF_DATA.byId[x].name; } catch (e) { return x; } }
  function famOf(x) { try { return EF_FAMILIES.family(x) || ''; } catch (e) { return ''; } }
  function famLabel(f) { try { return EF_FAMILIES.emoji(f) + ' ' + EF_FAMILIES.name(f); } catch (e) { return f; } }
  function sfx(s) { try { window.EF_AUDIO && EF_AUDIO.play(s); } catch (e) { /* ignore */ } }
  function later(fn, ms) { const t = setTimeout(fn, ms); timers.push(t); return t; }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }
  function emit(d) { document.dispatchEvent(new CustomEvent('ef:oddone', { detail: d })); }
  const $ = s => modal.querySelector(s);

  function build() {
    btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'btn odd-btn'; btn.id = 'btnOddOne';
    btn.setAttribute('aria-label', 'Odd one out: find the friend that is different');
    btn.title = 'Odd one out 🧩';
    btn.innerHTML = '<span aria-hidden="true">🧩</span><span class="odd-lbl">Odd one</span>';
    const anchor = document.getElementById('btnCount') || document.getElementById('btnSurprise');
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(btn, anchor); else return false;
    modal = document.createElement('div');
    modal.className = 'modal oddone'; modal.id = 'oddGame'; modal.hidden = true;
    modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true'); modal.setAttribute('aria-labelledby', 'oddTitle');
    modal.innerHTML = '<div class="sheet small odd-sheet">' +
      '<button class="btn icon close" type="button" data-odd-close aria-label="Close Odd one out"><span aria-hidden="true">✕</span></button>' +
      '<h2 id="oddTitle">🧩 Odd one out!</h2>' +
      '<p class="odd-stars" id="oddStars" aria-live="polite"></p>' +
      '<p class="odd-q" id="oddQ">Which one is different?</p>' +
      '<div class="odd-grid" id="oddGrid" role="group" aria-label="Four friends"></div>' +
      '<p class="odd-fb" id="oddFb" role="status" aria-live="polite"></p>' +
      '<button type="button" class="btn primary odd-next" id="oddNext" hidden>Next ➜</button>' +
      '</div>';
    document.body.appendChild(modal);
    btn.addEventListener('click', open);
    modal.addEventListener('click', ev => { if (ev.target === modal || ev.target.closest('[data-odd-close]')) close(); });
    modal.addEventListener('keydown', ev => { if (ev.key === 'Escape') { ev.stopPropagation(); close(); } });
    $('#oddNext').addEventListener('click', () => { if (done) start(); else next(); });
    return true;
  }
  function paintStars() {
    const el = $('#oddStars');
    el.textContent = '⭐'.repeat(stars) + '☆'.repeat(Math.max(0, GOAL - stars));
    el.setAttribute('aria-label', stars + ' of ' + GOAL + ' stars');
  }
  /* Build one round: { mode, fam, oddFam, items[4], odd } using only found friends. */
  function makeRound() {
    const ids = foundIds();
    const by = {};
    ids.forEach(x => { const f = famOf(x); if (f) (by[f] = by[f] || []).push(x); });
    const big = Object.keys(by).filter(f => by[f].length >= 3);
    const others = f => ids.filter(x => famOf(x) && famOf(x) !== f);
    const famOk = big.filter(f => others(f).length > 0);
    if (famOk.length && Math.random() < 0.8) {
      let f = pick(famOk);
      if (famOk.length > 1 && f === lastKey) f = pick(famOk.filter(x => x !== lastKey));
      const same = shuffle(by[f].slice()).slice(0, 3);
      const o = pick(others(f));
      const list = shuffle(same.concat([o]));
      return { mode: 'family', fam: f, oddFam: famOf(o), items: list, odd: list.indexOf(o), key: f };
    }
    if (ids.length < 2) return null;
    let a = pick(ids);
    if (ids.length > 2 && a === lastKey) a = pick(ids.filter(x => x !== lastKey));
    const b = pick(ids.filter(x => x !== a));
    const list = shuffle([a, a, a, b]);
    return { mode: 'same', fam: '', oddFam: '', items: list, odd: list.indexOf(b), key: a };
  }
  function next() {
    clearTimers();
    const r = makeRound(); if (!r) return;
    round++; answered = false; done = false;
    mode = r.mode; fam = r.fam; oddFam = r.oddFam; items = r.items; odd = r.odd; lastKey = r.key;
    $('#oddQ').textContent = mode === 'family' ? 'Which one is not a ' + famLabel(fam) + ' friend?' : 'Which one is different?';
    const grid = $('#oddGrid'); grid.innerHTML = '';
    items.forEach((id, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'odd-friend'; b.dataset.i = String(i);
      let art = '';
      try { art = EF_ART.render(EF_DATA.byId[id], { label: false }); } catch (e) { art = '🙂'; }
      b.innerHTML = '<span class="odd-art">' + art + '</span><span class="odd-name">' + nameOf(id) + '</span><b class="odd-tag" aria-hidden="true"></b>';
      b.setAttribute('aria-label', nameOf(id));
      b.addEventListener('click', () => answer(i));
      grid.appendChild(b);
    });
    $('#oddFb').textContent = ''; $('#oddFb').className = 'odd-fb';
    $('#oddNext').hidden = true;
    paintStars();
    try { G.ui.announce('Round ' + round + '. ' + $('#oddQ').textContent); } catch (e) { /* ignore */ }
    emit({ type: 'round', mode, fam, items: items.slice(), odd });
  }
  function hint() {
    const fs = [...modal.querySelectorAll('.odd-friend')];
    fs.forEach((f, i) => {
      if (i === odd) return;
      const t = f.querySelector('.odd-tag');
      t.textContent = mode === 'family' ? (EF_FAMILIES.emoji(fam) || '✓') : '='; f.classList.add('hinted');
    });
  }
  function answer(i) {
    if (answered || done || i < 0 || i >= items.length) return stars;
    const fs = [...modal.querySelectorAll('.odd-friend')];
    const b = fs[i], fb = $('#oddFb');
    if (i === odd) {
      answered = true; stars++;
      b.classList.add('right');
      fs.forEach(x => { x.disabled = true; });
      fb.className = 'odd-fb good';
      const on = nameOf(items[odd]);
      fb.innerHTML = (mode === 'family'
        ? 'Yes! ' + on + ' is in the ' + famLabel(oddFam) + ' family!'
        : 'Yes! ' + on + ' is the different one!') + ' <span class="odd-jp" lang="ja">ちがう!</span> ⭐';
      sfx('discover');
      hint();
      paintStars();
      const nx = $('#oddNext');
      if (stars >= GOAL) {
        done = true; nx.textContent = 'Play again 🔁';
        fb.innerHTML += '<br>You spot the odd one out every time! 🎉';
        try { G.ui.confetti(40); } catch (e) { /* ignore */ }
        emit({ type: 'win', stars });
      } else nx.textContent = 'Next ➜';
      nx.hidden = false;
      try { G.ui.announce(fb.textContent); } catch (e) { /* ignore */ }
      later(() => nx.focus({ preventScroll: true }), 50);
      emit({ type: 'right', stars });
    } else {
      b.classList.add('wrong'); b.disabled = true;
      fb.className = 'odd-fb again';
      fb.textContent = mode === 'family'
        ? 'Try again! ' + nameOf(items[i]) + ' is in the ' + famLabel(fam) + ' family. Look for one that isn’t 👀'
        : 'Try again! Look for the friend that has no twins 👀';
      sfx('tap');
      hint();
      try { G.ui.announce(fb.textContent); } catch (e) { /* ignore */ }
      emit({ type: 'wrong', picked: i });
    }
    return stars;
  }
  function start() { stars = 0; round = 0; done = false; next(); emit({ type: 'start' }); }
  function open() {
    if (!modal) return;
    start();
    modal.hidden = false; modal._ret = btn;
    setTimeout(() => { const f = modal.querySelector('.odd-friend'); if (f) f.focus({ preventScroll: true }); }, 30);
    emit({ type: 'open' });
  }
  function close() {
    if (!modal || modal.hidden) return;
    clearTimers(); modal.hidden = true;
    if (modal._ret && modal._ret.focus) modal._ret.focus({ preventScroll: true });
    emit({ type: 'close' });
  }
  function init() {
    G = window.EF_GAME; if (!G || !document.getElementById('btnSurprise') || !window.EF_FAMILIES) return;
    if (!build()) return;
    window.EF_ODDONE = { open, close, start, answer, odd: () => odd, mode: () => mode, fam: () => fam, items: () => items.slice(),
      stars: () => stars, round: () => round, done: () => done, isOpen: () => !!modal && !modal.hidden, goal: GOAL };
  }
  if (window.EF_GAME) init(); else document.addEventListener('ef:ready', init, { once: true });
})();
