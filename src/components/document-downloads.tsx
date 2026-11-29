import { useEffect, useRef, useState } from 'react';
import { Download, FileText, X, LoaderCircle } from 'lucide-react';
import { Button } from './ui/button';
import { convertTextToDocx, downloadBlob, fetchDocument } from '@/lib/document-upload';
import type { SavedDocument } from '@/lib/documents';

export function DocumentDownloads({ original, tailoredDocument, tailored }: { original: SavedDocument | null; tailoredDocument: SavedDocument | null; tailored: string }) {
  const [originalBlob,setOriginalBlob] = useState<Blob|null>(null);
  const [wordBlob,setWordBlob] = useState<Blob|null>(null);
  const [error,setError] = useState(''); const [retry,setRetry] = useState(0);
  const [preview,setPreview] = useState(false); const [printReady,setPrintReady] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    let active = true; setWordBlob(null); setOriginalBlob(null); setError('');
    async function prepare() {
      try {
        const [source, word] = await Promise.all([
          original ? fetchDocument(original) : null,
          tailoredDocument ? fetchDocument(tailoredDocument) : tailored ? convertTextToDocx(tailored) : null,
        ]);
        if (active) {setOriginalBlob(source); setWordBlob(word);}
      } catch(e) { if (active) setError(e instanceof Error ? e.message : 'Downloads could not be prepared.'); }
    }
    void prepare(); return () => {active = false;};
  }, [original?.path, tailoredDocument?.path, tailored, retry]);
  async function renderPreview() {
    const body = frame.current?.contentDocument?.body;
    if (!body || !wordBlob) return;
    setPrintReady(false); setError('');
    try {
      const { renderAsync } = await import('docx-preview');
      await renderAsync(wordBlob, body, undefined, { inWrapper: false, renderHeaders: true, renderFooters: true, breakPages: true, renderComments: false, renderAltChunks: false });
      const style = frame.current?.contentDocument?.createElement('style');
      if (style) { style.textContent = '@media print {body{margin:0}section.docx{box-shadow:none!important;margin:0!important;break-after:page}section.docx:last-child{break-after:auto}}'; body.append(style); }
      await frame.current?.contentDocument?.fonts.ready;
      setPrintReady(true);
    } catch(e) { setError(e instanceof Error ? e.message : 'The PDF preview could not be prepared. Download the DOCX instead.'); }
  }
  return <>
    <div className="document-download-actions">
      {original && <Button type="button" variant="outline" disabled={!originalBlob} onClick={() => {if(originalBlob)downloadBlob(originalBlob,original.name);}}><Download/>Original {original.format.toUpperCase()}</Button>}
      {tailored && <><Button type="button" variant="outline" disabled={!wordBlob} onClick={() => {if(wordBlob)downloadBlob(wordBlob,tailoredDocument?.name ?? 'tailored-resume.docx');}}><Download/>Download DOCX</Button><Button type="button" variant="outline" disabled={!wordBlob} onClick={() => {setPrintReady(false);setPreview(true);}}><FileText/>Export PDF</Button></>}
    </div>
    {error && <div><p role="alert" className="form-error">{error}</p><Button type="button" variant="outline" onClick={() => setRetry(n => n+1)}>Retry downloads</Button></div>}
    {preview && <div className="document-preview-overlay" role="dialog" aria-modal="true" aria-label="PDF export">
      <div className="document-preview-dialog"><div className="section-toggle-heading"><h2>PDF export</h2><Button size="icon" variant="ghost" aria-label="Close PDF export" onClick={() => setPreview(false)}><X/></Button></div>
        <p className="text-sm text-muted-foreground">Choose “Save as PDF” in the print dialog. Review pagination first. For the closest match to your original DOCX, open the downloaded file in Word and export it there.</p>
        <iframe ref={frame} title="PDF export preview" sandbox="allow-same-origin allow-modals" srcDoc="<!doctype html><html><head><title>Tailored resume</title></head><body></body></html>" onLoad={() => void renderPreview()} />
        <div className="document-download-actions"><Button disabled={!printReady} onClick={() => frame.current?.contentWindow?.print()}>{!printReady ? <LoaderCircle className="animate-spin"/> : <Download/>}Save as PDF</Button><Button variant="outline" onClick={() => setPreview(false)}>Close</Button></div>
      </div>
    </div>}
  </>;
}