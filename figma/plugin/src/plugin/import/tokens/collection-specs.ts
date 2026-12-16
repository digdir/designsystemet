import type { FigmaMode } from '@digdir/designsystemet/internal';
import {
  FIGMA_COLLECTION,
  figmaCodeSyntax,
  figmaVariableScopes,
} from '@digdir/designsystemet/internal';
import type { ImportLog } from '../log';
import { resolveValue } from './resolver';
import type { FlatToken, TokenModel, ValueSpec } from './types';
import { inferVariableName, pathToFigmaName } from './utils';
import {
  convertRawVariableValue,
  mapTokenTypeToVariableType,
} from './variable-values';

export type VariableSpec = {
  name: string;
  type: VariableResolvedDataType;
  /**
   * WEB code syntax, e.g. `var(--ds-color-background-default)`, or null when the token has no
   * CSS property. From the CLI's `figmaCodeSyntax`, which names it exactly as `tokens build` does.
   */
  codeSyntax: string | null;
  /** From the CLI's `figmaVariableScopes`; empty for private tokens and raw theme inputs. */
  scopes: VariableScope[];
  valuesByMode: Map<string, ValueSpec>;
};

export type CollectionSpec = {
  name: string;
  modeNames: string[];
  variables: Map<string, VariableSpec>;
};

export function buildCollectionSpecs(
  model: TokenModel,
  tokenSetOrder: string[],
  log: ImportLog,
): CollectionSpec[] {
  const specs: CollectionSpec[] = [];

  // Collections and their modes come pre-grouped from the CLI (toFigmaCollections).
  for (const [group, modes] of Object.entries(model.figmaCollections)) {
    const collection: CollectionSpec = {
      name: group,
      modeNames: [],
      variables: new Map<string, VariableSpec>(),
    };
    specs.push(collection);

    for (const mode of modes) {
      collection.modeNames.push(mode.modeName);
      buildModeVariables(model, tokenSetOrder, group, mode, collection, log);
    }
  }

  return specs;
}

function buildModeVariables(
  model: TokenModel,
  tokenSetOrder: string[],
  group: string,
  mode: FigmaMode,
  collection: CollectionSpec,
  log: ImportLog,
): void {
  const modeName = mode.modeName;
  const modeTokenSetOrder = getModeTokenSetLookupOrder(tokenSetOrder, mode);

  for (const selected of mode.tokenSets) {
    if (!selected.exists) {
      continue;
    }

    // `primitives/globals` holds raw primitives (border-width, opacity, shadows) that must not become variables, e.g.
    // an opacity variable named "30". Their values are inlined into the tokens that reference them, which still find
    // them through getModeTokenSetLookupOrder.
    if (selected.tokenSet === 'primitives/globals') {
      continue;
    }

    const tokens = model.flatTokens.filter(
      (token) => token.tokenSet === selected.tokenSet,
    );

    for (const token of tokens) {
      const entries = expandVariableEntries(model, group, modeName, token);

      for (const entry of entries) {
        const variableType = mapTokenTypeToVariableType(token.type);
        if (!variableType) {
          continue;
        }

        // Line-height and letter-spacing are written as static values on the text styles, never bound to variables.
        if (token.type === 'lineHeights' || token.type === 'letterSpacing') {
          continue;
        }

        if (!collection.variables.has(entry.name)) {
          const path = token.path.split('.');
          const scopeRule = figmaVariableScopes(group, {
            path,
            type: token.type,
          });
          collection.variables.set(entry.name, {
            name: entry.name,
            type: variableType,
            // Decided by the CLI's naming rules, which are tested against the build output, so a
            // missing code syntax is a fact about the token rather than drift.
            codeSyntax: figmaCodeSyntax({ path, tokenSet: token.tokenSet }),
            scopes: scopeRule ?? [],
            valuesByMode: new Map<string, ValueSpec>(),
          });

          // No scope rule is a naming-drift signal (private tokens are handled by the rules).
          if (scopeRule === null) {
            log.warnings.push(
              `No scope rule matched ${group}/${entry.name} (${token.tokenSet} ${token.path})`,
            );
          }
        }

        const variable = collection.variables.get(entry.name);
        if (!variable) {
          log.warnings.push(
            `Variable not found for ${group}/${entry.name} (${modeName})`,
          );
          continue;
        }

        const valueSpec = buildValueSpec(
          token,
          model,
          modeTokenSetOrder,
          group,
          modeName,
        );

        if (!valueSpec) {
          log.warnings.push(
            `Skipped unresolved value for ${group}/${entry.name} (${modeName})`,
          );
          continue;
        }

        // Two tokens can share a variable, e.g. size._base (the mode's value) and _size.base (an alias to it).
        // The alias then points at its own variable, which Figma ignores, so it would replace the mode's value
        // with nothing. It's left out.
        if (
          valueSpec.kind === 'alias' &&
          valueSpec.collection === group &&
          valueSpec.name === entry.name
        ) {
          continue;
        }

        variable.valuesByMode.set(modeName, valueSpec);
      }
    }
  }
}

// A mode's own token sets come first so paths shared between modes (e.g. the size
// sets) resolve to this mode's values; then the selection-based order, which already
// contains every set.
function getModeTokenSetLookupOrder(
  tokenSetOrder: string[],
  mode: FigmaMode,
): string[] {
  const prioritized = new Set<string>();

  for (const selected of mode.tokenSets) {
    if (selected.exists) {
      prioritized.add(selected.tokenSet);
    }
  }

  for (const tokenSet of tokenSetOrder) {
    prioritized.add(tokenSet);
  }

  return Array.from(prioritized);
}

function expandVariableEntries(
  model: TokenModel,
  group: string,
  modeName: string,
  token: FlatToken,
): Array<{ name: string }> {
  if (
    group === FIGMA_COLLECTION.COLOR_SCHEME ||
    group === FIGMA_COLLECTION.TYPOGRAPHY
  ) {
    const scopedName = inferScopedThemeVariableName(model, token);
    if (scopedName) {
      return [{ name: scopedName }];
    }
  }

  return [{ name: inferVariableName(group, modeName, token) }];
}

function buildValueSpec(
  token: FlatToken,
  model: TokenModel,
  tokenSetOrder: string[],
  group: string,
  modeName: string,
): ValueSpec | null {
  const exactReference =
    typeof token.value === 'string' ? token.value.match(/^\{([^}]+)\}$/) : null;

  if (exactReference) {
    const aliasTarget = shouldResolveReferenceAsRaw(token, group)
      ? null
      : mapReferenceToVariableTarget(
          exactReference[1],
          model,
          token,
          group,
          modeName,
        );

    if (aliasTarget) {
      return {
        kind: 'alias',
        collection: aliasTarget.collection,
        name: aliasTarget.name,
      };
    }
  }

  const resolved = resolveValue(token.value, model, tokenSetOrder, []);
  const rawValue = convertRawVariableValue(token.type, resolved);

  if (rawValue === null) {
    return null;
  }

  return {
    kind: 'raw',
    value: rawValue,
  };
}

function shouldResolveReferenceAsRaw(token: FlatToken, group: string): boolean {
  // Theme's border-radius tokens are the raw values other collections alias back to. As aliases here they'd point
  // to a primitive that has no Figma variable.
  return (
    group === FIGMA_COLLECTION.THEME && token.path.startsWith('border-radius.')
  );
}

function mapReferenceToVariableTarget(
  reference: string,
  model: TokenModel,
  token: FlatToken,
  group: string,
  modeName: string,
): { collection: string; name: string } | null {
  const themeScopedSuffix = getThemeScopedSuffix(reference, model, token);

  if (group === FIGMA_COLLECTION.THEME && themeScopedSuffix) {
    if (
      themeScopedSuffix === 'font-family' ||
      themeScopedSuffix.startsWith('font-weight/')
    ) {
      return {
        collection: FIGMA_COLLECTION.TYPOGRAPHY,
        name: `${modeName}/${themeScopedSuffix}`,
      };
    }

    return {
      collection: FIGMA_COLLECTION.COLOR_SCHEME,
      name: `${modeName}/${themeScopedSuffix}`,
    };
  }

  if (reference.startsWith('theme.')) {
    const suffix = pathToFigmaName(reference.replace(/^theme\./, ''));

    if (
      group === FIGMA_COLLECTION.COLOR_SCHEME ||
      group === FIGMA_COLLECTION.TYPOGRAPHY
    ) {
      const themePrefix = model.themeOptions[0]?.name || 'theme';
      return {
        collection: group,
        name: `${themePrefix}/${suffix}`,
      };
    }

    return {
      collection: FIGMA_COLLECTION.THEME,
      name: suffix,
    };
  }

  if (reference.startsWith('color.')) {
    if (group === FIGMA_COLLECTION.COLOR) {
      return {
        collection: FIGMA_COLLECTION.SEMANTIC,
        name: pathToFigmaName(reference),
      };
    }

    if (group === FIGMA_COLLECTION.SEMANTIC) {
      return {
        collection: FIGMA_COLLECTION.THEME,
        name: pathToFigmaName(reference),
      };
    }
  }

  if (reference.startsWith('border-radius.')) {
    const name = pathToFigmaName(reference);
    return {
      collection:
        group === FIGMA_COLLECTION.SEMANTIC ? FIGMA_COLLECTION.THEME : group,
      name,
    };
  }

  if (reference.startsWith('_size.') || reference.startsWith('size._')) {
    const name = reference.startsWith('_size.')
      ? `_size/${reference.replace(/^_size\./, '')}`
      : `_size/${reference.replace(/^size\._/, '')}`;
    return {
      collection: FIGMA_COLLECTION.SIZE,
      name,
    };
  }

  if (reference.startsWith('font-size.')) {
    return {
      collection: FIGMA_COLLECTION.SIZE,
      name: pathToFigmaName(reference),
    };
  }

  if (
    reference.startsWith('font-family') ||
    reference.startsWith('font-weight.') ||
    (group === FIGMA_COLLECTION.THEME &&
      reference.startsWith('border-width.')) ||
    (group === FIGMA_COLLECTION.THEME && reference.startsWith('opacity.'))
  ) {
    return {
      collection: FIGMA_COLLECTION.THEME,
      name: pathToFigmaName(reference),
    };
  }

  // Semantic border-width and opacity tokens reference raw primitives in primitives/globals, which aren't variables.
  // Null makes buildValueSpec inline the resolved value instead.
  return null;
}

function getThemeScopedSuffix(
  reference: string,
  model: TokenModel,
  token: FlatToken,
): string | null {
  const parts = reference.split('.');
  if (parts.length < 2) {
    return null;
  }

  const knownScopes = new Set<string>([
    'theme',
    getThemeNameFromTokenSet(model, token.tokenSet),
    ...model.themeOptions.map((option) => option.name),
  ]);

  if (!knownScopes.has(parts[0])) {
    return null;
  }

  return parts.slice(1).join('/');
}

function inferScopedThemeVariableName(
  model: TokenModel,
  token: FlatToken,
): string | null {
  const parts = token.path.split('.');
  if (parts.length < 2) {
    return null;
  }

  const themeName = getThemeNameFromTokenSet(model, token.tokenSet);
  const knownThemeNames = new Set(
    model.themeOptions.map((option) => option.name),
  );
  const first = parts[0];
  const shouldStripPrefix = first === 'theme' || knownThemeNames.has(first);
  const suffix = shouldStripPrefix ? parts.slice(1) : parts;

  if (suffix.length === 0) {
    return null;
  }

  return `${themeName}/${suffix.join('/')}`;
}

function getThemeNameFromTokenSet(model: TokenModel, tokenSet: string): string {
  const parts = tokenSet.split('/').filter(Boolean);
  const last = parts[parts.length - 1];
  if (last && last !== 'theme') {
    return last;
  }

  if (last === 'theme') {
    const prev = parts[parts.length - 2];
    if (
      prev &&
      prev !== 'light' &&
      prev !== 'dark' &&
      prev !== 'primary' &&
      prev !== 'secondary'
    ) {
      return prev;
    }
  }

  return model.themeOptions[0]?.name || last || 'theme';
}
