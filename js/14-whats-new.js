'use strict';
// WHAT'S NEW — after an important update, a card lists what changed (newest first).
// To announce an update: add an entry at the top of NEWS with the new VERSION.
// Small fixes don't need an entry. The card is also in Settings → "What's new".

const NEWS = [
  {
    v: '1.15',
    items: [
      '\u{1F3A7} Ambient sounds while you write: fireplace, rain, caf\u00e9, forest, summer night',
      '\u{1F3A4} Interview your characters: your buddy asks, the answers go on their card',
      '\u{1F3AF} Weekly quests on the Goals wall, with new decorations for your shelf',
      '\u{1F381} Your year in writing, on the Stats wall',
      '\u{1F5FA} A map of your story\u2019s world and \u{1F3A8} a mood board in each book\u2019s notes',
      '\u{1F4D6} Your buddy reacts to what you write',
    ],
  },
  {
    v: '1.14',
    items: ['\u23F0 Daily reminder at a surprise time: pick two times in Settings, and it comes at a different moment between them each day'],
  },
  {
    v: '1.13',
    items: [
      '\u{1F50A} Read aloud and \u{1F3A4} dictation while you write',
      '\u2713 Spelling and grammar check, with suggestions to tap',
      '\u{1F4AC} Your Google Docs comments: read, reply and resolve them',
      '\u{1F558} Paragraph history: bring back an older version of a paragraph',
      '\u{1F9ED} A plot board and a \u23F3 timeline in each book\u2019s notes',
      '\u{1F3AF} Deadlines: finish your word goal by a date, with the words you need each day',
      '\u{1F4E4} Share a picture of your progress, and \u{1F3B2} name ideas for characters and places',
    ],
  },
  {
    v: '1.12',
    items: [
      '\u{1F58C} More Google Docs tools: colours, links, bullet and numbered lists, alignment, undo and redo',
      '\u{1F50D} Find and replace in the whole book',
      '\u26F6 Focus mode, bigger or smaller text, and a light page to write on',
      '\u{1F5C2} Characters & notes: cards for your characters, places and ideas, with pictures',
      '\u{1F4CA} Book stats (reading time, pages, your most-used words) and your best writing hours',
      '\u2B07 Download a book as text or as an e-book (EPUB)',
    ],
  },
  {
    v: '1.11',
    items: ['\u{1F520} Text size and font: select words, then pick from the Size and Font menus above the text'],
  },
  {
    v: '1.10',
    items: [
      '\u{1F58B} Bold, italic, underline, strikethrough and headings, like in Google Docs: tap a paragraph, select words, use the buttons above the text',
    ],
  },
  {
    v: '1.9',
    items: [
      '\u{1F4DA} A shelf each for the books you\u2019re writing, the ones to improve, the ones to continue later, the dropped ones and the finished ones. Move a book from its card',
      '\u{1F4D6} Books look more like books: the more words, the bigger the book',
    ],
  },
  {
    v: '1.7',
    items: [
      '\u{1F4C5} Words you write in Google Docs now count for the day you wrote them, even if you open the app later',
      '\u{1F514} A daily reminder to write, only on days you haven\u2019t reached your goal (Settings \u2192 Daily reminder)',
    ],
  },
  {
    v: '1.6',
    items: [
      '\u2600\uFE0F The attic follows the time of day: sunbeams and dust by day, glowing lights at night',
      '\u{1F327}\uFE0F Rain on the window, lightning in storms, snow on the sill, and rain sounds (Settings \u2192 Sounds)',
      '\u{1F383} Decorations for the seasons, and a decoration on the shelf for each medal',
      '\u{1F408} Your buddy yawns, stretches, chases butterflies, plays with its yarn, sleeps, says hello, and grows with your words',
      '\u23F1 Writing sprints with a candle, chapters for each book, a writing calendar and an idea of the day',
    ],
  },
  {
    v: '1.5',
    items: [
      '\u{1F4D6} Open and write: read your whole Google Doc in the app, tap a paragraph to change it, and keep writing at the end',
      '\u2600\uFE0F The window shows the real weather outside. Tap it for the temperature',
      '\u{1F495} Play with your buddy: tap it, tap it twice, hold your finger on it to pet it, or tap the floor to call it',
      '\u{1F3A9} Hats for your buddy, won with medals',
    ],
  },
  {
    v: '1.4',
    items: ['\u{1F408} Your buddy jumps up onto the shelves, today\u2019s note and the cards on its own'],
  },
  {
    v: '1.3',
    items: [
      '\u{1F43E} Let go of your buddy above a shelf, today\u2019s note or a card: it lands on it',
      '\u{1F356} Tap the food bowl on the floor: your buddy comes over to eat',
    ],
  },
  {
    v: '1.2',
    items: [
      '\u270B Pick up your buddy and put it down anywhere. Hold it at the side of the screen to carry it to the next wall',
      '\u{1F3A8} Customize shows you what you are changing',
      '\u2B07 An Install button while the app isn\u2019t installed, and a new icon',
    ],
  },
  {
    v: '1.1',
    items: [
      '\u{1F3A8} Customize the attic: string lights, walls, floor, rug and the view from the window',
      '\u{1F43E} Choose your buddy: cat, dog, fox, bunny, bear or mouse, and its fur',
      '\u{1F463} Your buddy walks around and visits the other walls',
    ],
  },
  {
    v: '1.0',
    items: [
      '\u{1F4DA} Your books on an attic shelf: each spine fills up as you get closer to its word goal',
      '\u{1F4C4} Pick your Google Docs: word counts are read by themselves',
      '\u{1F525} A daily word goal and a streak',
      '✍️ Write here: your text is added at the end of your Google Doc',
      '☁ Automatic Google Drive backup that also syncs your devices',
    ],
  },
];

// Compares versions number by number, so 1.10 comes after 1.9
const newer = (a, b) => {
  const x = a.split('.').map(Number);
  const y = b.split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  }
  return false;
};

function showNews(since) {
  const list = NEWS.reduce(
    (h, n) =>
      !since || newer(n.v, since)
        ? h + `<h3>Version ${n.v}</h3><ul>${n.items.reduce((li, t) => li + `<li>${esc(t)}</li>`, '')}</ul>`
        : h,
    '',
  );
  if (!list) return;
  $('#newsBody').innerHTML = list;
  $('#dlgNews').showModal();
}

// Shown by itself only after an update (a brand-new install has seen nothing yet, so it skips the card)
const lastSeen = set.seen; // read before it's updated below
if (lastSeen && newer(VERSION, lastSeen)) setTimeout(() => showNews(lastSeen), 900);
set.seen = VERSION;
saveSet();

$('#sNews').onclick = () => {
  $('#dlgSet').close();
  showNews();
};
