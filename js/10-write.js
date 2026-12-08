'use strict';
// OPEN AND WRITE — a book's whole Google Doc, in the app:
//   • read everything you've written (it opens at the end, where you left off)
//   • tap any paragraph to change it
//   • keep writing in the box at the bottom
//   • "Save to my Google Doc" sends all of it in one go
// Your changes are kept on this phone at every keystroke (ws.draft.<book id>), so nothing is lost if the app
// closes or you're offline; they're cleared once Google confirms they're in the Doc.
// If the Doc was changed somewhere else since you opened it, Google refuses the save (nothing is overwritten)
// and the app opens the new version, keeping your changes so you can save them again.
// Pictures show as they are, but a paragraph with a picture can only be changed in Google Docs.
// Bold, italic, underline, strikethrough, sizes, fonts, colours, links, headings, lists and alignment show as in
// Google Docs and can be changed (26-format.js).
// shortcut: other looks (highlight colour, line spacing, indents) aren't shown, and a paragraph you change keeps
// only the looks above. Upgrade: read and send those too.

let writing = null; // { b: the book, rev: the Doc's version, paras: [{ start, end, text, runs, named, align, list, h, fixed }] }
const draftKey = (b) => 'ws.draft.' + b.id;
// what's waiting to be saved: { rev, edits: { paragraph number: its new runs (26-format.js) }, styles: { paragraph
// number: what changed in its look: { named: 'HEADING_1', align: 'CENTER', list: 'bullet' | 'number' | '' } },
// gone: { paragraph number: true } (empty lines you removed), more: text for the end }
function loadDraft(b) {
  const d = load(draftKey(b), null);
  if (d && typeof d === 'object') {
    const draft = { rev: '', edits: {}, styles: {}, gone: {}, more: '', ...d };
    // before version 1.10, a changed paragraph was kept as plain text
    Object.keys(draft.edits).forEach((i) => typeof draft.edits[i] === 'string' && (draft.edits[i] = [{ t: draft.edits[i] }]));
    // before version 1.12, a changed style was kept as its name only
    Object.keys(draft.styles).forEach((i) => typeof draft.styles[i] === 'string' && (draft.styles[i] = { named: draft.styles[i] }));
    return draft;
  }
  // before version 1.5 only the text for the end was kept, as plain text
  return { rev: '', edits: {}, styles: {}, gone: {}, more: localStorage.getItem(draftKey(b)) || '' };
}

/* ---------- Reading the Doc ---------- */

// The Doc as a list of paragraphs. start/end are Google's positions. A paragraph that holds a picture, a table
// or another special thing is shown as it is but can't be changed here (fixed).
// (A Doc with tabs: Google gives the first tab in the usual places; older answers are read from tabs[0] too.)
async function readDoc(b) {
  const d = await (await gfetch(`https://docs.googleapis.com/v1/documents/${b.doc}`)).json();
  const tab = d.tabs?.[0]?.documentTab || {};
  const objects = {
    inline: d.inlineObjects || tab.inlineObjects || {},
    positioned: d.positionedObjects || tab.positionedObjects || {},
    lists: d.lists || tab.lists || {},
  };
  const paras = ((d.body || tab.body)?.content || []).reduce((list, el) => {
    if (el.table) return list.concat({ text: '▦', html: '▦', fixed: true });
    return el.paragraph ? list.concat(paraOf(el, objects)) : list;
  }, []);
  return { rev: d.revisionId, paras };
}

// A picture in the Doc, as an <img>. Google gives each one a private address that works for about
// 30 minutes, only for you; it's not kept anywhere (reopening the book gets fresh ones).
// No address (a drawing, a chart…): a note saying to look at it in Google Docs.
const NO_PIC = '<span class="nopic">🖼 Picture: open the book in Google Docs to see it</span>';
function picture(obj) {
  const e = obj?.embeddedObject;
  const src = e?.imageProperties?.contentUri;
  if (!src) return NO_PIC;
  const w = e.size?.width?.magnitude; // in points
  return `<img src="${esc(src)}" alt="${esc(e.title || e.description || '')}" loading="lazy"${w ? ` style="width:${Math.round(w * 1.333)}px"` : ''}>`;
}

// Text from the Doc, ready to show: a line break inside a paragraph (Shift+Enter, which Google sends as a
// "vertical tab") becomes a real line break; other invisible marks Google uses are left out.
// A picture placed behind or in front of the text reaches apps only as a mark (U+E907) with no picture:
// Google doesn't give apps those pictures, so a note says so.
const BEHIND = '\ue907';
const NO_BEHIND =
  '<span class="nopic">🖼 A picture placed behind or in front of the text. Google only shows it in Google Docs</span>';
const showText = (t) =>
  esc(t.replace(/\n$/, ''))
    .replace(/\v/g, '<br>')
    .replace(new RegExp(BEHIND, 'g'), NO_BEHIND)
    .replace(/[\u0000-\u0008\u000c-\u001f\ue000-\uf8ff\ufffc]/g, '');

// How each kind of thing in a paragraph shows
function showPart(p, objects) {
  if (p.textRun) return runsHTML(runsOfDoc([p])); // with its bold, italic…
  if (p.inlineObjectElement) return picture(objects.inline[p.inlineObjectElement.inlineObjectId]?.inlineObjectProperties);
  if (p.horizontalRule) return '<hr>';
  if (p.footnoteReference) return `<sup>${esc(p.footnoteReference.footnoteNumber)}</sup>`;
  if (p.person) return esc(p.person.personProperties?.name || p.person.personProperties?.email);
  if (p.richLink) return esc(p.richLink.richLinkProperties?.title);
  if (p.dateElement) return esc(p.dateElement.dateElementProperties?.displayText);
  return ''; // a page break, a column break, an equation…
}

// One paragraph: its text (what you change), and how to show it (html)
function paraOf(el, objects) {
  const parts = el.paragraph.elements || [];
  const placed = el.paragraph.positionedObjectIds || []; // pictures placed freely on the page (in front of or behind the text)
  const html =
    parts.reduce((h, p) => h + showPart(p, objects), '') +
    placed.reduce((h, id) => h + picture(objects.positioned[id]?.positionedObjectProperties), '');
  const st = el.paragraph.paragraphStyle || {};
  const bullet = el.paragraph.bullet;
  const glyph = bullet && objects.lists[bullet.listId]?.listProperties?.nestingLevels?.[bullet.nestingLevel || 0]?.glyphType;
  return {
    start: el.startIndex,
    end: el.endIndex,
    text: parts.reduce((t, p) => t + (p.textRun?.content || ''), '').replace(/\n$/, ''),
    runs: runsOfDoc(parts),
    named: st.namedStyleType || 'NORMAL_TEXT',
    align: st.alignment || 'START',
    list: !bullet ? '' : glyph && !/UNSPECIFIED|NONE/.test(glyph) ? 'number' : 'bullet', // numbers, or bullets (• ◦ ▪)
    listId: bullet?.listId || '',
    html,
    h: /HEADING|TITLE/.test(el.paragraph.paragraphStyle?.namedStyleType || ''),
    lvl: +(el.paragraph.paragraphStyle?.namedStyleType || '').replace(/\D/g, '') || 0, // 1 for Heading 1… (0 for the title)
    brk: parts.some((p) => p.pageBreak), // a page break (often between chapters)
    pic: /<img|nopic|<hr/.test(html),
    // changing a paragraph holding such a picture would delete the picture: only in Google Docs
    fixed: parts.some((p) => !p.textRun || p.textRun.content.includes(BEHIND)) || placed.length > 0,
  };
}

// Keeps what's waiting to be saved, with the version of the Doc it was written on
function keepDraft(draft) {
  draft.rev = writing.rev;
  store(draftKey(writing.b), draft);
}

const textOf = (p, i, d) => (d.edits[i] ? runsText(d.edits[i]) : p.text);
// a paragraph's look ({ named, align, list }) with your changes
const lookOf = (p, i, d) => ({ named: p.named || 'NORMAL_TEXT', align: p.align || 'START', list: p.list || '', ...d.styles[i] });
const docText = (w, d) => w.paras.reduce((t, p, i) => (d.gone[i] ? t : t + textOf(p, i, d) + '\n'), '');

/* ---------- The sheet ---------- */

// Empty lines after your last line aren't shown, so the Doc ends where your writing ends
function drawDoc() {
  const draft = loadDraft(writing.b);
  const { edits, styles, gone } = draft;
  const shown = (p, i) => textOf(p, i, draft).replace(/\v/g, '').trim() || p.pic || p.fixed;
  const last = writing.paras.reduce((n, p, i) => (shown(p, i) ? i : n), -1);
  const counts = {}; // numbered lists: how far each one has counted
  let prev = null; // the list of the paragraph before (new lists made here have no id yet: they count while they run)
  $('#wDoc').innerHTML = writing.paras.slice(0, last + 1).reduce((h, p, i) => {
    if (gone[i]) return h; // an empty line you removed
    const text = textOf(p, i, draft);
    const look = lookOf(p, i, draft);
    const list = look.list && (styles[i]?.list != null || !p.listId ? 'new' + look.list : p.listId);
    if (look.list === 'number') counts[list] = list.startsWith('new') && prev !== list ? 1 : (counts[list] || 0) + 1;
    prev = list;
    const changed = edits[i] || styles[i];
    const kind = [
      /HEADING|TITLE/.test(look.named) && 'h',
      look.list && 'li-' + look.list,
      p.brk && 'brk',
      p.fixed && 'fixed',
      !text.replace(/\v/g, '').trim() && !p.pic && !look.list && 'blank',
      changed && 'edited',
    ];
    const shows = p.brk ? '' : (edits[i] ? runsHTML(edits[i]) : p.html) || '<br>';
    const align = look.align !== 'START' ? ` style="text-align:${ALIGN_CSS[look.align]}"` : '';
    return h + `<p data-i="${i}" class="${kind.filter(Boolean).join(' ')}"${align}${look.list === 'number' ? ` data-n="${counts[list]}"` : ''}>${shows}</p>`;
  }, '');  emit('drawn'); // find and replace lights its finds up again (27-find.js)
}

function drawCount() {
  const draft = loadDraft(writing.b);
  const total = countWords(docText(writing, draft) + draft.more);
  const today = wroteToday() + Math.max(0, total - (writing.b.words || 0));
  const waiting = draft.more.trim() || [draft.edits, draft.styles, draft.gone].some((o) => Object.keys(o).length);
  $('#wCount').textContent = `${num(total)} words in the book · ${num(today)} / ${num(set.goal)} today`;
  $('#wSend').disabled = !waiting;
  emit('writing', total); // the buddy peeking in cheers you on (22-buddy-life.js)
}

// at: a paragraph to open at (a chapter, from the book card); otherwise it opens at the end
async function openWrite(b, at) {
  writing = { b, rev: '', paras: [] };
  $('#wTitle').textContent = b.title;
  $('#wDoc').innerHTML = '<p class="dim">…</p>';
  $('#wText').value = loadDraft(b).more;
  if (!$('#dlgWrite').open) $('#dlgWrite').showModal();
  try {
    Object.assign(writing, await readDoc(b));
  } catch {
    if (writing.b !== b) return;
    $('#wDoc').innerHTML = '';
    toast('Couldn’t read the Doc right now. You can still write: your text is kept here.');
    return drawCount();
  }
  if (writing.b !== b) return; // closed and opened another book meanwhile
  const draft = loadDraft(b);
  // changes made on an older version of the Doc are kept: check them before saving
  if (draft.rev && draft.rev !== writing.rev) {
    toast('The Doc changed in Google Docs: check your changes before saving');
    keepDraft(draft);
  }
  drawDoc();
  drawCount();
  const start = at != null && $(`#wDoc p[data-i="${at}"]`);
  if (start) $('#wDoc').scrollTop = start.offsetTop - $('#wDoc').offsetTop;
  else $('#wDoc').scrollTop = 1e7; // where you left off
}

// Tap a paragraph: it becomes editable
$('#wDoc').onclick = (e) => {
  const p = e.target.closest('p[data-i]');
  if (!p || p.isContentEditable) return;
  if (writing.paras[p.dataset.i].fixed) return toast('Pictures and tables can only be changed in Google Docs');
  editable(p);
};

// A paragraph you can type in (and format with the toolbar, 26-format.js) until you leave it
function editable(p) {
  p.contentEditable = 'true';
  p.focus();
  if (editingP !== p) pickedWords = null; // words picked in another paragraph
  editingP = p;
  drawTools();
  p.addEventListener('blur', () => p.removeAttribute('contenteditable'), { once: true });
}
$('#wDoc').oninput = (e) => {
  const p = e.target.closest('p[data-i]');
  const draft = loadDraft(writing.b);
  const i = p.dataset.i;
  const runs = runsOfScreen(p);
  const text = runsText(runs);
  if (sameRuns(runs, writing.paras[i].runs)) delete draft.edits[i];
  else draft.edits[i] = runs;
  p.classList.toggle('edited', !!(draft.edits[i] || draft.styles[i]));
  p.classList.toggle('blank', !text.trim()); // a line you write in grows to fit, instead of running over the next one
  keepDraft(draft);
  drawCount();
};

// Delete on an empty line removes it, and the cursor goes to the end of the line above (like in Google Docs)
$('#wDoc').addEventListener('beforeinput', (e) => {
  const p = e.target.closest?.('p[data-i]');
  // Enter: a new line inside this paragraph (like Shift+Enter in Google Docs)
  if (e.inputType === 'insertParagraph' && p) {
    e.preventDefault();
    return document.execCommand('insertLineBreak');
  }
  if (e.inputType !== 'deleteContentBackward' || !p || p.innerText.replace(/\s/g, '')) return;
  e.preventDefault();
  const draft = loadDraft(writing.b);
  delete draft.edits[p.dataset.i];
  delete draft.styles[p.dataset.i];
  draft.gone[p.dataset.i] = true;
  keepDraft(draft);
  const above = p.previousElementSibling;
  p.remove();
  drawCount();
  if (!above || writing.paras[above.dataset.i].fixed) return;
  editable(above);
  getSelection().selectAllChildren(above);
  getSelection().collapseToEnd();
});

// Pasted text comes in plain (its look from elsewhere is left behind)
$('#wDoc').addEventListener('paste', (e) => {
  e.preventDefault();
  document.execCommand('insertText', false, e.clipboardData.getData('text/plain'));
});

// A picture whose address stopped working (after about 30 minutes): a note instead
$('#wDoc').addEventListener(
  'error',
  (e) => e.target.tagName === 'IMG' && e.target.replaceWith(Object.assign(document.createElement('span'), { className: 'nopic', textContent: '🖼 This picture couldn’t load. Close the book and open it again.' })),
  true,
);

$('#wText').oninput = () => {
  const draft = loadDraft(writing.b);
  draft.more = $('#wText').value;
  keepDraft(draft);
  drawCount();
};

/* ---------- Saving ---------- */

// One list of changes for Google: the new text at the end first, then the lists (they don't move any text), then
// the changed and removed paragraphs from the last to the first, so each change leaves the positions of the ones
// still to come as they were.
// A changed paragraph: its old text out, its new text in, its style, then the look of each of its runs.
function saveRequests(draft) {
  const more = draft.more.trim() ? [{ insertText: { endOfSegmentLocation: {}, text: '\n' + draft.more.trim() } }] : [];
  const lists = listRequests(draft);
  return Object.keys({ ...draft.edits, ...draft.styles, ...draft.gone })
    .map(Number)
    .sort((a, b) => b - a)
    .reduce((list, i) => {
      const p = writing.paras[i];
      const runs = draft.edits[i];
      const text = runs ? runsText(runs) : '';
      if (!p || p.fixed) return list;
      // a removed line: it goes with the line break before it (the first line, with the one after it)
      if (draft.gone[i]) {
        const range = p.start > 1 ? { startIndex: p.start - 1, endIndex: p.end - 1 } : { startIndex: p.start, endIndex: p.end };
        return list.concat({ deleteContentRange: { range } });
      }
      const cut = runs && p.text ? [{ deleteContentRange: { range: { startIndex: p.start, endIndex: p.end - 1 } } }] : [];
      const put = text ? [{ insertText: { location: { index: p.start }, text } }] : [];
      const end = p.start + (runs ? text.length + 1 : p.end - p.start);
      const st = draft.styles[i] || {};
      const paragraphStyle = { ...(st.named && { namedStyleType: st.named }), ...(st.align && { alignment: st.align }) };
      const fields = Object.keys(paragraphStyle).join(',');
      const style = fields ? [{ updateParagraphStyle: { range: { startIndex: p.start, endIndex: end }, paragraphStyle, fields } }] : [];
      return list.concat(cut, put, style, runs ? runRequests(runs, p.start) : []);
    }, more.concat(lists));
}

// Paragraphs that join or leave a list. Paragraphs next to each other going into the same kind of list become one
// list (so its numbers follow on).
// shortcut: a paragraph added next to a list from Google Docs starts a list of its own. Upgrade: join that list.
function listRequests(draft) {
  // (the end goes back one place, off the very last line break of the Doc, which Google won't touch)
  const range = (a, b) => ({ startIndex: writing.paras[a].start, endIndex: Math.max(writing.paras[b].end - 1, writing.paras[a].start + 1) });
  const changes = Object.keys(draft.styles).map(Number).sort((a, b) => a - b).reduce((l, i) => {
    const p = writing.paras[i];
    const to = draft.styles[i].list;
    if (to == null || !p || p.fixed || draft.gone[i] || to === p.list) return l;
    const last = l[l.length - 1];
    if (last && last.to === to && last.to2 === i - 1) last.to2 = i;
    else l.push({ to, from: i, to2: i, had: p.list });
    return l;
  }, []);
  return changes.reduce((l, c) => {
    const out = c.had || writing.paras.slice(c.from, c.to2 + 1).some((p) => p.list) ? [{ deleteParagraphBullets: { range: range(c.from, c.to2) } }] : [];
    const preset = c.to === 'number' ? 'NUMBERED_DECIMAL_ALPHA_ROMAN' : 'BULLET_DISC_CIRCLE_SQUARE';
    const into = c.to ? [{ createParagraphBullets: { range: range(c.from, c.to2), bulletPreset: preset } }] : [];
    return l.concat(out, into);
  }, []);
}

$('#wSend').onclick = async () => {
  const b = writing.b;
  const draft = loadDraft(b);
  const requests = saveRequests(draft);
  if (!requests.length) return;
  $('#wSend').disabled = true;
  try {
    await gfetch(`https://docs.googleapis.com/v1/documents/${b.doc}:batchUpdate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      // only if the Doc is still the version shown here: nothing written elsewhere gets overwritten
      body: JSON.stringify({ requests, writeControl: { requiredRevisionId: writing.rev } }),
    });
  } catch (e) {
    $('#wSend').disabled = false;
    if (e.status === 400) {
      toast('The Doc changed in Google Docs. Here’s the new version: check your changes and save again.');
      return openWrite(b);
    }
    return toast('Couldn’t reach Google Docs. Your text is kept here.');
  }
  // what you wrote this time: new text and changed paragraphs (your buddy reads it: 45-buddy-reacts.js)
  const wrote = Object.values(draft.edits).reduce((t, runs) => t + runsText(runs) + '\n', draft.more);
  localStorage.removeItem(draftKey(b));
  $('#wText').value = '';
  toast('Saved to your Google Doc');
  emit('saved', wrote);
  await refreshBook(b, true, true).catch(() => {}); // the new word count, and today's words
  save();
  if (writing.b === b && $('#dlgWrite').open) openWrite(b);
};
