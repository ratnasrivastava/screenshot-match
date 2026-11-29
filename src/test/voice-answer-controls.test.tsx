import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useState } from 'react';
import { VoiceAnswerControls } from '@/components/voice-answer-controls';

const mocks=vi.hoisted(()=>({stop:vi.fn(),start:vi.fn()}));
vi.mock('@/hooks/use-live-voice',()=>({useLiveVoice:()=>({status:'idle',stop:mocks.stop,start:mocks.start,audioRef:{current:null}})}));
vi.mock('@/integrations/supabase/client',()=>({supabase:{auth:{getSession:vi.fn()}}}));
type ResultEvent={results:ArrayLike<{isFinal:boolean;0:{transcript:string}}>;resultIndex:number};
let recognition:MockRecognition|undefined;
class MockRecognition {
  continuous=false;interimResults=false;lang='';onresult:((e:ResultEvent)=>void)|null=null;onerror:((e:{error:string})=>void)|null=null;onend:(()=>void)|null=null;
  start=vi.fn();stop=vi.fn();constructor(){recognition=this;}
}
function Harness(){const [answer,setAnswer]=useState('');return <VoiceAnswerControls id="answer" questionId="question" disabled={false} answer={answer} onAnswer={setAnswer} onMetadata={vi.fn()}/>;}
afterEach(()=>{vi.useRealTimers();vi.unstubAllGlobals();vi.clearAllMocks();recognition=undefined;});
describe('Candidate dictation',()=>{
  it('keeps listening through rerenders and inserts spoken words into the editable answer',()=>{
    Object.defineProperty(window,'SpeechRecognition',{configurable:true,value:MockRecognition});
    render(<Harness/>);fireEvent.click(screen.getByRole('button',{name:'Speak your answer'}));
    expect(recognition?.start).toHaveBeenCalledOnce();expect(recognition?.stop).not.toHaveBeenCalled();
    act(()=>recognition?.onresult?.({resultIndex:0,results:[{isFinal:true,0:{transcript:'I used Looker to track conversion.'}}]}));
    expect(screen.getByRole('textbox')).toHaveValue('I used Looker to track conversion.');
    expect(recognition?.stop).not.toHaveBeenCalled();
    expect(screen.getByRole('button',{name:'Stop speaking'})).toBeEnabled();
    fireEvent.change(screen.getByRole('textbox'),{target:{value:'Edited answer'}});
    expect(recognition?.stop).toHaveBeenCalledOnce();
  });
  it('restarts after a browser pause without losing the first spoken words',()=>{
    vi.useFakeTimers();
    Object.defineProperty(window,'SpeechRecognition',{configurable:true,value:MockRecognition});
    render(<Harness/>);fireEvent.click(screen.getByRole('button',{name:'Speak your answer'}));
    const first=recognition;
    act(()=>first?.onresult?.({resultIndex:0,results:[{isFinal:true,0:{transcript:'First part.'}}]}));
    act(()=>first?.onerror?.({error:'no-speech'}));
    expect(screen.getByRole('button',{name:'Stop speaking'})).toBeEnabled();
    act(()=>first?.onend?.());
    act(()=>{vi.advanceTimersByTime(300);});
    expect(recognition).not.toBe(first);expect(recognition?.start).toHaveBeenCalledOnce();
    act(()=>recognition?.onresult?.({resultIndex:0,results:[{isFinal:true,0:{transcript:'Second part.'}}]}));
    expect(screen.getByRole('textbox')).toHaveValue('First part. Second part.');
  });
  it('stays listening across a 20-second thinking pause without requiring a resume tap',()=>{
    vi.useFakeTimers();
    Object.defineProperty(window,'SpeechRecognition',{configurable:true,value:MockRecognition});
    render(<Harness/>);fireEvent.click(screen.getByRole('button',{name:'Speak your answer'}));
    act(()=>recognition?.onresult?.({resultIndex:0,results:[{isFinal:true,0:{transcript:'I led the migration'}}]}));
    act(()=>{vi.advanceTimersByTime(20000);});
    expect(recognition?.stop).not.toHaveBeenCalled();
    expect(screen.getByRole('button',{name:'Stop speaking'})).toBeEnabled();
    act(()=>recognition?.onresult?.({resultIndex:0,results:[{isFinal:true,0:{transcript:'I led the migration across three services.'}}]}));
    expect(screen.getByRole('textbox')).toHaveValue('I led the migration across three services.');
  });
});