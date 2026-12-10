---
"@digdir/designsystemet-react": major
"@digdir/designsystemet-css": patch
---

**Skeleton**: `width` and `height` now render an `<svg>` with native size attributes instead of a `<span>` with inline style, so they work with a strict Content Security Policy. The ref is `HTMLSpanElement | SVGSVGElement`, and `width`/`height` are ignored with children or `asChild`; size those with CSS.
