'use strict';
// WEEKLY QUESTS — three little quests each week (Monday to Sunday), on the Goals wall: write so many words, on
// so many days, early in the morning, late at night, a sprint, scenes ticked on the plot board… Each finished
// quest counts toward new decorations for the attic's first shelf (QUEST_DECOS).
// Kept in set.quests = { week: its Monday, have: { quest: how far }, done: [quests], total: quests ever done }.

const QUESTS = [
  { id: 'words', icon: '✍️', name: (n) => `Write ${num(n)} words this week`, need: () => Math.max(1000, (set.goal || 300) * 4) },
  { id: 'days', icon: '📅', name: () => 'Write on 4 different days', need: () => 4 },
  { id: 'early', icon: '🌅', name: () => 'Write before 9 in the morning', need: () => 1 },
  { id: 'late', icon: '🌙', name: () => 'Write after 10 at night', need: () => 1 },
  { id: 'sprint', icon: '⏱', name: () => 'Finish a writing sprint', need: () => 1 },
  { id: 'scenes', icon: '🧭', name: () => 'Tick 2 scenes on a plot board', need: () => 2 },
  { id: 'cards', icon: '🗂', name: () => 'Add 2 notes cards', need: () => 2 },
  { id: 'interview', icon: '🎤', name: () => 'Answer 5 interview questions', need: () => 5 },
  { id: 'bigday', icon: '🚀', name: () => 'Write twice your daily goal in one day', need: () => 1 },
];
const QUEST_DECOS = [
  { at: 1, deco: '🦉', name: 'Owl' },
  { at: 3, deco: '🏮', name: 'Lantern' },
  { at: 6, deco: '🪐', name: 'Planet' },
  { at: 10, deco: '🗝️', name: 'Old key' },
  { at: 15, deco: '🪶', name: 'Golden quill' },
  { at: 21, deco: '🐉', name: 'Dragon' },
  { at: 30, deco: '🏰', name: 'Castle' },
];

const mondayOf = (d = new Date()) => {
  const m = new Date(d);
  m.setDate(m.getDate() - ((m.getDay() + 6) % 7));
  return dayOf(m);
};

// This week's three quests: the same all week, different each week (picked from the week's date)
function weekQuests(week = mondayOf()) {
  let seed = [...week].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 1e9, 7);
  const pool = [...QUESTS];
  return [0, 1, 2].map(() => {
    seed = (seed * 9301 + 49297) % 233280;
    return pool.splice(seed % pool.length, 1)[0];
  });
}

function questState() {
  const week = mondayOf();
  if (set.quests?.week !== week) set.quests = { total: 0, ...set.quests, week, have: {}, done: [] };
  return set.quests;
}

// Something happened: the quest it's for moves on (only this week's quests count)
function questStep(id, by = 1, to) {
  const q = questState();
  const quest = weekQuests().find((x) => x.id === id);
  if (!quest || q.done.includes(id)) return;
  q.have[id] = to ?? (q.have[id] || 0) + by;
  if (q.have[id] >= quest.need()) {
    q.done.push(id);
    q.total += 1;
    const deco = QUEST_DECOS.find((d) => d.at === q.total);
    setTimeout(() => {
      confetti();
      say(`🎯 ${tr('Quest done!')} ${quest.icon}`, 5000);
      toast(deco ? `${deco.deco} ${tr('New decoration for your shelf:')} ${tr(deco.name)}` : `🎯 ${tr('Quest done!')}`);
    }, 400);
    if (deco) questTrinkets();
  }
  saveSet();
  if (typeof drawGoals === 'function') drawGoals();
}

on('words', ({ diff, day, hour }) => {
  if (day < mondayOf()) return; // words counted for an earlier week
  const q = questState();
  questStep('words', 0, Object.entries(set.log).reduce((n, [d, w]) => (d >= q.week ? n + w : n), 0));
  questStep('days', 0, Object.entries(set.log).reduce((n, [d, w]) => (d >= q.week && w > 0 ? n + 1 : n), 0));
  if (hour < 9) questStep('early');
  if (hour >= 22) questStep('late');
  if ((set.log[day] || 0) >= 2 * (set.goal || 300)) questStep('bigday');
});
on('sprint', (words) => words > 0 && questStep('sprint'));
on('scene', () => questStep('scenes'));
on('card', () => questStep('cards'));
on('interview', () => questStep('interview'));

// The Goals wall's card
function questsCard() {
  const q = questState();
  const next = QUEST_DECOS.find((d) => d.at > q.total);
  return `<div class="card quests"><h3>This week’s quests</h3>${weekQuests().reduce((h, quest) => {
    const need = quest.need();
    const have = Math.min(need, q.have[quest.id] || 0);
    const done = q.done.includes(quest.id);
    return h + `<div class="quest${done ? ' done' : ''}"><i>${done ? '✅' : quest.icon}</i><div><span>${quest.name(need)}</span><div class="meter"><i style="width:${(have / need) * 100}%"></i></div></div><small>${num(have)}/${num(need)}</small></div>`;
  }, '')}<p class="dim small">${next ? `<span>Next decoration:</span> ${next.deco} (${num(q.total)}/${num(next.at)})` : '<span>Every decoration won!</span>'}</p></div>`;
}

// The decorations won, on the first shelf after the medals' ones (21-room-life.js)
function questTrinkets() {
  const total = set.quests?.total || 0;
  const won = QUEST_DECOS.reduce((h, d) => (total >= d.at ? h + `<button class="trinket" data-q="${d.at}" aria-label="${d.name}">${d.deco}</button>` : h), '');
  $$('#shelf .trinket[data-q]').forEach((t) => t.remove());
  if (won) $('#shelf .shelf')?.insertAdjacentHTML('beforeend', won);
}
on('change', questTrinkets);
$('#shelf').addEventListener('click', (e) => {
  const t = e.target.closest('.trinket[data-q]');
  if (!t) return;
  const d = QUEST_DECOS.find((x) => x.at === +t.dataset.q);
  toast(`${d.deco} ${tr(d.name)} · 🎯 ${num(d.at)} ${tr('quests done')}`);
});
drawGoals();
questTrinkets();
