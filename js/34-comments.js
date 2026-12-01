'use strict';
// COMMENTS — the comments in the book's Google Doc, while you write: 💬 in the top bar shows how many are open.
// Read them with their replies, answer them, mark them resolved, or jump to the words they're about.
// shortcut: new comments are made in Google Docs (Google's API can't pin one to words). Upgrade: when it can.

let comments = []; // the Doc's comments
let commentsOf = ''; // the book they're from

const COMMENT_FIELDS = 'comments(id,content,resolved,createdTime,author(displayName),quotedFileContent(value),replies(content,action,author(displayName)))';

async function loadComments() {
  const b = writing?.b;
  if (!b?.doc) return;
  commentsOf = b.id;
  try {
    const d = await (await gfetch(`drive/v3/files/${b.doc}/comments?pageSize=100&fields=${COMMENT_FIELDS}`)).json();
    if (writing?.b !== b) return;
    comments = d.comments || [];
  } catch {
    comments = [];
  }
  drawCommentsButton();
  if ($('#dlgComments').open) drawComments();
}

function drawCommentsButton() {
  const open = comments.filter((c) => !c.resolved).length;
  $('#wComments').hidden = !comments.length;
  $('#wCommentsN').textContent = open || '';
}

function drawComments() {
  const all = $('#cResolved').checked;
  const shown = comments.filter((c) => all || !c.resolved);
  $('#cList').innerHTML =
    shown.reduce(
      (h, c) =>
        h +
        `<div class="comment${c.resolved ? ' done' : ''}" data-id="${c.id}">
          ${c.quotedFileContent?.value ? `<button type="button" class="quote mine" data-find>“${esc(c.quotedFileContent.value.slice(0, 120))}”</button>` : ''}
          <p><b class="mine">${esc(c.author?.displayName || '')}</b> <span class="mine">${esc(c.content)}</span></p>
          ${(c.replies || []).reduce((r, x) => (x.content ? r + `<p class="reply"><b class="mine">${esc(x.author?.displayName || '')}</b> <span class="mine">${esc(x.content)}</span></p>` : r), '')}
          ${c.resolved ? '<p class="dim small">✓ Resolved</p>' : `<div class="row2"><input placeholder="Reply" aria-label="Reply"><button type="button" class="btn ghost" data-reply>Send</button></div><button type="button" class="btn ghost wide" data-resolve>✓ Resolve</button>`}
        </div>`,
      '',
    ) || '<p class="dim">No comments to show.</p>';
}

$('#wComments').onclick = () => {
  drawComments();
  $('#dlgComments').showModal();
};
$('#cResolved').onchange = drawComments;

$('#cList').onclick = async (e) => {
  const box = e.target.closest('[data-id]');
  if (!box) return;
  const c = comments.find((x) => x.id === box.dataset.id);
  // the words it's about: found with find and replace (27-find.js)
  if (e.target.closest('[data-find]')) {
    $('#dlgComments').close();
    if ($('#wFind').hidden) $('#wFindBtn').click();
    $('#fText').value = c.quotedFileContent.value.split('\n')[0].slice(0, 60);
    $('#fText').dispatchEvent(new Event('input'));
    return;
  }
  const reply = e.target.closest('[data-reply]');
  const resolve = e.target.closest('[data-resolve]');
  if (!reply && !resolve) return;
  const content = box.querySelector('input').value.trim();
  if (reply && !content) return;
  const body = resolve ? { action: 'resolve', ...(content && { content }) } : { content };
  try {
    await gfetch(`drive/v3/files/${writing.b.doc}/comments/${c.id}/replies?fields=id`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    toast(resolve ? 'Resolved' : 'Reply sent');
    loadComments();
  } catch {
    toast('Couldn’t reach Google. Try again.');
  }
};

// The comments come with the Doc each time it's opened
on('drawn', () => writing?.b && commentsOf !== writing.b.id && loadComments());
$('#dlgWrite').addEventListener('close', () => {
  commentsOf = '';
  comments = [];
  drawCommentsButton();
});
