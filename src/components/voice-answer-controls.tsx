import { Mic, Square } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useLiveVoice } from '@/hooks/use-live-voice';
import { supabase } from '@/integrations/supabase/client';
import { appendVoiceTranscript } from '@/lib/voice-answer';

type BrowserSpeechRecognition = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

function getSpeechRecognitionCtor(): (new () => BrowserSpeechRecognition) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { SpeechRecognition?: new () => BrowserSpeechRecognition; webkitSpeechRecognition?: new () => BrowserSpeechRecognition };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function VoiceAnswerControls({id, questionId, disabled, answer, onAnswer, onMetadata}: {
  id: string; questionId: string; disabled: boolean; answer: string;
  onAnswer: (answer: string) => void;
  onMetadata: (type: 'chat' | 'voice', transcript: string) => void;
}) {
  const [listening, setListening] = useState(false);
  const [message, setMessage] = useState('');
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const transcript = useRef('');
  const segment = useRef('');
  const baseAnswer = useRef('');
  const lastGeneratedAnswer = useRef(answer);
  const accepting = useRef(false);

  const call = useLiveVoice({
    getStartData: async () => {
      const {data} = await supabase.auth.getSession();
      if (!data.session) throw new Error('Please log in again, or continue typing.');
      return {token: data.session.access_token, questionId};
    },
    onEvent: event => {
      if (accepting.current && event.type === 'session.input_transcript.delta' && typeof event['delta'] === 'string') {
        transcript.current = appendVoiceTranscript(transcript.current, event['delta']);
        segment.current = appendVoiceTranscript(segment.current, event['delta']);
        onMetadata('voice', transcript.current);
        lastGeneratedAnswer.current = `${baseAnswer.current}${baseAnswer.current ? '\n' : ''}${segment.current}`.slice(0,30000);
        onAnswer(lastGeneratedAnswer.current);
      }
      if (event.type === 'app.silence') {setListening(false);setMessage('Voice paused after silence. Tap the mic to continue or keep typing.');}
      if (['app.error','gateway.error','app.greeting.error'].includes(event.type)) {
        accepting.current=false;setListening(false);
        setMessage('Microphone unavailable or permission denied. You can type your answer.');
        call.stop();
        onMetadata(transcript.current ? 'voice' : 'chat', transcript.current);
      }
    },
  });

  const stopAll = useCallback(() => {
    accepting.current = false;
    setListening(false);
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch { /* ignore */ }
      recognitionRef.current = null;
    }
    call.stop();
  }, [call]);

  useEffect(() => { if (disabled) stopAll(); }, [disabled, stopAll]);
  useEffect(() => () => stopAll(), [stopAll]);
  useEffect(() => {
    if (accepting.current && answer !== lastGeneratedAnswer.current) {
      stopAll();
      setMessage('Voice paused while you edit your answer.');
    }
  }, [answer, stopAll]);

  const active = listening || call.status === 'connecting' || call.status === 'connected';

  function toggleVoice() {
    if (active) { stopAll(); return; }
    baseAnswer.current = answer;
    lastGeneratedAnswer.current = answer;
    accepting.current = true;
    segment.current = '';
    setMessage('');
    const Ctor = getSpeechRecognitionCtor();
    if (Ctor) {
      try {
        const rec = new Ctor();
        rec.continuous = true;
        rec.interimResults = true;
        rec.lang = 'en-US';
        rec.onresult = (event) => {
          if (!accepting.current) return;
          let finalText = '';
          let interimText = '';
          for (let i = 0; i < event.results.length; i++) {
            const res = event.results[i];
            if (!res) continue;
            const piece = res[0]?.transcript ?? '';
            if (res.isFinal) finalText += piece;
            else interimText += piece;
          }
          const combined = `${finalText}${interimText}`.trim();
          if (!combined) return;
          segment.current = combined;
          const fullTranscript = transcript.current ? `${transcript.current} ${finalText}`.trim() : combined;
          if (finalText.trim()) transcript.current = fullTranscript;
          onMetadata('voice', fullTranscript || combined);
          lastGeneratedAnswer.current = `${baseAnswer.current}${baseAnswer.current ? ' ' : ''}${combined}`.slice(0, 30000);
          onAnswer(lastGeneratedAnswer.current);
        };
        rec.onerror = (event) => {
          accepting.current = false;
          setListening(false);
          recognitionRef.current = null;
          if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
            setMessage('Microphone permission was denied. You can type your answer instead.');
          } else if (event.error !== 'no-speech' && event.error !== 'aborted') {
            setMessage('Voice input stopped. Tap the mic to retry or type your answer.');
          }
        };
        rec.onend = () => {
          accepting.current = false;
          setListening(false);
          recognitionRef.current = null;
        };
        recognitionRef.current = rec;
        setListening(true);
        rec.start();
        return;
      } catch {
        recognitionRef.current = null;
        setListening(false);
      }
    }
    call.start();
  }

  return (
    <div className="answer-box-container">
      <div className="answer-box-wrap">
        <Textarea
          id={id}
          value={answer}
          disabled={disabled}
          maxLength={30000}
          onChange={e => onAnswer(e.target.value)}
          placeholder="Type your answer or tap the microphone icon to speak…"
          className="interview-answer"
        />
        <div className="answer-box-controls">
          {active && <span role="status" className="answer-listening-status">Listening…</span>}
          <Button
            type="button"
            size="icon"
            variant={active ? 'destructive' : 'secondary'}
            className="answer-mic-btn"
            disabled={disabled || call.status === 'stopping'}
            aria-label={active ? 'Stop speaking' : 'Speak your answer'}
            title={active ? 'Stop speaking' : 'Speak your answer'}
            onClick={toggleVoice}
          >
            {active ? <Square /> : <Mic />}
          </Button>
        </div>
      </div>
      <audio ref={call.audioRef} muted className="hidden" aria-hidden="true" />
      {message && <p role="status" className="text-sm text-muted-foreground mt-2">{message}</p>}
    </div>
  );
}