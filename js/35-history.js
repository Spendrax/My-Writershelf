'use strict';
// PARAGRAPH HISTORY — 🕘 in the toolbar: the older versions of the paragraph you're changing, from Google Docs'
// own history of the Doc (its last 12 saved versions). "Bring it back" puts that version in, to keep writing from.
// Each old version of the Doc is read through the helper (Google's version links need it), once per visit.
// shortcut: a version brought back comes in plain (no bold, italics…). Upgrade: read old versions' looks too.

const HISTORY_VERSIONS = 12;
const oldTexts = new Map(); // version link → its text, kept while the app is open

$('#wTools').insertAdjacentHTML('beforeend', '<button type="button" id="wHistory" aria-label="Paragraph history">🕘</button>');

async function versionText(link) {
  if (!oldTexts.has(link)) {
    const r = await fetch(HELPER + '/gexport', {
      method: 'POST',
      body: JSON.stringify({ url: link, token: await googleAccess() }),
      signal: AbortSignal.timeout(20000),
    });
    if (!r.ok) throw new Error('version ' + r.status);
    oldTexts.set(link, await r.text());
  }
  return oldTexts.get(link);
}

// How alike two paragraphs are, from 0 to 1: the words they share
function alike(a, b) {
  const words = (s) => new Set(s.toLowerCase().match(/\p{L}+/gu) || []);
  const x = words(a);
  const y = words(b);
  const both = [...x].reduce((n, w) => n + (y.has(w) ? 1 : 0), 0);
  return x.size + y.size ? (2 * both) / (x.size + y.size) : 0;
}

$('#wHistory').onclick = async () => {
  if (!editingP) return toast('Tap a paragraph first, then select words');
  const i = +editingP.dataset.i;
  const now = textOf(writing.paras[i], i, loadDraft(writing.b)).replace(/\v/g, '\n');
  $('#hList').innerHTML = '<p class="dim">Looking through the Doc’s history…</p>';
  $('#dlgHistory').dataset.i = i;
  $('#dlgHistory').showModal();
  try {
    const versions = (await versionsSince(writing.b, '1970-01-01T00:00:00Z')).slice(-HISTORY_VERSIONS - 1, -1).reverse(); // newest first, not the current one
    const found = [];
    for (const v of versions) {
      const link = v.exportLinks?.['text/plain'];
      if (!link || !$('#dlgHistory').open) continue;
      const best = (await versionText(link))
        .split(/\r?\n/)
        .reduce((m, line) => {
          const score = alike(now, line);
          return score > m.score ? { line, score } : m;
        }, { line: '', score: 0.3 });
      if (best.line && best.line.trim() !== now.trim() && !found.some((f) => f.text === best.line)) found.push({ text: best.line, when: v.modifiedTime });
    }
    $('#hList').innerHTML =
      found.reduce(
        (h, f, n) =>
          h + `<div class="version"><p class="dim small">${new Date(f.when).toLocaleString()}</p><p class="mine">${esc(f.text)}</p><button class="btn ghost wide" data-n="${n}">↩ Bring it back</button></div>`,
        '',
      ) || '<p class="dim">No older version of this paragraph was found.</p>';
    $('#hList').found = found;
  } catch {
    $('#hList').innerHTML = '<p class="dim">Couldn’t read the Doc’s history. Is Google connected?</p>';
  }
};

$('#hList').onclick = (e) => {
  const n = e.target.closest('[data-n]')?.dataset.n;
  if (n == null) return;
  const i = +$('#dlgHistory').dataset.i;
  const draft = loadDraft(writing.b);
  draft.edits[i] = [{ t: $('#hList').found[n].text.replace(/\n/g, '\v') }];
  keepDraft(draft);
  $('#dlgHistory').close();
  drawDoc();
  drawCount();
  toast('Brought back. Save to put it in the Doc.');
};
