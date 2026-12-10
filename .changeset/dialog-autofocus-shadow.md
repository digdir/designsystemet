---
"@digdir/designsystemet-web": minor
"@digdir/designsystemet-react": patch
---

**Dialog**: `autofocus` is now handled by `@digdir/designsystemet-web` when a dialog opens, instead of after its animation, so it also works with reduced motion and inside shadow DOM. The accessible name from the dialog's heading is now also set for dialogs in shadow DOM.
