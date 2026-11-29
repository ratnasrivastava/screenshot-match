import { useRef, useState } from 'react';
import { FileText, Briefcase, Upload, LoaderCircle, X } from 'lucide-react';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';
import { extractDocumentText, uploadDocument } from '@/lib/document-upload';
import type { SavedDocument } from '@/lib/documents';

export function DocumentInput({ kind, value, onChange, original, onDocument, disabled, onBusy }: {
  kind: 'resume' | 'job'; value: string; onChange: (text: string) => void;
  original: SavedDocument | null; onDocument: (doc: SavedDocument | null) => void;
  disabled: boolean; onBusy: (busy: boolean) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  async function choose(file?: File) {
    if (!file) return;
    setBusy(true); onBusy(true); setError('');
    try {
      const text = await extractDocumentText(file);
      if (text.length > 60000) throw new Error('This document exceeds 60,000 characters. Upload a shorter version.');
      const saved = await uploadDocument(file);
      onDocument(saved); onChange(text);
    } catch (e) { setError(e instanceof Error ? e.message : 'This file could not be read.'); }
    finally { setBusy(false); onBusy(false); if (input.current) input.current.value = ''; }
  }
  return <div>
    <div className="document-input-heading"><label className="document-label" htmlFor={kind}>{kind === 'resume' ? <FileText /> : <Briefcase />}{kind === 'resume' ? 'Your resume' : 'The job post'}</label>
      <Button type="button" size="icon" variant="outline" disabled={disabled || busy} aria-label={`Upload ${kind === 'resume' ? 'resume' : 'job post'} PDF or DOCX`} title="Upload PDF or DOCX" onClick={() => input.current?.click()}>{busy ? <LoaderCircle className="animate-spin" /> : <Upload />}</Button>
      <input ref={input} type="file" className="hidden" accept=".pdf,.docx" aria-label={`${kind} document file`} onChange={e => void choose(e.target.files?.[0])} />
    </div>
    {original && <div className="document-file-name"><FileText /><span>{original.name}</span><Button type="button" size="icon" variant="ghost" disabled={disabled || busy} aria-label={`Remove ${kind} attachment`} onClick={() => onDocument(null)}><X /></Button></div>}
    {busy && <p role="status" className="text-sm text-muted-foreground mb-3">Reading and saving your document…</p>}
    <Textarea id={kind} value={value} disabled={disabled || busy} maxLength={60000} onChange={e => onChange(e.target.value)} placeholder={kind === 'resume' ? 'Paste your resume or upload a PDF / DOCX…' : 'Paste the job post or upload a PDF / DOCX…'} className="document-input" />
    <p className="input-caption">{value.length} characters <span>200 minimum</span></p>
    {error && <p className="form-error" role="alert">{error}</p>}
  </div>;
}