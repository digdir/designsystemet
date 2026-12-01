---
"figma-ui-kit": major
---

**Variables:** The deprecated `link/color/visited` variable, and the visited link color in each color scheme that it uses, are removed. No component in the UI kit uses them. Importing your theme with the plugin deletes them if an import with plugin version 1.24.0 or later created or updated them; otherwise you can delete them yourself. If your own layers use them, give those layers another color first. To show visited links in another color, style them in code with `.ds-link:visited`.
