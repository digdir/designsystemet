import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { readCss } from './read-css.ts';
import { readManifest, readSchema, type Schema } from './read-manifest.ts';

const SRC = path.resolve(import.meta.dirname, '../src');
const REACT = path.resolve(import.meta.dirname, '../../react/src/components');

/** What an attribute that is not in the CSS must say in its description */
const NEEDS_SCRIPT = 'Needs the JavaScript in `@digdir/designsystemet-web`.';

/** Class names in the CSS that are not meant to be written by hand */
const IGNORED_CLASSES = [
  /^ds-(combobox|textfield)/, // The deprecated Combobox
  /^ds-focus(--visible)?--middle$/, // Only used by other components
  /^ds-checkbox--checked$/, // Only used by other components
  /^ds-floating$/, // Only used by other components
  /^ds-icon$/, // Only used by other components
  /^ds-list--unstyled$/, // Only used by other components
  /^ds-readonly-icon$/, // Only used by other components
  /^ds-tooltip$/, // The tooltip element is made by @digdir/designsystemet-web
];

/** Attributes that are not meant to be written by hand */
const IGNORED_ATTRIBUTES = [
  'data-activedescendant', // Set by @digdir/designsystemet-web
  'data-clickdelegatehover', // Set by @digdir/designsystemet-web
  'data-command', // Deprecated in favour of the `command` attribute
  'data-create', // Set by @digdir/designsystemet-web
  'data-empty', // Set by @digdir/designsystemet-web
  'data-floating', // Set by @digdir/designsystemet-web
  'data-floating-ui-portal', // Set by Floating UI in the deprecated Combobox
  'data-is-floating', // Set by @digdir/designsystemet-web
  'data-label', // Set by @digdir/designsystemet-web
  'data-state', // Set by @digdir/designsystemet-web
  // Only in React:
  'data-active', // The deprecated Combobox
  'data-index', // The deprecated Combobox
  'data-modal', // How Dialog.Trigger knows which way to open the dialog
  'data-nofilter', // Turns off the filtering in <u-datalist>, as Suggestion filters itself
  'data-testid',
  'data-value', // How Tabs knows which tab is selected
];

const css = await readCss();
const manifest = readManifest().properties;
const globals = manifest.attributes.properties;
const components = Object.entries(manifest.components.properties).map(
  ([id, { description, properties = {}, required = [] }]) => {
    const { class: className, ...attributes } = properties;
    const identifier = className ? String(className.const) : `[${required}]`;

    // What the component does not just inherit from the attributes of any element
    const own = Object.fromEntries(
      Object.entries(attributes).filter(
        ([name, definition]) =>
          JSON.stringify(definition) !== JSON.stringify(globals[name]),
      ),
    );

    return {
      id,
      description,
      attributes,
      own,
      identifier,
      class: className?.const,
    };
  },
);
const isIgnoredClass = (name: string) =>
  IGNORED_CLASSES.some((ignored) => ignored.test(name));

/** The values an attribute lists, and whether it also takes others */
function read(schema: Schema): { values: string[]; isOpen: boolean } {
  const parts = schema.anyOf?.map(read);

  if (parts)
    return {
      values: parts.flatMap(({ values }) => values),
      isOpen: parts.some(({ isOpen }) => isOpen),
    };
  if (schema.const !== undefined)
    return { values: [String(schema.const)], isOpen: false };

  return { values: schema.enum?.map(String) ?? [], isOpen: !schema.enum };
}

/** Every definition of an attribute, wherever it is in the manifest */
const definitionsOf = (name: string) =>
  [globals, ...components.map(({ attributes }) => attributes)]
    .map((attributes) => attributes[name])
    .filter((definition) => definition !== undefined);

const allows = (definitions: Schema[], value: string) =>
  definitions.map(read).some((def) => def.isOpen || def.values.includes(value));

describe('manifest', () => {
  it('includes every interface in the manifest files', () => {
    const files = fs
      .readdirSync(SRC)
      .filter((file) => file.endsWith('.manifest.ts'))
      .map((file) => fs.readFileSync(path.join(SRC, file), 'utf8'));
    const index = fs.readFileSync(path.join(SRC, 'manifest.ts'), 'utf8');
    const used = `${index}${files.join('').replaceAll('export interface', '')}`;
    const unused = files
      .flatMap((file) => [...file.matchAll(/export interface (\w+)/g)])
      .filter(
        ([, name]) =>
          !new RegExp(`[:,]\\s+${name}\\b|extends\\s+${name}\\b`).test(used),
      )
      .map(([, name]) => name);

    expect(files.length).toBeGreaterThan(30);
    expect(unused).toEqual([]);
  });

  it('identifies each component by a class name or one required attribute', () => {
    const identifiers = components.map(({ identifier }) => identifier);

    expect(identifiers.filter((identifier) => identifier === '[]')).toEqual([]);
    expect(
      identifiers.filter((identifier) => identifier.includes(',')),
    ).toEqual([]);
    expect(identifiers).toEqual([...new Set(identifiers)]);
  });

  it('lets every component with a class name take the attributes of any element', () => {
    const missing = components
      .filter((component) => component.class)
      .flatMap(({ id, attributes }) =>
        Object.keys(globals)
          .filter((name) => !attributes[name])
          .map((name) => `${id}: ${name}`),
      );

    expect(missing).toEqual([]);
  });

  it('has a description of every component and attribute', () => {
    const missing = [
      ...components
        .filter(({ description }) => !description)
        .map(({ id }) => id),
      ...components.flatMap(({ id, attributes }) =>
        Object.entries(attributes)
          .filter(([, { description }]) => !description)
          .map(([name]) => `${id}: ${name}`),
      ),
      ...Object.keys(globals).filter((name) => !globals[name].description),
    ];

    expect(missing).toEqual([]);
  });

  it('has defaults that are among the values', () => {
    const wrong = [globals, ...components.map(({ attributes }) => attributes)]
      .flatMap((attributes) => Object.entries(attributes))
      .filter(([, definition]) => definition.default !== undefined)
      .filter(
        ([, definition]) => !allows([definition], String(definition.default)),
      )
      .map(([name, definition]) => `${name}: ${definition.default}`);

    expect(wrong).toEqual([]);
  });

  it('describes every class name in the CSS', () => {
    const described = components.map((component) => component.class);
    const missing = Object.keys(css.classes).filter(
      (name) => !described.includes(name) && !isIgnoredClass(name),
    );

    expect(missing).toEqual([]);
  });

  it('only describes class names that are in the CSS', () => {
    const unknown = components
      .filter((component) => component.class)
      .filter((component) => !css.classes[String(component.class)])
      .map(({ id }) => id);

    expect(unknown).toEqual([]);
  });

  it('describes every attribute and value the CSS uses on a class name', () => {
    const missing: string[] = [];

    for (const { id, attributes, ...component } of components) {
      const used = css.classes[String(component.class)] ?? {};

      for (const [name, values] of Object.entries(used)) {
        if (IGNORED_ATTRIBUTES.includes(name)) continue;
        const definition = attributes[name] ?? globals[name];

        if (!definition) missing.push(`${id}: ${name}`);
        else
          for (const value of values)
            if (!allows([definition], value))
              missing.push(`${id}: ${name}="${value}"`);
      }
    }

    expect(missing).toEqual([]);
  });

  it('describes every attribute and value the CSS uses without a class name', () => {
    const missing: string[] = [];

    for (const [name, values] of Object.entries(css.attributes)) {
      if (IGNORED_ATTRIBUTES.includes(name)) continue;
      const definitions = definitionsOf(name);

      if (!definitions.length) missing.push(name);
      for (const value of definitions.length ? values : [])
        if (!allows(definitions, value)) missing.push(`${name}="${value}"`);
    }

    expect(missing).toEqual([]);
  });

  it('only describes attributes and values that the CSS uses, unless they need JavaScript', () => {
    const unused: string[] = [];
    const check = (
      label: string,
      name: string,
      definition: Schema,
      used?: Set<string>,
      usedElsewhere?: Set<string>,
    ) => {
      if (definition.description?.includes(NEEDS_SCRIPT)) return;
      if (!used) return unused.push(`${label}: ${name}`);

      for (const value of read(definition).values) {
        const isUsed =
          used.has(value) ||
          usedElsewhere?.has(value) ||
          value === definition.default;

        if (!isUsed) unused.push(`${label}: ${name}="${value}"`);
      }
    };

    for (const { id, own, ...component } of components) {
      const used = component.class
        ? css.classes[String(component.class)]
        : css.attributes;

      // A value such as `data-size="sm"` can be styled without the class name
      for (const [name, definition] of Object.entries(own))
        check(id, name, definition, used?.[name], css.attributes[name]);
    }

    for (const [name, definition] of Object.entries(globals)) {
      const everywhere = new Set(css.attributes[name]);
      let isUsed = name in css.attributes;

      for (const attributes of Object.values(css.classes)) {
        isUsed ||= name in attributes;
        for (const value of attributes[name] ?? []) everywhere.add(value);
      }

      check('any element', name, definition, isUsed ? everywhere : undefined);
    }

    expect(unused).toEqual([]);
  });

  it('lets a consumer replace with Override and remove with Omit', () => {
    const file = path.join(import.meta.dirname, 'override.fixture.ts');
    const { properties = {} } = readSchema(file, 'Fixture');
    const { button, alert } = manifest.components.properties;
    const mine = properties.button.properties ?? {};

    expect(properties.chip).toBeUndefined();
    expect(properties.alert).toEqual(alert);
    expect(properties.button.description).toBeUndefined();
    expect(mine.class.const).toBe('my-button');
    expect(mine['data-variant'].enum).toEqual(['primary', 'ghost']);
    expect(mine['data-variant'].default).toBe('ghost');
    expect(mine['data-variant'].description).toBe('Our own variants.');
    expect(mine['data-loading'].type).toBe('boolean');
    expect(mine['data-icon']).toEqual(button.properties?.['data-icon']);
    expect(mine['data-color']).toEqual(globals['data-color']);
  });

  it('describes every data attribute the React components render', () => {
    const missing = new Set<string>();
    const files = fs
      .readdirSync(REACT, { recursive: true, encoding: 'utf8' })
      .filter((file) =>
        /^(?!.*\.(test|stories|chromatic)\.).*\.tsx$/.test(file),
      );

    for (const file of files) {
      const source = fs.readFileSync(path.join(REACT, file), 'utf8');

      for (const [, name] of source.matchAll(/\s(data-[a-z0-9-]+)(?==|\s|>)/g))
        if (!definitionsOf(name).length && !IGNORED_ATTRIBUTES.includes(name))
          missing.add(`${file}: ${name}`);
    }

    expect(files.length).toBeGreaterThan(50);
    expect([...missing]).toEqual([]);
  });
});
