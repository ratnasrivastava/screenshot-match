import { useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { useQueryClient } from '@tanstack/react-query';
import { Sparkles, LoaderCircle, Copy, Check, RotateCcw, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { tailorResume } from '@/lib/sessions.functions';
import type { GapResponses } from '@/lib/coach';
import type { SavedDocument } from '@/lib/documents';
import { DocumentDownloads } from './document-downloads';

export function TailorResumeSection({
  sessionId,
  responses,
  initialTailored,
  originalDocument,
  initialDocument,
}: {
  sessionId: string;
  responses: GapResponses;
  initialTailored: string;
  originalDocument: SavedDocument | null;
  initialDocument: SavedDocument | null;
}) {
  const runTailor = useServerFn(tailorResume);
  const qc = useQueryClient();
  const [tailored, setTailored] = useState(initialTailored);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(true);
  const [tailoredDocument,setTailoredDocument] = useState(initialDocument);

  async function generate() {
    setBusy(true);
    setError('');
    try {
      const res = await runTailor({ data: { id: sessionId, responses, convertPdf: originalDocument?.format === 'pdf' } });
      setTailored(res.tailored_resume);
      setTailoredDocument(res.tailored_document);
      void qc.invalidateQueries({ queryKey: ['session', sessionId] });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Your tailored resume could not be created. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function copyText() {
    if (!tailored) return;
    try {
      await navigator.clipboard.writeText(tailored);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Could not copy automatically. You can select and copy the text below.');
    }
  }

  return (
    <section className="tailor-section" aria-label="Tailor resume">
      <div className="section-toggle-heading"><h2>Resume</h2><Button type="button" size="icon" variant="ghost" aria-expanded={expanded} aria-controls="resume-section-content" aria-label={expanded?'Collapse resume section':'Show resume section'} title={expanded?'Collapse resume section':'Show resume section'} onClick={()=>setExpanded(v=>!v)}><ChevronDown className={expanded?'':'-rotate-90'}/></Button></div>
      <div id="resume-section-content" hidden={!expanded}>
      <div className="tailor-header">
        <div>
          <p className="eyebrow">TAILOR YOUR RESUME</p>
          <h2>Update your resume for this role</h2>
          {originalDocument?.format === 'pdf' ? <p className="text-muted-foreground">Your original PDF stays unchanged. Conversion creates an editable Word copy from its text; fonts and layout may differ. Review it before exporting as PDF.</p> : originalDocument ? <p className="text-muted-foreground">Your original Word structure and formatting are retained. Longer wording may change line breaks or pagination; review the downloaded document.</p> : <p className="text-muted-foreground">Based on your original resume and your answers on missing and buried requirements.</p>}
        </div>
        <Button size="lg" disabled={busy} onClick={() => void generate()}>
          {busy ? <LoaderCircle className="animate-spin" /> : tailored ? <RotateCcw /> : <Sparkles />}
          {busy ? 'Tailoring your resume…' : originalDocument?.format === 'pdf' ? 'Convert PDF to DOCX & tailor' : tailored ? 'Regenerate tailored resume' : 'Tailor resume'}
        </Button>
      </div>
      {error && <p role="alert" className="form-error">{error}</p>}
      <DocumentDownloads original={originalDocument} tailoredDocument={tailoredDocument} tailored={tailored}/>
      {tailored && (
        <div className="tailored-resume-card">
          <div className="tailored-resume-top">
            <h3>Tailored resume</h3>
            <Button type="button" variant="outline" size="sm" onClick={() => void copyText()}>
              {copied ? <Check /> : <Copy />}
              {copied ? 'Copied' : 'Copy resume'}
            </Button>
          </div>
          <pre className="tailored-resume-text">{tailored}</pre>
        </div>
      )}
      </div>
    </section>
  );
}