'use strict';
// THE MOOD BOARD — 🎨 in a book's notebook: pictures, colours and quotes for the book's atmosphere, pinned on
// a cork board, a little crooked. Tap ✕ on one to take it off.
// Kept with the book: b.mood = [{ id, kind: 'pic' | 'colour' | 'quote', value, tilt }]. Pictures are made
// small (320 px) so the books still fit on the phone; at most MOOD_PICS of them.

const MOOD_PICS = 12;

const moodOf = (b) => (b.mood ||= []);
function addMood(kind, value) {
  moodOf(cardsOf).push({ id: uid(), kind, value, tilt: Math.round((Math.random() * 6 - 3) * 10) / 10 });
  cardsOf.updated = Date.now();
  save();
  drawMood();
}

function drawMood() {
  const items = moodOf(cardsOf);
  $('#oShow').innerHTML = `
    <div class="maptools">
      <label class="btn ghost">🖼 <span>Picture</span><input type="file" accept="image/*" id="oPic" hidden></label>
      <label class="btn ghost">🎨 <span>Colour</span><input type="color" id="oColour" value="#7a4e8c"></label>
      <button type="button" class="btn ghost" data-quote>❝ <span>Quote</span></button>
    </div>
    <div class="cork">${items.reduce((h, it) => {
      const inner =
        it.kind === 'pic'
          ? `<img src="${it.value}" alt="">`
          : it.kind === 'colour'
            ? `<span class="swatch" style="background:${esc(it.value)}"></span><small>${esc(it.value)}</small>`
            : `<q class="mine">${esc(it.value)}</q>`;
      return h + `<div class="mood ${it.kind}" style="transform:rotate(${it.tilt}deg)">${inner}<button type="button" data-unpin="${it.id}" aria-label="Remove">✕</button></div>`;
    }, '')}</div>
    ${items.length ? '' : '<p class="dim">Pictures, colours and words that feel like your book.</p>'}`;
}

$('#oShow').addEventListener('change', async (e) => {
  if (e.target.id === 'oColour') return addMood('colour', e.target.value);
  if (e.target.id !== 'oPic' || !e.target.files[0]) return;
  if (moodOf(cardsOf).filter((x) => x.kind === 'pic').length >= MOOD_PICS) return toast('The board is full of pictures: take one off first');
  try {
    const img = await createImageBitmap(e.target.files[0]);
    const k = Math.min(1, 320 / Math.max(img.width, img.height));
    const c = Object.assign(document.createElement('canvas'), { width: Math.round(img.width * k), height: Math.round(img.height * k) });
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    addMood('pic', c.toDataURL('image/jpeg', 0.72));
  } catch {
    toast('Couldn’t read this picture');
  }
});
$('#oShow').addEventListener('click', (e) => {
  if (e.target.closest('[data-quote]')) {
    const q = prompt(tr('A quote, a line, a word for this book'))?.trim();
    if (q) addMood('quote', q.slice(0, 200));
    return;
  }
  const id = e.target.closest('[data-unpin]')?.dataset.unpin;
  if (!id) return;
  cardsOf.mood = moodOf(cardsOf).filter((x) => x.id !== id);
  save();
  drawMood();
});
