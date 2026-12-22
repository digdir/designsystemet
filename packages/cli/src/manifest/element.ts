import { type FileOptions, getClasses } from './classes.ts';
import type { Attribute, Component, Manifest } from './manifest.ts';
import type { Tag } from './scan.ts';

export type Element = {
  classes: string[];
  components: Component[];
  /** The attributes the element can have, by name. `own` are the ones it has because of its components. */
  attributes: Map<string, { attribute: Attribute; own: boolean }>;
};

/**
 * An attribute name without what a framework adds to bind it to an expression:
 * `:data-color` and `v-bind:data-color` (Vue), `[attr.data-color]` (Angular)
 */
export function readName(name: string): { name: string; isBound: boolean } {
  const bound = name.match(/^(?::|v-bind:|x-bind:|\[attr\.)([^\]]+)\]?$/)?.[1];

  return { name: bound ?? name, isBound: Boolean(bound) };
}

/** What the manifest says about the element of a tag */
export function getElement(manifest: Manifest, tag: Tag, text: string, options?: FileOptions): Element {
  const classes = getClasses(tag, text, options);
  const names = new Set(tag.attributes.map((attribute) => readName(attribute.name).name));
  const components = manifest.components.filter(
    (component) =>
      component.classes.some((name) => classes.includes(name)) ||
      (component.requires !== undefined && names.has(component.requires)),
  );
  const attributes: Element['attributes'] = new Map();

  for (const component of components) {
    for (const attribute of component.attributes) {
      const own = component.own.has(attribute.name);
      if (own || !attributes.has(attribute.name)) attributes.set(attribute.name, { attribute, own });
    }
  }
  for (const attribute of manifest.attributes) {
    if (!attributes.has(attribute.name)) attributes.set(attribute.name, { attribute, own: false });
  }

  return { classes, components, attributes };
}

/** An attribute as Markdown: what it does, its default and if it is deprecated */
export function describe({ description, default: defaultValue, deprecated }: Attribute): string {
  return [
    description,
    defaultValue !== undefined && `Default: \`${defaultValue}\``,
    deprecated && `**Deprecated**${typeof deprecated === 'string' ? `: ${deprecated}` : ''}`,
  ]
    .filter(Boolean)
    .join('\n\n');
}
