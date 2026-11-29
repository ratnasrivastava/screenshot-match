export function isWeakPasswordError(error: { code?: string | undefined; message: string }): boolean {
  return error.code === 'weak_password' || /password is known to be weak and easy to guess/i.test(error.message);
}