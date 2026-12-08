'use strict';
// PLOT AND TIMELINE — two more tabs in a book's notebook (with its notes cards, 29-cards.js):
//   • 🧭 Plot: the scenes you plan, grouped by chapter, in the order you put them (↑ ↓), ticked when written
//   • ⏳ Timeline: what happens in the story and when ("Day 3", "Spring 1820"…), in story order (↑ ↓)
// Kept with the book in b.plot = { scenes: [{ id, chapter, title, text, done }], events: [{ id, when, what }] }.

let plotEdit = null; // the scene or event in the form

const plotOf = (b) => (b.plot ||= { scenes: [], events: [] });

// The notebook's tabs: each shows its own part (the map and the mood board are 44-world-map.js, 46-moodboard.js)
const TAB_PARTS = { cards: '#kShow', plot: '#pShow', time: '#pShow', map: '#mShow', mood: '#oShow' };
function showTab(tab) {
  $$('#kTabs button').forEach((x) => x.classList.toggle('on', x.dataset.tab === tab));
  ['#kShow', '#kForm', '#pShow', '#pForm', '#mShow', '#oShow'].forEach((s) => ($(s).hidden = s !== TAB_PARTS[tab]));
  if (tab === 'cards') showList();
  else if (tab === 'map') drawMap();
  else if (tab === 'mood') drawMood();
  else drawPlot(tab);
}
const plotTab = () => $('#kTabs .on')?.dataset.tab;

// The chapters you can pick for a scene: the Doc's headings (when it's open) and the ones already used
function chapterNames(b) {
  const fromDoc = writing?.b === b ? chaptersOf(writing.paras).map((c) => c.name) : [];
  return [...new Set(fromDoc.concat(plotOf(b).scenes.map((s) => s.chapter)).filter(Boolean))];
}

const moveBtns = (n, last) =>
  `<span class="moves"><button type="button" data-up="${n}" aria-label="Move up"${n ? '' : ' disabled'}>↑</button><button type="button" data-down="${n}" aria-label="Move down"${n === last ? ' disabled' : ''}>↓</button></span>`;

function drawPlot(tab) {
  const { scenes, events } = plotOf(cardsOf);
  if (tab === 'plot') {
    const done = scenes.filter((s) => s.done).length;
    let chapter = null;
    $('#pShow').innerHTML =
      (scenes.length ? `<p class="dim small">${num(done)} / ${num(scenes.length)} <span>scenes written</span></p><div class="meter"><i style="width:${(done / scenes.length) * 100}%"></i></div>` : '') +
      scenes.reduce((h, s, n) => {
        const head = s.chapter !== chapter ? `<h3 class="mine">${esc((chapter = s.chapter) || '')}</h3>` : '';
        return (
          h +
          head +
          `<div class="scene${s.done ? ' done' : ''}"><input type="checkbox" data-done="${n}" aria-label="Written"${s.done ? ' checked' : ''}>` +
          `<button type="button" class="what" data-edit="${n}"><b class="mine">${esc(s.title)}</b><small class="mine">${esc(s.text)}</small></button>${moveBtns(n, scenes.length - 1)}</div>`
        );
      }, '') +
      (scenes.length ? '' : '<p class="dim">Plan your scenes here, chapter by chapter, and tick them off as you write them.</p>') +
      '<button type="button" class="btn primary wide" data-add>+ New scene</button>';
  } else {
    $('#pShow').innerHTML =
      `<div class="timeline">${events.reduce(
        (h, ev, n) => h + `<div class="event"><i></i><button type="button" class="what" data-edit="${n}"><b class="mine">${esc(ev.when)}</b><small class="mine">${esc(ev.what)}</small></button>${moveBtns(n, events.length - 1)}</div>`,
        '',
      )}</div>` +
      (events.length ? '' : '<p class="dim">Put the story’s events in order: when each one happens, and what happens.</p>') +
      '<button type="button" class="btn primary wide" data-add>+ New event</button>';
  }
}

function showPlotForm(item) {
  plotEdit = item;
  const scene = plotTab() === 'plot';
  $('#pShow').hidden = true;
  $('#pForm').hidden = false;
  $('#pForm').innerHTML = scene
    ? `<label>Chapter<input name="chapter" list="pChapters" maxlength="80"></label><datalist id="pChapters">${chapterNames(cardsOf).reduce((h, c) => h + `<option value="${esc(c)}">`, '')}</datalist>
       <label>Scene<input name="title" required maxlength="100"></label>
       <label>What happens<textarea name="text" rows="5"></textarea></label>`
    : `<label>When<input name="when" required maxlength="60" placeholder="Day 3, Spring 1820…"></label>
       <label>What happens<textarea name="what" rows="4"></textarea></label>`;
  $('#pForm').insertAdjacentHTML(
    'beforeend',
    `<button class="btn primary wide">Save</button>${item.id ? '<button type="button" class="btn ghost wide" data-del>Delete</button>' : ''}<button type="button" class="btn ghost wide" data-back>Back</button>`,
  );
  Object.entries(item).forEach(([k, v]) => $('#pForm').elements[k] && ($('#pForm').elements[k].value = v));
  // a new scene goes in the chapter of the last one
  if (scene && !item.id) $('#pForm').elements.chapter.value = plotOf(cardsOf).scenes.at(-1)?.chapter || '';
}

const plotList = () => plotOf(cardsOf)[plotTab() === 'plot' ? 'scenes' : 'events'];
function keepPlot(list) {
  plotOf(cardsOf)[plotTab() === 'plot' ? 'scenes' : 'events'] = list;
  cardsOf.updated = Date.now();
  save();
  showTab(plotTab());
}

$('#kTabs').onclick = (e) => {
  const tab = e.target.closest('[data-tab]')?.dataset.tab;
  if (tab) showTab(tab);
};

$('#pShow').onclick = (e) => {
  const t = e.target.closest('[data-add],[data-edit],[data-up],[data-down],[data-done]');
  if (!t) return;
  const list = plotList();
  if (t.dataset.add != null) return showPlotForm({});
  if (t.dataset.edit != null) return showPlotForm({ ...list[t.dataset.edit] });
  if (t.dataset.done != null) {
    if (t.checked) emit('scene'); // a weekly quest (42-quests.js)
    return keepPlot(list.map((s, n) => (n === +t.dataset.done ? { ...s, done: t.checked } : s)));
  }
  const from = +(t.dataset.up ?? t.dataset.down);
  const to = from + (t.dataset.up != null ? -1 : 1);
  const moved = [...list];
  [moved[from], moved[to]] = [moved[to], moved[from]];
  keepPlot(moved);
};

$('#pForm').onclick = (e) => {
  if (e.target.closest('[data-back]')) return showTab(plotTab());
  if (e.target.closest('[data-del]') && confirm(tr('Delete?'))) keepPlot(plotList().filter((x) => x.id !== plotEdit.id));
};

$('#pForm').onsubmit = (e) => {
  e.preventDefault();
  const item = [...new FormData($('#pForm'))].reduce((o, [k, v]) => ({ ...o, [k]: v.trim() }), { ...plotEdit, id: plotEdit.id || uid() });
  const list = plotList();
  if (!list.some((x) => x.id === item.id)) {
    // a new scene goes after the last scene of its chapter (or at the end)
    const after = plotTab() === 'plot' ? list.reduce((at, s, n) => (s.chapter === item.chapter ? n : at), list.length - 1) : list.length - 1;
    return keepPlot([...list.slice(0, after + 1), item, ...list.slice(after + 1)]);
  }
  keepPlot(list.map((x) => (x.id === item.id ? item : x)));
};
