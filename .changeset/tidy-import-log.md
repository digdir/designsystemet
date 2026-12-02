---
"figma-plugin": patch
---

**Import log:** easier to read. It starts with how many modes, variables and styles were created, updated and deleted, then lists the changes by collection and style type, with deletions first. Only the variables you can pick in Figma are listed, not the hidden ones that only connect the modes. Each shows the value it ends up with, through every alias, in each mode: the value it had and the value it got, with a swatch for colors. Colors are listed under Color by color, e.g. `color/accent` `background-default` in Light and Dark, and not again under Semantic. New variables show the values they got. Variables are grouped by their path, e.g. `color/accent`. Text and effect styles show what changed in the same way. The whole log is still there as text, to copy. Open it with **See what has changed** when the import has finished.
