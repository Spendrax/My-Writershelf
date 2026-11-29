'use strict';
// DOWNLOAD A BOOK — from the book card:
//   • as text (.txt): the Doc as Google Docs gives it
//   • as an e-book (.epub) to read on a phone or an e-reader: a chapter at each of the biggest headings, with
//     bold, italic, underline, strikethrough and links. Made right here, in the phone (no other service).
// shortcut: pictures and tables aren't in the e-book. Upgrade: fetch each picture and add it to the file.

function download(blob, name) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name.replace(/[\\/:*?"<>|]/g, '').trim() || 'book' });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
}

async function exportText(b) {
  try {
    const text = await (await gfetch(`drive/v3/files/${b.doc}/export?mimeType=text/plain`)).text();
    download(new Blob([text], { type: 'text/plain;charset=utf-8' }), b.title + '.txt');
  } catch {
    toast('Couldn’t read this Doc. Is Google connected?');
  }
}

/* ---------- A zip file (an e-book is one), with nothing compressed ---------- */

const CRC = Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});
const crc32 = (bytes) => (bytes.reduce((c, x) => CRC[(c ^ x) & 255] ^ (c >>> 8), 0xffffffff) ^ 0xffffffff) >>> 0;

function zip(files) {
  const enc = new TextEncoder();
  const parts = [];
  const dir = [];
  let at = 0;
  for (const f of files) {
    const name = enc.encode(f.name);
    const data = typeof f.data === 'string' ? enc.encode(f.data) : f.data;
    const head = (sig, extra) => {
      const v = new DataView(new ArrayBuffer(extra ? 46 : 30));
      const fields = extra
        ? [[0, sig, 4], [4, 20, 2], [6, 20, 2], [8, 0x800, 2], [10, 0, 2], [16, crc32(data), 4], [20, data.length, 4], [24, data.length, 4], [28, name.length, 2], [42, at, 4]]
        : [[0, sig, 4], [4, 20, 2], [6, 0x800, 2], [8, 0, 2], [14, crc32(data), 4], [18, data.length, 4], [22, data.length, 4], [26, name.length, 2]];
      fields.forEach(([o, x, size]) => (size === 4 ? v.setUint32(o, x, true) : v.setUint16(o, x, true)));
      return new Uint8Array(v.buffer);
    };
    parts.push(head(0x04034b50), name, data);
    dir.push(head(0x02014b50, true), name);
    at += 30 + name.length + data.length;
  }
  const size = dir.reduce((n, d) => n + d.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  [[0, 0x06054b50, 4], [8, files.length, 2], [10, files.length, 2], [12, size, 4], [16, at, 4]].forEach(([o, x, s]) =>
    s === 4 ? end.setUint32(o, x, true) : end.setUint16(o, x, true),
  );
  return new Blob([...parts, ...dir, end], { type: 'application/epub+zip' });
}

/* ---------- The e-book ---------- */

const xml = esc; // (its &#39; for ' is fine in an e-book too)
const runXHTML = (r) => {
  const h = LOOKS_RUN.reduce((h, [k, , tags]) => (r[k] ? `<${tags.split(',')[0].toLowerCase()}>${h}</${tags.split(',')[0].toLowerCase()}>` : h), xml(r.t).replace(/\v/g, '<br/>'));
  return r.l && /^https?:/.test(r.l) ? `<a href="${xml(r.l)}">${h}</a>` : h;
};
const page = (title, body, lang) =>
  `<?xml version="1.0" encoding="utf-8"?>\n<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="${lang}" lang="${lang}"><head><meta charset="utf-8"/><title>${xml(title)}</title><link rel="stylesheet" href="style.css"/></head><body>${body}</body></html>`;

// The Doc cut into chapters at its biggest headings (what comes before the first one is a chapter too)
function bookChapters(b, paras) {
  const top = paras.reduce((m, p) => (p.h && p.text.trim() ? Math.min(m, p.lvl) : m), 9);
  let n = 0;
  return paras.reduce((list, p) => {
    if (p.fixed && !p.text.trim()) return list;
    const text = p.text.replace(/\v/g, ' ').trim();
    if (p.h && text && p.lvl === top) list.push({ title: text, body: '' });
    else if (!list.length) list.push({ title: b.title, body: '' });
    const ch = list[list.length - 1];
    const inner = p.runs.reduce((h, r) => h + runXHTML(r), '');
    if (p.h && text) ch.body += `<h${Math.min(3, Math.max(1, p.lvl - top + 1))}>${inner}</h${Math.min(3, Math.max(1, p.lvl - top + 1))}>`;
    else if (text) ch.body += `<p${p.align === 'CENTER' ? ' class="c"' : ''}>${p.list ? (p.list === 'number' ? `${++n}. ` : '• ') : ((n = 0), '')}${inner}</p>`;
    return list;
  }, []);
}

async function exportEpub(b) {
  let doc;
  try {
    doc = await readDoc(b);
  } catch {
    return toast('Couldn’t read this Doc. Is Google connected?');
  }
  const lang = document.documentElement.lang || 'en';
  const chapters = bookChapters(b, doc.paras);
  const id = 'urn:uuid:' + (b.id || uid());
  const modified = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  const files = [
    { name: 'mimetype', data: 'application/epub+zip' }, // first, as e-readers expect
    {
      name: 'META-INF/container.xml',
      data: '<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/book.opf" media-type="application/oebps-package+xml"/></rootfiles></container>',
    },
    {
      name: 'OEBPS/book.opf',
      data:
        `<?xml version="1.0" encoding="utf-8"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id" xml:lang="${lang}">` +
        `<metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">${id}</dc:identifier><dc:title>${xml(b.title)}</dc:title><dc:language>${lang}</dc:language><meta property="dcterms:modified">${modified}</meta></metadata>` +
        `<manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/><item id="css" href="style.css" media-type="text/css"/>` +
        chapters.reduce((h, c, n) => h + `<item id="c${n}" href="c${n}.xhtml" media-type="application/xhtml+xml"/>`, '') +
        `</manifest><spine>${chapters.reduce((h, c, n) => h + `<itemref idref="c${n}"/>`, '')}</spine></package>`,
    },
    {
      name: 'OEBPS/nav.xhtml',
      data: page(b.title, `<nav epub:type="toc"><h1>${xml(b.title)}</h1><ol>${chapters.reduce((h, c, n) => h + `<li><a href="c${n}.xhtml">${xml(c.title)}</a></li>`, '')}</ol></nav>`, lang),
    },
    { name: 'OEBPS/style.css', data: 'body{font-family:serif;line-height:1.5}p{margin:0;text-indent:1.4em}h1,h2,h3{text-align:center;margin:2em 0 1em}p.c{text-align:center;text-indent:0}' },
    ...chapters.map((c, n) => ({ name: `OEBPS/c${n}.xhtml`, data: page(c.title, c.body, lang) })),
  ];
  download(zip(files), b.title + '.epub');
}
