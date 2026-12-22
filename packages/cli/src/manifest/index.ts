export type { FileOptions } from './classes.ts';
export { type CompleteOptions, type Completion, complete } from './complete.ts';
export type { ReadFile } from './css-modules.ts';
export { type Hover, hover } from './hover.ts';
export { createManifestLoader, findManifestFile, MANIFEST_FILE } from './load.ts';
export { createVariablesLoader, findVariableFiles } from './load-variables.ts';
export {
  type Attribute,
  type Component,
  type Manifest,
  readManifest,
  type Schema,
} from './manifest.ts';
export type { Range } from './scan.ts';
export { type Diagnostic, validate } from './validate.ts';
export { completeVariables, hoverVariable, readVariables, type Variable } from './variables.ts';
