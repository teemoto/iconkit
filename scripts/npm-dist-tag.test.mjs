import { describe, expect, it } from 'vitest';
import { npmDistTag } from './npm-dist-tag.mjs';

describe('npmDistTag', () => {
  it('uses alpha for prerelease versions', () => {
    expect(npmDistTag('0.1.0-alpha.1')).toBe('alpha');
    expect(npmDistTag('1.0.0-rc.1')).toBe('alpha');
  });

  it('uses latest for stable versions', () => {
    expect(npmDistTag('0.1.0')).toBe('latest');
    expect(npmDistTag('1.0.0')).toBe('latest');
  });

  it('rejects a missing version', () => {
    expect(() => npmDistTag()).toThrow('A package version is required.');
    expect(() => npmDistTag('')).toThrow('A package version is required.');
  });
});
