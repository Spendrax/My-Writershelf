'use strict';
// THE BOOK'S DEADLINE — a word goal with a date ("80,000 words by March 1st", set in Edit). The book card shows
// the words still to write, the days left, how many words that makes each day, and when you'd finish at your
// pace (this book's words a day over the last 14 days, from b.log in 01-core.js). The stats wall lists them.

const PACE_DAYS = 14;

// What's left of a book's deadline, or null when it has none (or the goal's reached)
function deadlineOf(b) {
  if (!b.target || !b.by) return null;
  const left = Math.max(0, b.target - (b.words || 0));
  const days = Math.round((new Date(b.by + 'T12:00') - new Date(today() + 'T12:00')) / 864e5) + 1; // today counts
  const since = new Date();
  since.setDate(since.getDate() - PACE_DAYS + 1);
  const pace = Object.entries(b.log || {}).reduce((n, [d, w]) => (d >= dayOf(since) ? n + w : n), 0) / PACE_DAYS;
  const finish = pace > 0 ? new Date(Date.now() + Math.ceil(left / pace) * 864e5) : null;
  return { left, days, perDay: days > 0 ? Math.ceil(left / days) : left, pace: Math.round(pace), finish, late: !finish || dayOf(finish) > b.by };
}

const longDate = (d) => d.toLocaleDateString(document.documentElement.lang || undefined, { day: 'numeric', month: 'long', year: 'numeric' });

function deadlineHTML(b) {
  const d = deadlineOf(b);
  if (!d) return '';
  if (!d.left) return '';
  if (d.days <= 0) return `<div class="deadline late"><b>⏰ <span>The deadline has passed</span></b> <span class="dim small">${longDate(new Date(b.by + 'T12:00'))}</span></div>`;
  return `<div class="deadline${d.late ? ' late' : ''}">
    <p><b>🎯 ${num(d.perDay)}</b> <span>words a day</span> <span class="dim">·</span> <b>${num(d.days)}</b> <span>days left</span></p>
    <p class="dim small"><span>Deadline:</span> ${longDate(new Date(b.by + 'T12:00'))}</p>
    <p class="small">${d.finish ? (d.late ? '🐢 <span>At your pace, you’d finish on</span> ' : '✅ <span>On track: you’d finish on</span> ') + longDate(d.finish) : '<span>Write a little each day to see when you’ll finish.</span>'}</p>
  </div>`;
}

// The stats wall's card: every book with a deadline
function deadlinesCard() {
  const list = books.reduce((l, b) => {
    const d = deadlineOf(b);
    return d && d.left && d.days > 0 ? l.concat({ b, d }) : l;
  }, []);
  if (!list.length) return '';
  return `<div class="card"><h3>Deadlines</h3>${list.reduce(
    (h, { b, d }) => h + `<div class="bar"><span class="bt">${esc(b.title)}</span><div><i style="width:${pct(b)}%"></i></div><span>${num(d.perDay)}/<span>day</span></span></div>`,
    '',
  )}</div>`;
}
drawStats(); // with the deadlines, now that they're here
