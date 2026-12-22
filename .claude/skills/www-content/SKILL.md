---
name: www-content
description: Rules for pages and blog posts on designsystemet.no. Use when adding, editing, moving or renaming anything under apps/www/app/content, including component documentation.
---

# Content on designsystemet.no

How we write the text itself (language, tone, names and terms) is in the `writing` skill.

## Two languages

- Every page exists as the same file under `no/` and `en/`, with the same content. Change both in the same pull request. Nothing checks that they match.

## Pages

- In fundamentals and intro, a page is only shown in the sidebar when its frontmatter has a `category` and `published: true`. Without them the page is hidden, with no error.
- In patterns, a page without a `category` is listed first, under `Mønstre` in Norwegian and `Patterns` in English. General advice has the `category` `God praksis` in Norwegian and `Best practices` in English, and patterns that aren't finished have `Kommende mønstre` and `Upcoming patterns`. Each group is sorted by `order`.
- Component pages don't use these fields. A component's group in the sidebar is the `category` in its `metadata.json`, and without one it is listed under Components.
- When you edit a page, set the frontmatter `date:` to today. Blog posts keep their date.
- `order` sorts the page within its category, lowest first (10 if it is missing), `sidebar_title` gives a shorter name in the sidebar, and `search_terms` is a comma-separated list of extra words for the search.
- When you move or rename a page, add a redirect from the old address in `apps/www/app/_utils/redirects.ts`, and update the links to it in both languages.

## Blog posts

- The frontmatter needs `title`, `description`, `date`, `author`, `imageSrc` and `imageAlt`. A missing author or date does not fail; the post is shown with "Unknown Author" or the year 2000.
- Images go in `apps/www/public/img/blog/<post name>/` as `.webp`. Both languages use the same file, with `alt` and captions translated.
- The avatars are picked from the names in `author:`. A new organisation needs an svg in `apps/www/public/img/avatars/` and an entry for its Norwegian and English name in `apps/www/app/_components/avatar-stack/avatar-stack.tsx`.

## Component documentation (`content/components/<name>/`)

- Each component has `metadata.json`, `<name>.stories.tsx`, and `overview.mdx`, `code.mdx` and `accessibility.mdx` in both `no/` and `en/`.
- `<Story story="X" />` shows the export `X` from the stories file. When a story has text, the English pages use a translated copy named `XEn`.
- A wrong story name does not fail the build. The page shows "Story not found", so look at the page in both languages.
- Readers see the story's source as it is written, so keep each story complete and good enough to copy.
- Do not write tables of props, CSS variables or data attributes by hand. They are generated from the code.

## Changesets

- A change under `content/patterns` needs a changeset for `@web/www`. Before you write or review one, read `.changeset/README.md`, including its section on patterns and best practices.

## Going live

- Merging to `main` does not publish the site. It is deployed with the next release, or by running the "Deploy www" workflow by hand.
