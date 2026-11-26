import { safeReturnUrl } from './navigation.utils';

describe('safeReturnUrl', () => {
  it('keeps internal paths', () => {
    expect(safeReturnUrl('/rooms')).toBe('/rooms');
    expect(safeReturnUrl('/alerts?status=OPEN')).toBe('/alerts?status=OPEN');
  });

  it('falls back to the overview for missing values', () => {
    expect(safeReturnUrl(null)).toBe('/');
    expect(safeReturnUrl(undefined)).toBe('/');
    expect(safeReturnUrl('')).toBe('/');
  });

  it('rejects absolute, protocol-relative, backslash, and login URLs', () => {
    expect(safeReturnUrl('https://evil.example/rooms')).toBe('/');
    expect(safeReturnUrl('//evil.example/rooms')).toBe('/');
    expect(safeReturnUrl('/\\evil.example/rooms')).toBe('/');
    expect(safeReturnUrl('/login?returnUrl=/rooms')).toBe('/');
  });
});
