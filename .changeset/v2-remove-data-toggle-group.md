---
"@digdir/designsystemet-react": major
"@digdir/designsystemet-web": major
"@digdir/designsystemet-css": major
---

**ToggleGroup**: Removed `data-toggle-group` and `--dsc-togglegroup-label`, which no longer give the group a name. Use `focusgroup="radiogroup"` with `aria-label` or `aria-labelledby` instead; in React, set `aria-label` or `aria-labelledby` on `ToggleGroup`.
