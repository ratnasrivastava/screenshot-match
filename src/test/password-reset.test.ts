import { beforeEach, describe, expect, it, vi } from 'vitest';
import { requestPasswordReset, updateRecoveredPassword } from '@/lib/password-reset';

const mocks = vi.hoisted(() => ({ reset: vi.fn(), update: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { auth: { resetPasswordForEmail: mocks.reset, updateUser: mocks.update } } }));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.reset.mockResolvedValue({ error: null });
  mocks.update.mockResolvedValue({ error: null });
});

describe('Password recovery', () => {
  it('sends the reset link to the public reset-password page', async () => {
    await requestPasswordReset('person@example.com', 'https://coach.example');
    expect(mocks.reset).toHaveBeenCalledWith('person@example.com', { redirectTo: 'https://coach.example/reset-password' });
  });

  it('updates a recovered password without requiring the current password', async () => {
    await updateRecoveredPassword('new-secret');
    expect(mocks.update).toHaveBeenCalledWith({ password: 'new-secret' });
  });
});
