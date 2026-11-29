import JSZip from 'jszip';
import { DOMParser, XMLSerializer } from '@xmldom/xmldom';
import type { DocumentEdit } from './documents';

const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
function parse(xml: string) {
  if (/<!DOCTYPE|<!ENTITY/i.test(xml)) throw new Error('This Word document contains unsupported XML.');
  return new DOMParser().parseFromString(xml, 'application/xml');
}
async function load(bytes: ArrayBuffer | Uint8Array) {
  const zip = await JSZip.loadAsync(bytes);
  if (Object.keys(zip.files).length > 2000 || zip.file('word/vbaProject.bin')) throw new Error('This Word document is not supported.');
  const file = zip.file('word/document.xml');
  if (!file) throw new Error('This is not a valid DOCX file.');
  const xml = await file.async('string');
  if (xml.length > 5_000_000) throw new Error('This Word document is too large to edit safely.');
  return { zip, doc: parse(xml) };
}
export async function docxParagraphs(bytes: ArrayBuffer | Uint8Array) {
  const { doc } = await load(bytes);
  return Array.from(doc.getElementsByTagNameNS(W, 'p')).map((p, index) => ({
    index,
    text: Array.from(p.getElementsByTagNameNS(W, 't')).map(t => t.textContent ?? '').join(''),
    editable: !['drawing', 'pict', 'fldChar', 'instrText', 'hyperlink', 'tab', 'br'].some(tag => p.getElementsByTagNameNS(W, tag).length),
  }));
}
// Change only existing text-node contents. All paragraph/run properties and other
// package parts (styles, numbering, sections, media, headers, footers) stay intact.
export async function applyDocxEdits(bytes: ArrayBuffer | Uint8Array, edits: DocumentEdit[]) {
  const { zip, doc } = await load(bytes);
  const paragraphs = Array.from(doc.getElementsByTagNameNS(W, 'p'));
  const used = new Set<number>();
  for (const edit of edits) {
    const p = paragraphs[edit.paragraph];
    if (!p || used.has(edit.paragraph)) throw new Error('The document changes could not be verified.');
    used.add(edit.paragraph);
    if (['drawing', 'pict', 'fldChar', 'instrText', 'hyperlink', 'tab', 'br'].some(tag => p.getElementsByTagNameNS(W, tag).length)) throw new Error('A complex paragraph cannot be edited safely.');
    const nodes = Array.from(p.getElementsByTagNameNS(W, 't'));
    const original = nodes.map(t => t.textContent ?? '').join('');
    const start = original.indexOf(edit.before);
    if (start < 0 || original.indexOf(edit.before, start + 1) >= 0) throw new Error('A document change did not match the original text exactly.');
    const end = start + edit.before.length;
    let offset = 0;
    for (const node of nodes) {
      const text = node.textContent ?? '';
      const nodeStart = offset;
      const nodeEnd = offset + text.length;
      offset = nodeEnd;
      if (nodeEnd <= start || nodeStart >= end) continue;
      const from = Math.max(start, nodeStart);
      const to = Math.min(end, nodeEnd);
      const newStart = Math.floor((from - start) / edit.before.length * edit.after.length);
      const newEnd = to === end ? edit.after.length : Math.floor((to - start) / edit.before.length * edit.after.length);
      node.textContent = text.slice(0, from - nodeStart) + edit.after.slice(newStart, newEnd) + text.slice(to - nodeStart);
      node.setAttribute('xml:space', 'preserve');
    }
  }
  zip.file('word/document.xml', new XMLSerializer().serializeToString(doc));
  return zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
}

// Only used after explicit PDF conversion or when no original Word file exists.
export async function createTextDocx(text: string) {
  const { Document, Packer, Paragraph, TextRun, LevelFormat } = await import('docx');
  const doc = new Document({
    numbering: { config: [{ reference: 'bullets', levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', style: { paragraph: { indent: { left: 360, hanging: 180 } } } }] }] },
    sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } }, children: text.split(/\r?\n/).map(line => {
      const bullet = /^\s*[-•*]\s+/.test(line);
      return new Paragraph({ ...(bullet ? { numbering: { reference: 'bullets', level: 0 } } : {}), children: [new TextRun({ text: line.replace(/^\s*[-•*]\s+/, ''), font: 'Arial', size: 22 })], spacing: { after: 120 } });
    }) }],
  });
  return new Uint8Array(await Packer.toArrayBuffer(doc));
}