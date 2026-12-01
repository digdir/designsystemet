import {
  type ExternalConfigSchemaInput,
  externalConfigSchema,
  flattenColors,
  isOldColorSchema,
  parseJsonc,
  removedOverrideWarnings,
} from '@digdir/designsystemet/internal';
import { normalizeConfig, type WorkspaceConfig } from './theme-workspace';

export type ImportedConfig =
  /** `warnings` are about options in the config that were removed and are left out, in English, as in the CLI */
  | { config: WorkspaceConfig; warnings: string[] }
  | { error: 'empty' | 'no-themes' }
  /** `messages` say what is wrong, in English, as they come from the JSON parser and the config schema */
  | { error: 'invalid'; messages: string[] };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

/**
 * Configs made before a theme's colors became one list have them in `main`, `support` and `neutral`.
 * They are moved into one list the way the CLI's migration does it.
 */
const flattenOldColors = (config: unknown) => {
  if (!isRecord(config) || !isRecord(config.themes)) return config;
  const themes = Object.fromEntries(
    Object.entries(config.themes).map(([name, theme]) => [
      name,
      isRecord(theme) && isOldColorSchema(theme)
        ? { ...theme, colors: flattenColors(theme.colors) }
        : theme,
    ]),
  );
  return { ...config, themes };
};

/** Leaves out `overrides.linkVisited`, which was removed in v2, so it isn't exported again with the theme. */
const withoutRemovedOverrides = <T extends { overrides?: object }>(
  theme: T,
): T => {
  if (!theme.overrides || !Object.hasOwn(theme.overrides, 'linkVisited'))
    return theme;
  const { linkVisited: _, ...overrides } = theme.overrides as Record<
    string,
    unknown
  >;
  return { ...theme, overrides };
};

/**
 * Reads the text of a config file into a config the theme builder can edit.
 * The text is read like the CLI reads a config file, so it can have comments and trailing commas.
 */
export function importConfig(text: string): ImportedConfig {
  if (!text.trim()) return { error: 'empty' };

  try {
    return validateConfig(parseJsonc(text));
  } catch (error) {
    return {
      error: 'invalid',
      messages: [error instanceof Error ? error.message : String(error)],
    };
  }
}

/**
 * Checks a config against the config schema and makes it a config the theme builder can edit.
 * This is the only way a config from outside gets into the theme builder: a pasted file and an old shared link both go through it.
 */
export function validateConfig(input: unknown): ImportedConfig {
  const config = flattenOldColors(input);
  const result = externalConfigSchema.safeParse(config);
  if (!result.success) {
    return {
      error: 'invalid',
      messages: result.error.issues.map((issue) =>
        issue.path.length > 0
          ? `${issue.path.join('.')}: ${issue.message}`
          : issue.message,
      ),
    };
  }

  // The config is kept as it was written, not as the schema transforms it, so that it is exported the same way
  const { themes, ...rest } = config as ExternalConfigSchemaInput;
  if (!themes || Object.keys(themes).length === 0)
    return { error: 'no-themes' };
  return {
    config: normalizeConfig({
      ...rest,
      themes: Object.fromEntries(
        Object.entries(themes).map(([name, theme]) => [
          name,
          withoutRemovedOverrides(theme),
        ]),
      ),
    }),
    warnings: removedOverrideWarnings({ themes }),
  };
}
