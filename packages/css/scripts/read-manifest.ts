import path from 'node:path';
import { createGenerator } from 'ts-json-schema-generator';

const ROOT = path.resolve(import.meta.dirname, '..');

/** One attribute, or one component with its attributes as `properties` */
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

/** A type as JSON Schema */
export function readSchema(file: string, type: string) {
  const generator = createGenerator({
    path: file,
    tsconfig: path.join(ROOT, 'tsconfig.json'),
    type,
    expose: 'none', // Write each component out in full instead of as a reference
    topRef: false,
  });

  return generator.createSchema(type) as Schema;
}

/** The manifest types as JSON Schema, which is what is published as `manifest.json` */
export function readManifest() {
  const file = path.join(ROOT, 'src', 'manifest.ts');

  return readSchema(file, 'Manifest') as Schema & {
    properties: {
      components: Schema & { properties: Record<string, Schema> };
      attributes: Schema & { properties: Record<string, Schema> };
    };
  };
}
