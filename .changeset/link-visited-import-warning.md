---
"figma-plugin": patch
---

**Import:** A config that still has `overrides.linkVisited` can be imported as before. The plugin shows a warning that the option was removed and is ignored.

The import no longer creates the `link/color/visited` variable or the visited link color in each color scheme. If an import with plugin version 1.24.0 or later created or updated them, importing again deletes them, and layers that use them lose the variable. Variables that only older versions of the plugin have imported are kept, and listed in a warning after the import.
