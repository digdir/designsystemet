// A stand-in for the parts of Figma's plugin API the import uses: variable collections and their modes, variables,
// text styles, effect styles and fonts. Tests put it in place of the `figma` global with `vi.stubGlobal`.
//
// It's written from how Figma behaves, not from the plugin's own code, so tests that run the import against it check
// the import, not the plugin against itself. Where Figma's behaviour hasn't been checked in Figma, the code says
// "Unchecked". Those are listed under "To check in Figma" in the plugin wizard plan; once checked, update this file.
// Checked against Figma's docs, help center and forum on 2026-12-03; error messages are made up unless noted, so tests
// should check that a call throws, not its message.

type PluginDataStore = Map<string, string>;

/** Counts writes, so tests can check that importing the same config again writes nothing. */
export type FakeFigmaWrites = {
  /** `setValueForMode` calls. */
  values: number;
  /** Writes to text style fields, and binding or unbinding their variables. */
  textStyles: number;
  /** Writes to `effects`. */
  effectStyles: number;
};

export type FakeFigmaOptions = {
  /** The fonts Figma has. Inter and Roboto with four styles each, if not given. */
  fonts?: FontName[];
  /** Figma's mode limit, which depends on the file's plan. */
  modeLimit?: number;
};

const DEFAULT_FONTS: FontName[] = ['Inter', 'Roboto'].flatMap((family) =>
  ['Regular', 'Medium', 'Semi Bold', 'Bold'].map((style) => ({
    family,
    style,
  })),
);

export type FakeFigma = ReturnType<typeof createFakeFigma>;

export function createFakeFigma({
  fonts = DEFAULT_FONTS,
  modeLimit = 40,
}: FakeFigmaOptions = {}) {
  let nextId = 1;
  const newId = () => nextId++;
  const collections: FakeCollection[] = [];
  const variables: FakeVariable[] = [];
  const textStyles: FakeTextStyle[] = [];
  const effectStyles: FakeEffectStyle[] = [];
  const loadedFonts = new Set<string>();
  const writes: FakeFigmaWrites = { values: 0, textStyles: 0, effectStyles: 0 };

  const variableById = (id: string) =>
    variables.find((variable) => variable.id === id);
  const collectionById = (id: string) =>
    collections.find((collection) => collection.id === id);

  /**
   * A variable's value with aliases followed, in the default mode of each collection on the way. Unchecked for the API;
   * Figma's styles picker shows the default mode's value.
   */
  function resolveDefault(variable: FakeVariable): VariableValue | undefined {
    const seen = new Set<string>();
    let current: FakeVariable | undefined = variable;
    while (current && !seen.has(current.id)) {
      seen.add(current.id);
      const collection = collectionById(current.variableCollectionId);
      const value: VariableValue | undefined = collection
        ? current.rawValue(collection.defaultModeId)
        : undefined;
      if (!isAlias(value)) return value;
      current = variableById(value.id);
    }
    return undefined;
  }

  class FakeCollection {
    readonly id = `VariableCollectionId:1:${newId()}`;
    readonly remote = false;
    readonly isExtension = false;
    hiddenFromPublishing = false;
    removed = false;
    modesList: Array<{ modeId: string; name: string }>;
    readonly pluginData: PluginDataStore = new Map();

    constructor(public name: string) {
      // Figma gives a new collection one mode, "Mode 1".
      this.modesList = [{ modeId: `${newId()}:0`, name: 'Mode 1' }];
    }

    get modes() {
      return this.modesList.map((mode) => ({ ...mode }));
    }

    // The first (left-most) mode is the default (help center). Unchecked: when it's removed, the next one becomes the
    // default.
    get defaultModeId() {
      return this.modesList[0].modeId;
    }

    get variableIds() {
      return variables
        .filter((variable) => variable.variableCollectionId === this.id)
        .map((variable) => variable.id);
    }

    addMode(name: string): string {
      if (this.modesList.length >= modeLimit) {
        throw new Error(`in addMode: Limited to ${modeLimit} modes only`);
      }
      const modeId = `${newId()}:0`;
      // A new mode gets each variable's value in the first mode, as documented for Figma's UI. Unchecked for the API.
      for (const variable of variables) {
        if (variable.variableCollectionId === this.id) {
          variable.copyValue(this.defaultModeId, modeId);
        }
      }
      this.modesList.push({ modeId, name });
      return modeId;
    }

    removeMode(modeId: string): void {
      const index = this.modesList.findIndex((mode) => mode.modeId === modeId);
      if (index === -1) {
        throw new Error(`in removeMode: Mode ${modeId} not found`);
      }
      // Unchecked: Figma refuses to remove a collection's last mode.
      if (this.modesList.length === 1) {
        throw new Error('in removeMode: Cannot remove the last mode');
      }
      this.modesList.splice(index, 1);
      for (const variable of variables) {
        if (variable.variableCollectionId === this.id) {
          variable.deleteValue(modeId);
        }
      }
    }

    renameMode(modeId: string, name: string): void {
      const mode = this.modesList.find((item) => item.modeId === modeId);
      if (!mode) {
        throw new Error(`in renameMode: Mode ${modeId} not found`);
      }
      mode.name = name;
    }

    remove(): void {
      this.removed = true;
      collections.splice(collections.indexOf(this), 1);
      for (const variable of variables.filter(
        (item) => item.variableCollectionId === this.id,
      )) {
        variable.remove();
      }
    }

    getPluginData = (key: string) => this.pluginData.get(key) ?? '';
    setPluginData = (key: string, value: string) => {
      this.pluginData.set(key, value);
    };
  }

  class FakeVariable {
    readonly id = `VariableID:1:${newId()}`;
    readonly remote = false;
    description = '';
    hiddenFromPublishing = false;
    removed = false;
    values: Record<string, VariableValue> = {};
    scopeList: VariableScope[] = ['ALL_SCOPES'];
    syntax: { [platform in CodeSyntaxPlatform]?: string } = {};
    readonly pluginData: PluginDataStore = new Map();

    constructor(
      public name: string,
      readonly variableCollectionId: string,
      readonly resolvedType: VariableResolvedDataType,
    ) {
      // Unchecked: a new variable has these values in every mode before anything is written. Its scopes are ALL_SCOPES
      // (Figma's guide); unchecked for BOOLEAN, as Figma only supports scopes on the other types.
      const initial = defaultValue(resolvedType);
      for (const mode of collectionById(variableCollectionId)?.modesList ??
        []) {
        this.values[mode.modeId] = clone(initial);
      }
    }

    get valuesByMode(): Record<string, VariableValue> {
      return clone(this.values);
    }

    rawValue(modeId: string): VariableValue | undefined {
      return this.values[modeId];
    }

    copyValue(from: string, to: string): void {
      if (from in this.values) this.values[to] = clone(this.values[from]);
    }

    deleteValue(modeId: string): void {
      delete this.values[modeId];
    }

    setValueForMode(modeId: string, value: VariableValue): void {
      const collection = collectionById(this.variableCollectionId);
      if (!collection?.modesList.some((mode) => mode.modeId === modeId)) {
        throw new Error(`in setValueForMode: Mode ${modeId} not found`);
      }
      if (isAlias(value)) {
        const target = variableById(value.id);
        if (!target) {
          throw new Error(`in setValueForMode: Variable ${value.id} not found`);
        }
        if (target.resolvedType !== this.resolvedType) {
          throw new Error(
            `in setValueForMode: Cannot alias a ${this.resolvedType} variable to a ${target.resolvedType} variable`,
          );
        }
        // A mismatched type throws in Figma. Unchecked for the API: an alias that makes a loop.
        if (aliasesTo(target, this.id)) {
          throw new Error('in setValueForMode: Cyclic alias');
        }
      } else if (!matchesType(value, this.resolvedType)) {
        throw new Error(
          `in setValueForMode: Expected a ${this.resolvedType} value, got ${JSON.stringify(value)}`,
        );
      }
      // Figma stores numbers as 32-bit floats: 0.8 reads back as Math.fround(0.8). Unchecked for color channels. Colors
      // always have alpha.
      this.values[modeId] = toFloat32(
        this.resolvedType === 'COLOR' && !isAlias(value)
          ? { a: 1, ...(value as RGB | RGBA) }
          : value,
      );
      writes.values++;
    }

    get scopes(): VariableScope[] {
      return [...this.scopeList];
    }

    set scopes(scopes: VariableScope[]) {
      this.scopeList = [...scopes];
    }

    get codeSyntax() {
      return { ...this.syntax };
    }

    setVariableCodeSyntax(platform: CodeSyntaxPlatform, value: string): void {
      this.syntax[platform] = value;
    }

    removeVariableCodeSyntax(platform: CodeSyntaxPlatform): void {
      delete this.syntax[platform];
    }

    remove(): void {
      this.removed = true;
      const index = variables.indexOf(this);
      if (index !== -1) variables.splice(index, 1);
    }

    getPluginData = (key: string) => this.pluginData.get(key) ?? '';
    setPluginData = (key: string, value: string) => {
      this.pluginData.set(key, value);
    };
  }

  function aliasesTo(variable: FakeVariable, id: string): boolean {
    const seen = new Set<string>();
    const pending = [variable];
    for (let item = pending.pop(); item; item = pending.pop()) {
      if (item.id === id) return true;
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      for (const value of Object.values(item.valuesByMode)) {
        const target = isAlias(value) ? variableById(value.id) : undefined;
        if (target) pending.push(target);
      }
    }
    return false;
  }

  const fontKey = (font: FontName) => `${font.family} ${font.style}`;

  // Like Figma: a text style can only be written to when its font, and the font it gets, are loaded.
  function assertLoaded(font: FontName, field: string): void {
    if (!loadedFonts.has(fontKey(font))) {
      throw new Error(
        `in set_${field}: Cannot write to node with unloaded font "${fontKey(font)}". Please call figma.loadFontAsync({ family: "${font.family}", style: "${font.style}" }) and await the returned promise first.`,
      );
    }
  }

  type BindableField = VariableBindableTextField;

  class FakeTextStyle {
    readonly id = `S:${newId()},`;
    readonly type = 'TEXT';
    readonly remote = false;
    name = '';
    description = '';
    removed = false;
    // Inter Regular at 12 is documented for a new text style; the other values are unchecked.
    raw = {
      fontName: { family: 'Inter', style: 'Regular' } as FontName,
      fontSize: 12,
      lineHeight: { unit: 'AUTO' } as LineHeight,
      letterSpacing: { unit: 'PERCENT', value: 0 } as LetterSpacing,
      paragraphSpacing: 0,
      paragraphIndent: 0,
      textCase: 'ORIGINAL' as TextCase,
      textDecoration: 'NONE' as TextDecoration,
    };
    bound: Partial<Record<BindableField, string>> = {};
    readonly pluginData: PluginDataStore = new Map();

    /** A bound field's value is its variable's value. */
    boundValue(field: BindableField): VariableValue | undefined {
      const id = this.bound[field];
      const variable = id ? variableById(id) : undefined;
      return variable ? resolveDefault(variable) : undefined;
    }

    get fontName(): FontName {
      const family = this.boundValue('fontFamily');
      const style = this.boundValue('fontStyle');
      return {
        family: typeof family === 'string' ? family : this.raw.fontName.family,
        style: typeof style === 'string' ? style : this.raw.fontName.style,
      };
    }

    // Only the new font has to be loaded, as Figma documents for text layers. Unchecked for text styles.
    set fontName(font: FontName) {
      assertLoaded(font, 'fontName');
      // Writing a value unbinds the variables it came from.
      delete this.bound.fontFamily;
      delete this.bound.fontStyle;
      this.raw.fontName = { ...font };
      writes.textStyles++;
    }

    get fontSize(): number {
      const size = this.boundValue('fontSize');
      return typeof size === 'number' ? size : this.raw.fontSize;
    }

    set fontSize(size: number) {
      this.write('fontSize', toFloat32(size));
      delete this.bound.fontSize;
    }

    get lineHeight(): LineHeight {
      const value = this.boundValue('lineHeight');
      return typeof value === 'number'
        ? { unit: 'PIXELS', value }
        : clone(this.raw.lineHeight);
    }

    set lineHeight(value: LineHeight) {
      this.write('lineHeight', toFloat32(value));
      delete this.bound.lineHeight;
    }

    get letterSpacing(): LetterSpacing {
      const value = this.boundValue('letterSpacing');
      return typeof value === 'number'
        ? { unit: 'PIXELS', value }
        : clone(this.raw.letterSpacing);
    }

    set letterSpacing(value: LetterSpacing) {
      this.write('letterSpacing', toFloat32(value));
      delete this.bound.letterSpacing;
    }

    get paragraphSpacing() {
      return this.raw.paragraphSpacing;
    }

    set paragraphSpacing(value: number) {
      this.write('paragraphSpacing', toFloat32(value));
    }

    get paragraphIndent() {
      return this.raw.paragraphIndent;
    }

    set paragraphIndent(value: number) {
      this.write('paragraphIndent', toFloat32(value));
    }

    get textCase() {
      return this.raw.textCase;
    }

    set textCase(value: TextCase) {
      this.write('textCase', value);
    }

    get textDecoration() {
      return this.raw.textDecoration;
    }

    set textDecoration(value: TextDecoration) {
      this.write('textDecoration', value);
    }

    write<K extends keyof FakeTextStyle['raw']>(
      field: K,
      value: FakeTextStyle['raw'][K],
    ): void {
      assertLoaded(this.fontName, field);
      this.raw[field] = value;
      writes.textStyles++;
    }

    get boundVariables(): {
      [field in BindableField]?: VariableAlias;
    } {
      return Object.fromEntries(
        Object.entries(this.bound).map(([field, id]) => [
          field,
          { type: 'VARIABLE_ALIAS', id },
        ]),
      );
    }

    setBoundVariable(field: BindableField, variable: Variable | null): void {
      assertLoaded(this.fontName, field);
      const before = { ...this.bound };
      if (variable) {
        const target = variableById(variable.id);
        if (!target) {
          throw new Error(
            `in setBoundVariable: Variable ${variable.id} not found`,
          );
        }
        const expected =
          field === 'fontFamily' || field === 'fontStyle' ? 'STRING' : 'FLOAT';
        if (target.resolvedType !== expected) {
          throw new Error(
            `in setBoundVariable: ${field} can't be bound to a ${target.resolvedType} variable`,
          );
        }
        this.bound[field] = variable.id;
      } else {
        delete this.bound[field];
      }
      // The font the style gets must be loaded too.
      try {
        assertLoaded(this.fontName, field);
      } catch (error) {
        this.bound = before;
        throw error;
      }
      writes.textStyles++;
    }

    remove(): void {
      this.removed = true;
      textStyles.splice(textStyles.indexOf(this), 1);
    }

    getPluginData = (key: string) => this.pluginData.get(key) ?? '';
    setPluginData = (key: string, value: string) => {
      this.pluginData.set(key, value);
    };
  }

  class FakeEffectStyle {
    readonly id = `S:${newId()},`;
    readonly type = 'EFFECT';
    readonly remote = false;
    name = '';
    description = '';
    removed = false;
    list: Effect[] = [];
    readonly pluginData: PluginDataStore = new Map();

    get effects(): Effect[] {
      return clone(this.list);
    }

    set effects(effects: readonly Effect[]) {
      this.list = toFloat32(clone([...effects]));
      writes.effectStyles++;
    }

    remove(): void {
      this.removed = true;
      effectStyles.splice(effectStyles.indexOf(this), 1);
    }

    getPluginData = (key: string) => this.pluginData.get(key) ?? '';
    setPluginData = (key: string, value: string) => {
      this.pluginData.set(key, value);
    };
  }

  // Pages and layers: only what explicit variable modes need. A layer's ID can be given, e.g. `I1:2;3:4` for a
  // layer in an instance. Unchecked: what Figma does to a layer set to a mode that's removed; here it keeps the ID.
  class FakeNode {
    children: FakeNode[] = [];
    parent: FakeNode | null = null;
    modes: Record<string, string> = {};

    constructor(
      readonly id: string,
      public name: string,
      readonly type: string,
    ) {}

    get explicitVariableModes(): Record<string, string> {
      return { ...this.modes };
    }

    setExplicitVariableModeForCollection(
      collection: { id: string } | string,
      modeId: string,
    ): void {
      const id = typeof collection === 'string' ? collection : collection.id;
      if (
        !collectionById(id)?.modesList.some((mode) => mode.modeId === modeId)
      ) {
        throw new Error(
          `in setExplicitVariableModeForCollection: Mode ${modeId} not found`,
        );
      }
      this.modes[id] = modeId;
    }

    clearExplicitVariableModeForCollection(collection: { id: string }): void {
      delete this.modes[collection.id];
    }

    findAll(callback: (node: FakeNode) => boolean = () => true): FakeNode[] {
      return this.children.flatMap((child) => [
        ...(callback(child) ? [child] : []),
        ...child.findAll(callback),
      ]);
    }

    findAllWithCriteria({ types }: { types: string[] }): FakeNode[] {
      return this.findAll((node) => types.includes(node.type));
    }

    async loadAsync(): Promise<void> {}

    getSharedPluginData(): string {
      return '';
    }
  }
  const pages: FakeNode[] = [new FakeNode(`0:${newId()}`, 'Page 1', 'PAGE')];
  /** The document's plugin data, e.g. which migrations were applied. */
  const documentData = new Map<string, string>();
  const nodeById = (
    id: string,
    within: FakeNode[] = pages,
  ): FakeNode | null => {
    for (const node of within) {
      if (node.id === id) return node;
      const found = nodeById(id, node.children);
      if (found) return found;
    }
    return null;
  };

  /** The plugin's storage on this device, `figma.clientStorage`. */
  const storage = new Map<string, unknown>();

  const api = {
    mixed: Symbol('mixed'),
    clientStorage: {
      getAsync: async (key: string) => clone(storage.get(key)),
      setAsync: async (key: string, value: unknown) => {
        storage.set(key, clone(value));
      },
      deleteAsync: async (key: string) => {
        storage.delete(key);
      },
    },
    root: {
      get children() {
        return [...pages];
      },
      getPluginData: (key: string) => documentData.get(key) ?? '',
      setPluginData: (key: string, value: string) => {
        documentData.set(key, value);
      },
    },
    getNodeByIdAsync: async (id: string) => nodeById(id),
    variables: {
      getLocalVariableCollectionsAsync: async () => [...collections],
      getLocalVariablesAsync: async (type?: VariableResolvedDataType) =>
        variables.filter((variable) => !type || variable.resolvedType === type),
      getVariableByIdAsync: async (id: string) => variableById(id) ?? null,
      getVariableCollectionByIdAsync: async (id: string) =>
        collectionById(id) ?? null,
      createVariableCollection: (name: string) => {
        const collection = new FakeCollection(name);
        collections.push(collection);
        return collection;
      },
      createVariable: (
        name: string,
        collection: FakeCollection | string,
        type: VariableResolvedDataType,
      ) => {
        const collectionId =
          typeof collection === 'string' ? collection : collection.id;
        if (!collectionById(collectionId)) {
          throw new Error(
            `in createVariable: Collection ${collectionId} not found`,
          );
        }
        // Unchecked for the API: Figma's UI refuses a second variable with the same name in a collection.
        if (
          variables.some(
            (variable) =>
              variable.variableCollectionId === collectionId &&
              variable.name === name,
          )
        ) {
          throw new Error(
            `in createVariable: A variable named ${name} already exists`,
          );
        }
        const variable = new FakeVariable(name, collectionId, type);
        variables.push(variable);
        return variable;
      },
      createVariableAlias: (variable: { id: string }): VariableAlias => ({
        type: 'VARIABLE_ALIAS',
        id: variable.id,
      }),
    },
    getLocalTextStylesAsync: async () => [...textStyles],
    getLocalEffectStylesAsync: async () => [...effectStyles],
    createTextStyle: () => {
      const style = new FakeTextStyle();
      textStyles.push(style);
      return style;
    },
    createEffectStyle: () => {
      const style = new FakeEffectStyle();
      effectStyles.push(style);
      return style;
    },
    listAvailableFontsAsync: async (): Promise<Font[]> =>
      fonts.map((fontName) => ({ fontName: { ...fontName } })),
    loadFontAsync: async (font: FontName): Promise<void> => {
      if (!fonts.some((item) => fontKey(item) === fontKey(font))) {
        throw new Error(`The font "${fontKey(font)}" could not be loaded`);
      }
      loadedFonts.add(fontKey(font));
    },
  };

  return {
    /** Put in place of the `figma` global: `vi.stubGlobal('figma', fake.api)`. */
    api,
    collections,
    variables,
    textStyles,
    effectStyles,
    loadedFonts,
    storage,
    writes,
    /** Sets every write count back to 0. */
    resetWrites: () => {
      writes.values = 0;
      writes.textStyles = 0;
      writes.effectStyles = 0;
    },
    /** A variable's value with aliases followed in each collection's default mode. */
    resolveDefault,
    pages,
    /** Adds a layer, e.g. a frame, to a page or layer. */
    addLayer: (
      parent: FakeNode,
      name: string,
      {
        id = `${newId()}:1`,
        type = 'FRAME',
      }: { id?: string; type?: string } = {},
    ) => {
      const node = new FakeNode(id, name, type);
      node.parent = parent;
      parent.children.push(node);
      return node;
    },
  };
}

function defaultValue(type: VariableResolvedDataType): VariableValue {
  switch (type) {
    case 'COLOR':
      return { r: 1, g: 1, b: 1, a: 1 };
    case 'FLOAT':
      return 0;
    case 'STRING':
      return '';
    default:
      return false;
  }
}

function matchesType(
  value: VariableValue,
  type: VariableResolvedDataType,
): boolean {
  switch (type) {
    case 'COLOR':
      return (
        typeof value === 'object' &&
        value !== null &&
        'r' in value &&
        'g' in value &&
        'b' in value
      );
    case 'FLOAT':
      return typeof value === 'number';
    case 'STRING':
      return typeof value === 'string';
    default:
      return typeof value === 'boolean';
  }
}

const isAlias = (value: unknown): value is VariableAlias =>
  typeof value === 'object' &&
  value !== null &&
  (value as VariableAlias).type === 'VARIABLE_ALIAS';

const clone = <T>(value: T): T =>
  value === undefined ? value : JSON.parse(JSON.stringify(value));

/** Rounds every number in a value to a 32-bit float, as Figma stores them. */
function toFloat32<T>(value: T): T {
  if (typeof value === 'number') return Math.fround(value) as T;
  if (Array.isArray(value)) return value.map(toFloat32) as T;
  if (typeof value === 'object' && value !== null) {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, toFloat32(item)]),
    ) as T;
  }
  return value;
}
