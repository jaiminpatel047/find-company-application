import { externalUrl } from './url.util';

describe('url utils', () => {
  it('adds a missing scheme and neutralises other ones', () => {
    expect(externalUrl('acme.test')).toBe('https://acme.test');
    expect(externalUrl('http://acme.test')).toBe('http://acme.test');
    expect(externalUrl('javascript:alert(1)')).toBe('https://javascript:alert(1)');
    expect(externalUrl(undefined)).toBe('');
  });
});
