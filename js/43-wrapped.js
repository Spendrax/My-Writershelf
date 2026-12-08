'use strict';
// YOUR YEAR IN WRITING — from the Stats wall: a little story, one screen at a time (tap right for the next,
// left to go back): your words this year, the days you wrote, your best month and day, when you write, your
// books, your medals, then a picture of it all to share. In January it shows the year that just ended.

const NOVEL_WORDS = 80000; // a usual novel, to compare with

function yearData() {
  const now = new Date();
  const year = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
  const days = Object.entries(set.log || {}).filter(([d, w]) => d.startsWith(year + '-') && w > 0);
  const words = days.reduce((n, [, w]) => n + w, 0);
  const months = days.reduce((m, [d, w]) => ((m[+d.slice(5, 7) - 1] += w), m), Array(12).fill(0));
  const bestMonth = months.indexOf(Math.max(...months));
  const bestDay = days.reduce((b, x) => (x[1] > (b?.[1] || 0) ? x : b), null);
  // the longest run of days in a row this year
  const run = days
    .map(([d]) => d)
    .sort()
    .reduce((r, d) => {
      const next = r.last && dayOf(new Date(new Date(r.last + 'T12:00').getTime() + 864e5)) === d;
      const now = next ? r.now + 1 : 1;
      return { last: d, now, best: Math.max(r.best, now) };
    }, { last: '', now: 0, best: 0 }).best;
  const parts = [['🌅', 'Morning', 5, 12], ['☀️', 'Afternoon', 12, 17], ['🌆', 'Evening', 17, 22], ['🌙', 'Night', 22, 29]].map(([icon, name, a, b]) => ({
    icon,
    name,
    w: Array.from({ length: b - a }, (_, k) => set.hours?.[(a + k) % 24] || 0).reduce((x, y) => x + y, 0),
  }));
  const time = parts.reduce((m, p) => (p.w > m.w ? p : m), parts[0]);
  const top = [...books].sort((a, b) => (b.words || 0) - (a.words || 0))[0];
  return { year, words, days: days.length, months, bestMonth, bestDay, run, time, top, finished: books.filter((b) => b.status === 'done').length, medals: (set.got || []).length };
}

const monthName = (m) => new Date(2026, m, 15).toLocaleDateString(document.documentElement.lang || undefined, { month: 'long' });

function slides(y) {
  const bars = y.months.reduce((h, w, m) => h + `<i style="height:${(w / Math.max(1, ...y.months)) * 100}%" class="${m === y.bestMonth && w ? 'best' : ''}"></i>`, '');
  return [
    `<div class="big">✍️</div><h2><span>Your year in writing</span> ${y.year}</h2><p class="pet-say">${$('#petArt')?.innerHTML || ''}</p><p class="dim">Tap to begin</p>`,
    `<p>This year you wrote</p><div class="num">${num(y.words)}</div><p>words</p><p class="dim">${y.words >= NOVEL_WORDS ? `<span>That’s a whole novel!</span> 📚` : `<span>That’s</span> ${Math.round((y.words / NOVEL_WORDS) * 100)}% <span>of a novel</span>`}</p>`,
    `<p>You wrote on</p><div class="num">${num(y.days)}</div><p>days</p><p class="dim"><span>Your longest streak:</span> 🔥 ${num(y.run)}</p>`,
    `<p>Your best month</p><div class="num small">${y.months[y.bestMonth] ? monthName(y.bestMonth) : '—'}</div><div class="months">${bars}</div>`,
    `<p>Your biggest day</p><div class="num small">${y.bestDay ? new Date(y.bestDay[0] + 'T12:00').toLocaleDateString(document.documentElement.lang || undefined, { day: 'numeric', month: 'long' }) : '—'}</div><p>${y.bestDay ? `${num(y.bestDay[1])} <span>words in one day</span>` : ''}</p>`,
    `<p>You write the most</p><div class="big">${y.time.icon}</div><div class="num small"><span>${y.time.name}</span></div>`,
    `<p>Your books</p><div class="num">${num(books.length)}</div><p>${y.finished ? `🏆 ${num(y.finished)} <span>finished</span>` : '<span>Keep going: the end is closer than you think</span>'}</p>${y.top ? `<p class="dim"><span>Most words:</span> <b class="mine">${esc(y.top.title)}</b></p>` : ''}`,
    `<p>Medals won</p><div class="num">${num(y.medals)}</div><p>🏅</p><button class="btn primary" data-share>📤 Share my year</button>`,
  ];
}

let slideAt = 0;
let slideList = [];

function showSlide(n) {
  slideAt = Math.max(0, Math.min(slideList.length - 1, n));
  $('#yBody').innerHTML = slideList[slideAt];
  $('#yBars').innerHTML = slideList.reduce((h, s, k) => h + `<i class="${k <= slideAt ? 'on' : ''}"></i>`, '');
}

document.body.insertAdjacentHTML(
  'beforeend',
  '<dialog id="dlgYear" class="year"><div id="yBars" class="bars"></div><button class="x" data-close aria-label="Close">✕</button><div id="yBody" class="ybody"></div></dialog>',
);

function openYear() {
  slideList = slides(yearData());
  showSlide(0);
  $('#dlgYear').showModal();
}
$('#statsBody').addEventListener('click', (e) => e.target.closest('[data-wrapped]') && openYear());
$('#dlgYear').addEventListener('click', (e) => {
  if (e.target.closest('[data-close]')) return;
  if (e.target.closest('[data-share]')) return shareYear();
  showSlide(slideAt + (e.clientX < innerWidth / 3 ? -1 : 1));
});

// A picture of the year, like the book's progress picture (38-share.js)
async function shareYear() {
  const y = yearData();
  const c = Object.assign(document.createElement('canvas'), { width: CARD_W, height: CARD_H });
  const g = c.getContext('2d');
  const bg = g.createLinearGradient(0, 0, 0, CARD_H);
  bg.addColorStop(0, '#3b2a5c');
  bg.addColorStop(1, '#140e0a');
  g.fillStyle = bg;
  g.fillRect(0, 0, CARD_W, CARD_H);
  g.textAlign = 'center';
  g.fillStyle = '#f3e6c8';
  g.font = 'italic 600 70px Georgia, serif';
  g.fillText(`${tr('Your year in writing')} ${y.year}`, 540, 150);
  const rows = [
    ['✍️', num(y.words), tr('words')],
    ['📅', num(y.days), tr('days')],
    ['🔥', num(y.run), tr('days in a row')],
    ['🏆', num(y.finished), tr('finished')],
  ];
  rows.forEach(([icon, n, label], k) => {
    g.font = '800 96px system-ui, sans-serif';
    g.fillStyle = '#ffc56b';
    g.fillText(`${icon} ${n}`, 540, 300 + k * 160);
    g.font = '38px system-ui, sans-serif';
    g.fillStyle = '#d9c6a3';
    g.fillText(label, 540, 350 + k * 160);
  });
  const pet = await buddyImage();
  if (pet) g.drawImage(pet, 540 - 230, CARD_H - 500 - 70, 460, 475);
  g.fillStyle = '#b89a6e';
  g.font = '34px Georgia, serif';
  g.fillText('My Writershelf', 540, CARD_H - 50);
  const blob = await new Promise((ok) => c.toBlob(ok, 'image/png'));
  const file = new File([blob], `writing-${y.year}.png`, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) navigator.share({ files: [file] }).catch(() => {});
  else download(blob, file.name);
}
