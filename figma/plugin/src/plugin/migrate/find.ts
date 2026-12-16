// Finds a migration's components in the file, from the file's pages and the components read on them, without asking
// Figma: reading a page's components means loading it, which is slow, so the result says which pages it needs read
// (`needs`), and is found again once they are.
//
// Pages are found by stamp (see stamps.ts), or else by name. A page found neither way, e.g. one renamed in a copy made
// before the UI kit was stamped, is looked for by its components (see `matchPagesByComponents`), or answered by the
// user (`missing-page` questions). When several pages are found for one, e.g. a duplicated page, the user can choose
// which are updated (`several-pages` questions). Components are found by stamp or exact name, or else without spaces
// and case.

import {
  answerTo,
  type Decisions,
  type Question,
  SKIP,
} from '../engine/questions';
import { pageTitle } from '../stamps/stamps';
import type { ComponentTarget } from './rebind';

export type PageInfo = {
  /** The page's ID, or its position for a page without one. */
  key: string;
  name: string;
  /** Its stamp, or '' if it has none. */
  stamp: string;
};

/** A page's component set, or component that isn't a variant. */
export type ComponentInfo = {
  id: string;
  /** By stamp, or else its name; see componentName. */
  name: string;
};

export type FindInput = {
  targets: ComponentTarget[];
  /** The file's pages, in order. */
  pages: PageInfo[];
  /** The components on each page read so far, by page key. */
  components: Map<string, ComponentInfo[]>;
  decisions?: Decisions;
};

export type FoundRoot = {
  target: ComponentTarget;
  componentId: string;
  /** The page's name in the preview, when it differs, e.g. `Dialog (page ‘Modal’)`. */
  pageLabel?: string;
};

export type FindResult = {
  /** Pages whose components must be read before the rest of the result means anything, by key. */
  needs: string[];
  roots: FoundRoot[];
  warnings: string[];
  /** The migration's pages that won't be updated: not found, or left out by the user. */
  missingPages: string[];
  questions: Question[];
};

export function findTargets({
  targets,
  pages,
  components,
  decisions = {},
}: FindInput): FindResult {
  const result: FindResult = {
    needs: [],
    roots: [],
    warnings: [],
    missingPages: [],
    questions: [],
  };
  const warn = (warning: string) => {
    if (!result.warnings.includes(warning)) result.warnings.push(warning);
  };
  const pageNames = [...new Set(targets.map((target) => target.page))];
  const byKey = new Map(pages.map((page) => [page.key, page]));
  const onPage = (key: string) => components.get(key) ?? [];
  const needed = new Set<string>();
  const need = (keys: string[]) => {
    for (const key of keys) if (!components.has(key)) needed.add(key);
  };

  // The pages for each of the migration's pages, by stamp or name.
  const found = new Map<string, Array<{ key: string; label?: string }>>();
  const labelled = (pageName: string, page: PageInfo) =>
    normalizePageName(page.name) === normalizePageName(pageName)
      ? { key: page.key }
      : {
          key: page.key,
          label: `${pageName} (page ‘${pageTitle(page.name)}’)`,
        };
  for (const pageName of pageNames) {
    const forPage = pagesFor(pageName, pages);
    if (forPage.length > 0) {
      found.set(
        pageName,
        forPage.map((page) => labelled(pageName, page)),
      );
    }
  }

  // Then the pages the user said hold a missing page.
  // Any page can answer it; the question shown lists the pages with components.
  const pageQuestion = (pageName: string, shown = false): Question => ({
    id: `missing-page:${pageName}`,
    kind: 'missing-page',
    title: `The “${pageName}” page wasn’t found. Which page is it?`,
    options: [
      ...pages
        .filter((page) => !shown || onPage(page.key).length > 0)
        .map((page) => ({ value: page.key, label: pageTitle(page.name) })),
      { value: SKIP, label: 'Skip it' },
    ],
    multiple: true,
    default: [SKIP],
  });
  const chosen = new Set<string>();
  for (const pageName of pageNames) {
    if (found.has(pageName)) continue;
    const answer = answerTo(pageQuestion(pageName), decisions).filter(
      (value) => value !== SKIP,
    );
    const answered = answer.flatMap((key) => {
      const page = byKey.get(key);
      return page ? [labelled(pageName, page)] : [];
    });
    if (answered.length > 0) {
      found.set(pageName, answered);
      chosen.add(pageName);
    }
  }

  // Then by components, among the pages not found by stamp or name. Only those are read here.
  const missing = pageNames.filter((pageName) => !found.has(pageName));
  const foundKeys = new Set([...found.values()].flat().map(({ key }) => key));
  const candidates = pages.filter((page) => !foundKeys.has(page.key));
  need([...foundKeys]);
  if (missing.length > 0) need(candidates.map((page) => page.key));
  if (needed.size > 0) {
    result.needs = [...needed];
    return result;
  }
  if (missing.length > 0) {
    const matches = matchPagesByComponents(
      targets,
      missing,
      candidates.map(
        (page) => new Set(onPage(page.key).map((component) => component.name)),
      ),
    );
    for (const [pageName, indexes] of matches) {
      found.set(
        pageName,
        indexes.map((index) => labelled(pageName, candidates[index])),
      );
    }
  }

  // Several pages found for one, e.g. a duplicate kept as a backup: all are updated, unless the user chooses. Pages
  // the user chose for a missing page are already their choice.
  const leftOut = new Set<string>();
  for (const pageName of pageNames) {
    const pagesFound = found.get(pageName);
    if (!pagesFound || pagesFound.length < 2 || chosen.has(pageName)) continue;
    const question = severalPagesQuestion(
      pageName,
      pagesFound.flatMap(({ key }) => byKey.get(key) ?? []),
      pages,
    );
    result.questions.push(question);
    const answer = new Set(answerTo(question, decisions));
    const kept = pagesFound.filter(({ key }) => answer.has(key));
    if (kept.length > 0) {
      found.set(pageName, kept);
    } else {
      found.delete(pageName);
      leftOut.add(pageName);
    }
  }

  // A component on a page that matches several of the migration's pages is only changed once, by the first.
  const seen = new Set<string>();
  for (const pageName of pageNames) {
    const forPage = targets.filter((target) => target.page === pageName);
    const pagesFound = found.get(pageName);
    if (leftOut.has(pageName)) {
      // The user's choice, so it isn't a warning or another question.
      result.missingPages.push(pageName);
      continue;
    }
    if (!pagesFound) {
      result.missingPages.push(pageName);
      result.questions.push(pageQuestion(pageName, true));
      warn(
        `No “${pageName}” page in this file (symbols in front of page names are ignored), so ${pageComponents(forPage)} updated. If you renamed it, give it its old name back, and run the migration again.`,
      );
      continue;
    }
    // A page with another name, e.g. found by its stamp or components, is named as the user named it.
    const where = pagesFound.some(({ label }) => label)
      ? `on the ${pagesFound.map(({ key }) => `“${pageTitle(byKey.get(key)?.name ?? '')}”`).join(' or ')} page (used as the “${pageName}” page)`
      : `on the “${pageName}” page`;
    const available = pagesFound.flatMap(({ key, label }) =>
      onPage(key).map((component) => ({ component, label })),
    );
    for (const target of forPage) {
      // By the exact name, or else without spaces and case, e.g. `Avatar Stack` for `Avatar stack`.
      const name = target.name.trim();
      const exact = available.filter(
        ({ component }) => component.name === name,
      );
      let matches =
        exact.length > 0
          ? exact
          : available.filter(
              ({ component }) =>
                looseComponentName(component.name) === looseComponentName(name),
            );
      const question: Question = {
        id: `missing-component:${pageName}:${name}`,
        kind: 'missing-component',
        title: `No “${name}” component ${where}. Which component is it?`,
        options: [
          ...available.map(({ component }) => ({
            value: component.id,
            label: component.name,
          })),
          { value: SKIP, label: 'Skip it' },
        ],
        multiple: false,
        default: [SKIP],
      };
      if (matches.length === 0) {
        const [answer] = answerTo(question, decisions);
        matches = available.filter(({ component }) => component.id === answer);
      }
      for (const { component, label } of matches) {
        if (seen.has(component.id)) continue;
        seen.add(component.id);
        result.roots.push({
          target,
          componentId: component.id,
          ...(label && { pageLabel: label }),
        });
      }
      if (matches.length === 0) {
        result.questions.push(question);
        warn(`No “${name}” component ${where}, so it wasn’t updated.`);
      }
    }
  }

  return result;
}

/**
 * Which of several pages found for one of the migration's pages to update, e.g. `❖ Dialog` and its copy. All by
 * default, as before there was a choice. Pages with the same name are told apart by their place in the file.
 */
function severalPagesQuestion(
  pageName: string,
  found: PageInfo[],
  pages: PageInfo[],
): Question {
  const titles = found.map((page) => pageTitle(page.name));
  return {
    id: `several-pages:${pageName}`,
    kind: 'several-pages',
    title: `${found.length} pages are the “${pageName}” page. Which should be updated?`,
    options: [
      ...found.map((page, index) => ({
        value: page.key,
        label:
          titles.indexOf(titles[index]) === titles.lastIndexOf(titles[index])
            ? titles[index]
            : `${titles[index]} (page ${pages.indexOf(page) + 1} in the file)`,
      })),
      { value: SKIP, label: 'Skip it' },
    ],
    multiple: true,
    default: found.map((page) => page.key),
  };
}

/**
 * Whether the file looks like a copy of the UI kit, so a migration has something to update: a page has the stamp of
 * one of the migration's pages, or enough of its pages are there by name, at least 3 and a third of them. One page
 * with a common name, e.g. Card or Table, isn't enough. Doesn't need the pages loaded.
 */
export function looksLikeUiKitCopy(
  pageNames: string[],
  pages: PageInfo[],
): boolean {
  const names = new Set(pageNames.map(normalizePageName));
  if (
    pages.some((page) => page.stamp && names.has(normalizePageName(page.stamp)))
  ) {
    return true;
  }
  const found = pageNames.filter(
    (pageName) => pagesFor(pageName, pages).length > 0,
  ).length;
  return found >= Math.max(3, Math.ceil(pageNames.length / 3));
}

/**
 * The pages for one of a migration's pages: the ones stamped as it, or else the ones with its name that aren't
 * stamped as another page. Stamps and names are compared with `normalizePageName`.
 */
export function pagesFor(pageName: string, pages: PageInfo[]): PageInfo[] {
  const name = normalizePageName(pageName);
  const stamped = pages.filter(
    (page) => normalizePageName(page.stamp) === name,
  );
  return stamped.length > 0
    ? stamped
    : pages.filter(
        (page) => !page.stamp && normalizePageName(page.name) === name,
      );
}

/**
 * For each of the migration's pages not found by stamp or name, the file's pages that hold its components, as
 * indexes into `pages` (the component names on each page).
 *
 * A page needs at least half of the components, and at least two, one of them not listed for another page. So a
 * shared name like `_Header` can't match alone, nor a single name the user may also use, e.g. `Divider`; the user
 * can choose such a page instead. The page with the most wins; pages that tie, e.g. a duplicate, are all used.
 */
export function matchPagesByComponents(
  targets: ComponentTarget[],
  pageNames: string[],
  pages: Array<Set<string>>,
): Map<string, number[]> {
  // Compared without spaces and case, as when components are looked for on a page.
  const namesByPage = new Map<string, Set<string>>();
  for (const { page, name } of targets) {
    const names = namesByPage.get(page) ?? new Set<string>();
    names.add(looseComponentName(name));
    namesByPage.set(page, names);
  }
  const looseNames = pages.map(
    (onPage) => new Set([...onPage].map(looseComponentName)),
  );
  const matches = new Map<string, number[]>();
  for (const pageName of pageNames) {
    const names = [...(namesByPage.get(pageName) ?? [])];
    const unique = names.filter((name) =>
      [...namesByPage].every(
        ([other, otherNames]) => other === pageName || !otherNames.has(name),
      ),
    );
    const needed = Math.max(2, Math.ceil(names.length / 2));
    let best = 0;
    let indexes: number[] = [];
    looseNames.forEach((onPage, index) => {
      const score = names.filter((name) => onPage.has(name)).length;
      if (score < needed || !unique.some((name) => onPage.has(name))) return;
      if (score > best) {
        best = score;
        indexes = [index];
      } else if (score === best) {
        indexes.push(index);
      }
    });
    if (indexes.length > 0) matches.set(pageName, indexes);
  }
  return matches;
}

/**
 * The components of a missing page, for a warning, e.g. `its components “Avatar” and “Badge” weren't`. Internal
 * helpers (names starting with `.` or `_`, which Figma doesn't publish) are counted, not named, as users don't
 * know them.
 */
export function pageComponents(targets: ComponentTarget[]): string {
  const names = targets.map((target) => `${target.name.trim()}`);
  const internal = names.filter((name) => /^[._]/.test(name)).length;
  const named = names
    .filter((name) => !/^[._]/.test(name))
    .map((name) => `“${name}”`);
  const verb = names.length === 1 ? 'wasn’t' : 'weren’t';
  if (named.length === 0) {
    return `its ${internal === 1 ? 'internal component' : `${internal} internal components`} ${verb}`;
  }
  const parts =
    internal > 0
      ? [
          ...named,
          internal === 1 ? 'an internal one' : `${internal} internal ones`,
        ]
      : named;
  const list =
    parts.length === 1
      ? parts[0]
      : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
  return `its ${names.length === 1 ? 'component' : 'components'} ${list} ${verb}`;
}

/**
 * A page name's letters and numbers, without case. The UI kit's page names start with symbols, e.g. `❖  Dialog`,
 * and people write them their own way in a copy, e.g. `🛑 Dialog`, or `AvatarStack` for `Avatar stack`.
 */
export function normalizePageName(name: string): string {
  return name.replace(/[^\p{L}\p{N}]+/gu, '').toLowerCase();
}

/**
 * A component's name without spaces and case, e.g. `avatarstack` for `Avatar Stack`. Symbols are kept, as they
 * tell the UI kit's components apart, e.g. `_Header` and `Header`.
 */
export function looseComponentName(name: string): string {
  return name.replace(/\s+/g, '').toLowerCase();
}
