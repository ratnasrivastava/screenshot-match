import { fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { InterviewTabs } from '@/components/interview-tabs';

const mocks = vi.hoisted(() => ({ open: vi.fn(), save: vi.fn(), redo: vi.fn(), evaluate: vi.fn() }));
vi.mock('@tanstack/react-start', () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock('@/lib/interviews.functions', () => ({ openInterview: mocks.open, saveInterviewAnswer: mocks.save, redoInterview: mocks.redo, evaluateInterviewAnswer: mocks.evaluate }));
vi.mock('@/hooks/use-live-voice', () => ({ useLiveVoice: () => ({ status: 'idle', stop: vi.fn(), start: vi.fn(), audioRef: { current: null } }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { auth: { getSession: vi.fn() } } }));

const feedback = {
  Situation: { status: 'Clear', why: 'The context is clear.' }, Task: { status: 'Clear', why: 'The goal is clear.' },
  Action: { status: 'Weak', why: 'Add your specific contribution.' }, Result: { status: 'Missing', why: 'Add the outcome.' },
  whats_right: 'You gave useful context.', whats_wrong: 'The result is not clear.', how_to_improve: 'Explain the outcome and your contribution.',
  vague_claims: [], score: 7,
};
const questions = Array.from({ length: 5 }, (_, index) => ({
  id: `question-${index}`, question_index: index, question: `How did you approach project decision ${index + 1}?`,
  source_requirement: '', resume_evidence: '', answer: '', answered_at: null, input_type: 'chat', transcript: '', star_scores: {},
}));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.open.mockResolvedValue({ state: 'ready', questions: questions.map(question => ({ ...question })), history: [] });
  mocks.save.mockResolvedValue({ answered_at: '2026-11-29T12:00:00Z' });
  mocks.evaluate.mockResolvedValue(feedback);
});

describe('Interview mode consistency', () => {
  it.each(['Role interview', 'Gap interview', 'Resume interview'])('%s provides answers, feedback, history and an editable retry', async title => {
    const queryClient = new QueryClient();
    render(<QueryClientProvider client={queryClient}><InterviewTabs sessionId="session-1" /></QueryClientProvider>);
    fireEvent.click(screen.getByRole('button', { name: new RegExp(title, 'i') }));
    const answer = await screen.findByLabelText('Your answer');
    expect(screen.getByText('Question 1 of 5')).toBeInTheDocument();
    fireEvent.change(answer, { target: { value: 'I owned the discovery work and shipped the agreed project outcome.' } });
    fireEvent.click(screen.getByRole('button', { name: /Submit & get feedback/i }));
    expect(await screen.findAllByLabelText('STAR feedback')).toHaveLength(2);
    expect(screen.getByLabelText('Write another answer')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Answer history (1)' })).toBeInTheDocument();
  });
  it('shows a fresh editable answer box when reopening Role interview with a prior saved answer', async () => {
    const reopenedQuestions = questions.map((q, index) => index === 0 ? {
      ...q, answer: 'Previously saved answer', answered_at: '2026-11-29T10:00:00Z', star_scores: {},
    } : { ...q });
    mocks.open.mockResolvedValueOnce({
      state: 'ready',
      questions: reopenedQuestions,
      history: [{ id: 'hist-1', question_id: 'question-0', question_index: 0, question: reopenedQuestions[0]!.question, answer: 'Earlier scored answer', input_type: 'chat', transcript: '', star_scores: feedback, created_at: '2026-11-29T09:00:00Z' }],
    });
    const queryClient = new QueryClient();
    render(<QueryClientProvider client={queryClient}><InterviewTabs sessionId="session-1" /></QueryClientProvider>);
    fireEvent.click(screen.getByRole('button', { name: /Role interview/i }));
    const answer = await screen.findByLabelText('Your answer');
    expect(answer).toHaveValue('');
    expect(screen.getByRole('button', { name: 'Speak your answer' })).toBeEnabled();
    expect(screen.getByRole('heading', { name: 'Answer history (1)' })).toBeInTheDocument();
  });
});
