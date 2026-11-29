import { useEffect, useRef, useState } from 'react';
import { Download, Eye, LoaderCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { downloadBlob, fetchDocument } from '@/lib/document-upload';
import type { SavedDocument } from '@/lib/documents';

export function ResumeViewer({ document: doc, resumeText = '', label = 'View resume', ariaLabel = 'View original resume' }: { document: SavedDocument | null; resumeText?: string; label?: string; ariaLabel?: string }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [blob, setBlob] = useState<Blob | null>(null);
  const [pdfUrl, setPdfUrl] = useState('');
  const [retry, setRetry] = useState(0);
  const canvas = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open || !doc) return;
    const fileDoc = doc;
    let active = true;
    let objectUrl = '';
    setLoading(true);
    setError('');
    setBlob(null);
    setPdfUrl('');
    async function load() {
      try {
        const file = await fetchDocument(fileDoc);
        if (!active) return;
        setBlob(file);
        if (fileDoc.format === 'pdf') {
          objectUrl = URL.createObjectURL(file);
          setPdfUrl(objectUrl);
        } else {
          const { renderAsync } = await import('docx-preview');
          if (!active || !canvas.current) return;
          canvas.current.replaceChildren();
          await renderAsync(file, canvas.current, undefined, { inWrapper: false, renderHeaders: true, renderFooters: true, breakPages: true, renderComments: false, renderAltChunks: false });
        }
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'Your resume could not be opened. Please try again.');
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [open, doc, retry]);

  return <Dialog open={open} onOpenChange={setOpen}>
    <DialogTrigger asChild><Button type="button" variant="outline" size="sm" className="resume-view-trigger" aria-label={ariaLabel}><Eye /><span>{label}</span></Button></DialogTrigger>
    <DialogContent className="resume-viewer-dialog">
      <DialogHeader><DialogTitle>Your original resume</DialogTitle><DialogDescription>{doc ? `${doc.name} · Original ${doc.format.toUpperCase()}` : 'Original pasted resume text'}</DialogDescription></DialogHeader>
      {doc ? <>
        {loading && <div className="interview-loading" role="status"><LoaderCircle className="animate-spin" /><p>Opening your private resume…</p></div>}
        {error && <div><p className="form-error" role="alert">{error}</p><Button type="button" variant="outline" onClick={() => setRetry(value => value + 1)}>Try again</Button></div>}
        {!loading && !error && doc.format === 'pdf' && pdfUrl && <iframe className="resume-pdf-frame" src={pdfUrl} title={`Original resume: ${doc.name}`} />}
        {doc.format === 'docx' && <div className="resume-docx-frame" hidden={loading || !!error}><div ref={canvas} className="resume-docx-canvas" /></div>}
        <div className="document-download-actions"><Button type="button" variant="outline" disabled={!blob} onClick={() => { if (blob) downloadBlob(blob, doc.name); }}><Download />Download original</Button></div>
      </> : <pre className="resume-text-frame">{resumeText}</pre>}
    </DialogContent>
  </Dialog>;
}
