'use strict';
// NAME IDEAS — 🎲 in a book's notes: names for characters or places in a style you pick, made from sounds that
// fit together. Tap one to start a card with it (29-cards.js); 🎲 again for new ones.

const NAME_STYLES = {
  fantasy: { label: 'Fantasy', start: ['Ar', 'Bel', 'Cal', 'Dar', 'El', 'Fen', 'Gal', 'Ka', 'Lor', 'Mor', 'Ny', 'Ser', 'Tha', 'Vel', 'Zan'], mid: ['a', 'e', 'i', 'o', 'ya', 'ri', 'la', 'en', 'ar', ''], end: ['dor', 'wen', 'ric', 'mir', 'ra', 'th', 'ion', 'is', 'eth', 'an'], place: ['hold', 'mere', 'fell', 'gard', 'reach', 'vale', 'spire'] },
  elvish: { label: 'Elvish', start: ['Ae', 'Cel', 'Eä', 'Fi', 'Gil', 'Ith', 'Lae', 'Mel', 'Nim', 'Sil', 'Tir', 'Yse'], mid: ['a', 'e', 'i', 'ie', 'ae', 'li', 'ra', 'ne'], end: ['wen', 'riel', 'dil', 'las', 'thir', 'ndë', 'ion', 'iel'], place: ['ost', 'ondë', 'lindë', 'mar', 'dor', 'lóte'] },
  nordic: { label: 'Nordic', start: ['As', 'Bjor', 'Dag', 'Ei', 'Frey', 'Gun', 'Hal', 'Ing', 'Kol', 'Rag', 'Sig', 'Thor', 'Ulf', 'Vig'], mid: ['', 'a', 'i', 'e'], end: ['rid', 'nar', 'mund', 'dis', 'ulf', 'grim', 'hild', 'vald', 'ra', 'stein'], place: ['heim', 'fjord', 'vik', 'by', 'dal', 'holm'] },
  french: { label: 'French', start: ['Am', 'Bé', 'Cl', 'Dé', 'Él', 'Fl', 'Gu', 'Hé', 'Jos', 'Lou', 'Mar', 'Rom', 'Sol', 'Val'], mid: ['a', 'e', 'i', 'é', 'eu', 'ou', 'an', 'in', ''], end: ['ine', 'ette', 'ien', 'ard', 'ence', 'elle', 'ais', 'on', 'ie', 'oise'], place: ['-sur-Mer', 'ville', 'mont', 'court', '-les-Bains', 'val'] },
  oldenglish: { label: 'Old English', start: ['Al', 'Ber', 'Cyn', 'Ead', 'Ælf', 'God', 'Her', 'Os', 'Wil', 'Wyn', 'Æth', 'Sig'], mid: ['', 'e', 'a', 'i'], end: ['ric', 'wine', 'gyth', 'wulf', 'stan', 'helm', 'red', 'burh', 'flæd', 'mund'], place: ['ham', 'ton', 'ford', 'bury', 'wick', 'ley', 'stow'] },
  scifi: { label: 'Science fiction', start: ['Ax', 'Cy', 'Dex', 'Ez', 'Ix', 'Jax', 'Kai', 'Lyr', 'Nova', 'Ory', 'Qu', 'Rhe', 'Tal', 'Vex', 'Zy'], mid: ['', 'a', 'o', 'i', 'ra', 'en'], end: ['on', 'ix', 'ar', 'eon', 'is', 'us', 'a', 'yn', 'ex'], place: [' Prime', ' IV', ' Station', '-9', ' Reach', ' Colony'] },
};

const pick = (list) => list[Math.floor(Math.random() * list.length)];

function makeName(style, place) {
  const s = NAME_STYLES[style];
  const name = pick(s.start) + pick(s.mid) + pick(s.end);
  return place ? name.replace(/[aeiouyéë]+$/i, '') + pick(s.place) : name;
}

function drawNames() {
  const box = $('#kNameBox');
  const style = box.dataset.style || 'fantasy';
  const place = box.dataset.place === '1';
  const names = [...new Set(Array.from({ length: 14 }, () => makeName(style, place)))].slice(0, 10);
  box.innerHTML =
    `<div class="seg">${Object.entries(NAME_STYLES).reduce((h, [k, s]) => h + `<button type="button" data-style="${k}"${k === style ? ' class="on"' : ''}>${s.label}</button>`, '')}</div>` +
    `<div class="seg"><button type="button" data-place="0"${place ? '' : ' class="on"'}>👤 Characters</button><button type="button" data-place="1"${place ? ' class="on"' : ''}>📍 Places</button></div>` +
    `<div class="chips names">${names.reduce((h, n) => h + `<button type="button" class="chip" data-name="${esc(n)}">${esc(n)}</button>`, '')}</div>` +
    '<button type="button" class="btn ghost wide" data-again>🎲 More names</button>';
}

$('#kNames').onclick = () => {
  $('#kNameBox').hidden = !$('#kNameBox').hidden;
  if (!$('#kNameBox').hidden) drawNames();
};

$('#kNameBox').onclick = (e) => {
  const t = e.target.closest('button');
  if (!t) return;
  if (t.dataset.style) $('#kNameBox').dataset.style = t.dataset.style;
  if (t.dataset.place) $('#kNameBox').dataset.place = t.dataset.place;
  if (t.dataset.name) {
    $('#kNameBox').hidden = true;
    return showForm({ name: t.dataset.name, kind: $('#kNameBox').dataset.place === '1' ? 'place' : 'character' }); // 29-cards.js
  }
  drawNames();
};
