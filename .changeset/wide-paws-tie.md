---
"@digdir/designsystemet-css": major
"@digdir/designsystemet-react": major
---

**Spinner**: Now renders a `<progress>` element instead of an SVG, and the spinner graphic is painted with CSS only.

See the [Spinner docs](https://designsystemet.no/en/components/docs/spinner/code) for the new markup. The `ds-spinner__background` and `ds-spinner__circle` classes, the `--dsc-spinner-background`, `--dsc-spinner-stroke` and `--dsc-spinner-animation-duration` CSS variables and the spinner keyframes are removed. To change the color, set `color` or `data-color` on the spinner. Its role is now `progressbar` instead of `img`.
