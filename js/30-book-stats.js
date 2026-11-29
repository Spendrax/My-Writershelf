'use strict';
// BOOK STATS — on the book card, from its Google Doc: how long it takes to read, about how many pages, its
// chapters, how long your sentences are, and the words you use most.
// And YOUR WRITING HOURS (on the stats wall): the hours of the day your words were written, from set.hours
// (filled by setWords in 01-core.js with the time Google saved each change).

const READ_WPM = 230; // words a minute, reading a novel
const PAGE_WORDS = 250; // words on a paperback page
// little words left out of "words you use most" (English, French, Spanish, Portuguese, German, Italian)
const SMALL_WORDS = new Set(
  ('that this with have from they them their there were what when your would could should about into then than been ' +
    'just like some will only also more over very back down said know even after before while where which these those ' +
    'dans pour avec mais sont nous vous elle elles leur leurs tout tous toute plus comme être avoir était fait faire ' +
    'cette quand même bien sans sous encore alors donc aussi très peut ' +
    'para pero como esta este esto todo porque cuando donde sobre entre también ' +
    'uma mais isso pela pelo ' +
    'aber dass auch noch nicht sich eine einen ' +
    'della dello sono anche come molto').split(' '),
);

const hm = (min) => (min < 60 ? `${Math.max(1, Math.round(min))} min` : `${Math.floor(min / 60)} h ${Math.round(min % 60)} min`);

function bookStatsHTML(b, paras) {
  const text = paras.reduce((t, p) => (p.fixed ? t : t + p.text + '\n'), '');
  const words = countWords(text);
  if (!words) return '';
  const sentences = text.split(/[.!?…]+(?=\s|$)/).reduce((n, s) => n + (s.trim() ? 1 : 0), 0) || 1;
  const counts = (text.toLowerCase().match(/\p{L}[\p{L}'’-]*/gu) || []).reduce((m, w) => {
    if (w.length >= 4 && !SMALL_WORDS.has(w)) m.set(w, (m.get(w) || 0) + 1);
    return m;
  }, new Map());
  const top = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 8);
  const chapters = chaptersOf(paras);
  const longest = chapters.reduce((m, c) => (c.words > (m?.words || 0) ? c : m), null);
  return `
    <h3>Stats</h3>
    <div class="kpis small">
      <div class="kpi"><b>${hm(words / READ_WPM)}</b><span>To read</span></div>
      <div class="kpi"><b>${num(Math.ceil(words / PAGE_WORDS))}</b><span>Pages (about)</span></div>
      <div class="kpi"><b>${num(Math.round(words / sentences))}</b><span>Words per sentence</span></div>
      ${chapters.length ? `<div class="kpi"><b>${num(Math.round(words / chapters.length))}</b><span>Words per chapter</span></div>` : ''}
    </div>
    ${longest ? `<p class="dim small"><span>Longest chapter:</span> <b>${esc(longest.name)}</b> (${num(longest.words)})</p>` : ''}
    ${top.length ? `<p class="dim small">Words you use most</p><div class="chips">${top.reduce((h, [w, n]) => h + `<span class="chip">${esc(w)} <small>×${num(n)}</small></span>`, '')}</div>` : ''}`;
}

// The stats wall's card: words written in each part of the day
function hoursCard() {
  const hours = set.hours || {};
  const parts = [
    ['🌅', 'Morning', 5, 12],
    ['☀️', 'Afternoon', 12, 17],
    ['🌆', 'Evening', 17, 22],
    ['🌙', 'Night', 22, 29],
  ].map(([icon, name, from, to]) => ({ icon, name, words: Array.from({ length: to - from }, (_, k) => hours[(from + k) % 24] || 0).reduce((a, b) => a + b, 0) }));
  const top = Math.max(...parts.map((p) => p.words));
  if (!top) return '';
  const best = parts.find((p) => p.words === top);
  return `<div class="card"><h3>Your writing hours</h3>
    ${parts.reduce((h, p) => h + `<div class="bar"><span class="bt">${p.icon} ${p.name}</span><div><i style="width:${(p.words / top) * 100}%"></i></div><span>${num(p.words)}</span></div>`, '')}
    <p class="dim small"><span>You write the most:</span> <b>${best.icon} ${best.name}</b></p></div>`;
}
drawStats(); // with "Your writing hours", now that it's here
