---
"@digdir/designsystemet-react": major
---

**Dialog**: Removed `Dialog.TriggerContext` and `Dialog.Trigger`. Use a `Button` with `command="show-modal"` (or `command="--show-non-modal"`) and `commandfor` set to the dialog's `id` instead.
