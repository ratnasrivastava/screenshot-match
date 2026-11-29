import { Mic, Square } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useLiveVoice } from '@/hooks/use-live-voice';
import { supabase } from '@/integrations/supabase/client';
import { appendVoiceTranscript, voiceSilenceReached } from '@/lib/voice-answer';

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

export function VoiceAnswerControls({ id, questionId, disabled, answer, onAnswer, onMetadata }: {
  id: string; questionId: string; disabled: boolean; answer: string;
  onAnswer: (answer: string) => void;
  onMetadata: (type: 'chat' | 'voice', transcript: string) => void;
}) {
  const [listening, setListening] = useState(false);
  const [message, setMessage] = useState('');
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const restartTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const transcript = useRef('');
  const segment = useRef('');
  const baseAnswer = useRef('');
  const lastGeneratedAnswer = useRef(answer);
  const accepting = useRef(false);
  const baseTranscript = useRef('');
  const lastSpeech = useRef(0);
  const listeningSince = useRef(0);
  const hasSpoken = useRef(false);
  const preferLive = useRef(false);
  const disabledRef = useRef(disabled);
  disabledRef.current = disabled;

  const call = useLiveVoice({
    getStartData: async () => {
      const { data } = await supabase.auth.getSession();
      if (!data.session) throw new Error('Please log in again, or continue typing.');
      return { token: data.session.access_token, questionId };
    },
    onEvent: event => {
      if (accepting.current && event.type === 'session.input_transcript.delta' && typeof event['delta'] === 'string') {
        lastSpeech.current = Date.now();
        hasSpoken.current = true;
        transcript.current = appendVoiceTranscript(transcript.current, event['delta']);
        segment.current = appendVoiceTranscript(segment.current, event['delta']);
        onMetadata('voice', transcript.current);
        lastGeneratedAnswer.current = `${baseAnswer.current}${baseAnswer.current ? '\n' : ''}${segment.current}`.slice(0, 30000);
        onAnswer(lastGeneratedAnswer.current);
      }
      if (event.type === 'app.silence') {
        accepting.current = false;
        setListening(false);
        setMessage('Voice paused after silence. Tap the mic to resume or keep typing.');
      }
      if (['app.error', 'gateway.error', 'app.greeting.error'].includes(event.type)) {
        accepting.current = false;
        setListening(false);
        setMessage('Microphone unavailable or permission denied. You can type your answer.');
        call.stop();
        onMetadata(transcript.current ? 'voice' : 'chat', transcript.current);
      }
    },
  });
  const stopLive = call.stop;

  const stopAll = useCallback(() => {
    accepting.current = false;
    setListening(false);
    if (restartTimer.current) {
      clearTimeout(restartTimer.current);
      restartTimer.current = null;
    }
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch { /* ignore */ }
      recognitionRef.current = null;
    }
    stopLive();
  }, [stopLive]);

  useEffect(() => { if (disabled) stopAll(); }, [disabled, stopAll]);
  useEffect(() => () => stopAll(), [stopAll]);
  useEffect(() => {
    if (!listening) return;
    const timer = setInterval(() => {
      if (voiceSilenceReached(Date.now(), lastSpeech.current, hasSpoken.current, listeningSince.current)) {
        stopAll();
        setMessage('Voice paused after silence. Tap the mic to resume or keep typing.');
      }
    }, 250);
    return () => clearInterval(timer);
  }, [listening, stopAll]);
  useEffect(() => {
    if (accepting.current && answer !== lastGeneratedAnswer.current) {
      stopAll();
      setMessage('Voice paused while you edit your answer.');
    }
  }, [answer, stopAll]);

  const active = listening || call.status === 'connecting' || call.status === 'connected';

  function commitSegment() {
    const spoken = segment.current.trim();
    if (!spoken) return;
    baseAnswer.current = `${baseAnswer.current}${baseAnswer.current ? ' ' : ''}${spoken}`.slice(0, 30000);
    baseTranscript.current = `${baseTranscript.current}${baseTranscript.current ? ' ' : ''}${spoken}`.trim().slice(0, 30000);
    segment.current = '';
  }

  function beginBrowserRecognition() {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor || preferLive.current) {
      call.start();
      return;
    }
    try {
      const rec = new Ctor();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = 'en-US';
      rec.onresult = event => {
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
        lastSpeech.current = Date.now();
        hasSpoken.current = true;
        segment.current = combined;
        const fullTranscript = `${baseTranscript.current}${baseTranscript.current ? ' ' : ''}${combined}`.trim();
        transcript.current = fullTranscript;
        onMetadata('voice', fullTranscript || combined);
        lastGeneratedAnswer.current = `${baseAnswer.current}${baseAnswer.current ? ' ' : ''}${combined}`.slice(0, 30000);
        onAnswer(lastGeneratedAnswer.current);
      };
      rec.onerror = event => {
        if (recognitionRef.current !== rec) return;
        if (event.error === 'no-speech') {
          setMessage('No speech detected yet. Listening will restart automatically…');
          return;
        }
        if (event.error === 'aborted') return;
        accepting.current = false;
        setListening(false);
        recognitionRef.current = null;
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setMessage('Microphone permission was denied. You can type your answer instead.');
        } else {
          preferLive.current = true;
          setMessage('Browser dictation could not connect. Tap the mic to try live transcription, or keep typing.');
        }
      };
      rec.onend = () => {
        if (recognitionRef.current !== rec) return;
        recognitionRef.current = null;
        if (accepting.current && !disabledRef.current) {
          commitSegment();
          setListening(true);
          setMessage('Still listening…');
          if (!restartTimer.current) {
            restartTimer.current = setTimeout(() => {
              restartTimer.current = null;
              if (accepting.current && !disabledRef.current) beginBrowserRecognition();
            }, 250);
          }
          return;
        }
        accepting.current = false;
        setListening(false);
        setMessage('Voice paused. Tap the mic to resume or keep typing.');
      };
      recognitionRef.current = rec;
      setListening(true);
      rec.start();
    } catch {
      recognitionRef.current = null;
      setListening(false);
      if (accepting.current) call.start();
    }
  }

  function toggleVoice() {
    if (active) {
      stopAll();
      return;
    }
    baseAnswer.current = answer;
    lastGeneratedAnswer.current = answer;
    accepting.current = true;
    segment.current = '';
    baseTranscript.current = transcript.current;
    hasSpoken.current = false;
    listeningSince.current = Date.now();
    lastSpeech.current = Date.now();
    setMessage('Allow microphone access to transcribe your answer. Your words stay editable; the question is not read aloud.');
    beginBrowserRecognition();
  }

  return <div className="answer-box-container">
    <div className="answer-box-wrap">
      <Textarea id={id} value={answer} disabled={disabled} maxLength={30000} onChange={event => onAnswer(event.target.value)} placeholder="Type your answer or tap the microphone icon to speak…" className="interview-answer" />
      <div className="answer-box-controls">
        {active && <span role="status" className="answer-listening-status">Listening…</span>}
        <Button type="button" size="icon" variant={active ? 'destructive' : 'secondary'} className="answer-mic-btn" disabled={disabled || call.status === 'stopping'} aria-label={active ? 'Stop speaking' : 'Speak your answer'} title={active ? 'Stop speaking' : 'Speak your answer'} onClick={toggleVoice}>
          {active ? <Square /> : <Mic />}
        </Button>
      </div>
    </div>
    <audio ref={call.audioRef} muted className="hidden" aria-hidden="true" />
    {message && <p role="status" className="text-sm text-muted-foreground mt-2">{message}</p>}
  </div>;
}
