---
"@digdir/designsystemet-react": major
"@digdir/designsystemet-css": patch
---

**Skeleton**: `width` and `height` now render an `<svg>` with native size attributes instead of a `<span>` with inline style, so they work with a strict Content Security Policy. Type refs as `HTMLSpanElement | SVGSVGElement` (or `Element`) instead of `HTMLSpanElement`. With children or `asChild`, `width` and `height` are ignored with a console warning; set the size with CSS instead.
