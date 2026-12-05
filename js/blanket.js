/* Element Friends — 📝 Picnic notes: after a family picnic, one friend leaves a thank-you
   on a little blanket. Collect a blanket for every family. A finished family wears its crown
   on the note, and December adds a cocoa postscript. Stored under its own key, so the main
   save (friends, nicknames, badges) is never changed. Offline. */
(function () {
  'use strict';
  const KEY = 'element-friends-blanket-v1';
  const D = window.EF_DATA, ART = window.EF_ART;
  const LINES = {
    nature: [
      '{name} smoothed a sunny patch of ground and called it a blanket. 🌍',
      '{name} brought a round pebble to hold the picnic cloth down. 🪨'
    ],
    weather: [
      '{name} nudged a cloud aside so the picnic could stay dry. ☀️',
      '{name} sent a pocket-sized breeze to cool everyone\'s cheeks. ☁️'
    ],
    space: [
      '{name} hung a tiny star over the picnic like a lantern. ⭐',
      '{name} says the moon saved you a seat on the blanket. 🌙'
    ],
    plants: [
      '{name} tucked a flower in the picnic basket, just for you. 🌸',
      '{name} shaded the snacks with one friendly leaf. 🍃'
    ],
    animals: [
      '{name} saved you the softest corner of the picnic blanket. 🐾',
      '{name} practiced sharing snacks. Your bite is the biggest. 💕'
    ],
    treats: [
      '{name} packed an extra treat and wrote your name on the napkin. 🍪',
      '{name} says the picnic tastes better because you came. 🍡'
    ],
    home: [
      '{name} carried a cushion all the way to the picnic. 🏠',
      '{name} lit a tiny lamp so the blanket feels like a room. 🕯️'
    ],
    music: [
      '{name} hummed a picnic song and left the last note for you. 🎵',
      '{name} rang a little bell: the blanket is ready. 🔔'
    ],
    sparkles: [
      '{name} set a shiny pebble in the middle of the blanket. 💎',
      '{name} says you make the picnic glow, even before dessert. ✨'
    ],
    magic: [
      '{name} wished the picnic would last a little longer. 🌟',
      '{name} cast a very small spell: may your blanket stay warm. 🪄'
    ]
  };
  let G, store, btn, clock = null, showing = '';
  const blank = () => ({ latest: '', families: {} });
  function seeded(str) { let h = 2166136261; for (const c of String(str)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function parseDay(d) {
    if (d instanceof Date && !isNaN(d.getTime())) return d;
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(d || ''));
    return m ? new Date(+m[1], +m[2] - 1, +m[3], 12, 0, 0) : null;
  }
  function dayKey(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function today() {
    if (clock) return dayKey(clock);
    if (G && G.todayKey) return G.todayKey();
    return dayKey(new Date());
  }
  function isDecember(d) {
    const x = d == null ? (clock || new Date()) : parseDay(d);
    return !!(x && x.getMonth() === 11);
  }
  function familyOf(id) { return (window.EF_FAMILIES && EF_FAMILIES.family(id)) || ''; }
  function famName(id) { return (window.EF_FAMILIES && EF_FAMILIES.name(id)) || id; }
  function famEmoji(id) { return (window.EF_FAMILIES && EF_FAMILIES.emoji(id)) || '🧺'; }
  function displayName(id) {
    const e = D.byId[id]; if (!e) return 'a friend';
    const nick = G && G.nickOf && G.nickOf(id);
    return nick ? nick + ' the ' + e.name : e.name;
  }
  function linesFor(fam) { return LINES[fam] || LINES.magic; }
  function body(fam, id, line) {
    const lines = linesFor(fam);
    const text = lines[Math.min(Math.max(line | 0, 0), lines.length - 1)] || lines[0];
    return text.split('{name}').join(displayName(id));
  }
  function cocoaLine() { return isDecember() ? 'P.S. December cocoa is poured. Stay warm, friend. ☕' : ''; }
  function crownLine(fam) { return '👑 Crown picnic! Every ' + famEmoji(fam) + ' ' + famName(fam) + ' friend found the blanket.'; }
  function isCrowned(fam) {
    const ids = (window.EF_FAMILIES && EF_FAMILIES.ids(fam)) || [];
    return ids.length > 0 && ids.every(id => G.found.has(id));
  }
  function onBoard(fam) {
    const ids = new Set();
    document.querySelectorAll('#board .piece').forEach(p => {
      if (p.dataset.busy || !p.dataset.id) return;
      if (familyOf(p.dataset.id) === fam) ids.add(p.dataset.id);
    });
    return [...ids].sort();
  }
  function pickFriend(fam, ids, day) {
    const pool = [...ids].filter(id => D.byId[id] && familyOf(id) === fam).sort();
    if (!pool.length) return '';
    return pool[seeded((day || today()) + ':' + fam + ':blanket') % pool.length];
  }
  function knownFam(id) { return !!(window.EF_FAMILIES && EF_FAMILIES.list.some(f => f.id === id)); }
  function load() {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!v || typeof v !== 'object' || Array.isArray(v)) return blank();
      const families = {};
      const src = v.families && typeof v.families === 'object' && !Array.isArray(v.families) ? v.families : {};
      Object.keys(src).forEach(fam => {
        if (!knownFam(fam)) return;
        const e = src[fam];
        if (!e || typeof e !== 'object' || Array.isArray(e)) return;
        const friend = typeof e.friend === 'string' ? e.friend : '';
        const day = typeof e.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(e.day) ? e.day : '';
        if (!day || !D.byId[friend] || familyOf(friend) !== fam || !G.found.has(friend)) return;
        const n = Number.isFinite(+e.n) && +e.n >= 1 ? Math.min(10000, Math.floor(+e.n)) : 1;
        const lines = linesFor(fam);
        const line = Number.isFinite(+e.line) && +e.line >= 0 ? Math.min(lines.length - 1, Math.floor(+e.line)) : 0;
        families[fam] = { n, day, friend, line, crowned: !!e.crowned, seen: !!e.seen };
      });
      let latest = typeof v.latest === 'string' && families[v.latest] ? v.latest : '';
      if (!latest) latest = Object.keys(families)[0] || '';
      return { latest, families };
    } catch (e) { return blank(); }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* ignore */ } }
  function progress() {
    const total = (window.EF_FAMILIES && EF_FAMILIES.list.length) || 0;
    const n = Object.keys(store.families).length;
    return { n, total, full: total > 0 && n >= total };
  }
  function paintBtn() {
    if (!btn) return;
    const entry = store.latest && store.families[store.latest];
    btn.hidden = !entry;
    if (!entry) return;
    const fresh = !entry.seen, name = displayName(entry.friend);
    btn.classList.toggle('fresh', fresh);
    const seal = btn.querySelector('.blanket-seal');
    if (seal) seal.textContent = isDecember() ? '☕' : '📝';
    const dot = btn.querySelector('.blanket-dot');
    if (dot) dot.hidden = !fresh;
    const prog = progress();
    btn.setAttribute('aria-label', (fresh ? 'Picnic note from ' + name + ' is waiting.' : 'Picnic note from ' + name + '.') +
      ' ' + prog.n + ' of ' + prog.total + ' picnic blankets. Press to read it.');
  }
  function paintBook(current) {
    const box = document.getElementById('blanketBook'); if (!box) return;
    box.innerHTML = '';
    (window.EF_FAMILIES ? EF_FAMILIES.list : []).forEach(f => {
      const entry = store.families[f.id];
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'blanket-chip' + (entry ? ' have' : '') + (entry && entry.crowned ? ' crowned' : '') + (f.id === current ? ' on' : '');
      b.dataset.family = f.id;
      const em = document.createElement('span'); em.setAttribute('aria-hidden', 'true'); em.textContent = f.emoji;
      const label = document.createElement('b'); label.textContent = f.name;
      b.append(em, label);
      if (entry && entry.crowned) {
        const c = document.createElement('span'); c.className = 'blanket-mini'; c.setAttribute('aria-hidden', 'true'); c.textContent = '👑';
        b.append(c);
      }
      const days = entry ? entry.n : 0;
      b.setAttribute('aria-label', entry
        ? f.name + ' picnic blanket, picnicked ' + days + (days === 1 ? ' day' : ' days') + (entry.crowned ? ', family complete' : '')
        : f.name + ' picnic blanket, not yet');
      box.appendChild(b);
    });
  }
  function show(fam) {
    showing = fam || '';
    const entry = fam && store.families[fam];
    const art = document.getElementById('blanketArt');
    const crown = document.getElementById('blanketCrown');
    const ps = document.getElementById('blanketPs');
    const paper = document.querySelector('#blanket .blanket-paper');
    if (paper) paper.classList.toggle('december', isDecember());
    if (!entry) {
      if (art) art.innerHTML = '';
      document.getElementById('blanketFrom').textContent = 'A blanket is waiting';
      document.getElementById('blanketFam').textContent = famEmoji(fam) + ' ' + famName(fam);
      document.getElementById('blanketLine').textContent = 'Picnic with 3 ' + famName(fam) + ' friends and they will leave a note on this blanket.';
      crown.hidden = true; crown.textContent = '';
      ps.hidden = true; ps.textContent = '';
    } else {
      const e = D.byId[entry.friend];
      if (art) art.innerHTML = e && ART ? ART.render(e, { label: false }) : '';
      const name = displayName(entry.friend);
      document.getElementById('blanketFrom').textContent = 'A note from ' + name;
      document.getElementById('blanketFam').textContent = famEmoji(fam) + ' ' + famName(fam);
      document.getElementById('blanketLine').textContent = body(fam, entry.friend, entry.line);
      if (entry.crowned) { crown.hidden = false; crown.textContent = crownLine(fam); }
      else { crown.hidden = true; crown.textContent = ''; }
      const cocoa = cocoaLine();
      ps.hidden = !cocoa; ps.textContent = cocoa;
    }
    const prog = progress();
    document.getElementById('blanketProgress').textContent = prog.full
      ? '🧺 Every family has picnicked! The big blanket is full.'
      : '🧺 ' + prog.n + ' of ' + prog.total + ' picnic blankets';
    const said = entry
      ? 'Picnic note from ' + displayName(entry.friend) + '. ' + body(fam, entry.friend, entry.line) + (entry.crowned ? ' ' + crownLine(fam) : '') + (cocoaLine() ? ' ' + cocoaLine() : '')
      : 'A blanket is waiting for ' + famName(fam) + '.';
    document.getElementById('blanket').setAttribute('aria-label', said);
    paintBook(fam);
  }
  function open(fam) {
    const id = (fam && store.families[fam] && fam) || store.latest;
    if (!id || !store.families[id]) return null;
    if (!store.families[id].seen) { store.families[id].seen = true; save(); }
    show(id); paintBtn();
    const modal = document.getElementById('blanket');
    if (modal.hidden) G.ui.openModal('blanket');
    const entry = store.families[id];
    try { G.ui.announce(document.getElementById('blanket').getAttribute('aria-label')); } catch (e) { /* ignore */ }
    document.dispatchEvent(new CustomEvent('ef:blanket', { detail: { state: 'open', family: id, friend: entry.friend, crowned: !!entry.crowned, december: isDecember(), n: entry.n } }));
    return id;
  }
  function remember(fam) {
    if (!knownFam(fam) || !LINES[fam]) return null;
    const ids = onBoard(fam);
    if (ids.length < 3) return null;
    const day = today();
    const friend = pickFriend(fam, ids, day);
    if (!friend) return null;
    const line = seeded(day + ':' + friend + ':note') % linesFor(fam).length;
    const prev = store.families[fam];
    const crowned = isCrowned(fam);
    const same = !!(prev && prev.day === day && prev.friend === friend && prev.line === line && !!prev.crowned === crowned);
    const wasFull = progress().full;
    const entry = {
      n: prev && prev.day === day ? prev.n : Math.min(10000, ((prev && prev.n) || 0) + 1),
      day, friend, line, crowned,
      seen: same ? !!prev.seen : false
    };
    store.families[fam] = entry;
    store.latest = fam;
    save();
    paintBtn();
    if (!wasFull && progress().full) {
      try { if (!(G.isCalm && G.isCalm())) G.ui.confetti(28); } catch (e) { /* ignore */ }
      try { G.ui.toast('Every family has picnicked! 🧺', 2800); } catch (e) { /* ignore */ }
    }
    try { G.ui.announce(famName(fam) + ' left a picnic note.'); } catch (e) { /* ignore */ }
    document.dispatchEvent(new CustomEvent('ef:blanket', { detail: { state: 'saved', family: fam, friend, crowned, december: isDecember(), n: entry.n } }));
    if (btn && !document.getElementById('blanket').hidden) show(fam);
    return Object.assign({ family: fam }, entry);
  }
  function init() {
    G = window.EF_GAME;
    if (!G || !window.EF_FAMILIES || !document.getElementById('board') || !document.getElementById('blanket')) return;
    store = load();
    btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'blanket-btn'; btn.id = 'blanketBtn'; btn.hidden = true;
    btn.innerHTML = '<span class="blanket-seal" aria-hidden="true">📝</span><span class="blanket-lbl">Note</span><i class="blanket-dot" aria-hidden="true"></i>';
    document.getElementById('board').appendChild(btn);
    btn.addEventListener('pointerdown', ev => ev.stopPropagation());
    btn.addEventListener('click', ev => { ev.stopPropagation(); try { window.EF_AUDIO && window.EF_AUDIO.unlock && window.EF_AUDIO.unlock(); } catch (e) { /* ignore */ } open(); });
    document.getElementById('blanketBook').addEventListener('click', ev => {
      const chip = ev.target.closest('.blanket-chip'); if (!chip) return;
      show(chip.dataset.family);
    });
    document.addEventListener('ef:picnic', ev => { const fam = ev.detail && ev.detail.family; if (fam) remember(fam); });
    paintBtn();
    window.EF_BLANKET = {
      get: () => ({ latest: store.latest, families: JSON.parse(JSON.stringify(store.families)) }),
      open, remember, pickFriend, body, displayName, crownLine, cocoaLine,
      lines: fam => linesFor(fam).slice(), families: () => Object.keys(LINES),
      isDecember, setNow: d => { clock = d == null || d === '' ? null : (parseDay(d) || null); paintBtn(); },
      progress, onBoard
    };
  }
  if (window.EF_GAME) init(); else document.addEventListener('ef:ready', init, { once: true });
})();
