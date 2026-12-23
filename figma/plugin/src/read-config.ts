import {
  type ConfigSchema,
  configSchema,
  externalConfigSchema,
  flattenColors,
  isOldColorSchema,
  parseConfig,
  validateConfig,
} from '@digdir/designsystemet/internal';

/**
 * Configs from before a theme's colors became one list have them in `main` and `support`. They're moved into one list
 * the way the CLI does it, main colors first, so the config doesn't have to be updated before it's imported.
 */
function flattenOldColors(config: ConfigSchema): ConfigSchema {
  const themes = Object.entries(config?.themes ?? {});
  if (!themes.some(([, theme]) => isOldColorSchema(theme))) return config;
  return {
    ...config,
    themes: Object.fromEntries(
      themes.map(([name, theme]) => [
        name,
        isOldColorSchema(theme)
          ? { ...theme, colors: flattenColors(theme.colors) }
          : theme,
      ]),
    ),
  };
}

/** Parses and validates a config, and fills in the defaults. Throws an error to show to the user if it can't be used. */
export function readConfig(
  configText: string,
): ConfigSchema & { themes: NonNullable<ConfigSchema['themes']> } {
  const parsedConfig = flattenOldColors(parseConfig<ConfigSchema>(configText));

  // The public schema first, so configs using internal fields are rejected with a user-facing error. The full schema
  // then fills in the internal defaults.
  const externalConfig = validateConfig(externalConfigSchema, parsedConfig);

  const { themes, ...config } = validateConfig<ConfigSchema>(
    configSchema,
    externalConfig,
  );

  // `themes` is optional in the config, but the plugin creates everything from themes.
  if (!themes || Object.keys(themes).length === 0) {
    throw new Error('The config must define at least one theme.');
  }
  return { ...config, themes };
}
