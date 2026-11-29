import { describe, expect, it } from 'vitest';
import { answerInputSchema, answerMetadata, appendVoiceTranscript, voiceSilenceReached } from '@/lib/voice-answer';

describe('Voice answer rules', () => {
  it('saves typed answers as chat without a transcript', () => {
    expect(answerMetadata(answerInputSchema.parse({inputType:'chat',transcript:'old voice'}))).toEqual({input_type:'chat',transcript:''});
  });
  it('saves the exact voice transcript separately from the editable answer', () => {
    expect(answerMetadata(answerInputSchema.parse({inputType:'voice',transcript:'I used Room for offline caching.'}))).toEqual({input_type:'voice',transcript:'I used Room for offline caching.'});
  });
  it('preserves live fragments exactly including whitespace and repetitions', () => {
    expect(appendVoiceTranscript('I used ', 'Room, Room.')).toBe('I used Room, Room.');
  });
  it('rejects voice submission without a transcript while allowing typing fallback', () => {
    expect(answerInputSchema.safeParse({inputType:'voice',transcript:''}).success).toBe(false);
    expect(answerInputSchema.safeParse({inputType:'chat',transcript:''}).success).toBe(true);
  });
  it('keeps listening through normal thinking pauses and only pauses after long silence', () => {
    expect(voiceSilenceReached(6000,1000,true,0)).toBe(false);
    expect(voiceSilenceReached(31000,1000,true,0)).toBe(false);
    expect(voiceSilenceReached(60999,1000,true,0)).toBe(false);
    expect(voiceSilenceReached(61000,1000,true,0)).toBe(true);
    expect(voiceSilenceReached(61000,59000,true,0)).toBe(false);
  });
});