---
"@digdir/designsystemet-css": major
"@digdir/designsystemet-react": major
"@digdir/designsystemet-web": major
---

**Pagination**: Hides buttons and links with `inert` or `hidden` instead of `aria-hidden`, `role="none"` and placeholder `aria-label` values. `usePagination()` is deprecated in favor of the `pagination()` helper.

- `pagination()` returns `prev` and `next` as `{ value, inert }` instead of numbers that were `0` when missing, and each page as `{ 'aria-current', inert, value }` instead of `{ current, key, page }`. Import it from `@digdir/designsystemet-web/pagination` or `@digdir/designsystemet-react`, as `/ds-pagination` no longer exports it.
- Hide previous and next on the first and last page with `inert`. In HTML, use an empty `<li>` or an `inert` button for an ellipsis, and `hidden` to hide a step.
- `aria-current` is now `"page"` instead of `"true"`. Update tests and CSS selectors that match `"true"`.
- `--dsc-pagination-ellipsis` is removed, so the ellipsis character can no longer be changed. A custom `--dsc-pagination-icon-url` must now point left, towards previous.
- Remove `data-variant="tertiary"` (`variant="tertiary"` in React) from the current page, or it isn't highlighted.
