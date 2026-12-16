---
"@digdir/designsystemet-css": major
"@digdir/designsystemet-react": major
---

**Button**: `loading` no longer accepts a `ReactNode`, and `loading={true}` is deprecated. Use `aria-busy="true"` to show a loading state.

A busy button shows a spinner with CSS `::before`, so you no longer add one inside the button. Remove any spinner you placed inside a busy button yourself, or it shows twice.
