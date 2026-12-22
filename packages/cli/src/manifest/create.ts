import fs from 'node:fs';
import path from 'node:path';

/** One attribute, or anything with attributes, in a manifest */
export type ManifestSchema = {
  description?: string;
  type?: string | string[];
  const?: unknown;
  enum?: unknown[];
  anyOf?: ManifestSchema[];
  not?: ManifestSchema;
  default?: unknown;
  deprecated?: string | boolean;
  properties?: Record<string, ManifestSchema>;
  required?: string[];
  [keyword: string]: unknown;
};

type CreateManifestOptions = {
  /** The TypeScript file that exports the type */
  file: string;
  /** The name of the exported type */
  type: string;
  /** The tsconfig.json to read the file with. Defaults to the closest one above the file. */
  tsconfig?: string;
};

/**
 * Creates a manifest from a TypeScript type, as JSON Schema: the class names and attributes it describes,
 * with their allowed values and the descriptions, `@default` and `@deprecated` from JSDoc.
 */
export async function createManifest({ file, type, tsconfig }: CreateManifestOptions): Promise<ManifestSchema> {
  // Loaded here as it brings the TypeScript compiler, which the other commands do not need
  const tsj = await import('ts-json-schema-generator');
  const filePath = path.resolve(file);

  if (!fs.existsSync(filePath)) throw new Error(`Found no file at ${filePath}`);

  try {
    const config = {
      ...tsj.DEFAULT_CONFIG,
      path: filePath,
      tsconfig: tsconfig ? path.resolve(tsconfig) : findTsconfig(path.dirname(filePath)),
      type,
      expose: 'none' as const, // Write each component out in full instead of as a reference
      topRef: false,
    };
    const program = tsj.createProgram(config);
    const generator = new tsj.SchemaGenerator(
      program,
      tsj.createParser(program, config),
      tsj.createFormatter(config),
      config,
    );
    const manifest = generator.createSchema(type) as ManifestSchema;
    const impossible = findImpossible(program, filePath, type);

    if (impossible.length)
      throw new Error(
        `Nothing can match ${impossible.join(', ')} in ${type}. This happens when two types with the same property are combined with "&". Use Override<A, B> from @digdir/designsystemet-css instead of A & B.`,
      );

    return manifest;
  } catch (error) {
    // The generator's own errors hold what TypeScript found, such as a type error or an unknown type name
    throw error instanceof tsj.BaseError ? new Error(error.format(false)) : error;
  }
}

type Program = ReturnType<typeof import('ts-json-schema-generator').createProgram>;
type Type = ReturnType<ReturnType<Program['getTypeChecker']>['getTypeAtLocation']>;

/**
 * The properties of a type that are `never`, by their path, such as `components.button.class`.
 * Asks TypeScript instead of reading the schema, where such a property is not always visible.
 */
function findImpossible(program: Program, filePath: string, typeName: string): string[] {
  const checker = program.getTypeChecker();
  const sourceFile = program.getSourceFile(filePath);
  const module = sourceFile && checker.getSymbolAtLocation(sourceFile);
  const symbol = module && checker.getExportsOfModule(module).find(({ name }) => name === typeName);
  const impossible: string[] = [];

  // Manifest, components, a component and its attributes are four levels
  const walk = (type: Type, at: string[]) => {
    for (const property of at.length < 4 ? type.getProperties() : []) {
      const propertyType = checker.getNonNullableType(checker.getTypeOfSymbol(property));
      const propertyAt = [...at, property.name];

      if (checker.typeToString(propertyType) === 'never') impossible.push(propertyAt.join('.'));
      else walk(propertyType, propertyAt);
    }
  };

  if (symbol) walk(checker.getDeclaredTypeOfSymbol(symbol), []);
  return impossible;
}

function findTsconfig(dir: string): string | undefined {
  const file = path.join(dir, 'tsconfig.json');
  const parent = path.dirname(dir);

  if (fs.existsSync(file)) return file;
  return parent === dir ? undefined : findTsconfig(parent);
}
