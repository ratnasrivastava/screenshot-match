import { useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { useQueryClient } from '@tanstack/react-query';
import { Sparkles, LoaderCircle, Copy, Check, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { tailorResume } from '@/lib/sessions.functions';
import type { GapResponses } from '@/lib/coach';

export function TailorResumeSection({
  sessionId,
  responses,
  initialTailored,
}: {
  sessionId: string;
  responses: GapResponses;
  initialTailored: string;
}) {
  const runTailor = useServerFn(tailorResume);
  const qc = useQueryClient();
  const [tailored, setTailored] = useState(initialTailored);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  async function generate() {
    setBusy(true);
    setError('');
    try {
      const res = await runTailor({ data: { id: sessionId, responses } });
      setTailored(res.tailored_resume);
      await qc.invalidateQueries({ queryKey: ['session', sessionId] });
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
      <div className="tailor-header">
        <div>
          <p className="eyebrow">TAILOR YOUR RESUME</p>
          <h2>Update your resume for this role</h2>
          <p className="text-muted-foreground">
            Uses your original resume and your answers on missing and buried requirements — never inventing experience.
          </p>
        </div>
        <Button size="lg" disabled={busy} onClick={() => void generate()}>
          {busy ? <LoaderCircle className="animate-spin" /> : tailored ? <RotateCcw /> : <Sparkles />}
          {busy ? 'Tailoring your resume…' : tailored ? 'Regenerate tailored resume' : 'Tailor resume'}
        </Button>
      </div>
      {error && <p role="alert" className="form-error">{error}</p>}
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
    </section>
  );
}