/* Element Friends — 🎵 Friend Echo: a musical memory game in the Friend Collection.
   Tap 🎵 Echo next to 🧺 Sort it: four friends you have found sit in a row, each with its own gentle note and colour.
   They light up and sing a short tune (2 notes first, one more each round, up to 5); tap them in the same order.
   A wrong tap never punishes: the tune just plays again with もういちど (again). A star per round, 5 stars win.
   WebAudio tones through EF_AUDIO (respects mute). Session-only, never saved. Offline. */
(function () {
  'use strict';
  const GOAL = 5, N = 4;
  const COL = [{ c: '#ff9ec4', n: 'pink', s: 'echo0' }, { c: '#7fe0b4', n: 'green', s: 'echo1' }, { c: '#8ccfff', n: 'sky', s: 'echo2' }, { c: '#ffd36e', n: 'yellow', s: 'echo3' }];
  let G, btn, modal, stars = 0, friends = [], seq = [], pos = 0, busy = false, done = false, timers = [];
  const rnd = k => Math.floor(Math.random() * k);
  const $ = s => modal.querySelector(s);
  function nameOf(x) { try { return EF_DATA.byId[x].name; } catch (e) { return String(x); } }
  function pool() { try { return [...G.found].filter(x => window.EF_DATA && EF_DATA.byId[x]); } catch (e) { return []; } }
  function sfx(s) { try { window.EF_AUDIO && EF_AUDIO.play(s); } catch (e) { /* ignore */ } }
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function clearT() { timers.forEach(clearTimeout); timers = []; }
  function build() {
    btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'btn odd-btn fecho-btn'; btn.id = 'btnFriendEcho';
    btn.setAttribute('aria-label', 'Friend Echo: listen and tap the friends in the same order');
    btn.title = 'Friend Echo 🎵';
    btn.innerHTML = '<span aria-hidden="true">🎵</span><span class="odd-lbl">Echo</span>';
    const anchor = document.getElementById('btnSortIt') || document.getElementById('btnColours');
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(btn, anchor); else return false;
    modal = document.createElement('div');
    modal.className = 'modal fecho'; modal.id = 'fechoGame'; modal.hidden = true;
    modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true'); modal.setAttribute('aria-labelledby', 'fechoTitle');
    modal.innerHTML = '<div class="sheet small odd-sheet">' +
      '<button class="btn icon close" type="button" data-fe-close aria-label="Close Friend Echo"><span aria-hidden="true">✕</span></button>' +
      '<h2 id="fechoTitle">🎵 Friend Echo</h2>' +
      '<p class="odd-stars" id="feStars"></p>' +
      '<p class="odd-q" id="feQ">Listen…</p>' +
      '<div class="fe-row" id="feRow" role="group" aria-label="Friends"></div>' +
      '<p class="odd-fb" id="feFb" role="status" aria-live="polite"></p>' +
      '<div class="fe-acts"><button type="button" class="btn fe-again" id="feAgain"><span lang="ja">もういちど</span> 🔁</button>' +
      '<button type="button" class="btn primary odd-next" id="feNext" hidden>Play again ↻</button></div></div>';
    document.body.appendChild(modal);
    btn.addEventListener('click', open);
    modal.addEventListener('click', ev => {
      if (ev.target === modal || ev.target.closest('[data-fe-close]')) { close(); return; }
      const f = ev.target.closest('.fe-friend'); if (f) tap(+f.dataset.i);
    });
    modal.addEventListener('keydown', ev => { if (ev.key === 'Escape') { ev.stopPropagation(); close(); } });
    $('#feAgain').addEventListener('click', () => replay(true));
    $('#feNext').addEventListener('click', start);
    return true;
  }
  function paintStars() { const el = $('#feStars'); el.textContent = '⭐'.repeat(stars) + '☆'.repeat(Math.max(0, GOAL - stars)); el.setAttribute('aria-label', stars + ' of ' + GOAL + ' stars'); }
  function glow(i, ms) {
    const el = modal.querySelectorAll('.fe-friend')[i]; if (!el) return;
    el.classList.add('lit'); sfx(COL[i].s);
    later(() => el.classList.remove('lit'), ms || 380);
  }
  function play() {
    busy = true; pos = 0; $('#feQ').textContent = 'Listen… 👂';
    seq.forEach((i, k) => later(() => glow(i), 500 + k * 650));
    later(() => { busy = false; $('#feQ').textContent = 'Your turn! Tap the friends in order 👆'; }, 500 + seq.length * 650);
  }
  function replay(again) { if (done || !friends.length) return; clearT(); modal.querySelectorAll('.fe-friend.lit').forEach(x => x.classList.remove('lit')); if (again) $('#feFb').innerHTML = '<span lang="ja">もういちど!</span> (again) 🎶'; play(); }
  function newRound() { seq = []; const len = Math.min(5, 2 + stars); for (let k = 0; k < len; k++) seq.push(rnd(friends.length)); play(); }
  function tap(i) {
    if (busy || done || !friends.length) return false;
    glow(i, 260);
    if (seq[pos] !== i) { busy = true; $('#feFb').innerHTML = 'Oops, that’s ok! <span lang="ja">もういちど</span> — let’s listen again 💕'; later(() => replay(false), 700); return false; }
    pos++;
    if (pos >= seq.length) {
      stars++; busy = true; paintStars();
      if (stars >= GOAL) { done = true; busy = false; $('#feFb').textContent = '🎉 You echoed every tune! 🌟'; $('#feQ').textContent = 'Friend Echo star!'; $('#feNext').hidden = false; sfx('reveal'); }
      else { $('#feFb').textContent = 'Yes! ⭐ Next tune has ' + Math.min(5, 2 + stars) + ' notes'; sfx('pop'); later(newRound, 1100); }
    }
    return true;
  }
  function start() {
    clearT(); stars = 0; done = false; busy = false; $('#feNext').hidden = true; $('#feFb').textContent = '';
    const p = pool().slice(); friends = [];
    while (friends.length < N && p.length) friends.push(p.splice(rnd(p.length), 1)[0]);
    const row = $('#feRow'); paintStars();
    if (friends.length < 2) { friends = []; row.innerHTML = '<p>Find a few more friends first! 🔍</p>'; $('#feQ').textContent = ''; return; }
    row.innerHTML = friends.map((x, i) => { let art = ''; try { art = EF_ART.render(EF_DATA.byId[x], { label: false }); } catch (e) { art = '🙂'; }
      return '<button type="button" class="fe-friend" data-i="' + i + '" style="--fe:' + COL[i].c + '" aria-label="' + nameOf(x) + ', ' + COL[i].n + ' note"><span class="odd-art">' + art + '</span><span class="fe-note" aria-hidden="true">♪</span></button>'; }).join('');
    newRound();
  }
  function open() { if (!modal) return; modal.hidden = false; start(); try { $('.fe-friend').focus(); } catch (e) { /* ignore */ } }
  function close() { clearT(); busy = false; if (modal) modal.hidden = true; try { btn.focus(); } catch (e) { /* ignore */ } }
  function init() {
    G = window.EF_GAME; if (!G || !document.getElementById('btnSurprise')) return;
    if (!build()) return;
    window.EF_FECHO = { open, close, start, tap, replay, isOpen: () => !!modal && !modal.hidden, stars: () => stars, done: () => done, busy: () => busy, seq: () => seq.slice(), friends: () => friends.slice(), goal: GOAL };
  }
  if (window.EF_GAME) init(); else document.addEventListener('ef:ready', init, { once: true });
})();
