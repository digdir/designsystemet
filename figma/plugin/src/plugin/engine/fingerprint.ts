// A short hash of what was read from the file. The plan stores the fingerprint of the file it was made from; before
// applying, the file is read again, and if the fingerprint differs, the file has changed since the preview.

/**
 * A hash of the value's content. Maps, sets and object keys are sorted first, so the order things were read in
 * doesn't matter, only what they hold.
 */
export function fingerprint(value: unknown): string {
  return hash(canonicalJson(value));
}

/** JSON with object keys, map entries and set items in a fixed order. */
export function canonicalJson(value: unknown): string {
  return JSON.stringify(canonical(value));
}

function canonical(value: unknown): unknown {
  if (value instanceof Map) {
    return [...value]
      .map(([key, item]) => [canonical(key), canonical(item)] as const)
      .sort(([a], [b]) => compare(a, b));
  }
  if (value instanceof Set) {
    return [...value].map(canonical).sort(compare);
  }
  if (Array.isArray(value)) {
    return value.map(canonical);
  }
  if (typeof value === 'object' && value !== null) {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [
          key,
          canonical((value as Record<string, unknown>)[key]),
        ]),
    );
  }
  return value;
}

const compare = (a: unknown, b: unknown): number => {
  const x = JSON.stringify(a);
  const y = JSON.stringify(b);
  return x < y ? -1 : x > y ? 1 : 0;
};

/** cyrb53: a fast 53-bit string hash, as 14 hex digits. Not for security, only to tell states apart. */
function hash(text: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ code, 2654435761);
    h2 = Math.imul(h2 ^ code, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507);
  h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507);
  h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const value = 4294967296 * (2097151 & h2) + (h1 >>> 0);
  return value.toString(16).padStart(14, '0');
}
