/* Element Friends — 🎶 Echo song: a little listen-and-repeat memory game.
   Tap Echo and up to four friends on the playfield each get their own note and colour.
   They sing a tiny tune (one note first), then it's your turn to tap them in the same order.
   Every right tune grows by one note; echo a 5-note song to win. A wrong tap never loses:
   the friends just sing it again. Session-only, never written to the save. Offline. */
(function () {
  'use strict';
  const GOAL = 5, MAXF = 4;
  const NOTES = [
    { id: 'do', name: 'pink', c: '#ff9ec4', sfx: 'echo0', sym: '♪' },
    { id: 'mi', name: 'green', c: '#7fe0b4', sfx: 'echo1', sym: '♫' },
    { id: 'so', name: 'sky', c: '#8ccfff', sfx: 'echo2', sym: '♪' },
    { id: 'la', name: 'lemon', c: '#ffd75e', sfx: 'echo3', sym: '♫' }
  ];
  let G, board, btn, rings = [], seq = [], pos = 0, state = 'idle', timers = [], raf = 0, best = 0;
  function calm() { try { return !!(G && G.isCalm && G.isCalm()); } catch (e) { return false; } }
  function stepMs() { return window.EF_ECHO_STEP || 620; }
  function nameOf(id) {
    let base = id;
    try { const e = (window.EF_DATA && EF_DATA.byId && EF_DATA.byId[id]); if (e) base = e.name; } catch (e) { /* ignore */ }
    if (base === id) { const p = board.querySelector('.piece[data-id="' + id + '"] .lbl'); if (p) base = p.textContent; }
    let nick = ''; try { nick = (G.nickOf && G.nickOf(id)) || ''; } catch (e) { /* ignore */ }
    return nick ? nick + ' the ' + base : base;
  }
  function say(msg, ms) { try { G.ui.toast(msg, ms || 2200); G.ui.announce(msg); } catch (e) { /* ignore */ } }
  function sfx(n) { try { window.EF_AUDIO && EF_AUDIO.play(n); } catch (e) { /* ignore */ } }
  function emit(d) { document.dispatchEvent(new CustomEvent('ef:echo', { detail: d })); }
  function later(fn, ms) { const t = setTimeout(fn, ms); timers.push(t); return t; }
  function pieces() {
    return [...board.querySelectorAll('.piece')].filter(p => p.dataset.id && !p.dataset.busy && !p.dataset.hiding);
  }
  function place(r) {
    const p = r._piece;
    if (!p || !p.isConnected || p.dataset.busy) { stop('left'); return; }
    r.style.left = p.style.left; r.style.top = p.style.top;
  }
  function loop() {
    rings.slice().forEach(place);
    raf = rings.length ? requestAnimationFrame(loop) : 0;
  }
  function paintBtn() {
    if (!btn) return;
    const on = state !== 'idle';
    btn.classList.toggle('on', on); btn.setAttribute('aria-pressed', String(on));
    const lbl = state === 'listen' ? 'Listen…' : state === 'turn' ? 'Your turn ' + pos + '/' + seq.length : 'Echo';
    btn.querySelector('.echo-lbl').textContent = lbl;
    btn.setAttribute('aria-label', on ? 'Echo song, ' + (state === 'listen' ? 'listen to the tune' : 'your turn: tap the friends in the same order') + '. Tap to stop.' : 'Echo song: friends sing a tune, then you tap them in the same order');
  }
  function light(r) {
    r.classList.remove('sing'); void r.offsetWidth; r.classList.add('sing');
    sfx(r._note.sfx);
    later(() => r.classList.remove('sing'), Math.min(480, stepMs() - 60));
  }
  function playback() {
    state = 'listen'; pos = 0; paintBtn();
    board.classList.add('echo-listen');
    seq.forEach((n, i) => later(() => { if (rings[n]) light(rings[n]); }, 450 + i * stepMs()));
    later(() => {
      state = 'turn'; board.classList.remove('echo-listen'); paintBtn();
      try { G.ui.announce('Your turn! Tap ' + seq.length + (seq.length === 1 ? ' note.' : ' notes in the same order.')); } catch (e) { /* ignore */ }
      emit({ state: 'turn', len: seq.length });
    }, 450 + seq.length * stepMs());
  }
  function nextNote() {
    let n; do { n = Math.floor(Math.random() * rings.length); } while (seq.length && n === seq[seq.length - 1] && rings.length > 1 && Math.random() < 0.7);
    seq.push(n);
  }
  function win() {
    best = Math.max(best, seq.length);
    const msg = 'You echoed the whole ' + seq.length + '-note song! 🎶🎉';
    clearTimers(); state = 'done'; paintBtn();
    rings.forEach((r, i) => later(() => { r.classList.add('cheer'); }, i * 90));
    say(msg, 2800); sfx('party');
    try { if (!calm()) G.ui.confetti(40); } catch (e) { /* ignore */ }
    emit({ state: 'win', len: seq.length });
    later(() => stop('won'), 2200);
  }
  function tap(r) {
    if (state !== 'turn' || !rings.includes(r)) return;
    light(r);
    const want = seq[pos], got = rings.indexOf(r);
    if (got === want) {
      pos++; paintBtn();
      emit({ state: 'tap', ok: true, n: got, pos });
      if (pos === seq.length) {
        best = Math.max(best, seq.length);
        if (seq.length >= GOAL) { win(); return; }
        state = 'listen'; paintBtn();
        const msg = ['Yay! 🎶', 'Lovely! 🎵', 'So good! ✨', 'Wow! 🌟'][(seq.length - 1) % 4] + ' Now ' + (seq.length + 1) + ' notes…';
        say(msg, 1600);
        later(() => { nextNote(); playback(); }, 1100);
      }
    } else {
      emit({ state: 'tap', ok: false, n: got, pos });
      state = 'listen'; paintBtn();
      r.classList.add('oops'); later(() => r.classList.remove('oops'), 500);
      later(() => sfx('poof'), 120);
      say('Oops! Listen again 👂', 1600);
      later(playback, 1200);
    }
  }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }
  function stop(why) {
    if (state === 'idle' && !rings.length) return;
    clearTimers();
    rings.forEach(r => { if (r._piece) r._piece.classList.remove('echoing'); r.remove(); });
    rings = []; board.classList.remove('echo-listen');
    const was = seq.length; seq = []; pos = 0; state = 'idle'; paintBtn();
    if (why === 'left') say('A friend left the stage, so the song stops. 🎶', 2400);
    else if (why === 'button') say('Song over! You got to ' + Math.max(0, was - 1) + (was - 1 === 1 ? ' note' : ' notes') + '. 🎶', 2200);
    emit({ state: 'stop', why: why || '' });
  }
  function start() {
    if (state !== 'idle') { stop('button'); return 0; }
    const ps = pieces().slice(0, MAXF);
    if (ps.length < 2) {
      say(ps.length ? 'Bring one more friend to sing along! 🎶' : 'Bring two friends to the playfield to sing! 🎶', 2600);
      return 0;
    }
    ps.forEach((p, i) => {
      const note = NOTES[i];
      const r = document.createElement('button');
      r.type = 'button'; r.className = 'echo-ring'; r.dataset.note = note.id;
      r.style.setProperty('--ec', note.c);
      r.innerHTML = '<span class="echo-sym" aria-hidden="true">' + note.sym + '</span>';
      r.setAttribute('aria-label', nameOf(p.dataset.id) + ', ' + note.name + ' note');
      r._piece = p; r._note = note;
      r.addEventListener('pointerdown', ev => ev.stopPropagation());
      r.addEventListener('click', ev => { ev.stopPropagation(); tap(r); });
      board.appendChild(r); rings.push(r); place(r);
      p.classList.add('echoing');
    });
    seq = []; nextNote();
    say(rings.length + ' friends will sing a tune. Listen, then tap them in the same order! 🎶', 2600);
    emit({ state: 'start', n: rings.length });
    if (!raf) raf = requestAnimationFrame(loop);
    playback();
    return rings.length;
  }
  function init() {
    G = window.EF_GAME; board = document.getElementById('board'); if (!G || !board) return;
    btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'echo-btn'; btn.id = 'btnEcho'; btn.setAttribute('aria-pressed', 'false');
    btn.innerHTML = '<span aria-hidden="true">🎶</span><span class="echo-lbl">Echo</span>';
    board.appendChild(btn);
    btn.addEventListener('pointerdown', ev => ev.stopPropagation());
    btn.addEventListener('click', ev => { ev.stopPropagation(); start(); });
    paintBtn();
    window.EF_ECHO = {
      start, stop: () => stop('button'), state: () => state, seq: () => seq.slice(), pos: () => pos,
      rings: () => rings.length, best: () => best, goal: GOAL,
      tap: i => { if (rings[i]) tap(rings[i]); return pos; }
    };
  }
  if (window.EF_GAME) init(); else document.addEventListener('ef:ready', init, { once: true });
})();
