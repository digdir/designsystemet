---
"@digdir/designsystemet": major
"@digdir/designsystemet-css": major
---

**Link:** Remove the deprecated `link.color.visited` token (`--ds-link-color-visited`), the `--dsc-link-color--visited` CSS custom property and the `overrides.linkVisited` config option. Configs that still have `overrides.linkVisited` are valid; the option is ignored, with a warning. Building CSS from design tokens made before v2 that still have `link.color.visited` also gives a warning.

To style visited links, style `.ds-link:visited` yourself. That color also applies on hover and when the link is active. To keep the hover and active colors, use `.ds-link:visited:not(:hover, :active)`.
