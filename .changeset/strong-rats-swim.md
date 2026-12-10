---
"@digdir/designsystemet-css": major
"@digdir/designsystemet-react": major
"@digdir/designsystemet-web": major
---

**Pagination**: Hides buttons and links with `inert` instead of the `aria-hidden`, `role="none"` and placeholder `aria-label` values used before, and the `pagination()` helper returns a new shape. `usePagination()` is deprecated in favor of it.

- `pagination()` returns `prev` and `next` as `{ value, inert }`, instead of page numbers that were `0` when there was no previous or next page. Each item in `pages` is `{ 'aria-current', inert, value }` instead of `{ current, key, page }`.
- The `pagination()` helper is available without side effects from `@digdir/designsystemet-web/pagination`, and is re-exported from `@digdir/designsystemet-react` together with the types `PaginationOptions`, `PaginationResult` and `PaginationStep`. `@digdir/designsystemet-web/ds-pagination` no longer exports it, so import it from `/pagination` or the package root.
- In HTML, mark an ellipsis with an empty `<li>` or an `inert` button instead of `aria-label="0"`, hide a step with `hidden` instead of `aria-label="hidden"`, and hide previous and next on the first and last page with `inert` instead of `aria-hidden="true"`.
- `Button` in `@digdir/designsystemet-react` supports `inert` in both React 18 and 19.
- `usePagination()` is deprecated. Use the `pagination()` helper instead. Its `prevButtonProps` and `nextButtonProps` now return `inert` instead of `aria-hidden`, so custom markup that relied on `aria-hidden` to hide previous/next must switch to `inert`.
- `aria-current="page"` is used instead of `aria-current="true"`.
- The `--dsc-pagination-ellipsis` CSS variable is removed. Use `--dsc-pagination-ellipsis-size` to control the ellipsis width.
- The deprecated styling for manually setting `data-variant="tertiary"` on the current page is removed — `aria-current` alone drives active styling.
