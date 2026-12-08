'use strict';
// YOUR BUDDY READS ALONG — when you save to your Doc (10-write.js sends 'saved' with what you wrote), your buddy
// reacts to it: a dragon, a storm, a kiss, a fight, lots of talking… It says something and does a little hop
// or spin. Words in English, French, Spanish, Portuguese, German and Italian.

const REACTIONS = [
  { rx: /\b(dragons?|dragon|drache|drago|dragão)\b/i, say: '🐉 A dragon?! I’m hiding under the shelf!', move: 'spin' },
  { rx: /\b(storm|thunder|lightning|orage|tonnerre|éclair|tormenta|trueno|tempestade|gewitter|temporale)\w*/i, say: '⛈ Brr, what a storm!', move: 'jump' },
  { rx: /\b(kiss\w*|love[sd]?|embrass\w*|bais\w*|amour|aim\w*|beso\w*|amor|beij\w*|kuss\w*|liebe|bacio|amore)\b/i, say: '💕 Ooh, romance!', move: 'jump' },
  { rx: /\b(sword|blade|fight\w*|battle|épée|combat\w*|bataille|espada|lucha|batalla|luta|schwert|kampf|spada|battaglia)\b/i, say: '⚔️ A fight! Careful!', move: 'spin' },
  { rx: /\b(blood|dead|death|kill\w*|sang|mort\w*|tu[ée]\w*|sangre|muert\w*|sangue|morte|blut|tod|tot)\b/i, say: '😱 Oh no… what happened?!', move: 'jump' },
  { rx: /\b(magic|spell|witch|wizard|magie|sort|sorcière|magicien|magia|hechizo|bruja|feitiço|zauber|hexe|incantesimo|strega)\w*/i, say: '✨ Magic! Can I learn a spell?', move: 'spin' },
  { rx: /\b(cat|cats|chat|chats|gato|gatos|katze|gatto|kitten|chaton)\b/i, say: '🐱 A cat in your story? Like me?', move: 'jump' },
  { rx: /\b(dog|dogs|chien|chiens|perro|cão|cachorro|hund|cane)\b/i, say: '🐶 A dog! Woof!', move: 'jump' },
  { rx: /\b(cake|bread|soup|dinner|gâteau|pain|soupe|souper|dîner|pastel|pan|sopa|cena|bolo|kuchen|brot|torta|pane)\b/i, say: '🍰 That sounds delicious… I’m hungry now', move: 'jump' },
  { rx: /\b(sea|ocean|wave|ship|mer|océan|vague|bateau|navire|mar|océano|ola|barco|meer|schiff|mare|nave)\w*/i, say: '🌊 The sea! I can almost smell it', move: 'jump' },
  { rx: /\b(night|moon|stars?|nuit|lune|étoiles?|noche|luna|estrellas?|noite|lua|nacht|mond|notte)\b/i, say: '🌙 A night scene… so mysterious', move: 'jump' },
  { rx: /\b(ghost|haunt\w*|fantôme|hant\w*|fantasma|geist|spettro)\b/i, say: '👻 A ghost?! I’m not scared. Okay, a little.', move: 'spin' },
];

function reactTo(text) {
  const words = countWords(text);
  if (words < 15) return null;
  const talk = (text.match(/^[\s]*[«"“—–-]/gm) || []).length;
  const shouts = (text.match(/!/g) || []).length;
  const found = REACTIONS.filter((r) => r.rx.test(text));
  if (found.length) return found[Math.floor(Math.random() * found.length)];
  if (talk >= 4) return { say: '💬 So much talking! Your characters have a lot to say', move: 'jump' };
  if (shouts >= 4) return { say: '❗ Wow, so many exclamations! Exciting!', move: 'spin' };
  if (words >= 500) return { say: `📜 ${num(words)} words! You’re on fire`, move: 'spin' };
  return { say: '📖 I read it… I want to know what happens next!', move: 'jump' };
}

on('saved', (text) => {
  const r = reactTo(text || '');
  if (!r) return;
  setTimeout(() => {
    const line = tr(r.say);
    if ($('#dlgWrite').open) peekSay(line); // peeking in at the top of the sheet (22-buddy-life.js)
    say(line, 6000);
    pet.classList.add(r.move);
    setTimeout(() => pet.classList.remove(r.move), 1600);
  }, 1200);
});
