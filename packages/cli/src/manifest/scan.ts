/**
 * Finds the opening tag around a place in a text, without parsing the whole text.
 * This works the same in HTML, JSX, Vue, Svelte, Astro and Angular templates,
 * and when the text is half written, which it mostly is when suggestions are asked for.
 */

export type Range = { start: number; end: number };

/** A value without its quotes or braces */
export type TagValue = Range & {
  text: string;
  /** `"text"`, `{expression}` or `text` */
  kind: 'quoted' | 'expression' | 'bare';
  /** The quote is not closed yet, so where the value ends is a guess */
  isOpen?: boolean;
};

export type TagAttribute = Range & {
  name: string;
  value?: TagValue;
};

export type Tag = Range & {
  name: string;
  nameEnd: number;
  attributes: TagAttribute[];
  /** Braces that are not the value of an attribute, such as `{...props}` */
  skipped: Range[];
};

export type Position =
  | { kind: 'name'; attribute?: TagAttribute; range: Range }
  | { kind: 'value'; attribute: TagAttribute; value: TagValue };

const MAX_DISTANCE = 20_000; // How far back a tag can start
const MAX_CANDIDATES = 50;
const TAG_NAME = /[\w.:-]/;
const SPACE = /\s/;
// Characters that are in no attribute name, but are in code that has a "<" which is not a tag
const NOT_A_NAME = /[;,&+!?`^%~\\]|^[|)]/; // "|" and ")" only first, as on:click|once and (click) are names

/** The opening tag that `offset` is inside, after its name and before its end */
export function findTag(text: string, offset: number): Tag | undefined {
  let candidates = 0;

  for (let start = offset - 1; start >= 0 && offset - start < MAX_DISTANCE; start--) {
    if (text[start] !== '<' || !/[a-z]/i.test(text[start + 1] ?? '')) continue;
    if (++candidates > MAX_CANDIDATES) return;

    // A "<" can be inside the value of an attribute, so one that is not around the offset is not the last word
    const tag = parseTag(text, start, offset);
    if (tag && offset > tag.nameEnd && offset <= tag.end) return tag;
  }
}

/** What in the tag `offset` is at: the name of an attribute (also a new one) or a value */
export function getPosition(tag: Tag, text: string, offset: number, isHover = false): Position | undefined {
  for (const attribute of tag.attributes) {
    const { value } = attribute;
    const isName = offset <= attribute.end && (isHover ? offset >= attribute.start : offset > attribute.start);

    if (isName)
      return {
        kind: 'name',
        attribute,
        range: { start: attribute.start, end: attribute.end },
      };
    if (value && offset >= value.start && offset <= value.end) return { kind: 'value', attribute, value };
    if (value && offset > attribute.end && offset <= value.end + (value.kind === 'bare' ? 0 : 1)) return; // At "=" or a quote
  }

  const isSkipped = tag.skipped.some(({ start, end }) => offset > start && offset < end);
  const isAfterSpace = SPACE.test(text[offset - 1] ?? '');

  if (!isHover && !isSkipped && isAfterSpace) return { kind: 'name', range: { start: offset, end: offset } };
}

function parseTag(text: string, start: number, offset: number): Tag | undefined {
  let at = start + 1;
  while (at < text.length && TAG_NAME.test(text[at])) at++;

  const tag: Tag = {
    name: text.slice(start + 1, at),
    start,
    nameEnd: at,
    end: text.length,
    attributes: [],
    skipped: [],
  };
  const close = (end: number) => ({ ...tag, end });

  while (at < text.length) {
    const char = text[at];

    if (SPACE.test(char)) at++;
    else if (char === '>' || char === '<' || text.startsWith('/>', at))
      return close(at); // "<" when the tag is not closed yet
    else if (char === '/' || char === '"' || char === "'") at++;
    else if (char === '{') {
      const end = skipBraces(text, at);
      tag.skipped.push({ start: at, end });
      at = end;
    } else {
      const attribute = parseAttribute(text, at);

      // <T extends U> is a type parameter
      const isType = attribute.name === 'extends' && !attribute.value && !tag.attributes.length;

      if (NOT_A_NAME.test(attribute.name) || isType) return attribute.start < offset ? undefined : close(at);
      tag.attributes.push(attribute);
      at = (attribute.value?.end ?? attribute.end) + (attribute.value && attribute.value.kind !== 'bare' ? 1 : 0);
    }
  }

  return tag;
}

function parseAttribute(text: string, start: number): TagAttribute {
  let end = start;
  while (end < text.length && !/[\s=>"'{<]/.test(text[end]) && !text.startsWith('/>', end)) end++;

  const attribute: TagAttribute = { name: text.slice(start, end), start, end };
  const equals = skipSpace(text, end);

  if (text[equals] !== '=') return attribute;

  const opening = skipSpace(text, equals + 1);
  const value = (kind: TagValue['kind'], start: number, end: number, isOpen?: boolean): TagAttribute => ({
    ...attribute,
    value: { kind, start, end, text: text.slice(start, end), ...(isOpen && { isOpen }) },
  });

  if (text[opening] === '"' || text[opening] === "'") {
    const closing = text.indexOf(text[opening], opening + 1);
    const line = text.indexOf('\n', opening);
    const lineEnd = line === -1 ? text.length : line;
    // A quote that is not closed yet finds the next quote in the text, far away
    const isOpen = closing === -1 || (closing > lineEnd && /[<>]/.test(text.slice(opening, closing)));

    return value('quoted', opening + 1, isOpen ? lineEnd : closing, isOpen);
  }
  if (text[opening] === '{') {
    const after = skipBraces(text, opening);
    const isClosed = text[after - 1] === '}' && after - 1 > opening;

    return value('expression', opening + 1, isClosed ? after - 1 : after);
  }

  let bare = equals + 1;
  while (bare < text.length && !/[\s>]/.test(text[bare])) bare++;
  return value('bare', equals + 1, bare);
}

function skipSpace(text: string, at: number) {
  while (at < text.length && SPACE.test(text[at])) at++;
  return at;
}

/** The place after the brace that closes the one at `start`, past strings and nested braces */
function skipBraces(text: string, start: number): number {
  let depth = 0;

  for (let at = start; at < text.length; at++) {
    const char = text[at];

    if (char === '{') depth++;
    else if (char === '}' && --depth === 0) return at + 1;
    else if (char === '"' || char === "'" || char === '`') at = skipString(text, at) - 1;
  }

  return text.length;
}

/** The place after the quote that closes the one at `start` */
function skipString(text: string, start: number): number {
  const quote = text[start];

  for (let at = start + 1; at < text.length; at++) {
    if (text[at] === '\\') at++;
    else if (text[at] === quote) return at + 1;
    else if (quote === '`' && text.startsWith('${', at)) at = skipBraces(text, at + 1) - 1;
    else if (quote !== '`' && text[at] === '\n') return at; // Not closed yet
  }

  return text.length;
}

/** The text inside each string in a range, with where it is. `${}` in a template string is left as it is. */
export function findStrings(text: string, range: Range): TagValue[] {
  const strings: TagValue[] = [];

  for (let at = range.start; at < range.end; at++) {
    if (text[at] !== '"' && text[at] !== "'" && text[at] !== '`') continue;

    const after = Math.min(skipString(text, at), range.end);
    const isClosed = after - 1 > at && text[after - 1] === text[at];
    const end = isClosed ? after - 1 : after;

    strings.push({
      kind: 'quoted',
      start: at + 1,
      end,
      text: text.slice(at + 1, end),
      ...(!isClosed && { isOpen: true }),
    });
    at = after - 1;
  }

  return strings;
}

/** Every opening tag in a text, also the ones inside the values of other tags, but not the ones in HTML comments */
export function* findTags(text: string): Generator<Tag> {
  for (let at = text.indexOf('<'); at !== -1; at = text.indexOf('<', at + 1)) {
    if (text.startsWith('<!--', at)) {
      at = text.indexOf('-->', at);
      if (at === -1) return;
    } else if (/[a-z]/i.test(text[at + 1] ?? '')) {
      // Unlike when the tag is found from a place in it, nothing says that this is a tag, so no doubt is accepted
      const tag = parseTag(text, at, Number.POSITIVE_INFINITY);
      if (tag) yield tag;
    }
  }
}
