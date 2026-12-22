/** The parts of JSON Schema that a manifest uses */
export type Schema = {
  description?: string;
  type?: string | string[];
  const?: unknown;
  enum?: unknown[];
  anyOf?: Schema[];
  default?: unknown;
  deprecated?: string | boolean;
  properties?: Record<string, Schema>;
  required?: string[];
};

export type Attribute = {
  name: string;
  description?: string;
  /** The values to suggest */
  values: string[];
  /** Takes other values than the suggested ones, such as any text or number */
  open: boolean;
  /** Can be written without a value */
  presence: boolean;
  default?: string;
  deprecated?: string | boolean;
};

export type Component = {
  /** The name in the manifest, which stays the same if the class name is changed */
  id: string;
  description?: string;
  /** The class names that make an element this component */
  classes: string[];
  /** The attribute that makes an element this component, when it has no class name */
  requires?: string;
  attributes: Attribute[];
  /** The attributes that are not just the ones every element takes */
  own: Set<string>;
};

export type Manifest = {
  components: Component[];
  /** Attributes that can be set on any element */
  attributes: Attribute[];
};

/** Reads a manifest, which is JSON Schema, into what suggestions and lint rules need */
export function readManifest(schema: Schema): Manifest {
  const globals = schema.properties?.attributes?.properties ?? {};
  const components = schema.properties?.components?.properties ?? {};

  return {
    attributes: toAttributes(globals),
    components: Object.entries(components).map(([id, component]) => {
      const { class: className, ...attributes } = component.properties ?? {};
      const classes = className ? toAttribute('class', className).values : [];
      const isOwn = (name: string) => JSON.stringify(attributes[name]) !== JSON.stringify(globals[name]);

      return {
        id,
        description: component.description,
        classes,
        requires: classes.length ? undefined : component.required?.[0],
        attributes: toAttributes(attributes),
        own: new Set(Object.keys(attributes).filter(isOwn)),
      };
    }),
  };
}

const toAttributes = (properties: Record<string, Schema>) =>
  Object.entries(properties).map(([name, schema]) => toAttribute(name, schema));

function toAttribute(name: string, schema: Schema): Attribute {
  const alternatives = schema.anyOf ?? [schema];
  const values = alternatives.flatMap((alternative) => alternative.enum ?? alternative.const ?? []);
  const isType = (alternative: Schema, type: string) => [alternative.type].flat().includes(type);
  const isOpen = (alternative: Schema) =>
    !alternative.enum &&
    alternative.const === undefined &&
    (isType(alternative, 'string') || isType(alternative, 'number'));

  return {
    name,
    description: schema.description,
    values: values.filter((value) => typeof value !== 'boolean').map(String),
    open: alternatives.some(isOpen),
    presence: alternatives.some((alternative) => isType(alternative, 'boolean')),
    default: schema.default === undefined ? undefined : String(schema.default),
    deprecated: schema.deprecated,
  };
}
