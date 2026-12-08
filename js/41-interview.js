'use strict';
// CHARACTER INTERVIEWS — on a character's card (29-cards.js): 🎤 Interview. Your buddy asks your character
// questions (one at a time, in a random order) and your answers go on the card (card.qa = [{ q, a }]), so
// you get to know them. Ask again later: it picks the questions not answered yet first.

const QUESTIONS = [
  'What are you most afraid of?',
  'What secret have you never told anyone?',
  'What’s your favourite food?',
  'What do you want more than anything?',
  'Who do you trust the most?',
  'What does your room look like?',
  'What makes you laugh?',
  'What’s your earliest memory?',
  'What would you never do, even to save yourself?',
  'What’s in your pockets right now?',
  'Who was your first friend?',
  'What do you do when you’re angry?',
  'What’s your biggest regret?',
  'How do you take your tea or coffee?',
  'What would your enemies say about you?',
  'What do you dream about at night?',
  'What’s the bravest thing you’ve done?',
  'What lie do you tell yourself?',
  'Where do you go when you need to be alone?',
  'What would you save from a fire?',
  'What do people get wrong about you?',
  'What song or sound reminds you of home?',
  'What are you good at that nobody knows?',
  'How do you want to be remembered?',
];

let talkingTo = null; // the card being interviewed
let asking = ''; // the question shown

$('#kForm .kpic').insertAdjacentHTML(
  'afterend',
  '<button type="button" id="kTalk" class="btn ghost wide">🎤 Interview this character</button><div id="kQA" class="qa"></div>',
);
document.body.insertAdjacentHTML(
  'beforeend',
  `<dialog id="dlgInterview" class="sheet">
    <div class="sheet-h"><h2 id="iWho"></h2><button class="x" data-close aria-label="Close">✕</button></div>
    <div class="ask"><div id="iPet" class="mini-pet" aria-hidden="true"></div><p id="iQ" class="bubble-q"></p></div>
    <textarea id="iA" rows="5" placeholder="Answer as your character…"></textarea>
    <div class="row2"><button type="button" class="btn ghost" id="iSkip">Another question</button><button type="button" class="btn primary" id="iSave">Save answer</button></div>
  </dialog>`,
);

// The answers so far, on the card's form
function drawQA(card) {
  $('#kQA').innerHTML = (card.qa || []).reduce((h, x) => h + `<p><b>${esc(tr(x.q))}</b><br><span class="mine">${esc(x.a)}</span></p>`, '');
}

function nextQuestion() {
  const done = new Set((talkingTo.qa || []).map((x) => x.q));
  const fresh = QUESTIONS.filter((q) => !done.has(q) && q !== asking);
  const pool = fresh.length ? fresh : QUESTIONS.filter((q) => q !== asking);
  asking = pool[Math.floor(Math.random() * pool.length)];
  $('#iQ').textContent = tr(asking);
  $('#iA').value = (talkingTo.qa || []).find((x) => x.q === asking)?.a || '';
}

$('#kTalk').onclick = () => {
  const card = cardsOf.cards?.find((c) => c.id === cardEdit.id);
  if (!card) return toast('Save the card first');
  talkingTo = card;
  $('#iWho').textContent = `🎤 ${card.name}`;
  $('#iPet').innerHTML = $('#petArt')?.innerHTML || '🐾'; // your buddy asks
  nextQuestion();
  $('#dlgInterview').showModal();
};
$('#iSkip').onclick = nextQuestion;
$('#iSave').onclick = () => {
  const a = $('#iA').value.trim();
  if (!a) return nextQuestion();
  talkingTo.qa = (talkingTo.qa || []).filter((x) => x.q !== asking).concat({ q: asking, a });
  cardsOf.updated = Date.now();
  save();
  emit('interview'); // a weekly quest (42-quests.js)
  drawQA(talkingTo);
  nextQuestion();
};

// The card's form shows the interview for characters only
const oldShowForm = showForm;
showForm = (card) => {
  oldShowForm(card);
  $('#kTalk').hidden = (cardEdit.kind || 'character') !== 'character';
  drawQA(card);
};
$('#kKind').addEventListener('click', () => ($('#kTalk').hidden = cardEdit.kind !== 'character'));
// the answers stay with the card when it's saved
const oldSubmit = $('#kForm').onsubmit;
$('#kForm').onsubmit = (e) => {
  cardEdit.qa = cardsOf.cards?.find((c) => c.id === cardEdit.id)?.qa || cardEdit.qa;
  oldSubmit(e);
};
