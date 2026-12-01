import pc from 'picocolors';
import { z } from 'zod';
import { semanticColorNames } from '../colors/specs.ts';
import { severityColorNames } from './defaults.ts';
import { colorSchema } from './schema-color.ts';

const colorModeOverrideSchema = z
  .object({
    light: colorSchema.optional().describe('A hex color that overrides light mode'),
    dark: colorSchema.optional().describe('A hex color that overrides dark mode'),
  })
  .describe('Override values for semantic color tokens like "background-subtle", "border-default", etc.');

const colorWeightOverrideSchema = z
  .partialRecord(z.enum([...semanticColorNames]), colorModeOverrideSchema)
  .describe('The name of the color to add overrides for, e.g. "accent"');

const semanticColorOverrideSchema = z
  .record(z.string(), colorWeightOverrideSchema)
  .describe('An object with color names as keys');

const severityColorOverrideSchema = z
  .partialRecord(
    z.enum(severityColorNames),
    colorSchema.describe('A hex color, which is used for creating a color scale'),
  )
  .optional()
  .describe('An object with severity color names as keys');

const focusOverrideSchema = z
  .object({
    inner: z
      .object({
        light: colorSchema.optional().describe('A hex color that overrides light mode'),
        dark: colorSchema.optional().describe('A hex color that overrides dark mode'),
      })
      .optional()
      .describe('Overrides for the "focus-inner" color'),
    outer: z
      .object({
        light: colorSchema.optional().describe('A hex color that overrides light mode'),
        dark: colorSchema.optional().describe('A hex color that overrides dark mode'),
      })
      .optional()
      .describe('Overrides for the "focus-outer" color'),
  })
  .describe('Overrides for the focus colors');

export const overridesSchema = z
  .object({
    colors: semanticColorOverrideSchema.optional(),
    severity: severityColorOverrideSchema.optional(),
    focus: focusOverrideSchema.optional(),
  })
  .describe('Overrides for generated design tokens. Currently only supports colors defined in your theme')
  .optional();

export type ColorOverrideSchema = z.infer<typeof overridesSchema>;
export type ColorOverrideSchemaInput = z.input<typeof overridesSchema>;

type ConfigWithOverrides = { themes?: Record<string, { overrides?: object } | undefined> };

/**
 * Messages about `overrides.linkVisited`, which was removed in v2, one per theme that still has it. The schema drops
 * unknown keys without a message, so a config that still has it would otherwise build without the color and without
 * notice. Used by the CLI, and by the Figma plugin, which shows them after an import.
 */
export const removedOverrideWarnings = (config: ConfigWithOverrides): string[] =>
  Object.entries(config.themes ?? {})
    .filter(([, theme]) => theme?.overrides && Object.hasOwn(theme.overrides, 'linkVisited'))
    .map(([themeName]) => `Theme "${themeName}": "overrides.linkVisited" was removed in v2 and is ignored.`);

/** Non-fatal: prints the messages from `removedOverrideWarnings`, with how to style visited links instead. */
export const warnRemovedOverrides = (config: ConfigWithOverrides) => {
  for (const message of removedOverrideWarnings(config)) {
    console.warn(pc.yellow(`⚠️  ${message} To style visited links, style .ds-link:visited.`));
  }
};
