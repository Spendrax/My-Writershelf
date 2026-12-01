'use strict';
// SPELLING AND GRAMMAR — in "Open and write" (10-write.js): ✓ checks the paragraph you're changing with
// LanguageTool (free, it finds the language by itself). Mistakes get a wavy line and a list below the toolbar,
// with suggestions to tap. The paragraph's text is sent to LanguageTool for the check, nothing else.
// shortcut: one paragraph at a time (the free service takes about 20 checks a minute). Upgrade: a whole chapter.

const CHECKER = 'https://api.languagetool.org/v2/check';
let checking = null; // { i: paragraph number, issues: [{ at, len, message, fixes }] }

$('#wTools').insertAdjacentHTML('beforeend', '<button type="button" id="wSpell" aria-label="Check spelling and grammar">✓</button>');

function closeCheck() {
  checking = null;
  $('#wCheck').hidden = true;
  CSS.highlights?.delete('ws-check');
}

function drawCheck() {
  const { i, issues } = checking;
  const text = textOf(writing.paras[i], i, loadDraft(writing.b));
  $('#wCheck').hidden = false;
  $('#wCheck').innerHTML = !issues.length
    ? '<p>✓ <span>No mistakes found</span></p><button type="button" data-shut>OK</button>'
    : issues.reduce(
        (h, m, n) =>
          h +
          `<div class="issue"><p><b class="mine">${esc(text.substr(m.at, m.len))}</b> <span class="dim">${esc(m.message)}</span></p>` +
          m.fixes.reduce((b, f) => b + `<button type="button" data-n="${n}" data-fix="${esc(f)}">${esc(f) || '⌫'}</button>`, '') +
          `<button type="button" data-n="${n}" data-skip class="dim">Ignore</button></div>`,
        '',
      ) + '<p class="dim small">Checked by LanguageTool</p>';
  if (window.CSS?.highlights) {
    const ranges = issues.reduce((l, m) => {
      const r = domRange({ i, at: m.at, len: m.len }); // 27-find.js
      return r ? l.concat(r) : l;
    }, []);
    CSS.highlights.set('ws-check', new Highlight(...ranges));
  }
}

$('#wSpell').onclick = async () => {
  if (!editingP) return toast('Tap a paragraph first, then select words');
  const i = +editingP.dataset.i;
  const text = textOf(writing.paras[i], i, loadDraft(writing.b)).replace(/\v/g, '\n');
  if (!text.trim()) return;
  $('#wSpell').classList.add('on');
  try {
    const body = new URLSearchParams({ text, language: 'auto', preferredVariants: 'en-CA,de-DE,pt-PT' });
    const r = await fetch(CHECKER, { method: 'POST', body, signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error(r.status);
    const { matches } = await r.json();
    checking = {
      i,
      issues: matches.map((m) => ({ at: m.offset, len: m.length, message: m.message, fixes: m.replacements.slice(0, 3).map((x) => x.value) })),
    };
    drawCheck();
  } catch {
    toast('Couldn’t check right now. Try again in a minute.');
  }
  $('#wSpell').classList.remove('on');
};

$('#wCheck').addEventListener('pointerdown', (e) => e.preventDefault()); // keeps the paragraph you're in
$('#wCheck').onclick = (e) => {
  if (e.target.closest('[data-shut]')) return closeCheck();
  const btn = e.target.closest('[data-n]');
  if (!btn || !checking) return;
  const m = checking.issues[btn.dataset.n];
  checking.issues = checking.issues.filter((x) => x !== m);
  if (btn.dataset.fix != null) {
    // the fix, with the look of the words it replaces (27-find.js); the mistakes after it move with it
    const { i } = checking;
    const draft = loadDraft(writing.b);
    const runs = spliceRuns(draft.edits[i] || writing.paras[i].runs, m.at, m.len, btn.dataset.fix);
    if (sameRuns(runs, writing.paras[i].runs)) delete draft.edits[i];
    else draft.edits[i] = runs;
    keepDraft(draft);
    const moved = btn.dataset.fix.length - m.len;
    checking.issues.forEach((x) => x.at > m.at && (x.at += moved));
    drawDoc();
    drawCount();
    const p = $(`#wDoc p[data-i="${i}"]`);
    if (p) editable(p);
  }
  if (checking.issues.length) drawCheck();
  else closeCheck();
};

// Leaving the paragraph or the Doc: the check ends
document.addEventListener('selectionchange', () => checking && editingP && +editingP.dataset.i !== checking.i && closeCheck());
$('#dlgWrite').addEventListener('close', closeCheck);
