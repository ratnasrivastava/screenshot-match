import { supabase } from '@/integrations/supabase/client';
import { DOCX_MIME, validateDocumentFile, type SavedDocument } from './documents';

export async function extractDocumentText(file: File) {
  const format = validateDocumentFile(file);
  if (format === 'docx') {
    const { docxParagraphs } = await import('./docx-engine');
    return (await docxParagraphs(await file.arrayBuffer())).map(p => p.text).filter(Boolean).join('\n');
  }
  const pdfjs = await import('pdfjs-dist');
  const { default: worker } = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdfjs.GlobalWorkerOptions.workerSrc = worker;
  const task = pdfjs.getDocument({ data: await file.arrayBuffer() });
  const pdf = await task.promise;
  try {
    if (pdf.numPages > 50) throw new Error('Choose a PDF with no more than 50 pages.');
    const pages: string[] = [];
    for (let n = 1; n <= pdf.numPages; n++) {
      const content = await (await pdf.getPage(n)).getTextContent();
      let text = '';
      for (const item of content.items) if ('str' in item) text += item.str + (item.hasEOL ? '\n' : ' ');
      pages.push(text.trim());
    }
    const text = pages.join('\n');
    if (!text.trim()) throw new Error('This PDF has no readable text. Upload a DOCX or paste the text from your scanned document.');
    return text;
  } finally { await task.destroy(); }
}
export async function uploadDocument(file: File): Promise<SavedDocument> {
  const format = validateDocumentFile(file);
  const { data } = await supabase.auth.getSession();
  if (!data.session) throw new Error('Please log in again to upload a document.');
  const path = `${data.session.user.id}/${crypto.randomUUID()}.${format}`;
  const result = await supabase.storage.from('session-documents').upload(path, file, { contentType: format === 'pdf' ? 'application/pdf' : DOCX_MIME });
  if (result.error) throw new Error('Your file could not be saved. Please try again.');
  return { path, name: file.name, format };
}
export async function fetchDocument(doc: SavedDocument) {
  const result = await supabase.storage.from('session-documents').download(doc.path);
  if (result.error) throw new Error('Your document could not be downloaded. Please retry.');
  return result.data;
}
export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
export async function convertTextToDocx(text: string) {
  const { createTextDocx } = await import('./docx-engine');
  const bytes = await createTextDocx(text);
  return new Blob([bytes.slice().buffer], { type: DOCX_MIME });
}