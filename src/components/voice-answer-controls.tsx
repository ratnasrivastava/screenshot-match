import { Mic, Keyboard, Square, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useLiveVoice } from '@/hooks/use-live-voice';
import { supabase } from '@/integrations/supabase/client';
import { appendVoiceTranscript } from '@/lib/voice-answer';

export function VoiceAnswerControls({questionId, disabled, answer, onAnswer, onMetadata}: {
  questionId: string; disabled: boolean; answer: string;
  onAnswer: (answer: string) => void;
  onMetadata: (type: 'chat' | 'voice', transcript: string) => void;
}) {
  const [option, setOption] = useState<'chat' | 'voice'>('chat');
  const [message, setMessage] = useState('');
  const [paused, setPaused] = useState(false);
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
      if (event.type === 'app.silence') {setPaused(true);setMessage('Voice paused after silence. Your answer is still editable.');}
      if (['app.error','gateway.error','app.greeting.error'].includes(event.type)) {
        accepting.current=false;
        setOption('chat');setMessage('Voice is unavailable or microphone permission was denied. You can keep typing your answer.');
        call.stop();
        // Preserve recorded provenance even when continuing by typing.
        onMetadata(transcript.current ? 'voice' : 'chat', transcript.current);
      }
    },
  });
  useEffect(() => {if(disabled) {accepting.current=false;call.stop();}}, [disabled, call.stop]);
  useEffect(() => {
    if (accepting.current && answer !== lastGeneratedAnswer.current) {
      accepting.current=false;call.stop();setPaused(true);
      setMessage('Voice paused while you edit your answer.');
    }
  }, [answer, call.stop]);
  const active = call.status === 'connecting' || call.status === 'connected';
  function selectType() {accepting.current=false;call.stop();setOption('chat');setMessage('');transcript.current='';segment.current='';onMetadata('chat','');}
  function start() {
    baseAnswer.current = answer;
    lastGeneratedAnswer.current=answer;accepting.current=true;
    segment.current = '';
    setPaused(false);setMessage('');setOption('voice');call.start();
  }
  return <div className="my-4 space-y-3">
    <div className="flex flex-wrap gap-2" role="group" aria-label="Answer options">
      <Button type="button" variant={option==='chat'?'default':'outline'} aria-pressed={option==='chat'} disabled={disabled} onClick={selectType}><Keyboard/>Type</Button>
      <Button type="button" variant={option==='voice'?'default':'outline'} aria-pressed={option==='voice'} disabled={disabled} onClick={()=>{setOption('voice');setMessage('');}}><Mic/>Speak</Button>
    </div>
    {option==='voice'&&<>
      <p className="text-sm text-muted-foreground">Allow microphone access to transcribe your answer. Your question will be read aloud. You can edit the text before submitting.</p>
      <div className="flex flex-wrap items-center gap-3">
        {active?<Button type="button" variant="outline" onClick={()=>{call.stop();setPaused(true);}}><Square/>Stop</Button>:<Button type="button" variant="outline" disabled={disabled||call.status==='stopping'} onClick={start}><Mic/>{paused||call.hasConnected?'Tap to resume':'Allow microphone & start'}</Button>}
        <span role="status" className="text-sm text-muted-foreground">{call.status==='connecting'?'Connecting…':call.status==='connected'?'Listening':call.status==='stopping'?'Stopping…':''}</span>
        {call.playbackBlocked&&<Button type="button" variant="outline" onClick={call.resumePlayback}><Play/>Play question</Button>}
      </div>
    </>}
    <audio ref={call.audioRef} controls className={option==='voice'?'w-full max-w-sm':'hidden'} aria-label="Spoken interview question"/>
    {message&&<p role="status" className="text-sm text-muted-foreground">{message}</p>}
  </div>;
}