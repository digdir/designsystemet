---
"@digdir/designsystemet-css": major
"@digdir/designsystemet-react": major
"@digdir/designsystemet-web": major
---

**Pagination**: Hides buttons and links with `inert` or `hidden` instead of `aria-hidden`, `role="none"` and placeholder `aria-label` values. `usePagination()` is deprecated in favor of the `pagination()` helper.

See the [Pagination docs](https://designsystemet.no/en/components/docs/pagination/code) for the new markup and what `pagination()` returns. The current page now has `aria-current="page"` instead of `"true"`, and is only highlighted without `data-variant="tertiary"`. If you set your own `--dsc-pagination-icon-url`, it must now point left instead of right, or both arrows point the wrong way.
