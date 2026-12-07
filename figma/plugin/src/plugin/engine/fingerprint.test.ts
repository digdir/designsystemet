import { describe, expect, it } from 'vitest';
import { canonicalJson, fingerprint } from './fingerprint';

describe('fingerprint', () => {
  it('is the same whatever order maps, sets and object keys are in', () => {
    expect(
      fingerprint({
        a: new Map([
          ['x', 1],
          ['y', 2],
        ]),
        b: new Set(['p', 'q']),
      }),
    ).toBe(
      fingerprint({
        b: new Set(['q', 'p']),
        a: new Map([
          ['y', 2],
          ['x', 1],
        ]),
      }),
    );
  });

  it('differs when a value or the order of an array differs', () => {
    const base = fingerprint({ modes: ['Light', 'Dark'], size: 16 });
    expect(fingerprint({ modes: ['Light', 'Dark'], size: 18 })).not.toBe(base);
    expect(fingerprint({ modes: ['Dark', 'Light'], size: 16 })).not.toBe(base);
  });

  it('is 14 hex digits', () => {
    expect(fingerprint('anything')).toMatch(/^[0-9a-f]{14}$/);
  });
});

describe('canonicalJson', () => {
  it('sorts keys at every level, and keeps arrays as they are', () => {
    expect(canonicalJson({ b: { d: 1, c: [2, 1] }, a: 0 })).toBe(
      '{"a":0,"b":{"c":[2,1],"d":1}}',
    );
  });
});
