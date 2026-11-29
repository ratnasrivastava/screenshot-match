import { z } from 'zod';

export const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
export const documentSchema = z.object({ path: z.string().min(1), name: z.string().min(1).max(240), format: z.enum(['pdf', 'docx']) });
export type SavedDocument = z.infer<typeof documentSchema>;
export function readDocument(value: unknown): SavedDocument | null {
  const result = documentSchema.safeParse(value);
  return result.success ? result.data : null;
}
export function validateDocumentFile(file: { name: string; size: number }) {
  if (!/\.(pdf|docx)$/i.test(file.name)) throw new Error('Choose a PDF or DOCX file.');
  if (file.size > 10 * 1024 * 1024) throw new Error('Choose a file smaller than 10 MB.');
  if (!file.size) throw new Error('This file is empty.');
  return /\.pdf$/i.test(file.name) ? 'pdf' as const : 'docx' as const;
}
export const documentEditsSchema = z.object({ edits: z.array(z.object({ paragraph: z.number().int().nonnegative(), before: z.string().min(1), after: z.string().min(1).max(4000) })).max(100) });
export type DocumentEdit = z.infer<typeof documentEditsSchema>['edits'][number];
export function canTailorOriginal(format: 'pdf' | 'docx', convertPdf: boolean) {
  return format === 'docx' || convertPdf;
}
export function sessionName(company: string, role: string, fallback: string, job: string) {
  const verified = (s: string) => !!s.trim() && job.toLowerCase().includes(s.trim().toLowerCase());
  const parts = [company, role].filter(verified).map(s => s.trim());
  return (parts.length ? [...new Set(parts)].join(' - ') : verified(fallback) ? fallback.trim() : job.split(/\r?\n/).find(s => s.trim())?.trim() || 'Job preparation').slice(0, 160);
}