/* Element Friends — 🎈 Balloon pop: tap the Balloons button and every friend on the playfield
   holds a colourful balloon. Tap the balloons to pop them and count out loud: "1!", "2!", "3!"…
   Pop them all for a little cheer. Session-only, never written to the save. Offline. */
(function () {
  'use strict';
  const MAX = 10;
  const COLORS = [
    { id: 'red', name: 'red', c: '#ff7a9c' }, { id: 'yellow', name: 'yellow', c: '#ffd84d' },
    { id: 'blue', name: 'blue', c: '#7ec8ff' }, { id: 'green', name: 'green', c: '#7fe0a0' },
    { id: 'purple', name: 'purple', c: '#c6a2ff' }, { id: 'orange', name: 'orange', c: '#ffaa5c' },
    { id: 'pink', name: 'pink', c: '#ffa8d8' }
  ];
  const WORDS = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
  let G, board, btn, live = [], popped = 0, total = 0, raf = 0, rounds = 0;
  function nameOf(id) {
    let base = id;
    try { const e = (window.EF_DATA && EF_DATA.byId && EF_DATA.byId[id]); if (e) base = e.name; } catch (e) { /* ignore */ }
    if (base === id) { const p = board.querySelector('.piece[data-id="' + id + '"] .lbl'); if (p) base = p.textContent; }
    let nick = ''; try { nick = (G.nickOf && G.nickOf(id)) || ''; } catch (e) { /* ignore */ }
    return nick ? nick + ' the ' + base : base;
  }
  function calm() { try { return !!(G && G.isCalm && G.isCalm()); } catch (e) { return false; } }
  function pieces() {
    return [...board.querySelectorAll('.piece')].filter(p => p.dataset.id && !p.dataset.busy && !p.dataset.hiding);
  }
  function place(b) {
    const p = b._piece;
    if (!p || !p.isConnected || p.dataset.busy) { flyAway(b); return; }
    b.style.left = p.style.left; b.style.top = p.style.top;
  }
  function loop() {
    live.forEach(place);
    raf = live.length ? requestAnimationFrame(loop) : 0;
  }
  function paintBtn() {
    if (!btn) return;
    const on = live.length > 0;
    btn.classList.toggle('on', on); btn.setAttribute('aria-pressed', String(on));
    btn.querySelector('.balloon-lbl').textContent = on ? (live.length + ' left') : 'Balloons';
    btn.setAttribute('aria-label', on ? live.length + ' balloons left to pop. Tap a balloon on the playfield.' : 'Balloons: give every friend on the playfield a balloon to pop and count');
  }
  function drop(b) {
    live = live.filter(x => x !== b);
    if (b._piece) b._piece.classList.remove('lifted');
  }
  function flyAway(b) {
    drop(b); b.disabled = true; b.classList.add('away');
    setTimeout(() => b.remove(), calm() ? 50 : 900);
    total = Math.max(popped, total - 1);
    paintBtn(); if (!live.length && popped && popped === total) cheer();
  }
  function cheer() {
    const msg = popped === 1 ? 'You popped the balloon! 🎉' : 'All ' + popped + ' balloons popped! 🎉';
    try { G.ui.toast(msg, 2600); G.ui.announce(msg); } catch (e) { /* ignore */ }
    try { if (!calm()) G.ui.confetti(40); } catch (e) { /* ignore */ }
    try { window.EF_AUDIO && EF_AUDIO.play('party'); } catch (e) { /* ignore */ }
    document.dispatchEvent(new CustomEvent('ef:balloons', { detail: { state: 'done', popped } }));
  }
  function pop(b) {
    if (b.disabled || !live.includes(b)) return;
    drop(b); popped++; b.disabled = true;
    const word = WORDS[popped - 1] || String(popped);
    b.classList.add('popped'); b.innerHTML = '<span class="balloon-count" aria-hidden="true">' + popped + '!</span>';
    try { window.EF_AUDIO && EF_AUDIO.play('pop'); } catch (e) { /* ignore */ }
    try { G.ui.announce(word + '! ' + nameOf(b._piece.dataset.id) + '\'s ' + b._color.name + ' balloon popped.'); } catch (e) { /* ignore */ }
    try { if (!calm() && G.ui.burst) { const r = b.querySelector('.balloon-count').getBoundingClientRect(); G.ui.burst(r.left + r.width / 2, r.top + r.height / 2, 10); } } catch (e) { /* ignore */ }
    document.dispatchEvent(new CustomEvent('ef:balloons', { detail: { state: 'pop', n: popped, color: b._color.id, id: b._piece && b._piece.dataset.id } }));
    setTimeout(() => b.remove(), calm() ? 400 : 750);
    paintBtn();
    if (!live.length) setTimeout(cheer, calm() ? 100 : 350);
  }
  function clear() {
    live.slice().forEach(b => { drop(b); b.remove(); });
    board.querySelectorAll('.balloon').forEach(b => b.remove());
    popped = 0; total = 0; paintBtn();
  }
  function start() {
    if (live.length) {
      const msg = 'Pop the ' + live.length + ' balloon' + (live.length === 1 ? '' : 's') + ' first! 🎈';
      try { G.ui.toast(msg, 2200); G.ui.announce(msg); } catch (e) { /* ignore */ }
      return 0;
    }
    clear();
    const ps = pieces().slice(0, MAX);
    if (!ps.length) {
      const msg = 'Bring a friend to the playfield to hold a balloon! 🎈';
      try { G.ui.toast(msg, 2600); G.ui.announce(msg); } catch (e) { /* ignore */ }
      return 0;
    }
    const off = rounds++ % COLORS.length;
    ps.forEach((p, i) => {
      const col = COLORS[(i + off) % COLORS.length];
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'balloon' + (calm() ? '' : ' rise'); b.dataset.color = col.id;
      b.style.setProperty('--bc', col.c); b.style.animationDelay = (calm() ? 0 : i * 0.08) + 's';
      b.innerHTML = '<span class="balloon-ball" aria-hidden="true"><span class="balloon-shine"></span></span><span class="balloon-string" aria-hidden="true"></span>';
      b.setAttribute('aria-label', 'Pop ' + nameOf(p.dataset.id) + '\'s ' + col.name + ' balloon');
      b._piece = p; b._color = col;
      b.addEventListener('pointerdown', ev => ev.stopPropagation());
      b.addEventListener('click', ev => { ev.stopPropagation(); pop(b); });
      board.appendChild(b); live.push(b); place(b);
      p.classList.add('lifted');
    });
    total = live.length;
    try { window.EF_AUDIO && EF_AUDIO.play('select'); } catch (e) { /* ignore */ }
    const msg = total === 1 ? 'A balloon! Tap it to pop it 🎈' : total + ' balloons! Pop them and count: 1, 2, 3… 🎈';
    try { G.ui.toast(msg, 2600); G.ui.announce(msg); } catch (e) { /* ignore */ }
    document.dispatchEvent(new CustomEvent('ef:balloons', { detail: { state: 'start', n: total } }));
    paintBtn();
    if (!raf) raf = requestAnimationFrame(loop);
    return total;
  }
  function init() {
    G = window.EF_GAME; board = document.getElementById('board'); if (!G || !board) return;
    btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'balloon-btn'; btn.id = 'btnBalloons'; btn.setAttribute('aria-pressed', 'false');
    btn.innerHTML = '<span aria-hidden="true">🎈</span><span class="balloon-lbl">Balloons</span>';
    board.appendChild(btn);
    btn.addEventListener('pointerdown', ev => ev.stopPropagation());
    btn.addEventListener('click', ev => { ev.stopPropagation(); start(); });
    paintBtn();
    window.EF_BALLOONS = {
      start, pop: i => { const b = live[i || 0]; if (b) pop(b); return popped; }, clear,
      live: () => live.length, popped: () => popped,
      colors: () => live.map(b => b._color.id)
    };
  }
  if (window.EF_GAME) init(); else document.addEventListener('ef:ready', init, { once: true });
})();
