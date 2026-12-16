/* Element Friends — 🔢 Count them! A tiny counting game in the Friend Collection.
   Tap 🔢 Count next to 🎲 Surprise: some friends you have found appear in a row and you pick
   how many there are. Right answers earn a star and show the number in Japanese (3 = さん);
   a wrong answer never loses: the friends get counted out loud one by one: 1, 2, 3…
   Five stars to win. Session-only, never written to the save. Works offline. */
(function () {
  'use strict';
  const GOAL = 5, MAXN = 6;
  const JP = ['', 'いち', 'に', 'さん', 'よん', 'ご', 'ろく'];
  const WORDS = ['zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'];
  let G, btn, modal, round = 0, stars = 0, n = 0, id = '', choices = [], answered = false, done = false, lastN = 0, timers = [];
  function calm() { try { return !!(G && G.isCalm && G.isCalm()); } catch (e) { return false; } }
  function rnd(k) { return Math.floor(Math.random() * k); }
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function foundIds() { try { return [...G.found].filter(x => window.EF_DATA && EF_DATA.byId[x]); } catch (e) { return []; } }
  function nameOf(x) { try { return EF_DATA.byId[x].name; } catch (e) { return x; } }
  function sfx(s) { try { window.EF_AUDIO && EF_AUDIO.play(s); } catch (e) { /* ignore */ } }
  function later(fn, ms) { const t = setTimeout(fn, ms); timers.push(t); return t; }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }
  function emit(d) { document.dispatchEvent(new CustomEvent('ef:count', { detail: d })); }
  const $ = s => modal.querySelector(s);

  function build() {
    btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'btn count-btn'; btn.id = 'btnCount';
    btn.setAttribute('aria-label', 'Count them: a little counting game with your friends');
    btn.innerHTML = '<span aria-hidden="true">🔢</span><span class="count-lbl">Count</span>';
    const sur = document.getElementById('btnSurprise');
    if (sur && sur.parentNode) sur.parentNode.insertBefore(btn, sur); else return false;
    modal = document.createElement('div');
    modal.className = 'modal count'; modal.id = 'countGame'; modal.hidden = true;
    modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true'); modal.setAttribute('aria-labelledby', 'countTitle');
    modal.innerHTML = '<div class="sheet small count-sheet">' +
      '<button class="btn icon close" type="button" data-count-close aria-label="Close Count them"><span aria-hidden="true">✕</span></button>' +
      '<h2 id="countTitle">🔢 Count them!</h2>' +
      '<p class="count-stars" id="countStars" aria-live="polite"></p>' +
      '<p class="count-q" id="countQ">How many friends?</p>' +
      '<div class="count-row" id="countRow" role="img"></div>' +
      '<div class="count-choices" id="countChoices" role="group" aria-label="How many friends?"></div>' +
      '<p class="count-fb" id="countFb" role="status" aria-live="polite"></p>' +
      '<button type="button" class="btn primary count-next" id="countNext" hidden>Next ➜</button>' +
      '</div>';
    document.body.appendChild(modal);
    btn.addEventListener('click', open);
    modal.addEventListener('click', ev => { if (ev.target === modal || ev.target.closest('[data-count-close]')) close(); });
    modal.addEventListener('keydown', ev => { if (ev.key === 'Escape') { ev.stopPropagation(); close(); } });
    $('#countNext').addEventListener('click', () => { if (done) { start(); } else next(); });
    return true;
  }
  function paintStars() {
    const el = $('#countStars');
    el.textContent = '⭐'.repeat(stars) + '☆'.repeat(Math.max(0, GOAL - stars));
    el.setAttribute('aria-label', stars + ' of ' + GOAL + ' stars');
  }
  function next() {
    clearTimers();
    round++; answered = false; done = false;
    const ids = foundIds(); id = ids.length ? ids[rnd(ids.length)] : 'water';
    let k; do { k = 1 + rnd(MAXN); } while (k === lastN && MAXN > 1); n = k; lastN = k;
    const set = new Set([n]);
    while (set.size < 3) { const c = 1 + rnd(MAXN + 1); if (c !== n) set.add(c); }
    choices = shuffle([...set]);
    const row = $('#countRow');
    row.innerHTML = '';
    row.classList.remove('counted');
    let art = '';
    try { art = EF_ART.render(EF_DATA.byId[id], { label: false }); } catch (e) { art = '🙂'; }
    for (let i = 0; i < n; i++) {
      const f = document.createElement('span'); f.className = 'count-friend'; f.innerHTML = art;
      const b = document.createElement('b'); b.className = 'count-badge'; b.textContent = String(i + 1); b.setAttribute('aria-hidden', 'true');
      f.appendChild(b); row.appendChild(f);
    }
    row.setAttribute('aria-label', 'A row of ' + nameOf(id) + ' friends. Count them!');
    $('#countQ').textContent = 'How many ' + nameOf(id) + ' friends?';
    const box = $('#countChoices'); box.innerHTML = '';
    choices.forEach(c => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'btn count-choice'; b.dataset.n = String(c); b.textContent = String(c);
      b.setAttribute('aria-label', WORDS[c] || String(c));
      b.addEventListener('click', () => answer(c, b));
      box.appendChild(b);
    });
    $('#countFb').textContent = ''; $('#countFb').className = 'count-fb';
    const nx = $('#countNext'); nx.hidden = true;
    paintStars();
    try { G.ui.announce('Round ' + round + '. How many ' + nameOf(id) + ' friends?'); } catch (e) { /* ignore */ }
    emit({ type: 'round', n, id, choices: choices.slice() });
  }
  function countAloud() {
    const fs = [...modal.querySelectorAll('.count-friend')];
    fs.forEach((f, i) => later(() => { f.classList.add('lit'); try { G.ui.announce(String(i + 1)); } catch (e) { /* ignore */ } }, calm() ? 0 : 350 * (i + 1)));
  }
  function answer(c, b) {
    if (answered || done) return;
    const fb = $('#countFb');
    if (c === n) {
      answered = true; stars++;
      b.classList.add('right');
      modal.querySelectorAll('.count-choice').forEach(x => { x.disabled = true; });
      fb.className = 'count-fb good';
      fb.innerHTML = 'Yes! ' + n + ' ' + (n === 1 ? 'friend' : 'friends') + '! <span class="count-jp" lang="ja">' + JP[n] + '</span> ⭐';
      sfx('discover');
      modal.querySelectorAll('.count-friend').forEach(f => f.classList.add('happy'));
      paintStars();
      const nx = $('#countNext');
      if (stars >= GOAL) {
        done = true; nx.textContent = 'Play again 🔁';
        fb.innerHTML += '<br>You can count to ' + MAXN + '! 🎉';
        try { G.ui.confetti(40); } catch (e) { /* ignore */ }
        emit({ type: 'win', stars });
      }
      nx.hidden = false;
      try { G.ui.announce(fb.textContent); } catch (e) { /* ignore */ }
      later(() => nx.focus({ preventScroll: true }), 50);
      emit({ type: 'right', n, stars });
    } else {
      b.classList.add('wrong'); b.disabled = true;
      fb.className = 'count-fb again';
      fb.textContent = 'Try again! Count them one by one 👆';
      sfx('tap');
      countAloud();
      try { G.ui.announce('Try again! Count them one by one.'); } catch (e) { /* ignore */ }
      emit({ type: 'wrong', n, picked: c });
    }
  }
  function start() { stars = 0; round = 0; lastN = 0; done = false; next(); emit({ type: 'start' }); }
  function open() {
    if (!modal) return;
    start();
    modal.hidden = false; modal._ret = btn;
    setTimeout(() => { const f = modal.querySelector('.count-choice'); if (f) f.focus({ preventScroll: true }); }, 30);
    emit({ type: 'open' });
  }
  function close() {
    if (!modal || modal.hidden) return;
    clearTimers(); modal.hidden = true;
    if (modal._ret && modal._ret.focus) modal._ret.focus({ preventScroll: true });
    emit({ type: 'close' });
  }
  function init() {
    G = window.EF_GAME; if (!G || !document.getElementById('btnSurprise')) return;
    if (!build()) return;
    window.EF_COUNT = { open, close, start, answer: c => { const b = modal.querySelector('.count-choice[data-n="' + c + '"]'); if (b) answer(c, b); return stars; },
      n: () => n, stars: () => stars, round: () => round, choices: () => choices.slice(), done: () => done, isOpen: () => !!modal && !modal.hidden, goal: GOAL, jp: JP.slice() };
  }
  if (window.EF_GAME) init(); else document.addEventListener('ef:ready', init, { once: true });
})();
