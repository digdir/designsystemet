import { afterEach, describe, expect, it, vi } from 'vitest';
import { removedOverrideWarnings, warnRemovedOverrides } from './schema-overrides.ts';

const linkVisited = { linkVisited: { light: '#663299', dark: '#b49acd' } };

describe('removedOverrideWarnings', () => {
  it('names each theme that still has overrides.linkVisited', () => {
    const warnings = removedOverrideWarnings({
      themes: {
        first: { overrides: linkVisited },
        second: { overrides: { focus: {} } },
        third: { overrides: linkVisited },
      },
    });

    expect(warnings).toEqual([
      'Theme "first": "overrides.linkVisited" was removed in v2 and is ignored.',
      'Theme "third": "overrides.linkVisited" was removed in v2 and is ignored.',
    ]);
  });

  it('is empty when no theme has overrides.linkVisited', () => {
    expect(removedOverrideWarnings({ themes: { theme: { overrides: { focus: {} } } } })).toEqual([]);
    expect(removedOverrideWarnings({ themes: { theme: {} } })).toEqual([]);
    expect(removedOverrideWarnings({ themes: { theme: undefined } })).toEqual([]);
    expect(removedOverrideWarnings({})).toEqual([]);
  });
});

describe('warnRemovedOverrides', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('prints each message with how to style visited links instead', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    warnRemovedOverrides({ themes: { theme: { overrides: linkVisited } } });

    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain('Theme "theme": "overrides.linkVisited" was removed in v2 and is ignored.');
    expect(warn.mock.calls[0][0]).toContain('.ds-link:visited');
  });

  it('prints nothing for a config without overrides.linkVisited', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    warnRemovedOverrides({ themes: { theme: { overrides: { focus: {} } } } });

    expect(warn).not.toHaveBeenCalled();
  });
});
