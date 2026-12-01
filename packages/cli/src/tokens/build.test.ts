import { describe, expect, it } from 'vitest';
import { removedTokenWarnings } from './build.ts';

const build = (...paths: string[][]) => ({ tokens: paths.map((path) => ({ path })) });

describe('removedTokenWarnings', () => {
  it('warns about link.color.visited, removed in v2, from design tokens made before v2', () => {
    const warnings = removedTokenWarnings([
      build(['color', 'accent', 'text-default']),
      build(['link', 'color', 'visited'], ['opacity', 'disabled']),
      build(['link', 'color', 'visited']),
    ]);
    expect(warnings).toEqual([expect.stringContaining('"link.color.visited", which was removed in v2')]);
  });

  it('gives no warnings for design tokens without it', () => {
    expect(removedTokenWarnings([build(['color', 'link', 'visited'], ['link', 'color'])])).toEqual([]);
  });
});
