'use strict';
// THE STORY'S MAP — 🗺 in a book's notebook: an old parchment where you pin your places and characters, drag
// them where they belong, and join them with paths. Tap a pin to name it, change its sign or remove it; with
// 🔗 Path on, tap two pins to join them (or to undo a path).
// Kept with the book: b.map = { pins: [{ id, x, y, label, icon }] (x, y in % of the map), paths: [[id, id]] }.

const PIN_ICONS = ['📍', '🏰', '🏠', '🌲', '⛰️', '🌊', '🏝️', '🕳️', '⚔️', '🗝️', '💀', '⭐', '👤', '❤️'];
let linking = null; // with 🔗 Path on: '' (waiting for a first pin) or the first pin's id
let pinEdit = null; // the pin in the little form under the map

const mapOf = (b) => (b.map ||= { pins: [], paths: [] });
function keepMap() {
  cardsOf.updated = Date.now();
  save();
  drawMap();
}

function drawMap() {
  const m = mapOf(cardsOf);
  const at = (id) => m.pins.find((p) => p.id === id);
  $('#mShow').innerHTML = `
    <div class="maptools"><button type="button" class="btn ghost" data-addpin>📍 <span>Add a pin</span></button><button type="button" class="btn ghost${linking != null ? ' on' : ''}" data-link>🔗 <span>Path</span></button></div>
    ${linking != null ? `<p class="dim small">${linking ? 'Now tap the pin to join it to' : 'Tap a pin to start a path'}</p>` : ''}
    <div class="map" id="mMap">
      <svg viewBox="0 0 100 125" preserveAspectRatio="none">${m.paths.reduce((h, [a, b]) => {
        const p = at(a);
        const q = at(b);
        return p && q ? h + `<path d="M${p.x} ${p.y * 1.25} Q${(p.x + q.x) / 2 + (q.y - p.y) * 0.15} ${((p.y + q.y) / 2) * 1.25 - (q.x - p.x) * 0.15} ${q.x} ${q.y * 1.25}"/>` : h;
      }, '')}</svg>
      <span class="rose" aria-hidden="true">✵</span>
      ${m.pins.reduce((h, p) => h + `<button type="button" class="pin${linking === p.id ? ' on' : ''}" data-pin="${p.id}" style="left:${p.x}%;top:${p.y}%"><i>${p.icon}</i><b class="mine">${esc(p.label)}</b></button>`, '')}
    </div>
    ${m.pins.length ? '' : '<p class="dim">Add pins for your places and characters, then drag them where they belong.</p>'}
    <form id="mForm" class="mform"${pinEdit ? '' : ' hidden'}>
      <label>Name<input name="label" maxlength="40" list="mNames"></label>
      <datalist id="mNames">${(cardsOf.cards || []).reduce((h, c) => (c.kind !== 'idea' ? h + `<option value="${esc(c.name)}">` : h), '')}</datalist>
      <div class="icons">${PIN_ICONS.reduce((h, i) => h + `<button type="button" data-icon="${i}"${pinEdit?.icon === i ? ' class="on"' : ''}>${i}</button>`, '')}</div>
      <div class="row2"><button type="button" class="btn ghost" data-delpin>Delete</button><button class="btn primary">Done</button></div>
    </form>`;
  if (pinEdit) $('#mForm').elements.label.value = pinEdit.label;
}

$('#mShow').addEventListener('click', (e) => {
  const m = mapOf(cardsOf);
  if (e.target.closest('[data-addpin]')) {
    const pin = { id: uid(), x: 20 + Math.random() * 60, y: 20 + Math.random() * 60, label: '', icon: '📍' };
    m.pins.push(pin);
    pinEdit = pin;
    linking = null;
    keepMap();
    $('#mForm input').focus();
    return;
  }
  if (e.target.closest('[data-link]')) {
    linking = linking == null ? '' : null;
    pinEdit = null;
    return drawMap();
  }
  const icon = e.target.closest('[data-icon]')?.dataset.icon;
  if (icon && pinEdit) {
    pinEdit.icon = icon;
    return keepMap();
  }
  if (e.target.closest('[data-delpin]') && pinEdit) {
    m.pins = m.pins.filter((p) => p !== pinEdit);
    m.paths = m.paths.filter((path) => !path.includes(pinEdit.id));
    pinEdit = null;
    return keepMap();
  }
});

// A pin: dragged to move it, tapped to change it (or, with 🔗 Path on, to join two)
$('#mShow').addEventListener('pointerdown', (e) => {
  const btn = e.target.closest('.pin');
  if (!btn) return;
  const pin = mapOf(cardsOf).pins.find((p) => p.id === btn.dataset.pin);
  const box = $('#mMap').getBoundingClientRect();
  const start = { x: e.clientX, y: e.clientY };
  let moved = false;
  btn.setPointerCapture(e.pointerId);
  btn.onpointermove = (ev) => {
    if (!moved && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) < 6) return;
    moved = true;
    pin.x = Math.min(97, Math.max(3, ((ev.clientX - box.left) / box.width) * 100));
    pin.y = Math.min(97, Math.max(3, ((ev.clientY - box.top) / box.height) * 100));
    btn.style.left = pin.x + '%';
    btn.style.top = pin.y + '%';
  };
  btn.onpointerup = () => {
    btn.onpointermove = btn.onpointerup = null;
    if (moved) return keepMap();
    const m = mapOf(cardsOf);
    if (linking == null) {
      pinEdit = pin;
      return drawMap();
    }
    if (!linking) linking = pin.id;
    else if (linking !== pin.id) {
      const same = (p) => p.includes(linking) && p.includes(pin.id);
      m.paths = m.paths.some(same) ? m.paths.filter((p) => !same(p)) : m.paths.concat([[linking, pin.id]]);
      linking = '';
      return keepMap();
    }
    drawMap();
  };
});

$('#mShow').addEventListener('submit', (e) => {
  e.preventDefault();
  pinEdit.label = e.target.elements.label.value.trim();
  // a name from the notes cards: the pin gets its sign (a person or a place)
  const card = (cardsOf.cards || []).find((c) => c.name === pinEdit.label);
  if (card && pinEdit.icon === '📍' && card.kind === 'character') pinEdit.icon = '👤';
  pinEdit = null;
  keepMap();
});
