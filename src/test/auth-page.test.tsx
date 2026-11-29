import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ navigate: vi.fn(), signup: vi.fn(), login: vi.fn(), google: vi.fn(), getUser: vi.fn() }));
vi.mock('@tanstack/react-router', () => ({ createFileRoute: () => (options: unknown) => options, useNavigate: () => mocks.navigate, Link: ({children}: {children: React.ReactNode}) => <a>{children}</a> }));
vi.mock('@/components/auth-context', () => ({ useAccount: () => ({user: null}) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {auth: {signUp: mocks.signup, signInWithPassword: mocks.login, getUser: mocks.getUser}} }));
vi.mock('@/integrations/lovable', () => ({ lovable: {auth: {signInWithOAuth: mocks.google}} }));
import { Auth } from '@/routes/auth';
afterEach(cleanup);
beforeEach(() => vi.resetAllMocks());
function enterCredentials() {
 fireEvent.change(screen.getByLabelText('Email'), {target: {value: 'candidate@example.com'}});
 fireEvent.change(screen.getByLabelText('Password'), {target: {value: 'Unique-example-phrase!'}});
}
describe('Account access', () => {
 it('opens sessions immediately when email signup returns a session', async () => {
  mocks.signup.mockResolvedValue({error: null, data: {session: {user: {id: 'candidate'}}}});
  render(<Auth />);
  fireEvent.mouseDown(screen.getByRole('tab', {name: 'Sign up'}), {button: 0, ctrlKey: false});
  enterCredentials();
  fireEvent.click(screen.getByRole('button', {name: 'Create account'}));
  await waitFor(() => expect(mocks.navigate).toHaveBeenCalledWith({to: '/sessions', replace: true}));
  expect(mocks.signup).toHaveBeenCalledWith({email: 'candidate@example.com', password: 'Unique-example-phrase!', options: {emailRedirectTo: `${window.location.origin}/auth`}});
 });
 it('logs in with email and password without a second factor', async () => {
  mocks.login.mockResolvedValue({error: null, data: {session: {user: {id: 'candidate'}}}});
  render(<Auth />); enterCredentials();
  fireEvent.click(screen.getByRole('button', {name: 'Log in'}));
  await waitFor(() => expect(mocks.navigate).toHaveBeenCalledWith({to: '/sessions', replace: true}));
  expect(mocks.login).toHaveBeenCalledWith({email: 'candidate@example.com', password: 'Unique-example-phrase!'});
 });
 it('does not grant access when signup has no session', async () => {
  mocks.signup.mockResolvedValue({error: null, data: {session: null}});
  render(<Auth />);
  fireEvent.mouseDown(screen.getByRole('tab', {name: 'Sign up'}), {button: 0, ctrlKey: false});
  enterCredentials(); fireEvent.click(screen.getByRole('button', {name: 'Create account'}));
  await screen.findByRole('status'); expect(mocks.navigate).not.toHaveBeenCalled();
 });
 it('uses Google with a public same-origin return and verifies the session', async () => {
  mocks.google.mockResolvedValue({redirected: false});
  mocks.getUser.mockResolvedValue({error: null, data: {user: {id: 'candidate'}}});
  render(<Auth />); fireEvent.click(screen.getByRole('button', {name: 'Continue with Google'}));
  await waitFor(() => expect(mocks.navigate).toHaveBeenCalledWith({to: '/sessions', replace: true}));
  expect(mocks.google).toHaveBeenCalledWith('google', {redirect_uri: `${window.location.origin}/auth`});
 });
});