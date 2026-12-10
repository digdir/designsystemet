---
"@digdir/designsystemet-css": major
"@digdir/designsystemet-react": major
---

**Spinner**: Now renders a `<progress>` element instead of an SVG, and the spinner graphic is painted with CSS only.

In HTML, replace `<svg class="ds-spinner">` and its circles with `<progress class="ds-spinner" aria-label="Loading">`. The `ds-spinner__background` and `ds-spinner__circle` classes are removed, as are the `--dsc-spinner-background`, `--dsc-spinner-stroke` and `--dsc-spinner-animation-duration` CSS variables and the `ds-spinner-rotate-animation` and `ds-spinner-stroke-animation` keyframes. To change the spinner's color, set `color`. In React, `ref` is now an `HTMLProgressElement`, and SVG attributes are no longer accepted.
