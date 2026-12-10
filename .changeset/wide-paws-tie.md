---
"@digdir/designsystemet-css": major
"@digdir/designsystemet-react": major
---

**Spinner**: Now renders a `<progress>` element instead of an SVG, and the spinner graphic is painted with CSS only.

In HTML, replace `<svg class="ds-spinner">` and its circles with `<progress class="ds-spinner" aria-label="Loading">`. The `ds-spinner__background` and `ds-spinner__circle` classes are removed. In React, `ref` is now an `HTMLProgressElement`, and SVG attributes are no longer accepted.
