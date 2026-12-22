import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { complete, hover, readManifest, validate } from './index.ts';
import { findTag, findTags } from './scan.ts';

const workspace = path.resolve(import.meta.dirname, '../../tests/manifest/workspace');
const schema = fs.readFileSync(path.join(workspace, 'designsystemet.manifest.json'), 'utf8');
const manifest = readManifest(JSON.parse(schema));
const options = {
  file: path.join(workspace, 'src', 'App.tsx'),
  readFile: (file: string) => (fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : undefined),
  snippets: true,
};

/** The text and the place of the cursor, which is written as | */
const at = (source: string) => [source.replace('|', ''), source.indexOf('|')] as const;
const suggest = (source: string, opts = options) => complete(manifest, ...at(source), opts);
const labels = (source: string) => suggest(source).map(({ label }) => label);
/** The text after the suggestion is chosen, with snippet places as they are */
const choose = (source: string, label: string, opts = options) => {
  const [text] = at(source);
  const { insert, range } = suggest(source, opts).find((suggestion) => suggestion.label === label) ?? {
    insert: '<none>',
    range: { start: 0, end: 0 },
  };

  return text.slice(0, range.start) + insert + text.slice(range.end);
};

describe('readManifest', () => {
  it('reads components, their class names and attributes', () => {
    const [button, , avatarStack, tooltip] = manifest.components;

    expect(button.classes).toEqual(['ds-button']);
    expect([...button.own]).toEqual(['data-variant', 'data-icon', 'data-wide', 'data-count']);
    expect(button.attributes.find(({ name }) => name === 'data-variant')).toEqual({
      name: 'data-variant',
      description: 'The visual weight of the button.',
      values: ['primary', 'secondary', 'tertiary'],
      open: false,
      presence: false,
      default: 'primary',
      deprecated: undefined,
    });
    expect(avatarStack.attributes.at(-1)).toMatchObject({
      values: ['fixed'],
      presence: true,
      open: false,
    });
    expect(tooltip).toMatchObject({ classes: [], requires: 'data-tooltip' });
    expect(manifest.attributes.map(({ name }) => name)).toEqual(['data-color', 'data-size', 'data-tooltip']);
    expect(manifest.attributes[0]).toMatchObject({
      values: ['accent', 'neutral', 'danger'],
      open: true,
    });
  });

  it('gives nothing for something that is not a manifest', () => {
    expect(readManifest({})).toEqual({ components: [], attributes: [] });
  });
});

describe('findTag', () => {
  const find = (source: string) => findTag(...at(source));

  it('finds the tag around the cursor with its attributes', () => {
    const tag = find('<p>a</p><button class="ds-button" disabled data-x=y |>');

    expect(tag?.name).toBe('button');
    expect(tag?.attributes.map(({ name, value }) => [name, value?.text])).toEqual([
      ['class', 'ds-button'],
      ['disabled', undefined],
      ['data-x', 'y'],
    ]);
  });

  it('finds no tag in text, in a closing tag or in the tag name', () => {
    expect(find('<p class="a">text |</p>')).toBeUndefined();
    expect(find('<p class="a">text</p |>')).toBeUndefined();
    expect(find('<butt|on class="a">')).toBeUndefined();
  });

  it('reads past ">" and "<" in values and expressions', () => {
    expect(find('<a title="1 > 0" @click="a < b" |>')?.name).toBe('a');
    expect(find('<Button onClick={() => { if (a < b) run("}") }} |/>')?.name).toBe('Button');
    expect(find('<Card icon={<Icon size="sm" />} |>')?.name).toBe('Card');
    expect(find('<Card icon={<Icon |/>} title="x">')?.name).toBe('Icon');
    expect(find('<p {...props} title={`a ${b ? "}" : 1}`} |>')?.name).toBe('p');
  });

  it('finds a tag that is not closed yet', () => {
    expect(find('<div class="ds-button" |')?.name).toBe('div');
    expect(find('<div class="ds-button" |\n  <span>text</span>')?.name).toBe('div');
    expect(find('<div class="ds-button" data-color="|\n<p title="a">')?.name).toBe('div');
  });

  it('does not take code with a "<" for a tag', () => {
    expect(find('for (let i = 0; i<n; i++) { run(i); |')).toBeUndefined();
    expect(find('const a = list as Array<string>; |')).toBeUndefined();
    expect(find('if (a <b && c) { run() |')).toBeUndefined();
    // The cursor is at the end, as "|" is part of the code here
    expect(findTag('const [a] = useState<string | u', 31)).toBeUndefined();
    expect(findTag('type A = Promise<Foo | d', 24)).toBeUndefined();
    expect(find('function run<T extends d|')).toBeUndefined();
    expect(find('if (i <n) d|')).toBeUndefined();
  });

  it('takes names that frameworks write with "|" and brackets', () => {
    const text = '<button on:click|once={run} (click)="run()" >';

    expect(findTag(text, text.length - 1)?.attributes.map(({ name }) => name)).toEqual(['on:click|once', '(click)']);
  });
});

describe('complete', () => {
  it('suggests the attributes of the component first, then of any element', () => {
    const suggestions = suggest('<button class="ds-button" |>');
    const sorted = [...suggestions].sort((a, b) => a.sort.localeCompare(b.sort)).map(({ label }) => label);

    expect(sorted).toEqual([
      'data-count',
      'data-icon',
      'data-variant',
      'data-wide',
      'data-color',
      'data-size',
      'data-tooltip',
    ]);
    expect(suggestions.find(({ label }) => label === 'data-variant')).toEqual({
      label: 'data-variant',
      kind: 'attribute',
      documentation: 'The visual weight of the button.\n\nDefault: `primary`',
      detail: 'primary | secondary | tertiary',
      deprecated: false,
      insert: 'data-variant="${1|primary,secondary,tertiary|}"',
      isSnippet: true,
      range: { start: 26, end: 26 },
      sort: '0data-variant',
    });
    expect(suggestions.find(({ label }) => label === 'data-wide')).toMatchObject({
      deprecated: true,
      documentation: 'Makes the button wide.\n\n**Deprecated**: Use `data-fullwidth` instead.',
    });
  });

  it('suggests only the attributes of any element without a class name', () => {
    expect(labels('<p |>')).toEqual(['data-color', 'data-size', 'data-tooltip']);
    expect(labels('<p class="my-own" data-|>')).toEqual(['data-color', 'data-size', 'data-tooltip']);
  });

  it('leaves out attributes the element has', () => {
    expect(labels('<p data-color="accent" data-|>')).toEqual(['data-size', 'data-tooltip']);
    expect(labels('<p data-color="accent" data-si|ze>')).toEqual(['data-size', 'data-tooltip']);
  });

  it('suggests attributes of a component that an attribute makes', () => {
    expect(labels('<p data-tooltip="Hi" |>')).toEqual(['data-placement', 'data-color', 'data-size']);
  });

  it('inserts an attribute with its value when it takes one', () => {
    const source = '<b class="ds-button" data-|>';

    expect(choose(source, 'data-variant')).toBe(
      '<b class="ds-button" data-variant="${1|primary,secondary,tertiary|}">',
    );
    expect(choose(source, 'data-color')).toBe('<b class="ds-button" data-color="$1">');
    expect(choose(source, 'data-count')).toBe('<b class="ds-button" data-count="$1">');
    expect(choose(source, 'data-icon')).toBe('<b class="ds-button" data-icon>');
    expect(choose('<b class="ds-avatar-stack" |>', 'data-expandable')).toBe(
      '<b class="ds-avatar-stack" data-expandable>',
    );
  });

  it('inserts only the name when there is a value, or no snippets', () => {
    expect(choose('<p data-si|="lg">', 'data-size')).toBe('<p data-size="lg">');
    expect(choose('<p data-|ze = "lg">', 'data-color')).toBe('<p data-color = "lg">');
    expect(choose('<p data-|>', 'data-size', { ...options, snippets: false })).toBe('<p data-size>');
    expect(choose('<p :data-|>', 'data-size')).toBe('<p :data-size>');
  });

  it('suggests the values of an attribute, as the component has them', () => {
    expect(labels('<p data-color="|">')).toEqual(['accent', 'neutral', 'danger']);
    expect(labels('<p class="ds-alert" data-color="|">')).toEqual(['info', 'danger']);
    expect(labels('<p data-color="|" class="ds-alert">')).toEqual(['info', 'danger']);
    expect(labels('<p class="ds-button" data-icon="|">')).toEqual([]);
    expect(labels('<p class="ds-button" data-unknown="|">')).toEqual([]);
    expect(suggest('<p data-size="|">')[1]).toMatchObject({
      label: 'md',
      kind: 'value',
      detail: 'Default',
    });
  });

  it('replaces the value that is there', () => {
    expect(choose('<p data-color="acc|ent">', 'danger')).toBe('<p data-color="danger">');
    expect(choose('<p data-color=|>', 'danger')).toBe('<p data-color="danger">');
    expect(choose('<p data-color=ac|>', 'danger')).toBe('<p data-color="danger">');
  });

  it('leaves what is after the cursor when the quote is not closed yet', () => {
    expect(choose('<a class="ds-button" data-variant="|>Click</a>\n<p class="x">', 'primary')).toBe(
      '<a class="ds-button" data-variant="primary>Click</a>\n<p class="x">',
    );
    expect(choose('<a class="ds-button" data-variant="pri|>Click</a>', 'primary')).toBe(
      '<a class="ds-button" data-variant="primary>Click</a>',
    );
    expect(choose('<a class="ds-bu|>Click</a>\n', 'ds-button')).toBe('<a class="ds-button>Click</a>\n');
    expect(choose("<a className={'ds-bu|}>Click</a>\n", 'ds-button')).toBe("<a className={'ds-button}>Click</a>\n");
  });

  it('replaces only the name of an attribute that is bound', () => {
    expect(choose('<a class="ds-button" [attr.data-var|]>', 'data-variant')).toBe(
      '<a class="ds-button" [attr.data-variant]>',
    );
    expect(choose('<a class="ds-button" [attr.data-var|>', 'data-variant')).toBe(
      '<a class="ds-button" [attr.data-variant>',
    );
    expect(choose('<a class="ds-button" :data-var|>', 'data-variant')).toBe('<a class="ds-button" :data-variant>');
  });

  it('suggests values in an expression', () => {
    expect(choose('<p data-color={|}>', 'danger')).toBe("<p data-color={'danger'}>");
    expect(choose('<p data-color={big ? "acc|" : "neutral"}>', 'danger')).toBe(
      '<p data-color={big ? "danger" : "neutral"}>',
    );
    expect(choose(`<p :data-color="'|'">`, 'danger')).toBe(`<p :data-color="'danger'">`);
    expect(choose('<p :data-color="|">', 'danger')).toBe(`<p :data-color="'danger'">`);
    expect(labels('<p data-color={col|or}>')).toEqual([]);
  });

  it('suggests class names', () => {
    expect(labels('<p class="|">')).toEqual(['ds-button', 'ds-alert', 'ds-avatar-stack']);
    expect(suggest('<p class="|">')[0]).toMatchObject({
      kind: 'class',
      documentation: 'A button, or a link that looks like a button.',
    });
    expect(labels('<p class="ds-button |">')).toEqual(['ds-alert', 'ds-avatar-stack']);
    expect(choose('<p class="my ds-b| other">', 'ds-alert')).toBe('<p class="my ds-alert other">');
    expect(choose(`<p className={cl('ds-|', big && 'big')}>`, 'ds-alert')).toBe(
      `<p className={cl('ds-alert', big && 'big')}>`,
    );
    expect(labels('<p className={cl(|)}>')).toEqual([]);
  });

  it('knows class names in the ways frameworks write them', () => {
    const first = (source: string) => suggest(source)[0]?.label;

    expect(first('<p className="ds-button" data-variant="|">')).toBe('primary');
    expect(first(`<p className={cl('a ds-button')} data-variant="|">`)).toBe('primary');
    expect(first('<p className={`ds-button ${a}`} data-variant="|">')).toBe('primary');
    expect(first(`<p :class="{ 'ds-button': on }" data-variant="|">`)).toBe('primary');
    expect(first(`<p class:list={['ds-button']} data-variant="|">`)).toBe('primary');
    expect(first('<p class:ds-button={on} data-variant="|">')).toBe('primary');
    expect(first('<p [class.ds-button]="on" data-variant="|">')).toBe('primary');
    expect(first(`<p [ngClass]="'ds-button'" data-variant="|">`)).toBe('primary');
  });

  it('knows class names from CSS Modules', () => {
    const first = (source: string, opts = options) =>
      suggest(`import styles from './button.module.css';\n${source}`, opts)[0]?.label;

    expect(first('<p className={styles.submit} data-variant="|">')).toBe('primary');
    expect(first('<p className={styles.wideSubmit} data-variant="|">')).toBe('primary');
    expect(first(`<p class={styles['notice-box']} data-color="|">`)).toBe('info');
    expect(first('<p class={styles.noticeBox} data-color="|">')).toBe('info');
    expect(first('<p className={styles.plain} data-variant="|">')).toBeUndefined();
    expect(first('<p className={styles.hidden} data-color="|">')).toBe('accent');
    expect(first('<p className={other.submit} data-variant="|">')).toBeUndefined();
    expect(
      first('<p className={styles.submit} data-variant="|">', {
        ...options,
        readFile: () => undefined,
      }),
    ).toBeUndefined();
  });

  it('knows class names from the style module of a Vue file', () => {
    const style = '<style module>\n.save { composes: ds-button from global; }\n</style>';

    expect(labels(`<p :class="$style.save" data-variant="|">\n${style}`)).toEqual(['primary', 'secondary', 'tertiary']);
  });

  it('suggests nothing outside a tag', () => {
    expect(labels('<p class="ds-button">data-|</p>')).toEqual([]);
    expect(labels('const a = 1; |')).toEqual([]);
    expect(labels('<p {...pro|ps}>')).toEqual([]);
    expect(labels('<p title="x"|>')).toEqual([]);
  });
});

describe('hover', () => {
  const read = (source: string) => {
    const [text, offset] = at(source);
    const found = hover(manifest, text, offset, options);

    return found && [text.slice(found.range.start, found.range.end), found.contents];
  };

  it('describes a class name', () => {
    expect(read('<p class="my ds-bu|tton">')).toEqual(['ds-button', 'A button, or a link that looks like a button.']);
    expect(read('<p class="m|y ds-button">')).toBeUndefined();
  });

  it('describes an attribute, from its name and its value', () => {
    const contents =
      'The visual weight of the button.\n\nDefault: `primary`\n\nValues: `primary` | `secondary` | `tertiary`';

    expect(read('<p class="ds-button" |data-variant="primary">')).toEqual(['data-variant', contents]);
    expect(read('<p class="ds-button" data-variant="pri|mary">')).toEqual(['primary', contents]);
    expect(read('<p data-co|lor="accent">')?.[1]).toBe(
      'The color used by the element and its descendants.\n\nValues: `accent` | `neutral` | `danger` or your own',
    );
  });

  it('describes nothing it does not know', () => {
    expect(read('<p ti|tle="x">')).toBeUndefined();
    expect(read('<p title="x">te|xt</p>')).toBeUndefined();
    expect(read('<p| title="x">')).toBeUndefined();
  });
});

describe('findTags', () => {
  it('finds every opening tag, also in values, but not in comments or code', () => {
    const names = (text: string) => [...findTags(text)].map(({ name }) => name);

    expect(names('<main><p class="a">text</p><!-- <b> --><br/></main>')).toEqual(['main', 'p', 'br']);
    expect(names('<Card icon={<Icon size="sm" />} title="<b>">')).toEqual(['Card', 'Icon', 'b']);
    expect(names('for (let i = 0; i<n; i++) { run(i<n ? a : b); }')).toEqual([]);
    expect(names('<p>a <!-- not closed <b>')).toEqual(['p']);
  });
});

describe('validate', () => {
  const check = (text: string) =>
    validate(manifest, text, options).map(({ kind, message, range }) => [
      kind,
      text.slice(range.start, range.end),
      message,
    ]);
  /** The text after each fix */
  const fix = (text: string) =>
    validate(manifest, text, options).flatMap(({ fixes }) =>
      fixes.map(({ insert, range }) => text.slice(0, range.start) + insert + text.slice(range.end)),
    );

  it('reports a value the component does not have', () => {
    expect(check('<a class="ds-button" data-variant="big">')).toEqual([
      ['value', 'big', 'data-variant can not be "big". Use "primary", "secondary" or "tertiary".'],
    ]);
    expect(check('<a class="ds-alert" data-color="accent" data-size="xl">')).toEqual([
      ['value', 'accent', 'data-color can not be "accent". Use "info" or "danger".'],
      ['value', 'xl', 'data-size can not be "xl". Use "sm", "md" or "lg".'],
    ]);
    expect(check('<a class="ds-button" data-variant="">')).toEqual([
      ['value', 'data-variant', 'data-variant can not be "". Use "primary", "secondary" or "tertiary".'],
    ]);
    expect(check('<a data-variant=big class="ds-button">')[0][1]).toBe('big');
    expect(check('<p data-tooltip="Hi" data-placement="left">')).toEqual([
      ['value', 'left', 'data-placement can not be "left". Use "top" or "bottom".'],
    ]);
  });

  it('accepts the values of the component, and what it can not know', () => {
    expect(check('<a class="ds-button" data-variant="primary" data-size="lg">')).toEqual([]);
    expect(check('<a class="ds-button" data-color="my-own" data-count="many">')).toEqual([]);
    expect(check('<a class="ds-button" data-variant>')).toEqual([]);
    expect(check('<a class="ds-button" data-my-own="big" title="big">')).toEqual([]);
    expect(check('<a class="my-own" data-variant="big">')).toEqual([]);
    expect(check('<a className={props.className} data-variant="big">')).toEqual([]);
    expect(check('<!-- <a class="ds-button" data-variant="big"> -->')).toEqual([]);
  });

  it('accepts an attribute without a value as empty, true or false', () => {
    expect(check('<a class="ds-button" data-icon data-icon="" data-icon="true" data-icon="yes">')).toEqual([]);
    expect(check('<a class="ds-avatar-stack" data-expandable="" data-expandable="fixed">')).toEqual([]);
    expect(check('<a class="ds-avatar-stack" data-expandable="big">')).toEqual([
      ['value', 'big', 'data-expandable can not be "big". Use "fixed".'],
    ]);
  });

  it('accepts a value that a template or code fills in', () => {
    expect(check('<a class="ds-button" data-variant="{{ variant }}">')).toEqual([]);
    expect(check('<a class="ds-button" data-variant="{variant}">')).toEqual([]);
    expect(check('const html = `<a class="ds-button" data-variant="${variant}">`;')).toEqual([]);
    expect(check(`el.innerHTML = '<a class="ds-button" data-variant="' + variant + '">';`)).toEqual([]);
    expect(check('<a class="ds-button" data-variant="<?= $variant ?>">')).toEqual([]);
    expect(check('<a class="ds-button" data-variant="<%= variant %>">')).toEqual([]);
    expect(check('<a class="ds-button" data-variant="@Model.Variant">')).toEqual([]);
    expect(check('<a class="ds-button" data-variant=${variant}>')).toEqual([]);
    // A quote that is not closed yet, where the value is still being written
    expect(check('<a class="ds-button" data-variant="big\n')).toEqual([]);
  });

  it('reports a value in an expression only when it is one string', () => {
    expect(check(`<a className="ds-button" data-variant={'big'}>`)[0]?.[1]).toBe('big');
    expect(check(`<a class="ds-button" :data-variant="'big'">`)[0]?.[1]).toBe('big');
    expect(check('<a className="ds-button" data-variant={big}>')).toEqual([]);
    expect(check(`<a className="ds-button" data-variant={on ? 'big' : 'small'}>`)).toEqual([]);
    expect(check('<a className="ds-button" data-variant={`big${a}`}>')).toEqual([]);
    expect(check('<a class="ds-button" :data-variant="variant">')).toEqual([]);
  });

  it('knows the element from CSS Modules', () => {
    const text = `import styles from './button.module.css';\n<a className={styles.submit} data-variant="big">`;

    expect(check(text)[0]?.[1]).toBe('big');
    expect(check(text.replace('submit', 'plain'))).toEqual([]);
  });

  it('accepts the values of every component the element is', () => {
    expect(check('<a class="ds-button ds-alert" data-color="info" data-color="accent">')).toEqual([
      ['value', 'accent', 'data-color can not be "accent". Use "info" or "danger".'],
    ]);
  });

  it('reports a deprecated attribute', () => {
    expect(check('<a class="ds-button" data-wide>')).toEqual([
      ['deprecated', 'data-wide', 'data-wide is deprecated. Use `data-fullwidth` instead.'],
    ]);
    expect(check('<a class="ds-button" :data-wide="on">')[0]?.[1]).toBe('data-wide');
    expect(check('<a class="ds-button" [attr.data-wide]="on">')[0]?.[1]).toBe('data-wide');
    expect(check('<a class="ds-alert" data-wide>')).toEqual([]);
  });

  it('gives a fix for each value', () => {
    expect(fix('<a class="ds-alert" data-color="accent">')).toEqual([
      '<a class="ds-alert" data-color="info">',
      '<a class="ds-alert" data-color="danger">',
    ]);
    expect(fix('<a class="ds-alert" data-color=accent>')[0]).toBe('<a class="ds-alert" data-color="info">');
    expect(fix('<a class="ds-alert" data-color="">')[0]).toBe('<a class="ds-alert" data-color="info">');
    expect(fix(`<a class="ds-alert" data-color={'accent'}>`)[0]).toBe(`<a class="ds-alert" data-color={'info'}>`);
  });
});
