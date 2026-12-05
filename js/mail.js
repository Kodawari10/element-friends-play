/* Element Friends — 📬 Daily letter: once a day, a friend you've already met writes you a little note.
   Stored under its own key, so the main save (friends, nicknames, badges) is never changed. Offline. */
(function () {
  'use strict';
  const KEY = 'element-friends-mail-v1';
  const D = window.EF_DATA, ART = window.EF_ART;
  const LINES = {
    nature: [
      'Pebble report: the ground is extra cozy today. {name} saved you a sunny patch. 🌍',
      '{name} here! The puddles are sparkly. Come mix with me? 💧',
      'A warm stone, just for you. {name} says today is for little discoveries. 🪨'
    ],
    weather: [
      '{name} tucked a sunbeam in this letter. Open the playfield and let it land! ☀️',
      'Breeze delivery! {name} hopes you visit before the clouds get sleepy. ☁️',
      'The sky is doing a soft show today. {name} saved you a front-row puff. 🌈'
    ],
    space: [
      '{name} wished on a star and it pointed right at you. ⭐',
      'Moon mail! {name} says you glow even on quiet days. 🌙',
      'A tiny comet waved. {name} waved back for both of you. ☄️'
    ],
    plants: [
      'A sprout says hello. {name} saved you the sunny spot in the garden. 🌱',
      '{name} picked you an imaginary flower. It smells like a good day. 🌸',
      'Leaves are whispering your name. {name} told them to be gentle. 🍃'
    ],
    animals: [
      'Paw-five! {name} kept the comfiest spot warm for you. 🐾',
      '{name} practiced a hello all morning. It goes: hi hi hi! 💕',
      'Snack scout {name} reports the day is soft and friendly. Come sit. 🐾'
    ],
    treats: [
      '{name} baked you a smile. Come have a bite of today! 🍪',
      'Sweet note from {name}: you make ordinary days taste better. 🍡',
      '{name} set out an extra cushion and an imaginary cocoa. ☕'
    ],
    home: [
      'The kettle is on. {name} fluffed a cushion with your name on it. 🏠',
      '{name} lit a tiny lamp so the playfield feels like home. 🕯️',
      'The door is open and socks are optional. {name} is waiting with a cozy hello. 🏡'
    ],
    music: [
      '{name} hummed a tiny tune all morning, just for you. 🎵',
      'A little bell says ding, thinking of you. Love, {name}. 🔔',
      '{name} wrote you four notes: la, la, la, hi. 🎶'
    ],
    sparkles: [
      '{name} found a shiny pebble and thought of you. 💎',
      'Sparkle mail! {name} says you already shine, this is just a reminder. ✨',
      '{name} polished a tiny gem of a day and left it here. 💍'
    ],
    magic: [
      'A little sparkle landed on your name. {name} says today is for wonder. ✨',
      '{name} cast a very small spell: may your mixes be kind. 🪄',
      'Wish received. {name} is keeping it safe until you visit. 🌟'
    ]
  };
  let G, store, btn, clock = null;
  function parseDay(d) {
    if (d instanceof Date && !isNaN(d.getTime())) return d;
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(d || ''));
    return m ? new Date(+m[1], +m[2] - 1, +m[3], 12, 0, 0) : null;
  }
  function isDecember(d) {
    const x = d == null || d === '' ? (clock || new Date()) : parseDay(d);
    return !!(x && x.getMonth() === 11);
  }
  function cocoaLine(id) {
    return isDecember() ? 'P.S. ' + displayName(id) + ' tucked a December cocoa beside this letter. Sip it slow. ☕' : '';
  }
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const today = () => (G && G.todayKey ? G.todayKey() : '');
  function seeded(str) { let h = 2166136261; for (const c of String(str)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; }
  const blank = () => ({ day: '', friend: '', line: 0, heart: false, opened: false, count: 0, last: '' });
  function load() {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!v || typeof v !== 'object' || Array.isArray(v)) return blank();
      const n = x => (Number.isFinite(+x) && +x >= 0 ? Math.min(1e6, Math.floor(+x)) : 0);
      const day = typeof v.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v.day) ? v.day : '';
      return {
        day, friend: typeof v.friend === 'string' ? v.friend : '', line: n(v.line),
        heart: !!v.heart, opened: !!v.opened, count: n(v.count), last: typeof v.last === 'string' ? v.last : ''
      };
    } catch (e) { return blank(); }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* ignore */ } }
  function familyOf(id) { return (window.EF_FAMILIES && EF_FAMILIES.family(id)) || 'magic'; }
  function linesFor(id) { const fam = familyOf(id); return { fam, lines: LINES[fam] || LINES.magic }; }
  function pick(date, ids, last) {
    const found = [...ids].filter(id => D.byId[id]);
    const fancy = found.filter(id => !D.byId[id].base);
    let pool = (fancy.length ? fancy : found).slice().sort();
    if (last && pool.length > 1) { const rest = pool.filter(id => id !== last); if (rest.length) pool = rest; }
    if (!pool.length) return null;
    return pool[Math.floor(seeded(date + ':mail') * pool.length)];
  }
  function displayName(id) {
    const e = D.byId[id]; if (!e) return 'a friend';
    const nick = G && G.nickOf && G.nickOf(id);
    return nick ? nick + ' the ' + e.name : e.name;
  }
  function bodyText(id, line) {
    const { lines } = linesFor(id);
    const text = lines[Math.min(Math.max(line | 0, 0), lines.length - 1)] || lines[0];
    return text.split('{name}').join(displayName(id));
  }
  function ensure() {
    const day = today();
    const valid = store.day === day && D.byId[store.friend] && G.found.has(store.friend);
    if (valid) {
      const { lines } = linesFor(store.friend);
      if (store.line >= lines.length) store.line = 0;
      return store;
    }
    const last = store.day && store.day !== day && store.friend ? store.friend : (store.last || '');
    const friend = pick(day, G.found, last);
    if (!friend) { store = Object.assign(blank(), { count: store.count || 0, last }); save(); return store; }
    const { lines } = linesFor(friend);
    store = { day, friend, line: Math.floor(seeded(day + ':' + friend + ':line') * lines.length), heart: false, opened: false, count: store.count || 0, last: last || '' };
    save();
    return store;
  }
  function paintBtn() {
    if (!btn) return;
    const ready = !!(store.friend && D.byId[store.friend]);
    btn.hidden = !ready;
    if (!ready) return;
    const fresh = !store.opened, name = displayName(store.friend);
    btn.classList.toggle('fresh', fresh);
    btn.classList.toggle('read', !fresh);
    btn.innerHTML = '<span class="mail-seal" aria-hidden="true">📬</span><span class="mail-lbl">' + (fresh ? 'Letter' : 'Read') + '</span>' +
      (fresh ? '<i class="mail-dot" aria-hidden="true"></i>' : '');
    btn.setAttribute('aria-label', fresh
      ? "Today's letter from " + name + ' is waiting. Press to read it.'
      : "Today's letter from " + name + '. ' + (store.heart ? 'You already sent a heart back.' : 'Press to read it again.'));
  }
  function paintLetter() {
    const id = store.friend, e = D.byId[id]; if (!e) return;
    const fam = familyOf(id), name = displayName(id);
    const meta = window.EF_FAMILIES;
    document.getElementById('mailArt').innerHTML = ART.render(e, { label: false });
    document.getElementById('mailFrom').textContent = 'A letter from ' + name;
    document.getElementById('mailFam').textContent = (meta ? meta.emoji(fam) + ' ' + meta.name(fam) : fam);
    document.getElementById('mailLine').textContent = bodyText(id, store.line);
    const ps = document.getElementById('mailPs'), cocoa = cocoaLine(id);
    if (ps) { ps.hidden = !cocoa; ps.textContent = cocoa; }
    const paper = document.querySelector('#mail .mail-paper');
    if (paper) paper.classList.toggle('december', !!cocoa);
    const n = store.count, read = n === 1 ? 'Your first letter!' : "You've read " + n + ' letters.';
    document.getElementById('mailNext').textContent = read + ' A new one arrives tomorrow.';
    const b = document.getElementById('mailHeart');
    b.disabled = !!store.heart;
    b.textContent = store.heart ? 'Heart sent! They are blushing 💗' : 'Send a heart back 💗';
    b.setAttribute('aria-label', store.heart ? 'Heart sent to ' + name : 'Send a heart back to ' + name);
    const sheet = document.getElementById('mail');
    sheet.setAttribute('aria-label', 'Letter from ' + name + '. ' + bodyText(id, store.line) + (cocoa ? ' ' + cocoa : ''));
  }
  function open() {
    ensure(); paintBtn();
    if (!store.friend || !D.byId[store.friend]) return null;
    if (!store.opened) { store.opened = true; store.count = (store.count || 0) + 1; save(); }
    paintLetter(); paintBtn();
    const modal = document.getElementById('mail');
    if (modal.hidden) G.ui.openModal('mail');
    const fam = familyOf(store.friend);
    const cocoa = cocoaLine(store.friend);
    const said = 'Letter from ' + displayName(store.friend) + '. ' + bodyText(store.friend, store.line) + (cocoa ? ' ' + cocoa : '');
    G.ui.announce(said);
    document.dispatchEvent(new CustomEvent('ef:mail', { detail: { state: 'open', id: store.friend, day: store.day, family: fam, count: store.count, heart: !!store.heart } }));
    setTimeout(() => { const h = document.getElementById('mailHeart'); if (h && !modal.hidden) h.focus({ preventScroll: true }); }, 40);
    return store.friend;
  }
  function heart() {
    if (document.getElementById('mail').hidden) return false;
    if (!store.friend || store.heart || !D.byId[store.friend]) return false;
    store.heart = true; save(); paintLetter(); paintBtn();
    try { if (!G.isCalm()) G.ui.confetti(18); } catch (e) { /* ignore */ }
    try { window.EF_AUDIO && window.EF_AUDIO.play('fave'); } catch (e) { /* ignore */ }
    const name = displayName(store.friend);
    G.ui.toast(name + ' felt that! 💗', 2600);
    G.ui.announce(name + ' felt your heart.');
    document.dispatchEvent(new CustomEvent('ef:mail', { detail: { state: 'heart', id: store.friend, day: store.day, family: familyOf(store.friend), count: store.count } }));
    return true;
  }
  function init() {
    G = window.EF_GAME; if (!G || !document.getElementById('mail')) return;
    store = load(); ensure();
    btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'mail-btn'; btn.id = 'mailBtn';
    document.getElementById('board').appendChild(btn);
    btn.addEventListener('pointerdown', ev => ev.stopPropagation());
    btn.addEventListener('click', () => { try { window.EF_AUDIO && window.EF_AUDIO.unlock && window.EF_AUDIO.unlock(); } catch (e) { /* ignore */ } open(); });
    document.getElementById('mailHeart').addEventListener('click', heart);
    paintBtn();
    document.addEventListener('visibilitychange', () => { if (!document.hidden && document.getElementById('mail').hidden) { ensure(); paintBtn(); } });
    setInterval(() => { if (store.day !== today() && document.getElementById('mail').hidden) { ensure(); paintBtn(); } }, 60000);
    window.EF_MAIL = {
      get: () => Object.assign({}, store), open, heart, pick, body: bodyText, displayName,
      familyOf, lines: fam => (LINES[fam] || []).slice(), families: () => Object.keys(LINES),
      isDecember, cocoaLine, setNow: d => { clock = d == null || d === '' ? null : (parseDay(d) || null); }
    };
  }
  if (window.EF_GAME) init(); else document.addEventListener('ef:ready', init, { once: true });
})();
