---
"@digdir/designsystemet-web": major
---

**Fieldset:** `aria-labelledby` on `<fieldset>` is now kept in sync when a `<legend>`, a direct child `data-field="description"` or `aria-label` is added or removed. `aria-label` is respected if set. Descriptions in `legend + p` are no longer automatically connected, so add `data-field="description"` to them.
