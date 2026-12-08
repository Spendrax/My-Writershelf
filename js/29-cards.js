'use strict';
// CHARACTERS & NOTES — cards for each book: its characters, places and ideas, each with a name, notes and a
// picture if you like. Open them from the book card or with 🗂 while you write. They're kept with the book
// (b.cards), so they're in your backups too; pictures are made small (240 px) to keep the backup light.

const KINDS = { character: ['👤', 'Characters', 'Character'], place: ['📍', 'Places', 'Place'], idea: ['💡', 'Ideas', 'Idea'] };
let cardsOf = null; // the book whose cards are open
let cardFilter = '';
let cardEdit = null; // the card in the form ({} for a new one)

function openCards(b) {
  cardsOf = b;
  $('#kTitle').textContent = b.title;
  showTab('cards'); // 36-plot.js: the notes cards first
  showList();
  if (!$('#dlgCards').open) $('#dlgCards').showModal();
}

function showList() {
  if (!$('#kTabs .on[data-tab="cards"]')) return; // another tab is shown
  $('#kShow').hidden = false;
  $('#kForm').hidden = true;
  const cards = cardsOf.cards || [];
  $('#kFilter').innerHTML =
    `<button data-k=""${!cardFilter ? ' class="on"' : ''}>All</button>` +
    Object.entries(KINDS).reduce((h, [k, [icon, many]]) => h + `<button data-k="${k}"${cardFilter === k ? ' class="on"' : ''}>${icon} ${many}</button>`, '');
  const shown = cards.reduce((h, c) => {
    if (cardFilter && c.kind !== cardFilter) return h;
    const face = c.pic ? `<img src="${c.pic}" alt="">` : `<i>${KINDS[c.kind]?.[0] || '💡'}</i>`;
    return h + `<button class="kcard" data-id="${c.id}">${face}<span><b>${esc(c.name)}</b><small>${esc(c.text)}</small></span></button>`;
  }, '');
  $('#kList').innerHTML = shown || `<p class="dim">${cards.length ? 'None of this kind yet.' : 'Keep your characters, places and ideas here, so they’re always at hand while you write.'}</p>`;
}

function showForm(card) {
  cardEdit = card;
  $('#kShow').hidden = true;
  $('#kForm').hidden = false;
  cardEdit.kind ||= cardFilter || 'character';
  drawKind();
  $('#kName').value = card.name || '';
  $('#kText').value = card.text || '';
  drawPic(card.pic);
  $('#kDel').hidden = !card.id;
  $('#kName').focus();
}

const drawKind = () =>
  ($('#kKind').innerHTML = Object.entries(KINDS).reduce((h, [k, [icon, , one]]) => h + `<button type="button" data-k="${k}"${cardEdit.kind === k ? ' class="on"' : ''}>${icon} ${one}</button>`, ''));

function drawPic(pic) {
  $('#kPic').src = pic || '';
  $('#kPic').hidden = !pic;
  $('#kNoPic').hidden = !pic;
  $('#kForm').dataset.pic = pic || '';
}

// A picture, made small: at most 240 px on its longest side
async function smallPicture(file) {
  const img = await createImageBitmap(file);
  const k = Math.min(1, 240 / Math.max(img.width, img.height));
  const c = Object.assign(document.createElement('canvas'), { width: Math.round(img.width * k), height: Math.round(img.height * k) });
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.8);
}

$('#kFilter').onclick = (e) => {
  const k = e.target.closest('[data-k]');
  if (!k) return;
  cardFilter = k.dataset.k;
  showList();
};
$('#kList').onclick = (e) => {
  const id = e.target.closest('[data-id]')?.dataset.id;
  if (id) showForm({ ...cardsOf.cards.find((c) => c.id === id) });
};
$('#kAdd').onclick = () => showForm({});
$('#kKind').onclick = (e) => {
  const k = e.target.closest('[data-k]');
  if (!k) return;
  cardEdit.kind = k.dataset.k;
  drawKind();
};
$('#kFile').onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    drawPic(await smallPicture(file));
  } catch {
    toast('Couldn’t read this picture');
  }
};
$('#kNoPic').onclick = () => drawPic('');
$('#kBack').onclick = showList;

$('#kForm').onsubmit = (e) => {
  e.preventDefault();
  const card = { ...cardEdit, id: cardEdit.id || uid(), name: $('#kName').value.trim(), text: $('#kText').value.trim(), pic: $('#kForm').dataset.pic };
  if (!card.name) return;
  const cards = cardsOf.cards || [];
  if (!cards.some((c) => c.id === card.id)) emit('card'); // a weekly quest (42-quests.js)
  cardsOf.cards = cards.some((c) => c.id === card.id) ? cards.map((c) => (c.id === card.id ? card : c)) : cards.concat(card);
  cardsOf.updated = Date.now();
  save();
  showList();
};
$('#kDel').onclick = () => {
  if (!confirm(tr('Delete this card?'))) return;
  cardsOf.cards = cardsOf.cards.reduce((l, c) => (c.id === cardEdit.id ? l : l.concat(c)), []);
  save();
  showList();
};

// 🗂 while writing: the cards of the book that's open
$('#wCards').onclick = () => writing && openCards(writing.b);
