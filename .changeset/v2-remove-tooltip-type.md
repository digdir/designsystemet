---
"@digdir/designsystemet-react": major
---

**Tooltip**: Removed the `type` prop, which had no effect. The tooltip is set as `aria-description` when the element already has accessible text, and as `aria-label` otherwise.
