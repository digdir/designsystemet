// The parts of the file the import reads, as plain data. It's read once before anything changes, so the import can be
// planned from it without asking Figma again, and read again before applying, to check that nothing has changed
// since (see fingerprint).

import { fingerprint } from '../../engine/fingerprint';
import type { Pause } from '../../engine/pause';
import { isManaged, managedModeIds } from './ownership';

export type FileState = {
  variables: VariableState;
  textStyles: Map<string, TextStyleEntry>;
  effectStyles: Map<string, EffectStyleEntry>;
  /** The fonts Figma has. Not part of the fingerprint, as they're not in the file. */
  fonts: FontName[];
};

/** The variables in the file. */
export type VariableState = {
  collections: Map<string, CollectionEntry>;
  variables: Map<string, VariableEntry>;
};

export type VariableMode = { modeId: string; name: string };

export type CollectionEntry = {
  id: string;
  name: string;
  /** In Figma's order. The first is the default. */
  modes: VariableMode[];
  defaultModeId: string;
  /** The modes the import created; see ownership.ts. */
  managedModeIds: string[];
};

export type VariableEntry = {
  id: string;
  name: string;
  collectionId: string;
  resolvedType: VariableResolvedDataType;
  /** Hidden from Figma's pickers when empty, as the variable only connects modes. */
  scopes: VariableScope[];
  /** The WEB code syntax, trimmed, or null when there's none. */
  codeSyntaxWeb: string | null;
  /** Whether the import made it, so the user's own variables aren't logged, deleted or replaced. */
  managed: boolean;
  valuesByMode: Record<string, VariableValue>;
};

/** The text style fields the import writes. A field bound to a variable has the variable's value. */
export type TextStyleFields = Pick<
  TextStyle,
  | 'fontName'
  | 'fontSize'
  | 'lineHeight'
  | 'letterSpacing'
  | 'paragraphSpacing'
  | 'paragraphIndent'
  | 'textCase'
  | 'textDecoration'
>;

export type TextStyleEntry = {
  id: string;
  name: string;
  managed: boolean;
  fields: TextStyleFields;
  /** The IDs of the variables fields are bound to. */
  bound: Partial<Record<VariableBindableTextField, string>>;
};

export type EffectStyleEntry = {
  id: string;
  name: string;
  managed: boolean;
  effects: Effect[];
};

export async function readFileState(pause: Pause): Promise<FileState> {
  return {
    variables: await readVariables(pause),
    textStyles: await readTextStyleEntries(),
    effectStyles: await readEffectStyleEntries(),
    fonts: (await figma.listAvailableFontsAsync()).map((font) => font.fontName),
  };
}

/** A hash of what's in the file. Fonts are left out, as they're not in the file. */
export function fileFingerprint(state: FileState): string {
  return fingerprint({
    variables: state.variables,
    textStyles: state.textStyles,
    effectStyles: state.effectStyles,
  });
}

export async function readVariables(pause: Pause): Promise<VariableState> {
  const collections = await figma.variables.getLocalVariableCollectionsAsync();
  const variables = await figma.variables.getLocalVariablesAsync();
  const state: VariableState = {
    collections: new Map(
      collections.map((collection) => [
        collection.id,
        {
          id: collection.id,
          name: collection.name,
          modes: collection.modes.map(({ modeId, name }) => ({
            modeId,
            name,
          })),
          defaultModeId: collection.defaultModeId,
          managedModeIds: [...managedModeIds(collection)],
        },
      ]),
    ),
    variables: new Map(),
  };
  for (const variable of variables) {
    state.variables.set(variable.id, {
      id: variable.id,
      name: variable.name,
      collectionId: variable.variableCollectionId,
      resolvedType: variable.resolvedType,
      scopes: variable.scopes ?? [],
      codeSyntaxWeb: variable.codeSyntax.WEB?.trim() || null,
      managed: isManaged(variable),
      valuesByMode: variable.valuesByMode,
    });
    await pause(() => 'Checking what changed');
  }
  return state;
}

async function readTextStyleEntries(): Promise<Map<string, TextStyleEntry>> {
  const styles = await figma.getLocalTextStylesAsync();
  return new Map(
    styles.map((style) => [
      style.id,
      {
        id: style.id,
        name: style.name,
        managed: isManaged(style),
        fields: {
          fontName: style.fontName,
          fontSize: style.fontSize,
          lineHeight: style.lineHeight,
          letterSpacing: style.letterSpacing,
          paragraphSpacing: style.paragraphSpacing,
          paragraphIndent: style.paragraphIndent,
          textCase: style.textCase,
          textDecoration: style.textDecoration,
        },
        bound: Object.fromEntries(
          Object.entries(style.boundVariables ?? {}).flatMap(
            ([field, alias]) => (alias ? [[field, alias.id]] : []),
          ),
        ),
      },
    ]),
  );
}

async function readEffectStyleEntries(): Promise<
  Map<string, EffectStyleEntry>
> {
  const styles = await figma.getLocalEffectStylesAsync();
  return new Map(
    styles.map((style) => [
      style.id,
      {
        id: style.id,
        name: style.name,
        managed: isManaged(style),
        effects: [...style.effects],
      },
    ]),
  );
}
