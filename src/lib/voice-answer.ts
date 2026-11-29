import { z } from 'zod';

export const answerInputSchema = z.object({
  inputType: z.enum(['chat', 'voice']).default('chat'),
  transcript: z.string().max(30000).default(''),
}).superRefine((data, ctx) => {
  if (data.inputType === 'voice' && !data.transcript.trim()) ctx.addIssue({ code: 'custom', message: 'Record an answer or switch to Type.', path: ['transcript'] });
});
export function answerMetadata(data: z.infer<typeof answerInputSchema>) {
  return { input_type: data.inputType, transcript: data.inputType === 'voice' ? data.transcript : '' };
}
export function appendVoiceTranscript(current: string, delta: string) {
  return (current + delta).slice(0, 30000);
}
export function voiceSilenceReached(now: number, lastSpeech: number, inputStarted: boolean, listeningSince: number) {
  return inputStarted ? now - lastSpeech >= 60000 : now - Math.max(listeningSince, lastSpeech) >= 90000;
}