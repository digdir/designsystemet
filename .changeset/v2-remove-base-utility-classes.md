---
"@digdir/designsystemet-css": major
---

**CSS**: Removed `.ds-sr-only`, `.ds-icon` and the `.ds-focus` classes from `base.css`. They are still in `utils.css`, which is part of the main `@digdir/designsystemet-css` import, so import `utils.css` too if you import single files.
