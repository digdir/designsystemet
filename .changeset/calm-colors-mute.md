---
"@digdir/designsystemet": major
"@digdir/designsystemet-css": major
---

**Colors**: Every color has three new muted steps. Components now use them instead of `neutral`, and we recommend you do the same, as `neutral` is no longer required in a theme's `colors`.

**Breaking:** Themes must be rebuilt with this version of the CLI. A theme built with an older version doesn't have the muted steps, so fields, dividers, dialogs and other components lose their border colors, and read-only fields and skeletons lose their background.

The muted steps are close to grey, with a hint of the color, for parts that should be quieter than the rest of the component.

| Step            | Use for                                      | Contrast       | Forced colors  |
| --------------- | -------------------------------------------- | -------------- | -------------- |
| `surface-muted` | Quiet backgrounds, such as a read-only field |                | `ButtonFace`   |
| `border-muted`  | Quiet borders, such as on form fields        | At least 3:1   | `ButtonBorder` |
| `text-muted`    | Quiet text                                   | At least 4.5:1 | `CanvasText`   |

The contrast is measured against `background-default`, `background-tinted`, `surface-default`, `surface-tinted` and `surface-muted` of the same color. The muted steps aren't made for `surface-hover` or `surface-active`, where the contrast is lower.

- Overriding `neutral`, or its steps, no longer changes component borders, read-only fields or quiet text. Override the muted steps of each color instead, e.g. `border-muted`.
- The FileUpload drop zone no longer has a background of its own, but still gets `surface-tinted` on hover. When read-only, it uses `text-muted` and `border-muted` instead of the `neutral` colors, with no background.
