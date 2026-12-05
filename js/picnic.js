/* Element Friends — 🧺 Family picnic: when a family on the playfield grows to 3 friends,
   they throw a little picnic. Friends who were already gathered do not start one by themselves.
   Session-only, never written to the save. Offline. */
(function () {
  'use strict';
  const NEED = 3;
  let G, banner, prev = {}, celebrated = new Set(), armed = false, wait = [], showing = null, timer = null, showMs = 4600, tick = null;
  const famName = id => (window.EF_FAMILIES && EF_FAMILIES.name(id)) || id;
  const famEmoji = id => (window.EF_FAMILIES && EF_FAMILIES.emoji(id)) || '🧺';
  function counts() {
    const map = {};
    document.querySelectorAll('#board .piece').forEach(p => {
      if (p.dataset.busy || !p.dataset.id) return;
      const fam = window.EF_FAMILIES && EF_FAMILIES.family(p.dataset.id);
      if (!fam) return;
      (map[fam] || (map[fam] = new Set())).add(p.dataset.id);
    });
    const out = {};
    Object.keys(map).forEach(f => { out[f] = map[f].size; });
    return out;
  }
  function modalOpen() { return !!document.querySelector('.modal:not([hidden])'); }
  function hide() {
    clearTimeout(timer); timer = null;
    if (banner) { banner.hidden = true; banner.classList.remove('pop'); }
    showing = null;
    pump();
  }
  function render(item) {
    showing = item;
    const title = famEmoji(item.fam) + ' ' + famName(item.fam) + ' picnic!';
    const sub = item.n + ' friends are snuggled together';
    banner.hidden = false;
    banner.classList.remove('pop');
    banner.innerHTML = '<b>' + title + '</b><small>' + sub + '</small>';
    banner.setAttribute('aria-label', famName(item.fam) + ' picnic. ' + sub + '. Press to close.');
    if (!(G && G.isCalm && G.isCalm())) { void banner.offsetWidth; banner.classList.add('pop'); }
    try { G.ui.announce(famName(item.fam) + ' picnic. ' + sub + '.'); } catch (e) { /* ignore */ }
    try { window.EF_AUDIO && window.EF_AUDIO.play('pop'); } catch (e) { /* ignore */ }
    document.dispatchEvent(new CustomEvent('ef:picnic', { detail: { family: item.fam, count: item.n } }));
    clearTimeout(timer); timer = setTimeout(hide, showMs);
  }
  function pump() {
    if (showing || !wait.length || modalOpen()) return;
    render(wait.shift());
  }
  function look() {
    const now = counts();
    if (!armed) { prev = now; return; }
    const order = (window.EF_FAMILIES && EF_FAMILIES.list || []).map(f => f.id);
    order.forEach(fam => {
      const n = now[fam] || 0, was = prev[fam] || 0;
      if (n >= NEED && was < NEED && !celebrated.has(fam)) { celebrated.add(fam); wait.push({ fam, n }); }
    });
    prev = now;
    pump();
  }
  function schedule() { clearTimeout(tick); tick = setTimeout(look, 80); }
  function init() {
    G = window.EF_GAME; if (!G || !window.EF_FAMILIES || !document.getElementById('board')) return;
    banner = document.createElement('button');
    banner.type = 'button'; banner.className = 'picnic'; banner.id = 'picnic'; banner.hidden = true;
    document.getElementById('board').appendChild(banner);
    banner.addEventListener('pointerdown', ev => ev.stopPropagation());
    banner.addEventListener('click', ev => { ev.stopPropagation(); hide(); });
    const board = document.getElementById('board');
    const obs = new MutationObserver(schedule);
    obs.observe(board, { childList: true });
    // snapshot after the opening friends are placed, so a fresh board does not picnic by itself
    requestAnimationFrame(() => setTimeout(() => { prev = counts(); armed = true; }, 0));
    document.addEventListener('ef:swipeclose', () => setTimeout(pump, 60));
    document.addEventListener('keydown', ev => { if (ev.key === 'Escape') setTimeout(pump, 60); });
    document.addEventListener('click', () => setTimeout(pump, 60));
    window.EF_PICNIC = {
      counts, need: () => NEED,
      current: () => showing ? { family: showing.fam, count: showing.n } : null,
      celebrated: () => [...celebrated],
      setShowMs: ms => { showMs = ms; },
      hide
    };
  }
  if (window.EF_GAME) init(); else document.addEventListener('ef:ready', init, { once: true });
})();
