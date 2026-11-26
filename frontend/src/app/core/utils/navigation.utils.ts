export function safeReturnUrl(value: string | null | undefined): string {
  if (!value) {
    return '/';
  }
  if (
    !value.startsWith('/') ||
    value.startsWith('//') ||
    value.includes('\\') ||
    value.startsWith('/login')
  ) {
    return '/';
  }
  return value;
}
