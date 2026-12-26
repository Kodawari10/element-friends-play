/* Element Friends — 🔮 What will they make? A gentle recipe prediction quiz in the Friend Collection.
   Tap 🔮 Mix guess next to 🗼 Tower: two friends you have found appear (emoji-style pictures + names, read aloud)
   and you guess "What will they make?" from 3 big picture choices. The right answer is always a real recipe result
   from the game's data; recipes whose result you already found are preferred, so nothing new is spoiled.
   If only unfound results are possible, the answer is shown as a gentle "mystery" reveal (nothing is added to the save).
   Wrong answers are other friends. A miss is gentle: try again. One star per round, 5 rounds = 5 stars.
   Keyboard: 1/2/3 or arrows + Enter. Session-only, never saved. Offline. */
(function () {
  'use strict';
  const GOAL = 5, CHOICES = 3;
  const D = window.EF_DATA;
  let G, btn, modal, round = 0, stars = 0, q = null, missed = false, answered = false, done = false, lastKey = '', timers = [];
  const rnd = k => Math.floor(Math.random() * k);
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const $ = s => modal.querySelector(s);
  function nameOf(x) { try { return D.byId[x].name; } catch (e) { return String(x); } }
  function pool() { try { return [...G.found].filter(x => D.byId[x]); } catch (e) { return []; } }
  function sfx(s) { try { window.EF_AUDIO && EF_AUDIO.play(s); } catch (e) { /* ignore */ } }
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function clearT() { timers.forEach(clearTimeout); timers = []; }
  function art(x) { try { return EF_ART.render(D.byId[x], { label: false }); } catch (e) { return '🙂'; } }
  function jpOn() { try { return !!(window.EF_JP && EF_JP.isOn && EF_JP.isOn()); } catch (e) { return false; } }
  function jp(x) { if (!jpOn()) return ''; try { const w = window.EF_JP && EF_JP.word(x); return w ? w.kana : ''; } catch (e) { return ''; } }
  function calm() { try { return !!(G && G.isCalm && G.isCalm()); } catch (e) { return false; } }
  function muted() { try { return !!(G.state && G.state.muted); } catch (e) { return false; } }
  // read aloud: Japanese names (when the Japanese-names setting is on) or English names
  function speak(ids, tail) {
    try {
      if (muted() || !window.speechSynthesis || !window.SpeechSynthesisUtterance) return false;
      const useJp = ids.every(x => jp(x));
      const names = ids.map(x => (useJp ? jp(x) : nameOf(x)));
      const text = names.join(useJp ? '、' : ' and ') + (tail ? (useJp ? '。' : '. ') + tail : '');
      const u = new SpeechSynthesisUtterance(text);
      u.lang = useJp ? 'ja-JP' : 'en-US'; u.rate = 0.9; u.pitch = 1.2;
      speechSynthesis.cancel(); speechSynthesis.speak(u); return true;
    } catch (e) { return false; }
  }
  function nameHtml(x) { const k = jp(x); return '<span class="mg-nm">' + nameOf(x) + '</span>' + (k ? '<span class="mg-jp" lang="ja">' + k + '</span>' : ''); }

  // all real recipes whose two ingredients are found
  function candidates() {
    const f = new Set(pool()), out = [];
    (D.recipes || []).forEach(([a, b, r]) => { if (f.has(a) && f.has(b) && D.byId[r]) out.push({ a, b, r, known: f.has(r) }); });
    return out;
  }
  function makeQuestion() {
    const all = candidates();
    if (!all.length) return null;
    const known = all.filter(c => c.known);
    let list = known.length ? known : all;
    if (list.length > 1) { const other = list.filter(c => D.key(c.a, c.b) + '>' + c.r !== lastKey); if (other.length) list = other; }
    const c = list[rnd(list.length)];
    lastKey = D.key(c.a, c.b) + '>' + c.r;
    // wrong answers: other friends, preferring ones you have found (no spoilers)
    const found = pool().filter(x => x !== c.r && x !== c.a && x !== c.b);
    const found2 = pool().filter(x => x !== c.r);
    let wrong = shuffle(found.slice());
    if (wrong.length < CHOICES - 1) wrong = wrong.concat(shuffle(found2.filter(x => !wrong.includes(x))));
    if (wrong.length < CHOICES - 1) wrong = wrong.concat(shuffle(D.elements.map(e => e.id).filter(x => x !== c.r && !wrong.includes(x))));
    wrong = wrong.slice(0, CHOICES - 1);
    const choices = shuffle([c.r].concat(wrong));
    return { a: c.a, b: c.b, r: c.r, mystery: !c.known, choices, right: choices.indexOf(c.r) };
  }

  function build() {
    btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'btn odd-btn mixguess-btn'; btn.id = 'btnMixGuess';
    btn.setAttribute('aria-label', 'Mix guess: what will two friends make?');
    btn.title = 'What will they make? 🔮';
    btn.innerHTML = '<span aria-hidden="true">🔮</span><span class="odd-lbl">Mix guess</span>';
    const anchor = document.getElementById('btnTower') || document.getElementById('btnTrace') || document.getElementById('btnSurprise');
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(btn, anchor); else return false;
    modal = document.createElement('div');
    modal.className = 'modal mixguess'; modal.id = 'mixGuessGame'; modal.hidden = true;
    modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true'); modal.setAttribute('aria-labelledby', 'mgTitle');
    modal.innerHTML = '<div class="sheet small odd-sheet">' +
      '<button class="btn icon close" type="button" data-mg-close aria-label="Close Mix guess"><span aria-hidden="true">✕</span></button>' +
      '<h2 id="mgTitle">🔮 What will they make?</h2>' +
      '<p class="odd-stars" id="mgStars"></p>' +
      '<div class="mg-pair" id="mgPair"></div>' +
      '<p class="odd-q" id="mgQ">What will they make?</p>' +
      '<div class="mg-choices" id="mgChoices" role="group" aria-label="Three choices"></div>' +
      '<p class="odd-fb" id="mgFb" role="status" aria-live="polite"></p>' +
      '<div class="fe-acts"><button type="button" class="btn" id="mgSay" aria-label="Read the question aloud">🔈 Hear it</button>' +
      '<button type="button" class="btn primary odd-next" id="mgNext" hidden>Next ➜</button></div></div>';
    document.body.appendChild(modal);
    btn.addEventListener('click', open);
    modal.addEventListener('click', ev => { if (ev.target === modal || ev.target.closest('[data-mg-close]')) close(); });
    $('#mgSay').addEventListener('click', () => { if (q) speak([q.a, q.b], 'What will they make?'); });
    $('#mgNext').addEventListener('click', () => { if (done) start(); else next(); });
    modal.addEventListener('keydown', ev => {
      if (ev.key === 'Escape') { ev.stopPropagation(); close(); return; }
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
      if (/^[1-3]$/.test(ev.key) && !answered) { ev.preventDefault(); answer(+ev.key - 1); return; }
      if ((ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') && ev.target.classList && ev.target.classList.contains('mg-choice')) {
        const bs = [...modal.querySelectorAll('.mg-choice')], i = bs.indexOf(ev.target);
        const n = (i + (ev.key === 'ArrowRight' ? 1 : bs.length - 1)) % bs.length;
        ev.preventDefault(); bs[n].focus({ preventScroll: true });
      }
    });
    return true;
  }
  function paintStars() { const el = $('#mgStars'); el.textContent = '⭐'.repeat(stars) + '☆'.repeat(Math.max(0, GOAL - stars)); el.setAttribute('aria-label', stars + ' of ' + GOAL + ' stars'); }
  function friendBox(x, cls) { return '<span class="mg-friend ' + cls + '"><span class="mg-art" aria-hidden="true">' + art(x) + '</span>' + nameHtml(x) + '</span>'; }
  function next() {
    clearT();
    q = makeQuestion(); round++; missed = false; answered = false;
    const pair = $('#mgPair'), box = $('#mgChoices'), fb = $('#mgFb');
    fb.textContent = ''; fb.className = 'odd-fb'; $('#mgNext').hidden = true;
    paintStars();
    if (!q) {
      pair.innerHTML = ''; box.innerHTML = '';
      $('#mgQ').textContent = 'Mix two friends together first, then come back to play! 💕';
      return;
    }
    pair.innerHTML = friendBox(q.a, 'mg-a') + '<span class="mg-plus" aria-hidden="true">＋</span>' + friendBox(q.b, 'mg-b') + '<span class="mg-eq" aria-hidden="true">＝ ❓</span>';
    pair.setAttribute('aria-label', nameOf(q.a) + ' and ' + nameOf(q.b));
    $('#mgQ').textContent = 'What will they make?';
    box.innerHTML = '';
    q.choices.forEach((id, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'mg-choice'; b.dataset.i = String(i);
      b.innerHTML = '<span class="mg-num" aria-hidden="true">' + (i + 1) + '</span><span class="mg-art" aria-hidden="true">' + art(id) + '</span>' + nameHtml(id);
      b.setAttribute('aria-label', 'Choice ' + (i + 1) + ': ' + nameOf(id));
      b.addEventListener('click', () => answer(i));
      box.appendChild(b);
    });
    try { G.ui.announce('Round ' + round + '. ' + nameOf(q.a) + ' and ' + nameOf(q.b) + '. What will they make?'); } catch (e) { /* ignore */ }
    speak([q.a, q.b], 'What will they make?');
    later(() => { const f = box.querySelector('.mg-choice'); if (f && !modal.hidden) f.focus({ preventScroll: true }); }, 40);
  }
  function answer(i) {
    if (!q || answered || done || i < 0 || i >= q.choices.length) return stars;
    const bs = [...modal.querySelectorAll('.mg-choice')], b = bs[i], fb = $('#mgFb');
    if (!b || b.disabled) return stars;
    if (i === q.right) {
      answered = true; stars++;
      b.classList.add('right'); bs.forEach(x => { x.disabled = true; });
      const k = jp(q.r);
      fb.className = 'odd-fb good';
      fb.innerHTML = (q.mystery ? '🔮 A mystery friend! ' : 'Yes! ') + nameOf(q.a) + ' + ' + nameOf(q.b) + ' make <b>' + nameOf(q.r) + '</b>' + (k ? ' <span lang="ja">' + k + '</span>' : '') + '! ⭐' +
        (q.mystery ? '<br>Go and mix them to meet it! 💕' : '');
      sfx('discover'); paintStars();
      speak([q.r]);
      const nx = $('#mgNext');
      if (stars >= GOAL) {
        done = true; nx.textContent = 'Play again 🔁';
        fb.innerHTML += '<br>You are a super mix guesser! 🎉';
        if (!calm()) { try { G.ui.confetti(40); } catch (e) { /* ignore */ } }
      } else nx.textContent = 'Next ➜';
      nx.hidden = false;
      try { G.ui.announce(fb.textContent); } catch (e) { /* ignore */ }
      later(() => nx.focus({ preventScroll: true }), 50);
    } else {
      missed = true;
      b.classList.add('wrong'); b.disabled = true;
      fb.className = 'odd-fb again';
      fb.textContent = 'Almost! ' + nameOf(q.choices[i]) + ' is not it. Try another one 💕';
      sfx('tap');
      try { G.ui.announce(fb.textContent); } catch (e) { /* ignore */ }
      const f = bs.find(x => !x.disabled); if (f) later(() => f.focus({ preventScroll: true }), 30);
    }
    return stars;
  }
  function start() { clearT(); stars = 0; round = 0; done = false; lastKey = ''; next(); }
  function open() { if (!modal) return; modal.hidden = false; start(); }
  function close() { clearT(); if (modal) modal.hidden = true; try { speechSynthesis.cancel(); } catch (e) { /* ignore */ } try { btn.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
  function init() {
    G = window.EF_GAME; if (!G || !D || !document.getElementById('btnSurprise')) return;
    if (!build()) return;
    window.EF_MIXGUESS = { open, close, start, next, answer, question: () => q && { ...q, choices: q.choices.slice() }, candidates,
      stars: () => stars, round: () => round, done: () => done, missed: () => missed, answered: () => answered, isOpen: () => !!modal && !modal.hidden, goal: GOAL };
  }
  if (window.EF_GAME) init(); else document.addEventListener('ef:ready', init, { once: true });
})();
