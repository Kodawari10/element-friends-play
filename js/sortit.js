/* Element Friends — 🧺 Sort it! A tiny hot-or-cold sorting game in the Friend Collection.
   Tap 🧺 Sort it next to 🎨 Colours: a friend you have found appears; tap the 🔥 Hot or ❄️ Cold basket.
   Based on real facts (lava is hot, ice is cold). A wrong tap never loses: it gently explains.
   Five stars to win. Session-only, never saved. Offline. */
(function () {
  'use strict';
  const GOAL = 5;
  const HOT = ['fire', 'lava', 'sun', 'volcano', 'campfire', 'desert', 'cocoa', 'soup', 'tea', 'candle', 'steam', 'phoenix', 'energy', 'lightning', 'pancake'];
  const COLD = ['ice', 'snow', 'frost', 'hail', 'blizzard', 'snowman', 'penguin', 'polarbear', 'igloo', 'icecream', 'snowglobe', 'snowangel'];
  const KIND = {}; HOT.forEach(x => { KIND[x] = 'hot'; }); COLD.forEach(x => { KIND[x] = 'cold'; });
  const LBL = { hot: { e: '🔥', n: 'Hot', jp: 'あつい' }, cold: { e: '❄️', n: 'Cold', jp: 'さむい' } };
  let G, btn, modal, stars = 0, cur = '', answered = false, done = false, last = '';
  const rnd = k => Math.floor(Math.random() * k);
  function nameOf(x) { try { return EF_DATA.byId[x].name; } catch (e) { return String(x); } }
  function kindOf(x) { return KIND[x] || ''; }
  function pool() { try { return [...G.found].filter(x => KIND[x] && window.EF_DATA && EF_DATA.byId[x]); } catch (e) { return []; } }
  function sfx(s) { try { window.EF_AUDIO && EF_AUDIO.play(s); } catch (e) { /* ignore */ } }
  const $ = s => modal.querySelector(s);
  function build() {
    btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'btn odd-btn sortit-btn'; btn.id = 'btnSortIt';
    btn.setAttribute('aria-label', 'Sort it: is this friend hot or cold?');
    btn.title = 'Sort it! 🧺';
    btn.innerHTML = '<span aria-hidden="true">🧺</span><span class="odd-lbl">Sort it</span>';
    const anchor = document.getElementById('btnColours') || document.getElementById('btnLetters') || document.getElementById('btnOddOne');
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(btn, anchor); else return false;
    modal = document.createElement('div');
    modal.className = 'modal sortit'; modal.id = 'sortGame'; modal.hidden = true;
    modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true'); modal.setAttribute('aria-labelledby', 'sortTitle');
    modal.innerHTML = '<div class="sheet small odd-sheet">' +
      '<button class="btn icon close" type="button" data-sort-close aria-label="Close Sort it"><span aria-hidden="true">✕</span></button>' +
      '<h2 id="sortTitle">🧺 Sort it!</h2>' +
      '<p class="odd-stars" id="sortStars" aria-live="polite"></p>' +
      '<p class="odd-q">Is this friend <b>hot</b> or <b>cold</b>?</p>' +
      '<div class="sort-friend" id="sortFriend"></div>' +
      '<div class="sort-baskets" role="group" aria-label="Baskets">' +
      '<button type="button" class="sort-basket hot" data-kind="hot"><span class="sb-e" aria-hidden="true">🔥</span><b>Hot</b><small lang="ja">あつい</small><span class="sb-got" aria-hidden="true"></span></button>' +
      '<button type="button" class="sort-basket cold" data-kind="cold"><span class="sb-e" aria-hidden="true">❄️</span><b>Cold</b><small lang="ja">さむい</small><span class="sb-got" aria-hidden="true"></span></button></div>' +
      '<p class="odd-fb" id="sortFb" role="status" aria-live="polite"></p>' +
      '<button type="button" class="btn primary odd-next" id="sortNext" hidden>Next ➜</button></div>';
    document.body.appendChild(modal);
    btn.addEventListener('click', open);
    modal.addEventListener('click', ev => {
      if (ev.target === modal || ev.target.closest('[data-sort-close]')) { close(); return; }
      const b = ev.target.closest('.sort-basket'); if (b) answer(b.dataset.kind);
    });
    modal.addEventListener('keydown', ev => { if (ev.key === 'Escape') { ev.stopPropagation(); close(); } });
    $('#sortNext').addEventListener('click', () => { if (done) start(); else next(); });
    return true;
  }
  function paintStars() { const el = $('#sortStars'); el.textContent = '⭐'.repeat(stars) + '☆'.repeat(Math.max(0, GOAL - stars)); el.setAttribute('aria-label', stars + ' of ' + GOAL + ' stars'); }
  function next() {
    const p = pool(); answered = false;
    $('#sortFb').textContent = ''; $('#sortNext').hidden = true;
    if (!p.length) { cur = ''; $('#sortFriend').innerHTML = '<p>Find a hot or cold friend first! Try mixing 🔥 or 💧 🔍</p>'; return; }
    let c = p.length > 1 ? p.filter(x => x !== last) : p;
    cur = c[rnd(c.length)]; last = cur;
    let art = ''; try { art = EF_ART.render(EF_DATA.byId[cur], { label: false }); } catch (e) { art = '🙂'; }
    $('#sortFriend').innerHTML = '<span class="odd-art">' + art + '</span><span class="odd-name">' + nameOf(cur) + '</span>';
    paintStars();
    try { G.ui.announce('Is ' + nameOf(cur) + ' hot or cold?'); } catch (e) { /* ignore */ }
  }
  function answer(kind) {
    if (!cur || answered || done) return stars;
    const k = kindOf(cur), fb = $('#sortFb');
    if (kind === k) {
      answered = true; stars++; sfx('pop');
      const got = modal.querySelector('.sort-basket.' + k + ' .sb-got'); if (got) got.textContent += '•';
      fb.textContent = 'Yes! ' + nameOf(cur) + ' is ' + LBL[k].n.toLowerCase() + ' ' + LBL[k].e + ' ' + LBL[k].jp + '!';
      paintStars();
      if (stars >= GOAL) { done = true; fb.textContent += ' 🎉 You sorted them all! 🌟'; $('#sortNext').textContent = 'Play again ↻'; sfx('reveal'); }
      else $('#sortNext').textContent = 'Next ➜';
      $('#sortNext').hidden = false;
    } else {
      fb.textContent = 'So close! ' + nameOf(cur) + ' is actually ' + LBL[k].n.toLowerCase() + ' ' + LBL[k].e + ' Try again 💕';
    }
    return stars;
  }
  function start() { stars = 0; done = false; modal.querySelectorAll('.sb-got').forEach(x => { x.textContent = ''; }); next(); }
  function open() { if (!modal) return; modal.hidden = false; start(); try { $('.sort-basket').focus(); } catch (e) { /* ignore */ } }
  function close() { if (modal) modal.hidden = true; try { btn.focus(); } catch (e) { /* ignore */ } }
  function init() {
    G = window.EF_GAME; if (!G || !document.getElementById('btnSurprise')) return;
    if (!build()) return;
    window.EF_SORTIT = { HOT, COLD, kindOf, pool, answer, start, isOpen: () => !!modal && !modal.hidden, stars: () => stars, done: () => done, current: () => cur, open, close, goal: GOAL };
  }
  if (window.EF_GAME) init(); else document.addEventListener('ef:ready', init, { once: true });
})();
