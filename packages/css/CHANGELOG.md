# Change Log

## 1.27.0

### Patch Changes

- **Divider**: Hidden from screen readers with `interactivity: inert` in CSS, instead of `aria-hidden="true"`. ([#5809](https://github.com/digdir/designsystemet/pull/5809))

- Update npm non-major dependencies. ([#5791](https://github.com/digdir/designsystemet/pull/5791))

## 1.26.0

### Minor Changes

- **Focus**: Add helper class `ds-focus--hide` for hiding the focus ring on an element. Use it when a parent element shows the focus ring on behalf of a child, such as a chip showing focus instead of its inner input. ([#5755](https://github.com/digdir/designsystemet/pull/5755))

### Patch Changes

- **List**: Bullets and numbers now show when a CSS reset such as Tailwind Preflight sets `list-style: none`. ([#5742](https://github.com/digdir/designsystemet/pull/5742))

- **Dialog**: Use native scroll prevention for modal dialogs in Chrome, Edge, and Firefox, and apply `overflow: hidden` to `body` only in Safari. This prevents page jumps when the scrollbar disappears. ([#5744](https://github.com/digdir/designsystemet/pull/5744))

- **clickdelegatefor**: The hovered delegate target now sets attribute `data-clickdelegatehover`. The `.:click-delegate-hover` class is deprecated since CSS modules can rename it. ([#5735](https://github.com/digdir/designsystemet/pull/5735))

- **Popover, Tooltip**: Arrow is no longer above the floating element. ([#5739](https://github.com/digdir/designsystemet/pull/5739))

- **Focus**: Better CSS performance for focus styles. Styling is unchanged. ([#5755](https://github.com/digdir/designsystemet/pull/5755))

- **Fieldset, Suggestion, Table**: Better CSS performance for large tables, fieldsets and suggestion in Chrome and Edge. The styling is unchanged. ([#5755](https://github.com/digdir/designsystemet/pull/5755))

- **Input**: Hover effect now renders with better performance. (thanks [@torgeirf](https://github.com/torgeirf)) ([#5735](https://github.com/digdir/designsystemet/pull/5735))

- **link, skip-link, tooltip**: Adjust colors when using `forced-colors`. ([#5769](https://github.com/digdir/designsystemet/pull/5769))

## 1.25.0

### Patch Changes

- **Suggestion**: Spacing between input and chips is now `--ds-size-2` ([#5726](https://github.com/digdir/designsystemet/pull/5726))

- Update npm non-major dependencies ([#5680](https://github.com/digdir/designsystemet/pull/5680))

- Update npm non-major dependencies ([#5713](https://github.com/digdir/designsystemet/pull/5713))

## 1.24.1

### Patch Changes

- **Size:** Some sizes in the Large size mode are 1px larger, as intended. A rounding error made them 1px too small. Small and Medium do not change. ([#5648](https://github.com/digdir/designsystemet/pull/5648))

  | Variable | Large |
  |---|---|
  | `size/3` | 13 → 14 |
  | `size/6` | 27 → 28 |
  | `size/9` | 41 → 42 |
  | `size/12` | 55 → 56 |
  | `size/15` | 69 → 70 |
  | `size/18` | 83 → 84 |
  | `size/30` | 139 → 140 |

- Update npm non-major dependencies ([#5613](https://github.com/digdir/designsystemet/pull/5613))

## 1.24.0

### Minor Changes

- New `ds-focus--within` helper class that adds the focus ring when the element or any of its descendants have focus (`:focus-within`). ([#5569](https://github.com/digdir/designsystemet/pull/5569))

- **CSS:** Ensure utility classes such as `.ds-focus` and `.ds-icon` always take precedence over component by assigning them to a new CSS layer `ds.utils`, ordered after `ds.components`. For example `ds-sr-only` will now correctly take precedence over `ds-label`. ([#5594](https://github.com/digdir/designsystemet/pull/5594))

### Patch Changes

- Fix `<theme>.tailwind.css` missing variables `--text-sm`, `--text-md` and `--text-lg`, mapped to the body font sizes. Generate a new theme file to get the updated fixed file. ([#5451](https://github.com/digdir/designsystemet/pull/5451))

- **Link:** Deprecated CSS custom property `--dsc-link-color--visited`. Style `.ds-link:visited` instead. ([#5574](https://github.com/digdir/designsystemet/pull/5574))

- Deprecated unused design token `link.color.visited`, CSS custom property `--ds-link-color-visited` and config option `overrides.linkVisited`. To style visited links, style `.ds-link:visited` instead. ([#5574](https://github.com/digdir/designsystemet/pull/5574))

- Update npm non-major dependencies ([#5506](https://github.com/digdir/designsystemet/pull/5506))

- **data-color:** Sets `color` to `--ds-color-text-default` so text color updates when the color mode changes. ([#5419](https://github.com/digdir/designsystemet/pull/5419))

- **Suggestion:** No longer counts the hidden empty option in the screen reader hit count when other options are shown ([#5457](https://github.com/digdir/designsystemet/pull/5457))

- **Breadcrumbs, Chip, Dialog, Pagination, Suggestion:** Added English translations of the default labels set in CSS custom properties. ([#5501](https://github.com/digdir/designsystemet/pull/5501))

- **Table:** No longer causes sort buttons to overflow border-radius (thanks @ericbstie) ([#5441](https://github.com/digdir/designsystemet/pull/5441))

- **Alert, Error summary, Table:** Revert `border-radius` from `--ds-border-radius-lg` to `--ds-border-radius-md` to harmonize with sibling elements ([#5440](https://github.com/digdir/designsystemet/pull/5440))

- Update npm non-major dependencies ([#5479](https://github.com/digdir/designsystemet/pull/5479))

- **Table**: Applies hover and sorted background to `th[aria-sort]` instead of nested `<button>` ([#5441](https://github.com/digdir/designsystemet/pull/5441))

- Update npm non-major dependencies ([#5588](https://github.com/digdir/designsystemet/pull/5588))

- Update npm non-major dependencies ([#5521](https://github.com/digdir/designsystemet/pull/5521))

- **Dialog:** Added a default label through the CSS custom property `--dsc-dialog-close-label` for the close button. ([#5501](https://github.com/digdir/designsystemet/pull/5501))

- **Combobox**: Use inline SVGs for icons ([#5514](https://github.com/digdir/designsystemet/pull/5514))

## 1.23.0

### Minor Changes

- **Field:** No longer reduces opacity on label and description when containing a disabled input, improving readability. ([#5372](https://github.com/digdir/designsystemet/pull/5372))

### Patch Changes

- Update npm non-major dependencies ([#5373](https://github.com/digdir/designsystemet/pull/5373))

- **Details:** Adjust default `padding-block` from `--ds-size-2` to `--ds-size-4` to match Figma ([#5411](https://github.com/digdir/designsystemet/pull/5411))

- **Field:** Radio and checkbox descriptions now use a smaller font size to create better visual hierarchy. ([#5372](https://github.com/digdir/designsystemet/pull/5372))

- **Label:** The default font weight is now `semibold` to better distinguish labels from body text. ([#5372](https://github.com/digdir/designsystemet/pull/5372))

- **Fieldset:** Description text now inherits color instead of using a fixed neutral color, making it easier to swap color palettes. ([#5372](https://github.com/digdir/designsystemet/pull/5372))

- **Field:** Description text now inherits color instead of using a fixed neutral color, making it easier to swap color palettes. ([#5372](https://github.com/digdir/designsystemet/pull/5372))

- **Details:** The chevron now aligns with the first line of text when the text wraps, matching the Figma design. ([#5421](https://github.com/digdir/designsystemet/pull/5421))

- **CSS:** Color tokens now automatically map to the appropriate CSS system colors when forced-colors mode is enabled, such as Windows High Contrast Mode. ([#5403](https://github.com/digdir/designsystemet/pull/5403))

- **Pagination:** Now supports `--dsc-pagination-label-prev` and `--dsc-pagination-label-next` CSS custom properties for defining prev/next labels. ([#5401](https://github.com/digdir/designsystemet/pull/5401)) by [@stianmorsund](https://github.com/stianmorsund)

- **Suggestion:** Added `--dsc-suggestion-search-icon-spacing`, and increased spacing before search icon from `--ds-size-2` to `--ds-size-3` to match Figma ([#5411](https://github.com/digdir/designsystemet/pull/5411))

## 1.22.0

### Minor Changes

- **Suggestion:** Now supports setting localization through [CSS Custom Properties](https://designsystemet.no/no/components/docs/suggestion/code#css-variabler-og-data-attributter) (thanks @unekinn) ([#5321](https://github.com/digdir/designsystemet/pull/5321))

### Patch Changes

- **Tag:** Now gets accessible focus outline if rendered as interactive element to support tag clouds etc. ([#5361](https://github.com/digdir/designsystemet/pull/5361))

- **Radio:** Fixed tiny rendering glitch gap between hover outline and border at 400% zoom. ([#5341](https://github.com/digdir/designsystemet/pull/5341))

- **Avatar:** Now scales initials text to match avatar size ([#5340](https://github.com/digdir/designsystemet/pull/5340))

- **Breadcrumbs:** Now correctly announced as a list by VoiceOver in Safari ([#5367](https://github.com/digdir/designsystemet/pull/5367))

- **Chip:** Improve optical spacing between input/icon and text, which leads to slightly slimmer chip width. ([#5330](https://github.com/digdir/designsystemet/pull/5330))

- **Dropdown:** Now correctly announced as a list by VoiceOver in Safari ([#5367](https://github.com/digdir/designsystemet/pull/5367))

- **AvatarStack:** Now correctly announced as a list by VoiceOver in Safari ([#5367](https://github.com/digdir/designsystemet/pull/5367))

- **Chip:** Removable chips now automatically include screen reader instructions. Customize the instructions using `aria-label` or the new `--dsc-chip-removable-label` CSS custom property. ([#5330](https://github.com/digdir/designsystemet/pull/5330))

- **Avatar:** Now supports direct text content, removing the need for inner `<span>` or `data-initials`. ([#5340](https://github.com/digdir/designsystemet/pull/5340))
  - **deprecated**` data-initials` will be removed in next major release.
- **Link:** Adjusted the default `--dsc-link-text-decoration-thickness` to `0.06em` (from `0.0625em`) and `--dsc-link-text-decoration-thickness--hover` to `0.12em` (from `0.125em`) for slimmer, more consistent underlines across cards, headings, and links. ([#5365](https://github.com/digdir/designsystemet/pull/5365))

- **Card:** Now supports `--dsc-card-link-text-decoration-thickness` and `--dsc-card-link-text-decoration-thickness--hover` aligning underline behaviour with link component ([#5365](https://github.com/digdir/designsystemet/pull/5365))

- **Pagination:** Now correctly announced as a list by VoiceOver in Safari ([#5367](https://github.com/digdir/designsystemet/pull/5367))

## 1.21.1

### Patch Changes

- Update npm non-major dependencies ([#5334](https://github.com/digdir/designsystemet/pull/5334)) by [@renovate](https://github.com/apps/renovate)

- **Avatar:** When `data-variant="square"`, default `border-radius` is adjusted to `--ds-border-radius-md` to harmonize with element size ([#5326](https://github.com/digdir/designsystemet/pull/5326))

- **Alert, Errorsummary, Table:** Default `border-radius` adjusted to `--ds-border-radius-lg` to harmonize with element size ([#5326](https://github.com/digdir/designsystemet/pull/5326))

- **Link:** Reduced the default underline offset from 27% to 24% to avoid collisions with character descenders ([#5325](https://github.com/digdir/designsystemet/pull/5325))

- Update npm non-major dependencies ([#5302](https://github.com/digdir/designsystemet/pull/5302)) by [@renovate](https://github.com/apps/renovate)
- Updated dependencies []:
  - @digdir/designsystemet-types@1.21.1

## 1.21.0

### Patch Changes

- **AvatarStack:** `overlap` and `--dsc-avatar-stack-overlap` property now needs to be a valid [CSS length](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/length) ([#5234](https://github.com/digdir/designsystemet/pull/5234))

- fix default icon scaling not following sizing defined by `data-size`. (Thanks @Svish) ([#5281](https://github.com/digdir/designsystemet/pull/5281))

- **Avatar:** Now supports `--dsc-avatar-radius` ([#5234](https://github.com/digdir/designsystemet/pull/5234))

- Update npm non-major dependencies ([#5276](https://github.com/digdir/designsystemet/pull/5276)) by [@renovate](https://github.com/apps/renovate)

- Update dependency postcss-import to v17 ([#5278](https://github.com/digdir/designsystemet/pull/5278)) by [@renovate](https://github.com/apps/renovate)

- **AvatarStack:** Now supports `--dsc-avatar-stack-radius` ([#5234](https://github.com/digdir/designsystemet/pull/5234))

- **AvatarStack:** No longer needs `suffix` or `data-suffix`; for example, you can place `+10` text directly inside a trailing `<li>`. ([#5234](https://github.com/digdir/designsystemet/pull/5234))

- **AvatarStack:** Now uses `<ul>` and needs `<li>` to wrap each avatar ([#5234](https://github.com/digdir/designsystemet/pull/5234))

- Updated dependencies []:
  - @digdir/designsystemet-types@1.21.0

## 1.20.1

### Patch Changes

- Update npm non-major dependencies ([#5242](https://github.com/digdir/designsystemet/pull/5242))

- Updated dependencies []:
  - @digdir/designsystemet-types@1.20.1

## 1.20.0

### Minor Changes

- **Search:** `Search` is now built on top of `<ds-suggestion>` supporting clear button also without React ([#5126](https://github.com/digdir/designsystemet/pull/5126))

### Patch Changes

- **Badge:** now uses `--dsc-badge-size--count` as minimum size when `data-count` is defined ([#5213](https://github.com/digdir/designsystemet/pull/5213))

- **Errorsummary**: Now has consistent padding `--ds-size-7` on all sides ([#5219](https://github.com/digdir/designsystemet/pull/5219))

- **file-upload**: hover does not give solid border anymore ([#5182](https://github.com/digdir/designsystemet/pull/5182))

- Update npm non-major dependencies ([#5174](https://github.com/digdir/designsystemet/pull/5174))

- **file-upload**: block padding is now `--ds-size-7` ([#5182](https://github.com/digdir/designsystemet/pull/5182))

- Updated dependencies []:
  - @digdir/designsystemet-types@1.20.0

## 1.19.1

### Patch Changes

- Fix missing tailwind variables (opacity and shadow) in default theme that was introduced in [#5139](https://github.com/digdir/designsystemet/pull/5139) ([#5162](https://github.com/digdir/designsystemet/pull/5162))

- Updated dependencies []:
  - @digdir/designsystemet-types@1.19.1

## 1.19.0

### Minor Changes

- **file-upload**: New experimental component. Style with the `ds-file-upload` class. ([#4540](https://github.com/digdir/designsystemet/pull/4540))

- **Suggestion:** added toggle list button ([#5039](https://github.com/digdir/designsystemet/pull/5039))

### Patch Changes

- Update npm non-major dependencies ([#5122](https://github.com/digdir/designsystemet/pull/5122))

- **Dialog:** now applies a `z-index` even when opened in non-modal mode (without a backdrop). ([#5123](https://github.com/digdir/designsystemet/pull/5123))

- Update npm non-major dependencies ([#5136](https://github.com/digdir/designsystemet/pull/5136))

- Update npm non-major dependencies ([#5057](https://github.com/digdir/designsystemet/pull/5057))

- **ds-dropdown:** no longer requires the `ds-popover` class added on the same element. ([#5133](https://github.com/digdir/designsystemet/pull/5133))

- fix loading order for popover-polyfill ([#5027](https://github.com/digdir/designsystemet/pull/5027))

- Update npm non-major dependencies ([#5103](https://github.com/digdir/designsystemet/pull/5103))

- **Suggestion:** Now support `data-empty` on option, showing empty-state text in normal mode or a create button in `data-creatable` mode. ([#5097](https://github.com/digdir/designsystemet/pull/5097))

- **Chip:** now aligns checkbox, radio and x to top when multi-line text ([#5083](https://github.com/digdir/designsystemet/pull/5083))

- Updated dependencies []:
  - @digdir/designsystemet-types@1.19.0

## 1.18.0

### Minor Changes

- **Chip:** now by default keeps text on a single line and truncates with ellipsis if needed, but allows text wrapping by adding `data-wrap="wrap"` ([#5040](https://github.com/digdir/designsystemet/pull/5040))

### Patch Changes

- **@charset**: remove redundant `@charset` as this simplifies merging Designsystemet with other CSS files ([#5041](https://github.com/digdir/designsystemet/pull/5041))

- Updated dependencies []:
  - @digdir/designsystemet-types@1.18.0

## 1.17.0

### Patch Changes

- **Avatar:** now scales correctly also when rendered as `<button>` ([#5029](https://github.com/digdir/designsystemet/pull/5029))

- **Field, Fieldset:** `disabled` and `read only` styling is now only affected by form elements with class name set to `ds-input` ([#5028](https://github.com/digdir/designsystemet/pull/5028))

- Updated dependencies []:
  - @digdir/designsystemet-types@1.17.0

## 1.16.1

### Patch Changes

- fix(deps): update npm non-major dependencies ([#4945](https://github.com/digdir/designsystemet/pull/4945))

- **base**: `ds-icon` no longer defines `fill`. Users must make sure their icons inherit color the correct way for their icons. ([#5013](https://github.com/digdir/designsystemet/pull/5013))

- Updated dependencies []:
  - @digdir/designsystemet-types@1.16.1

## 1.16.0

### Minor Changes

- **Root:** Add `--ds-icon-size` variable for easier consistent icon sizing. Size `--ds-size-6` by default. ([#4971](https://github.com/digdir/designsystemet/pull/4971))
  **Root:** Increased `read-only` icon size from `1.2em` to `6` for consistency and configurable using `--ds-icon-size`
  **Alert, Chip, Suggestion Chip, Search, IconButton:** Decreased icon size from `7` to `6` for consistency and configurable using `--ds-icon-size`
  **Dialog:** Add missing `--dsc-dialog-icon-size` variable

### Patch Changes

- **Avatar**: Now fully supports rendering as a `<button>` ([#4968](https://github.com/digdir/designsystemet/pull/4968))
  **Button, Tabs, Tag**: No longer shrink inside `display: flex`, preventing unintended multi-line text wrapping
  **Button:** Added missing `--dsc-button-border-radius` CSS custom property
  **Button**: Added missing `--dsc-button-color--active` CSS custom property
  **Chip**: Now correctly inherits `text-align` when rendered as a `<button>`
  **Chip**: Prevents the remove icon (`x`) from shrinking when `data-variant="removable"` contains long text
  **Dialog**: Now centers correctly when placed inside a `display: flex` container
  **Field**: Now uses `column-gap` instead of `padding` to create spacing between `radio`/`checkbox` inputs and their labels.
  **Heading**: Prevents page breaks immediately after headings when printing
  **Input:** Added missing `--dsc-input-border-radius` CSS custom property
  **Input**: Placeholder text is now styled using the `--dsc-input-color-placeholder` CSS custom property
  **Input**: Fixes a [Safari bug](https://stackoverflow.com/q/73896040) where `input[type="date"]` placeholder text could appear cyan
  **Input**: Enforces a minimum `font-size` of `16px` to prevent mobile browser zooming, and adds `--dsc-input-font-size` for overwriting this
  **Pagination, ToggleGroup**: Interactive elements are now styled correctly regardless of `data-variant`
  **ToggleGroup**: Now supports `<a>` elements as interactive controls
  **ToggleGroup:** Outer edge now uses `outline` instead of `border` in both `primary` and `secondary` variants for consistent rendering
  **Table**: Added `--dsc-table-vertical-align` CSS custom property
  **Table**: Prevents page breaks within tables when printing
  **Tag:** Added missing `--dsc-tag-border-radius` CSS custom property
- Updated dependencies []:
  - @digdir/designsystemet-types@1.16.0

## 1.15.0

### Patch Changes

- Update npm non-major dependencies ([#4889](https://github.com/digdir/designsystemet/pull/4889))

- **Dropdown**: Removed hardcoded `font-weight` on some heading elements. ([#4903](https://github.com/digdir/designsystemet/pull/4903))

- Added new export for testing experimental changes. Use this by appending `/experimental_v2` to your package import: `@digdir/designsystemet-css/experimental_v2`. ([#4903](https://github.com/digdir/designsystemet/pull/4903))

- **Suggestion**: Added `--dsc-suggestion-option-checkmark-border-color`. ([#4903](https://github.com/digdir/designsystemet/pull/4903))

- **Field**: Added `--dsc-field-description-color`, `--dsc-field-affix-background`, and `--dsc-field-affix-color`. ([#4903](https://github.com/digdir/designsystemet/pull/4903))

- **Fieldset**: Added `--dsc-fieldset-description-color`. ([#4903](https://github.com/digdir/designsystemet/pull/4903))

- **Card**: when using a link in a Card, ensure plain `<a>` tags without `class="ds-link"` also get the correct focus styling. ([#4896](https://github.com/digdir/designsystemet/pull/4896))

- Update npm non-major dependencies ([#4910](https://github.com/digdir/designsystemet/pull/4910))

- Updated dependencies []:
  - @digdir/designsystemet-types@1.15.0

## 1.14.0

### Minor Changes

- **Field / Radio / Checkbox / Switch**: Now supports `data-variant="outline"` for an outlined tile look. ([#4625](https://github.com/digdir/designsystemet/pull/4625))

### Patch Changes

- **Suggestion**: fixed dropdown so it no longer has a brief flash in wrong position ([#4731](https://github.com/digdir/designsystemet/pull/4731))

- Update npm non-major dependencies ([#4809](https://github.com/digdir/designsystemet/pull/4809))

- **Suggestion:** now uses attribute `data-activedescendant` under the hood to add focus styling on option elements ([#4816](https://github.com/digdir/designsystemet/pull/4816))

- Update npm non-major dependencies ([#4859](https://github.com/digdir/designsystemet/pull/4859))

- **Suggestion**: fixed icons being invisible in forced colors mode ([#4731](https://github.com/digdir/designsystemet/pull/4731))

- Update npm non-major dependencies ([#4783](https://github.com/digdir/designsystemet/pull/4783))

- **base**: added `.ds-focus--middle` / `.ds-focus--visible--middle` classes for use in the `suggestion` redesign ([#4731](https://github.com/digdir/designsystemet/pull/4731))

- **Suggestion**: changes to design: ([#4731](https://github.com/digdir/designsystemet/pull/4731))
  - dropdown border and background-color to neutral
  - new hover styles on items
  - adjusted spacings
  - `multiple` now has checkboxes
  - CSS variables:
    - Added:
      - `--dsc-suggestion-option-background--hover`
      - `--dsc-suggestion-list-padding`
      - `--dsc-suggestion-list-offset`
      - `--dsc-suggestion-option-gap`
    - Removed:
      - `--dsc-suggestion-option-border-color`
    - Changed default value:
      - `--dsc-suggestion-option-background--selected`
      - `--dsc-suggestion-option-border-radius`
      - `--dsc-suggestion-option-padding`
      - `--dsc-suggestion-list-background`
      - `--dsc-suggestion-list-gap`
- Updated dependencies []:
  - @digdir/designsystemet-types@1.14.0

## 1.13.3

### Patch Changes

- **card**: use designsystemet focus outline when card itself is a link or button ([#4768](https://github.com/digdir/designsystemet/pull/4768))

- Updated dependencies []:
  - @digdir/designsystemet-types@1.13.3

## 1.13.2

### Patch Changes

- update npm non-major dependencies ([#4694](https://github.com/digdir/designsystemet/pull/4694))

- **Card**: ensure underline on link in heading has same thickness as in version 1.11.1 ([#4723](https://github.com/digdir/designsystemet/pull/4723))

- **Link**: Spacing for icons in links are now the same as in version 1.11.1 ([#4722](https://github.com/digdir/designsystemet/pull/4722))

- Pin `@digdir` dependencies ([#4725](https://github.com/digdir/designsystemet/pull/4725))

- **Breadcrumbs:** Renders correcly as `display: block` ([#4672](https://github.com/digdir/designsystemet/pull/4672))

- **details**: support `details` in nested cards where the inner is variant `default` and the outer is `tinted` ([#4724](https://github.com/digdir/designsystemet/pull/4724))

- **Link**: Fix spacing when icon is present ([#4707](https://github.com/digdir/designsystemet/pull/4707))

- **toggle-group**: fix overflow scroll and remove user-agent set inline margins ([#4702](https://github.com/digdir/designsystemet/pull/4702))

- Updated dependencies []:
  - @digdir/designsystemet-types@1.13.2

## 1.13.1

### Patch Changes

- **input**: fix height of empty date and time inputs on iOS Safari ([#4634](https://github.com/digdir/designsystemet/pull/4634))

- define `browser` field in `package.json` for easier use client-side in browser and CDN. ([#4646](https://github.com/digdir/designsystemet/pull/4646))

- **dropdown**: don't style `button, a, [role="button"]` in a nested `<dialog>` ([#4651](https://github.com/digdir/designsystemet/pull/4651))

- **dropdown:** selector only targeting direct children ([#4656](https://github.com/digdir/designsystemet/pull/4656))

- Updated dependencies []:
  - @digdir/designsystemet-types@1.13.1

## 1.13.0

### Patch Changes

- **Badge, Button, Spinner, Tabs, Tag**: Icons now scale in Safari when zooming ([#4484](https://github.com/digdir/designsystemet/pull/4484))

- update npm non-major dependencie ([#4607](https://github.com/digdir/designsystemet/pull/4607))

- **select**: fixed missing chevron icon when `readonly` ([#4585](https://github.com/digdir/designsystemet/pull/4585))

- **badge**: ensure badge is positioned above focus-ring when using `.ds-badge--position` ([#4511](https://github.com/digdir/designsystemet/pull/4511))

- **card**: Fix deeply nested `.ds-details` removing padding ([#4576](https://github.com/digdir/designsystemet/pull/4576))

- update npm non-major dependencies ([#4573](https://github.com/digdir/designsystemet/pull/4573))

- Updated dependencies []:
  - @digdir/designsystemet-types@1.13.0

## 1.12.1

### Patch Changes

- Updated dependencies []:
  - @digdir/designsystemet-types@1.12.1

## 1.12.0

### Minor Changes

- **input**: add support for `[aria-readonly='true']` ([#4409](https://github.com/digdir/designsystemet/pull/4409))

- **field**: add new css variables: ([#4409](https://github.com/digdir/designsystemet/pull/4409))
  `--dsc-field-counter-over: '%d tegn for mye';`
  `--dsc-field-counter-under: '%d tegn igjen';`

- Support for new package with custom elements and observers for Designsystemet. ([#4409](https://github.com/digdir/designsystemet/pull/4409))

- **popover**: add `--dsc-popover-placement` with default value `top` ([#4409](https://github.com/digdir/designsystemet/pull/4409))

- **fieldset**: add `--dsc-fieldset-gap` with default value `var(--ds-size-4)` ([#4409](https://github.com/digdir/designsystemet/pull/4409))

- **tooltip**: add `--dsc-tooltip-placement` with default value `top` ([#4409](https://github.com/digdir/designsystemet/pull/4409))

- **dropdown**: add `--dsc-dropdown-placement` with default value `bottom` ([#4409](https://github.com/digdir/designsystemet/pull/4409))

- **pagination**: ([#4409](https://github.com/digdir/designsystemet/pull/4409))
  - add `--dsc-pagination-ellipsis` with default value `'\2026'`
  - set `--dsc-pagination-label: 'Bla i sider';` if language is `'nn'`, `'nb'` or `'no'`

### Patch Changes

- **suggestion**: various changes to chip styling. You no longer need to pass a class to `<data>` ([#4409](https://github.com/digdir/designsystemet/pull/4409))

- **link**: don't set `:visited` color and set default `border-radius` to 0 ([#4409](https://github.com/digdir/designsystemet/pull/4409))

- **dialog**: style `.ds-dialog button[command='close']:empty::before` with X-icon ([#4409](https://github.com/digdir/designsystemet/pull/4409))

- **toggle-group**: remove `--dsc-togglegroup-text-color`, as this was not used ([#4409](https://github.com/digdir/designsystemet/pull/4409))

- update npm non-major dependencies ([#4517](https://github.com/digdir/designsystemet/pull/4517))

- **Card**: fix issues with deeply nested heading links. Now uses web observer `data-clickdelegatefor` internally. ([#4409](https://github.com/digdir/designsystemet/pull/4409))

- **toggle-group**: add styling for new DOM structure introduced in `@digdir/designsystemet-web` ([#4409](https://github.com/digdir/designsystemet/pull/4409))

- **field**: add styling for `<ds-field>` counter. ([#4409](https://github.com/digdir/designsystemet/pull/4409))

- **tabs**: add support for `<ds-tabs>` ([#4409](https://github.com/digdir/designsystemet/pull/4409))

- **breadcrumbs**: don't remove underline on `a[aria-current='page']`, but on `li:last-child a` ([#4409](https://github.com/digdir/designsystemet/pull/4409))

- added class `ds-floating`, which is used on floating elements internally ([#4409](https://github.com/digdir/designsystemet/pull/4409))

- Updated dependencies []:
  - @digdir/designsystemet-types@1.12.0

## 1.11.1

### Patch Changes

- update npm non-major dependencies ([#4469](https://github.com/digdir/designsystemet/pull/4469))

- **AvatarStack**: override user-agent margins on figure ([#4431](https://github.com/digdir/designsystemet/pull/4431))

- update dependency postcss-nesting to v14 ([#4424](https://github.com/digdir/designsystemet/pull/4424))

- Removed browserlist entry `"cover 90% in NO"` due to an apparent error in the dataset causing excessive irrelevant prefixing. This reduces the size of `index.css` from 157 to 113kb. ([#4434](https://github.com/digdir/designsystemet/pull/4434))

- Updated dependencies []:
  - @digdir/designsystemet-types@1.11.1

## 1.11.0

### Minor Changes

- **Version `1.10.0` was released by accident, and we are skipping to `1.11.0`** ([#4392](https://github.com/digdir/designsystemet/pull/4392))
  - Version `1.10.0` is deprecated on npm, and not accessible on Github. Use `1.11.0` or newer.

- **avatar-stack**: New experimental component ([#4331](https://github.com/digdir/designsystemet/pull/4331))

### Patch Changes

- **avatar**: added `--dsc-avatar-font-size` to easier override font size ([#4331](https://github.com/digdir/designsystemet/pull/4331))

- Hover styles for cards containing `<a>` inside a heading will no longer propagate to wrapping cards ([#4360](https://github.com/digdir/designsystemet/pull/4360))

- update npm non-major dependencies ([#4336](https://github.com/digdir/designsystemet/pull/4336))

- **card**: Fix focus being clipped on nested `<summary>` ([#4379](https://github.com/digdir/designsystemet/pull/4379))

- **Dialog**: removed media-query that forces 100% width under 640px ([#4345](https://github.com/digdir/designsystemet/pull/4345))

- **dialog**: More gentle animations when using `data-placement` ([#4350](https://github.com/digdir/designsystemet/pull/4350))

- Updated dependencies [[`4d48a81`](https://github.com/digdir/designsystemet/commit/4d48a815c67114f4ff3d102b7b271a343cd491c4)]:
  - @digdir/designsystemet-types@1.11.0

## 1.9.0

### Minor Changes

- **Dialog**: `data-placement` selector styles the Dialog as a "drawer"-component from the direction given (`left | right | top | bottom` or `center` which is the default) ([#4323](https://github.com/digdir/designsystemet/pull/4323))
  Added 3 new local variables:
  - `--dsc-dialog-placement-inline-max-width` (max-width when placement="left | right")
  - `--dsc-dialog-placement-block-max-width` (max-width when placement="top | bottom")
  - `--dsc-dialog-transition-duration` (duration for the slide in animations)

### Patch Changes

- **Input, Search, Suggestion, Textfield**: Uppercase Å was cut off at the top in Chrome and Safari, making it look like Ă ([#4301](https://github.com/digdir/designsystemet/pull/4301))

- **link**: Style background, border, and padding regardless of default browser styles ([#4231](https://github.com/digdir/designsystemet/issues/4231)) ([#4302](https://github.com/digdir/designsystemet/pull/4302))

- Add export for a default theme under `/theme`. ([#4328](https://github.com/digdir/designsystemet/pull/4328))
  If you are using the default theme from `@digdir/designsystemet-theme`, we recommend importing the CSS from `@digdir/designsystemet-css/theme.css` and removing `@digdir/designsystemet-theme` from your dependencies.

## 1.8.0

### Patch Changes

- **badge**: Set `display: inline-flex` on `.ds-badge` ([#4269](https://github.com/digdir/designsystemet/pull/4269))

- Update npm non-major dependencies ([#4242](https://github.com/digdir/designsystemet/pull/4242))

- **select**: Fix `:hover` on `<label>` adding border to `<select>` ([#4248](https://github.com/digdir/designsystemet/pull/4248))

- Update npm non-major dependencies ([#4262](https://github.com/digdir/designsystemet/pull/4262))

## 1.7.3

## 1.7.2

### Patch Changes

- **input**: Remove hover effect when `<label>` is hovered ([#4196](https://github.com/digdir/designsystemet/pull/4196))

- **tag**: Add new variant, `[data-variant="outline"]`. ([#4173](https://github.com/digdir/designsystemet/pull/4173))
  - To use the old variant, either don't set `data-variant`, or set it to `default`.

- Update npm non-major dependencies ([#4214](https://github.com/digdir/designsystemet/pull/4214))

- **card**: Add support for `<picture>` ([#4137](https://github.com/digdir/designsystemet/pull/4137))

- **search**: Don't set `position: relative`, but use `isolation: isolate` on `.ds-search` ([#4212](https://github.com/digdir/designsystemet/pull/4212))
  - This removes `z-index` on `button[type="reset"]`

- **tag**: New css variables to go with `[data-variant="outline"]`: ([#4173](https://github.com/digdir/designsystemet/pull/4173))
  - `--dsc-tag-border-width`
  - `--dsc-tag-border-color`
  - `--dsc-tag-border-style`

## 1.7.1

## 1.7.0

### Patch Changes

- **Field**: Set `display: block` on `<label>` ([#4134](https://github.com/digdir/designsystemet/pull/4134))

- **ToggleGroup**: ensure ToggleGroup has same height as Button, and that individual buttons within the group never wrap their text ([#4139](https://github.com/digdir/designsystemet/pull/4139))

- **ToggleGroup**: use correct border-color (`--ds-color-text-default`) to match text/icon color on selected button in secondary variant ([#4139](https://github.com/digdir/designsystemet/pull/4139))

- **Label**: Use `line-height: var(--ds-body-md-line-height);` ([#4134](https://github.com/digdir/designsystemet/pull/4134))

- **Field**: `data-field="description"` no longer gets `margin-top` ([#4134](https://github.com/digdir/designsystemet/pull/4134))

- **chip**: Remove hover effect on `.ds-input` ([#4165](https://github.com/digdir/designsystemet/pull/4165))

## 1.6.1

### Patch Changes

- **pagination**: If direct child of `li` has `aria-hidden="true"` it sets `visibility: hidden;` ([#4123](https://github.com/digdir/designsystemet/pull/4123))

- **input**: Add outline on `:hover` when not `:focus-visible`, `:disabled` or `[readonly]`. This adds a few new CSS variables: ([#4125](https://github.com/digdir/designsystemet/pull/4125))
  - `--dsc-input-outline-color--hover`
  - `--dsc-input-outline-color--toggle--hover`
  - `--dsc-input-outline-width--hover`
  - `--dsc-input-outline-style--hover`

- **Chip, Tag**: Ensure font size scales correctly with the current size mode by using the token `--ds-body-sm-font-size`. Note: there might be a small visual change for `Chip` used without explicit `data-size`, since it used to have `font-size: 90%`. ([#4098](https://github.com/digdir/designsystemet/pull/4098))

## 1.6.0

### Minor Changes

- **toggle-group**: Added new secondary design available with `data-variant="secondary"` (or `variant="secondary"` in react) ([#4092](https://github.com/digdir/designsystemet/pull/4092))

- **toggle-group**: Changed border-radius to `--ds-border-radius-default`, border-color to `--ds-color-border-default` and color to `--ds-color-text-default`. ([#4092](https://github.com/digdir/designsystemet/pull/4092))

### Patch Changes

- **link**: Change `:focus-visible` styling to use border, not background ([#4095](https://github.com/digdir/designsystemet/pull/4095))
  - Removes `--dsc-link-background--focus`
  - Removes `--dsc-link-color--focus`

- **link**: Add `--dsc-link-border-radius`, default is `var(--ds-border-radius-md)` ([#4095](https://github.com/digdir/designsystemet/pull/4095))

- **Dropdown**: `Dropdown.Heading` (h2-h6) - changed color to text-default and font-weight to 500 ([#4076](https://github.com/digdir/designsystemet/pull/4076))

## 1.5.1

### Patch Changes

- **Field**: Make sure `<select>` and `<textarea>` is not on same line as label ([#4048](https://github.com/digdir/designsystemet/pull/4048))

## 1.5.0

### Minor Changes

- Sizing and size modes have been reimplemented align code and Figma implementations, and to support setting size mode in css queries. ([#3866](https://github.com/digdir/designsystemet/pull/3866))

  `--ds-size-*` variables are now independent of the element's font size, and only depend on the size mode, which aligns the code implementation with how the modes already worked in Figma. **Important**: This will have a large visual impact on existing code where size variables have been used to style Heading elements (e.g. margin).

  Read [Sizes in code](https://www.designsystemet.no/en/fundamentals/code/sizes) for info on how size modes work after these changes.

## 1.4.0

### Patch Changes

- **Card**: If `.ds-link` is used in a heading, remove focus and active styling ([#4005](https://github.com/digdir/designsystemet/pull/4005))

- **Fieldset**: Removed uneccessary margin when visually hiding `Fieldset.Legend` with `.ds-sr-only` ([#3996](https://github.com/digdir/designsystemet/pull/3996))

- Update npm non-major dependencies ([#3989](https://github.com/digdir/designsystemet/pull/3989))

- **Button**: Change sizes of svg and icon ([#3998](https://github.com/digdir/designsystemet/pull/3998))
  - In icon button (`[data-icon]`), it is `1.5em`
  - In normal button, it is `1.3em`

## 1.3.0

## 1.2.0

### Minor Changes

- **Badge**: Allow adjusting the position of the badge using css variables `--dsc-badge-{top,bottom,left,right}` ([#3965](https://github.com/digdir/designsystemet/pull/3965))

- **Link**: Automatically add recommended spacing to icons (svg or img), when there is also a `<span>` present. ([#3942](https://github.com/digdir/designsystemet/pull/3942))
  - `<Link><Icon />Text</Link>` will not get spacing
  - `<Link><Icon /> Text</Link>` will get a leading underlined space character between icon and text, which looks bad
  - `<Link><Icon /><span>Text</span></Link>` will get recommended spacing

### Patch Changes

- **Dialog**: Rework close button ([#3959](https://github.com/digdir/designsystemet/pull/3959))
  - An empty button with `data-command="close"` will get an "X" icon
  - If `button[data-command="close"]` is the first child of `.ds-dialog`, it will float to the top right

## 1.1.10

### Patch Changes

- **Details:** Using `margin` instead of `padding` to style children of `Details`, to allow direct children such as `Button` ([#3883](https://github.com/digdir/designsystemet/pull/3883))

- Updated non-major dependencies ([#3890](https://github.com/digdir/designsystemet/pull/3890))

## 1.1.9

## 1.1.8

## 1.1.7

## 1.1.6

## 1.1.5

### Patch Changes

- **Table:** ([#3859](https://github.com/digdir/designsystemet/pull/3859))
  - sorting icon never shrinks, even when using `Button` component (which is `display: flex`) as parent
  - with `data-border` adjusts `border-radius` according to `border-width`

- **Tabs:** adjusted to allow non-tab-button-elements inside `tablist` ([#3859](https://github.com/digdir/designsystemet/pull/3859))

- **Details:** content using `overflow: hidden` to prevent margin clipping ([#3859](https://github.com/digdir/designsystemet/pull/3859))

## 1.1.4

### Patch Changes

- **Avatar**: Text as children have same font-size as data-initials ([#3835](https://github.com/digdir/designsystemet/pull/3835))

- **Select**: Flip chevron when open, uses [`:open` with limited availability](https://developer.mozilla.org/en-US/docs/Web/CSS/:open). Does not work in Safari ([#3846](https://github.com/digdir/designsystemet/pull/3846))

- Updated non-major dependencies ([#3803](https://github.com/digdir/designsystemet/pull/3803))

- **SkipLink**: Class is now `ds-skip-link`. Filename is now `skip-link.css`. ([#3829](https://github.com/digdir/designsystemet/pull/3829))
  The old class and file is still present, and can imported and used as before. This will be removed in the next major version.

- **ToggleGroup**: Class is now `ds-toggle-group`. Filename is now `toggle-group.css`. ([#3829](https://github.com/digdir/designsystemet/pull/3829))
  The old class and file is still present, and can imported and used as before. This will be removed in the next major version.

## 1.1.3

### Patch Changes

- **Field**: The gap between `label` and `Radio`/`Checkbox`/`Switch` is now clickable ([#3785](https://github.com/digdir/designsystemet/pull/3785))

- **Details**: Single outer padding when multiple children ([#3796](https://github.com/digdir/designsystemet/pull/3796))

- Round to nearest 1px a few places ([#3786](https://github.com/digdir/designsystemet/pull/3786))

## 1.1.2

### Patch Changes

- Preserve visual appearance of components in print, excluding large surface backgrounds ([#3765](https://github.com/digdir/designsystemet/pull/3765))

## 1.1.1

### Patch Changes

- Updated non-major dependencies ([#3774](https://github.com/digdir/designsystemet/pull/3774))

- **Suggestion**: Reduced padding around `chip` remove-button ([#3774](https://github.com/digdir/designsystemet/pull/3774))

## 1.1.0

### Patch Changes

- Updated non-major dependencies ([#3696](https://github.com/digdir/designsystemet/pull/3696))

- Updated non-major dependencies ([#3732](https://github.com/digdir/designsystemet/pull/3732))

## 1.0.8

## 1.0.7

### Patch Changes

- Updated non-major dependencies ([#3594](https://github.com/digdir/designsystemet/pull/3594))

- Small fixes related to rtl text direction support in multiple components ([#3580](https://github.com/digdir/designsystemet/pull/3580))

- `Tooltip`: add support for [Popover-Polyfill](https://github.com/oddbird/popover-polyfill) ([#3645](https://github.com/digdir/designsystemet/pull/3645))

- Fix `@charset` using wrong quotations marks ([#3551](https://github.com/digdir/designsystemet/pull/3551))

- **Dialog**: Prefix keyframes (`slide-in`, `fade-in`) with `ds-dialog` ([#3602](https://github.com/digdir/designsystemet/pull/3602))

## 1.0.6

### Patch Changes

- Table: Use font weight `--ds-font-weight-semibold` on header cells (`th`) ([#3508](https://github.com/digdir/designsystemet/pull/3508))

## 1.0.5

## 1.0.4

### Patch Changes

- Add `unset:all` to `summary::before` for correct styling. ([#3458](https://github.com/digdir/designsystemet/pull/3458))

- Add empty typings for easier import in typescript ([#3446](https://github.com/digdir/designsystemet/pull/3446))

- **Fieldset**: Fix visual regression in 1.0.3 which added unintended padding on `<legend>` ([#3427](https://github.com/digdir/designsystemet/pull/3427))

## 1.0.3

### Patch Changes

- Replaced usage of `background-default`/`background-tinted` color-variables with `surface-default`/`surface-tinted` in components ([#3412](https://github.com/digdir/designsystemet/pull/3412))
  - `Details`
  - `Input`
  - `Field`
  - `Suggestion`/`MultiSuggestion`
  - `ToggleGroup`

- **ToggleGroup**: Removed padding between border and buttons, moved focus to be inset on buttons ([#3356](https://github.com/digdir/designsystemet/pull/3356))

- **Label:** Move readonly styling from label to base for more robust setup. Now styles any label & legend element inside field & fieldset. ([#3413](https://github.com/digdir/designsystemet/pull/3413))

- **Details**: Added `--dsc-details-border-block-width` to fix typo in `--dsc-details-border-block-wdith`. ([#3405](https://github.com/digdir/designsystemet/pull/3405))
  The old variable is kept as is, so there are no breaking changes.

- Added new class `ds-readonly-icon` for displaying a the readonly icon (padlock) before an element. ([#3413](https://github.com/digdir/designsystemet/pull/3413))

- **ToggleGroup**: Add horizontal scroll when items can't fit in container ([#3356](https://github.com/digdir/designsystemet/pull/3356))

## 1.0.2

### Patch Changes

- **Card**: Fix default background color token ([#3331](https://github.com/digdir/designsystemet/pull/3331))

## 1.0.1

## 1.0.0

### Major Changes

- 🎉 Version 1.0 of Designsystemet! 🎉 ([#3290](https://github.com/digdir/designsystemet/pull/3290))

  We are excited to announce the release of Version 1.0 of Designsystemet! This marks a significant milestone as we establish a solid foundation for future development. 🚀

## 0.101.0

### Patch Changes

- New class `ds-focus--inset` for adding a focus border on the insider of an element ([#3222](https://github.com/digdir/designsystemet/pull/3222))

- **Button**: When setting both `aria-busy` and `aria-disabled`, we don't turn down opacity, and show a progress cursor ([#3211](https://github.com/digdir/designsystemet/pull/3211))

- **Radio**: fix filled error state in `Fieldset` ([#3257](https://github.com/digdir/designsystemet/pull/3257))

- **Tabs**: Focus now fully encompasses `Tab` ([#3270](https://github.com/digdir/designsystemet/pull/3270))

- **Tabs**: change selected color and inherit color on content ([#3191](https://github.com/digdir/designsystemet/pull/3191))

- **Details**: Change to inset focus ([#3271](https://github.com/digdir/designsystemet/pull/3271))

- **Dropdown**: Move dropdown closer to trigger ([#3273](https://github.com/digdir/designsystemet/pull/3273))

- Removed `--ds-global` colors from tokens build ([#3250](https://github.com/digdir/designsystemet/pull/3250))

- **Breadcrumbs**: Fix arrow to inherit color when in a link ([#3269](https://github.com/digdir/designsystemet/pull/3269))

- Rename `--ds-disabled-opacity` to `--ds-opacity-disabled` ([#3250](https://github.com/digdir/designsystemet/pull/3250))

- Added `:not([hidden])` around `display` CSS properties to respect native `hidden` attribute ([#3278](https://github.com/digdir/designsystemet/pull/3278))

- Added `--ds-link-color-visited` for styling visited links ([#3250](https://github.com/digdir/designsystemet/pull/3250))

## 0.100.52

## 0.100.52-next.0

## 0.100.51

- e9ca9b7: Pagination:
  - Remove attributes `currentPage` and `totalPages` on `Pagination`
  - Replace `Pagination.Root` with `Paginaton`
  - Replace `Pagination.Next`, `Pagination.Previous` and `Pagination.Ellipsis` with `Paginaton.Button`
  - Make `usePagination` return spreadable props for subcomponents
  - Add support for `showPages` and `onChange` in `usePagination`
- 0607ee0: **Details**: Change `--dsc-details-heading-*` to `--dsc-details-summary-*`
- 037255c: Pagination: Use data attrs instead of class names
- 2d1da9a: Testing snapshot release
- c25b798: Chip: Support wrapping in group
- c43a438: Accordion: Fix chevron abandoning parent in scroll container
- 0c86e30: :sparkles: New experimental component; **Suggestion**
- d4c1ddb: Button: add `height: fit-content`
- 1d79992: SkipLink: New style
- 6ba03fe: **Chip**: Make radio and checkbox smaller
- a0b119d: Badge: Style using css attributes
- c14441a: **Details:** Hide native `<summary>` arrow in Safari
- 0f7418e: Added token `border-width-focus`
- 2a51c04: SkipLink: Add css variables
- 0efd598: ValidationMessage: Add icon when `error={true}`
- 1c67d53: Textarea: Use `field-sizing: content`
- d4c1ddb: Pagination: Use empty `li` for ellipsis
- fe20145: Skiplink:
  - Simplify DOM
  - Add support for `forwardRef`
- dba4376: **Table**: New colors on zebra (`--ds-color-surface-tinted`) and hover (`--ds-color-surface-hover`)
- 630f0af: ValidationMessage: fix icon abandoning the component when scrolling
- c00a293: **Dialog**: Add border around dialog element
- dda5b21: TableHeaderCell: Remove `sortable` prop, `sort` now handles this
- 722fbe4: dropdownmenu: Style using data attributes
- 2a51c04: Accordion: Add css variable for chevron
- 7f04d18: Chip: Text color is now `accent`
- df0da9a: CSS: base sizing on font-size so all components can have all sizes, and naturally inherits size from context
- 41bb41d: Link: Fix missing underline when using Tailwind
- 529d942: **Card**: Add `data-variant="default/tinted"`, `default` is default
- 3f7d762: **ToggleGroup**: Change height to match other form elements
- ee4fe43: **Checkbox**: Reduce border-radius by one size, making them more square.
- bbd8086: Table: New hover prop and class for toggling hover on rows
- 28deb68: Accordion: Animate open/close with CSS
  - Replace onFound with onToggle
- bbf2994: Search: New compound API
- bbd8086: Table: Width is now by default `100%`
- d75ffad: CSS: Move default background-color to `<body>` element
- 7dff650: Table:
  - Correct footer styling
  - Automatic focus styling for sorting buttons
- 519fe18: Dropdown: Add `Dropdown.Button` for more explicit API
- b8f3153: ErrorSummary: Rename ErrorSummary.Root to ErrorSummary
- dba4376: \*_Table_: Background is now transparent by default
- 8f9e6e5: **Badge**: Fix empty badge not being displayed
- 529d942: **Details**: Add `data-variant="default/tinted"`, `default` is default.
  - This can also be controlled from `Card`
- 209e2d5: Fixes so spacing is the same in checkbox and radio groups
- 2a51c04: Breadcrumbs: Add css variable for chevron
- aa344ec: Remove `neutral` color on `ValidationMessage`
- 31c036d: Input: Sufficient color contrast for readonly
- ab20c35: **Details**: Change default variant colors for open and hover
- ed179a1: Tabs:
  - Renames `Tabs.Root` to `Tabs`
  - Renames `Tabs.Content` to `Tabs.Panel`
- 1a1b548: **Popover**: Added shadow and fixed default background color
- 781f0ef: **Dialog**:
  - Correctly centers position also when placed in `display: flex`
  - Only prevents scroll if opened with `.showModal()`
- ba2f79f: Heading:
  - Classes with data attributes
  - Move base style to utility classes
- da5696a: Switch: Adjust design to better align with radio and checkbox
- f3abcda: List: Remove `List.Root` and `List.Heading`, which changes API
- f794c60: Rename classes from `ds-error-message*` to `ds-validation-message*`
- f45d853: Alert, Avatar, Button, Divider, Link: Use data-attributes for variant, size and color and move icons to CSS
- 7750ad9: Helptext: Remove component
- f71185c: Modal: css changes
- 24f452d: **SkipLink**: Increaed padding bottom by one size
- ce5b845: Alert: fix icon abandoning the component when scrolling
- 98d5423: Button: `text-align: inherit` when not in full width
- 9587449: **Dropdown**: Fix background to surface color variable
- 1002d87: Modal:
  - Rename `Modal.Dialog` to `Modal`
  - Rename `Modal.Root` to `Modal.Context`
  - Replace `onInteractOutside` event with `backdropClose` boolean
  - Replace `closeButton` and `closeButtonTitle` on `Modal.Header` with `closeButton` on `Modal`
  - Add border to `Modal.Header` and `Modal.Footer`
  - Remove `Modal.Content`
  - Remove `onBeforeClose`
  - Remove `subtitle` from `Modal.Header`
- bdd9881: Box: Remove component
- 8277775: Body/Paragraph
  - Add body-xl token
  - Add xl paragraph
  - Remove ingress tokens
- adcaece: Ingress: Remove component
  - Use `Paragraph variant='long'` instead
- 0f8814b: Chip: avoid reassigning custom properties
- 40f8dc8: Heading: Fix `md` heading size
- 6f8d6e6: **Button**: Make loading spinner scale accordion to button size
- 48f5713: Popover:
  - Rename `<Popover.Root>` to `<Popover.Context>`
  - use Popover API, allowing `<Popover>` to be used without `Popover.Context`
  - Remove `portal` prop
- a3419cc: **Tabs**: Add overflow-x scroll to tablist
- 2a3c4d3: Removed CSS variables `--ds-spacing-*` & `--ds-sizing-*`, use `--ds-size-*`.
- 0dbcee5: Tooltip: Only expose background css variable
- 2125b66: **Table**: Add margin-bottom to `caption` element
- f9d651e: chip: Fix wrong font sizes
- cfef668: Field: Don't show as disabled when option is disabled
- 4abf5e6: Switch: don't show check when not checked in readonly
- bf31bfc: Card:
  - Allow `Card` with content placed directly inside
  - Replace `Card.Header`, `Card.Content` and `Card.Footer` with `Card.Block`
  - Replace `isLink` with anchor-in-heading + `click` handler for better accessibility
- 6c35bb3: Button: Fix SVG and images shrinking in flex containers
- 58724b7: Changed focus color to use neutral instead of accent color
- e9b6ec1: Fieldset: Move to compound components `Fieldset.Legend` and `Fieldset.Description`
- 12e10e6: Modal: Remove `Modal.Header` and `Modal.Footer`, replace with `Modal.Block`
- 95f67ce: **Table**: Use `border-top` in `tbody` ensure prettier tables when no `thead`
- 9220945: Select: Rename from `NativeSelect`
- ffe7811: ValidationMessage: Add support for all severity colors and tweak icons
- 780256b: Table: add `z-index` to stickhy header
- 2a51c04: Tooltip: Add more variables
- 220c105: Button: Use font-weight `--ds-font-weight-medium`
- 50efed2: Field: Adds `<Field>` component wrapping and connecting internal form elements for better accessibility
- bea7b53: AccordionHeading: Correct name on types
- 0daa2b3: **Table**: Now inherits `data-color` by default
- 0c60454: **Breadcrumbs:** Prevent shrinking chevron
- 7dceadd: DropdownMenu:
  - Rename from `DropdownMenu` to `Dropdown`
  - Change API and structure
  - Rename `.Root` to `.Context`
  - Rename `.Content` to `Dropdown`
- 3451704: Tabs: css changes
- 39499b8: Tooltip: Use popover API
  - Removes `delay`, this is now `--dsc-tooltip-transition-delay`
  - Removes `defaultOpen`
  - Removes `portal`
  - Removes ability to hover to keep open
- c2b78ed: ToggleGroup: Rename ToggleGroup.Root to ToggleGroup
- 95f67ce: **Tag**: Set `height` in case it is used in `display: flex`
- 2d841a1: New CSS variables for sizes, `--ds-size-*`
- 1767724: React components and css now support custom colors through the `data-color` attribute.

  **BREAKING CHANGE**: All React components that had a `color` prop have been changed to use `data-color`.

  All<sup>1</sup> css targeting `data-color` has been changed to work with all custom colors generated by the CLI.

  `Avatar`, `Badge`, `Button`, and `Link` use `--ds-color-accent-*`<sup>2</sup>, unless `data-color` is set directly on the element.

  For components that had a `color` prop, but defaulted to something other than `"accent"`, `data-color` must also be set directly on the element.

  All other components that defaulted to `"accent"`, or previously only existed in `"accent"` color, now support `data-color`. They will also inherit their color from the closest `data-color` attribute. If none is found, they use `--ds-color-accent-*`<sup>2</sup>.

  <sup>1</sup>: ...except `Alert`, which only supports `info`, `warning`, `danger` and `success` colors.
  <sup>2</sup>: If an `"accent"` color is not defined in the theme, the `--ds-color-accent-*` variables will point to the first `main-color`.

- e93207b: **Table**: Added component token `--dsc-table-divider-border-color`
- 43125f0: Dialog:
  - Add missing `overflow: auto`
  - Position with `transform` for easier `translate` animation
- a4e8845: Badge: Only use single DOM element for rendering
- 6998d4b: **BREAKING CHANGE**: The attribute / prop `data-ds-color-mode` has been renamed to `data-color-scheme`
- 7520547: Radio + Checkbox:
  - Use `label` prop instead of `children` as label text
  - Remove `Radio.Group` and `Checkbox.Group` and use `Fieldset` instead
- eb3f58b: PopoverTrigger: New prop `inline` for use when inline elements (such as text) need a `Popover`
- ce23f32: Chip: Use correct `32px` height to align nicely with `<Tag>`
- 95f67ce: `ds-input` will now by default fill width.
- 36cefe3: Rename `Accordion` to `Details`
- 5a77def: SkipLink: Remove ds-sr-only class
- 03d776b: Skeleton: Replace Skeleton.Text, Skeleton.Circle and Skeleton.Rectangle with `<Skeleton variant="">`
- 5d1c506: Accordion: Now uses details and summary HTML elements
- 2238293: Combobox: fix overflow on screens narrower than ~340px
- c43a438: Label: Fix icon abandoning parent in scroll container
- 529d942: **Popover**: Add `data-variant="default/tinted"`, `default` is default
- 1afa5c5: Spinner: Style using data attributes
- 265ce6e: **Suggestion**: Add chevron to empty input
- a1a3afd: Label: Use data attributes for styling

  ValidationMessage: Use data attributes for styling

- 181ea10: Select + Textarea:
  - Remove `label`, `hideLabel`, `description`, `characterLimit` and `error` as these will be part of `Field` API
- b884fda: Avatar: new component
- c73d83c: Breadcrumbs: ✨ new component
- 91bf499: **Table**: Use correct background color variables on th
- 9d54191: Moved typography based sizing formula to design-tokens
- 2a51c04: Pagination: Add css variable for chevron
- 68a8c3d: Added styling for Windows High Contrast mode and [forced-colors](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/forced-colors)
- d0288e2: Paragraph: Add css classes and style with data attributes
- 0e2cdb5: Tag: Make neutral default color in CSS
- a16e83e: Field.Affix:
  - Rename `Field.AffixWrapper` to `Field.Affixes`
  - Support inputs with `size` attribute
- 529d942: **Badge**: Add `data-variant="base/tinted"`, `base` is default
- 32fdbd4: Breadcrumbs: Rename `Breadcrumbs.Root` to `Breadcrumbs` and remove `Breadcrumbs.Nav`
- d0fad1d: Chip:
  - Add `Chip.Button`
  - Rename `Chip.Toggle` to `Chip.Radio` and `Chip.Checkbox`
  - Remove `Chip.Group`
- 0e4faee: HelpText:
  - Use Popover API
  - Remove `portal` prop
  - Render icon with pseudo element and require aria-label
- 629bc43: Badge: ✨ New component
- d3229a0: Fieldset: Style using css attributes
- 5216b18: **Dialog**: Fix background to surface color variable
- 5f51c95: Implemented a more flexible system of semantic border-radius tokens.
- a1a3afd: Remove `baseline` layer and fix layerorder for typography
- f6eb237: Modal backdrop was invisible in some browser versions. See https://caniuse.com/mdn-css_selectors_backdrop_inherit_from_originating_element for affected versions.
- 6b56db2: Table: Add `Table.Foot` and style caption
- 4276d94: Tabs: Rework component CSS
- de912ae: Badge: Convert to two elements, add `Badge.Position` component for placement
- eae29d9: Use `var(--ds-border-width-default)` for border widths
- c00a293: Rename `ds-modal` to `ds-dialog`
- 23450ce: Select: Add `width="auto"` option and default to full width
- 54d3037: Card: Use data attrs
- 2ec0118: **Card**: Add css properties for `Card.Block` border (`--dsc-card-block-border-*`)
- 95f67ce: **Field**: Move `align-items: start` from `.ds-field` to `align-self: start` on `.ds-input` for easier styling

## 0.100.51-next.52

## 1.0.0-next.51

### Patch Changes

- **Checkbox**: Reduce border-radius by one size, making them more square. ([#3202](https://github.com/digdir/designsystemet/pull/3202))

- **Popover**: Added shadow and fixed default background color ([#3188](https://github.com/digdir/designsystemet/pull/3188))

- **SkipLink**: Increaed padding bottom by one size ([#3189](https://github.com/digdir/designsystemet/pull/3189))

- **Dropdown**: Fix background to surface color variable ([#3185](https://github.com/digdir/designsystemet/pull/3185))

- **Table**: Use correct background color variables on th ([#3190](https://github.com/digdir/designsystemet/pull/3190))

- **Dialog**: Fix background to surface color variable ([#3184](https://github.com/digdir/designsystemet/pull/3184))

## 1.0.0-next.50

### Patch Changes

- **Details**: Change `--dsc-details-heading-*` to `--dsc-details-summary-*` ([#3166](https://github.com/digdir/designsystemet/pull/3166))

- **Details:** Hide native `<summary>` arrow in Safari ([#3179](https://github.com/digdir/designsystemet/pull/3179))

- **Badge**: Fix empty badge not being displayed ([#3165](https://github.com/digdir/designsystemet/pull/3165))

- Dialog: ([#3163](https://github.com/digdir/designsystemet/pull/3163))
  - Add missing `overflow: auto`
  - Position with `transform` for easier `translate` animation

## 1.0.0-next.49

### Minor Changes

- Added token `border-width-focus` ([#3138](https://github.com/digdir/designsystemet/pull/3138))

### Patch Changes

- **Table**: New colors on zebra (`--ds-color-surface-tinted`) and hover (`--ds-color-surface-hover`) ([#3147](https://github.com/digdir/designsystemet/pull/3147))

- **Dialog**: Add border around dialog element ([#3106](https://github.com/digdir/designsystemet/pull/3106))

- **Card**: Add `data-variant="default/tinted"`, `default` is default ([#3131](https://github.com/digdir/designsystemet/pull/3131))

- \*_Table_: Background is now transparent by default ([#3147](https://github.com/digdir/designsystemet/pull/3147))

- **Details**: Add `data-variant="default/tinted"`, `default` is default. ([#3131](https://github.com/digdir/designsystemet/pull/3131))
  - This can also be controlled from `Card`

- **Details**: Change default variant colors for open and hover ([#3159](https://github.com/digdir/designsystemet/pull/3159))

- **Dialog**: ([#3148](https://github.com/digdir/designsystemet/pull/3148))
  - Correctly centers position also when placed in `display: flex`
  - Only prevents scroll if opened with `.showModal()`

- **Button**: Make loading spinner scale accordion to button size ([#3074](https://github.com/digdir/designsystemet/pull/3074))

- **Table**: Add margin-bottom to `caption` element ([#3137](https://github.com/digdir/designsystemet/pull/3137))

- **Table**: Now inherits `data-color` by default ([#3136](https://github.com/digdir/designsystemet/pull/3136))

- **Breadcrumbs:** Prevent shrinking chevron ([#3103](https://github.com/digdir/designsystemet/pull/3103))

- **Table**: Added component token `--dsc-table-divider-border-color` ([#3081](https://github.com/digdir/designsystemet/pull/3081))

- **Popover**: Add `data-variant="default/tinted"`, `default` is default ([#3131](https://github.com/digdir/designsystemet/pull/3131))

- **Suggestion**: Add chevron to empty input ([#3154](https://github.com/digdir/designsystemet/pull/3154))

- **Badge**: Add `data-variant="base/tinted"`, `base` is default ([#3131](https://github.com/digdir/designsystemet/pull/3131))

- Use `var(--ds-border-width-default)` for border widths ([#3125](https://github.com/digdir/designsystemet/pull/3125))

- Rename `ds-modal` to `ds-dialog` ([#3106](https://github.com/digdir/designsystemet/pull/3106))

- **Card**: Add css properties for `Card.Block` border (`--dsc-card-block-border-*`) ([#3093](https://github.com/digdir/designsystemet/pull/3093))

## 1.0.0-next.48

### Minor Changes

- :sparkles: New experimental component; **Suggestion** ([#3032](https://github.com/digdir/designsystemet/pull/3032))

### Patch Changes

- **Chip**: Make radio and checkbox smaller ([#3039](https://github.com/digdir/designsystemet/pull/3039))

- **ToggleGroup**: Change height to match other form elements ([#3055](https://github.com/digdir/designsystemet/pull/3055))

- Chip: avoid reassigning custom properties ([#3019](https://github.com/digdir/designsystemet/pull/3019))

- **Tabs**: Add overflow-x scroll to tablist ([#3030](https://github.com/digdir/designsystemet/pull/3030))

- **Table**: Use `border-top` in `tbody` ensure prettier tables when no `thead` ([#3020](https://github.com/digdir/designsystemet/pull/3020))

- **Tag**: Set `height` in case it is used in `display: flex` ([#3020](https://github.com/digdir/designsystemet/pull/3020))

- `ds-input` will now by default fill width. ([#3020](https://github.com/digdir/designsystemet/pull/3020))

- **Field**: Move `align-items: start` from `.ds-field` to `align-self: start` on `.ds-input` for easier styling ([#3020](https://github.com/digdir/designsystemet/pull/3020))

## 1.0.0-next.47

## 1.0.0-next.46

### Patch Changes

- Helptext: Remove component ([#2956](https://github.com/digdir/designsystemet/pull/2956))

- Field: Don't show as disabled when option is disabled ([#2980](https://github.com/digdir/designsystemet/pull/2980))

- Changed focus color to use neutral instead of accent color ([#2989](https://github.com/digdir/designsystemet/pull/2989))

- Tabs: Rework component CSS ([#2991](https://github.com/digdir/designsystemet/pull/2991))

## 1.0.0-next.45

### Minor Changes

- Removed CSS variables `--ds-spacing-*` & `--ds-sizing-*`, use `--ds-size-*`. ([#2939](https://github.com/digdir/designsystemet/pull/2939))

- New CSS variables for sizes, `--ds-size-*` ([#2935](https://github.com/digdir/designsystemet/pull/2935))

- Moved typography based sizing formula to design-tokens ([#2796](https://github.com/digdir/designsystemet/pull/2796))

### Patch Changes

- Button: add `height: fit-content` ([#2942](https://github.com/digdir/designsystemet/pull/2942))

- Pagination: Use empty `li` for ellipsis ([#2942](https://github.com/digdir/designsystemet/pull/2942))

- Link: Fix missing underline when using Tailwind ([#2923](https://github.com/digdir/designsystemet/pull/2923))

- Table: ([#2933](https://github.com/digdir/designsystemet/pull/2933))
  - Correct footer styling
  - Automatic focus styling for sorting buttons

- Switch: Adjust design to better align with radio and checkbox ([#2929](https://github.com/digdir/designsystemet/pull/2929))

- Tooltip: Use popover API ([#2916](https://github.com/digdir/designsystemet/pull/2916))
  - Removes `delay`, this is now `--dsc-tooltip-transition-delay`
  - Removes `defaultOpen`
  - Removes `portal`
  - Removes ability to hover to keep open

- PopoverTrigger: New prop `inline` for use when inline elements (such as text) need a `Popover` ([#2915](https://github.com/digdir/designsystemet/pull/2915))

## 1.0.0-next.44

## 1.0.0-next.43

## 1.0.0-next.42

### Patch Changes

- Remove `neutral` color on `ValidationMessage` ([#2895](https://github.com/digdir/designsystemet/pull/2895))

- Added styling for Windows High Contrast mode and [forced-colors](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/forced-colors) ([#2876](https://github.com/digdir/designsystemet/pull/2876))

- Badge: Convert to two elements, add `Badge.Position` component for placement ([#2857](https://github.com/digdir/designsystemet/pull/2857))

- Select: Add `width="auto"` option and default to full width ([#2894](https://github.com/digdir/designsystemet/pull/2894))

## 1.0.0-next.41

### Minor Changes

- ValidationMessage: Add support for all severity colors and tweak icons ([#2866](https://github.com/digdir/designsystemet/pull/2866))

## 1.0.0-next.40

### Patch Changes

- Rename `Accordion` to `Details` ([#2839](https://github.com/digdir/designsystemet/pull/2839))

## 1.0.0-next.39

## 1.0.0-next.38

## 1.0.0-next.37

### Major Changes

- **BREAKING CHANGE**: The attribute / prop `data-ds-color-mode` has been renamed to `data-color-scheme` ([#2798](https://github.com/digdir/designsystemet/pull/2798))

## 1.0.0-next.36

### Major Changes

- Search: New compound API ([#2708](https://github.com/digdir/designsystemet/pull/2708))

- Radio + Checkbox: ([#2607](https://github.com/digdir/designsystemet/pull/2607))
  - Use `label` prop instead of `children` as label text
  - Remove `Radio.Group` and `Checkbox.Group` and use `Fieldset` instead

### Minor Changes

- React components and css now support custom colors through the `data-color` attribute. ([#2703](https://github.com/digdir/designsystemet/pull/2703))

  **BREAKING CHANGE**: All React components that had a `color` prop have been changed to use `data-color`.

  All<sup>1</sup> css targeting `data-color` has been changed to work with all custom colors generated by the CLI.

  `Avatar`, `Badge`, `Button`, and `Link` use `--ds-color-accent-*`<sup>2</sup>, unless `data-color` is set directly on the element.

  For components that had a `color` prop, but defaulted to something other than `"accent"`, `data-color` must also be set directly on the element.

  All other components that defaulted to `"accent"`, or previously only existed in `"accent"` color, now support `data-color`. They will also inherit their color from the closest `data-color` attribute. If none is found, they use `--ds-color-accent-*`<sup>2</sup>.

  <sup>1</sup>: ...except `Alert`, which only supports `info`, `warning`, `danger` and `success` colors.
  <sup>2</sup>: If an `"accent"` color is not defined in the theme, the `--ds-color-accent-*` variables will point to the first `main-color`.

- Implemented a more flexible system of semantic border-radius tokens. ([#2497](https://github.com/digdir/designsystemet/pull/2497))

### Patch Changes

- Accordion: Fix chevron abandoning parent in scroll container ([#2699](https://github.com/digdir/designsystemet/pull/2699))

- SkipLink: Add css variables ([#2626](https://github.com/digdir/designsystemet/pull/2626))

- ValidationMessage: Add icon when `error={true}` ([#2596](https://github.com/digdir/designsystemet/pull/2596))

- ValidationMessage: fix icon abandoning the component when scrolling ([#2646](https://github.com/digdir/designsystemet/pull/2646))

- Accordion: Add css variable for chevron ([#2626](https://github.com/digdir/designsystemet/pull/2626))

- CSS: base sizing on font-size so all components can have all sizes, and naturally inherits size from context ([#2541](https://github.com/digdir/designsystemet/pull/2541))

- CSS: Move default background-color to `<body>` element ([#2754](https://github.com/digdir/designsystemet/pull/2754))

- Dropdown: Add `Dropdown.Button` for more explicit API ([#2694](https://github.com/digdir/designsystemet/pull/2694))

- Breadcrumbs: Add css variable for chevron ([#2626](https://github.com/digdir/designsystemet/pull/2626))

- Input: Sufficient color contrast for readonly ([#2621](https://github.com/digdir/designsystemet/pull/2621))

- Alert: fix icon abandoning the component when scrolling ([#2648](https://github.com/digdir/designsystemet/pull/2648))

- chip: Fix wrong font sizes ([#2595](https://github.com/digdir/designsystemet/pull/2595))

- Button: Fix SVG and images shrinking in flex containers ([#2612](https://github.com/digdir/designsystemet/pull/2612))

- Fieldset: Move to compound components `Fieldset.Legend` and `Fieldset.Description` ([#2705](https://github.com/digdir/designsystemet/pull/2705))

- Table: add `z-index` to stickhy header ([#2761](https://github.com/digdir/designsystemet/pull/2761))

- Tooltip: Add more variables ([#2626](https://github.com/digdir/designsystemet/pull/2626))

- Button: Use font-weight `--ds-font-weight-medium` ([#2618](https://github.com/digdir/designsystemet/pull/2618))

- Field: Adds `<Field>` component wrapping and connecting internal form elements for better accessibility ([#2502](https://github.com/digdir/designsystemet/pull/2502))

- Chip: Use correct `32px` height to align nicely with `<Tag>` ([#2683](https://github.com/digdir/designsystemet/pull/2683))

- Combobox: fix overflow on screens narrower than ~340px ([#2570](https://github.com/digdir/designsystemet/pull/2570))

- Label: Fix icon abandoning parent in scroll container ([#2699](https://github.com/digdir/designsystemet/pull/2699))

- Label: Use data attributes for styling ([#2588](https://github.com/digdir/designsystemet/pull/2588))

  ValidationMessage: Use data attributes for styling

- Select + Textarea: ([#2571](https://github.com/digdir/designsystemet/pull/2571))
  - Remove `label`, `hideLabel`, `description`, `characterLimit` and `error` as these will be part of `Field` API

- Pagination: Add css variable for chevron ([#2626](https://github.com/digdir/designsystemet/pull/2626))

- Field.Affix: ([#2793](https://github.com/digdir/designsystemet/pull/2793))
  - Rename `Field.AffixWrapper` to `Field.Affixes`
  - Support inputs with `size` attribute

- Remove `baseline` layer and fix layerorder for typography ([#2588](https://github.com/digdir/designsystemet/pull/2588))

- Modal backdrop was invisible in some browser versions. See https://caniuse.com/mdn-css_selectors_backdrop_inherit_from_originating_element for affected versions. ([#2615](https://github.com/digdir/designsystemet/pull/2615))

- Table: Add `Table.Foot` and style caption ([#2744](https://github.com/digdir/designsystemet/pull/2744))

## 1.0.0-next.35

### Patch Changes

- Pagination: ([#2460](https://github.com/digdir/designsystemet/pull/2460))
  - Remove attributes `currentPage` and `totalPages` on `Pagination`
  - Replace `Pagination.Root` with `Paginaton`
  - Replace `Pagination.Next`, `Pagination.Previous` and `Pagination.Ellipsis` with `Paginaton.Button`
  - Make `usePagination` return spreadable props for subcomponents
  - Add support for `showPages` and `onChange` in `usePagination`

- Skiplink: ([#2577](https://github.com/digdir/designsystemet/pull/2577))
  - Simplify DOM
  - Add support for `forwardRef`

- Accordion: Animate open/close with CSS ([#2527](https://github.com/digdir/designsystemet/pull/2527))
  - Replace onFound with onToggle

- Heading: ([#2525](https://github.com/digdir/designsystemet/pull/2525))
  - Classes with data attributes
  - Move base style to utility classes

- Modal: ([#2440](https://github.com/digdir/designsystemet/pull/2440))
  - Rename `Modal.Dialog` to `Modal`
  - Rename `Modal.Root` to `Modal.Context`
  - Replace `onInteractOutside` event with `backdropClose` boolean
  - Replace `closeButton` and `closeButtonTitle` on `Modal.Header` with `closeButton` on `Modal`
  - Add border to `Modal.Header` and `Modal.Footer`
  - Remove `Modal.Content`
  - Remove `onBeforeClose`
  - Remove `subtitle` from `Modal.Header`

- Body/Paragraph ([#2529](https://github.com/digdir/designsystemet/pull/2529))
  - Add body-xl token
  - Add xl paragraph
  - Remove ingress tokens

- Ingress: Remove component ([#2515](https://github.com/digdir/designsystemet/pull/2515))
  - Use `Paragraph variant='long'` instead

- Heading: Fix `md` heading size ([#2485](https://github.com/digdir/designsystemet/pull/2485))

- Card: ([#2509](https://github.com/digdir/designsystemet/pull/2509))
  - Allow `Card` with content placed directly inside
  - Replace `Card.Header`, `Card.Content` and `Card.Footer` with `Card.Block`
  - Replace `isLink` with anchor-in-heading + `click` handler for better accessibility

- Modal: Remove `Modal.Header` and `Modal.Footer`, replace with `Modal.Block` ([#2583](https://github.com/digdir/designsystemet/pull/2583))

- SkipLink: Remove ds-sr-only class ([#2546](https://github.com/digdir/designsystemet/pull/2546))

- Paragraph: Add css classes and style with data attributes ([#2523](https://github.com/digdir/designsystemet/pull/2523))

- Chip: ([#2493](https://github.com/digdir/designsystemet/pull/2493))
  - Add `Chip.Button`
  - Rename `Chip.Toggle` to `Chip.Radio` and `Chip.Checkbox`
  - Remove `Chip.Group`

## 1.0.0-next.34

### Patch Changes

- Textarea: Use `field-sizing: content` ([#2463](https://github.com/digdir/designsystemet/pull/2463))

- ErrorSummary: Rename ErrorSummary.Root to ErrorSummary ([#2437](https://github.com/digdir/designsystemet/pull/2437))

- Tabs: ([#2448](https://github.com/digdir/designsystemet/pull/2448))
  - Renames `Tabs.Root` to `Tabs`
  - Renames `Tabs.Content` to `Tabs.Panel`

- Rename classes from `ds-error-message*` to `ds-validation-message*` ([#2473](https://github.com/digdir/designsystemet/pull/2473))

- Modal: css changes ([#2418](https://github.com/digdir/designsystemet/pull/2418))

- DropdownMenu: ([#2432](https://github.com/digdir/designsystemet/pull/2432))
  - Rename from `DropdownMenu` to `Dropdown`
  - Change API and structure
  - Rename `.Root` to `.Context`
  - Rename `.Content` to `Dropdown`

- Tabs: css changes ([#2431](https://github.com/digdir/designsystemet/pull/2431))

- ToggleGroup: Rename ToggleGroup.Root to ToggleGroup ([#2424](https://github.com/digdir/designsystemet/pull/2424))

- Badge: Only use single DOM element for rendering ([#2422](https://github.com/digdir/designsystemet/pull/2422))

- Skeleton: Replace Skeleton.Text, Skeleton.Circle and Skeleton.Rectangle with `<Skeleton variant="">` ([#2435](https://github.com/digdir/designsystemet/pull/2435))

- Breadcrumbs: Rename `Breadcrumbs.Root` to `Breadcrumbs` and remove `Breadcrumbs.Nav` ([#2428](https://github.com/digdir/designsystemet/pull/2428))

- HelpText: ([#2438](https://github.com/digdir/designsystemet/pull/2438))
  - Use Popover API
  - Remove `portal` prop
  - Render icon with pseudo element and require aria-label

- Fieldset: Style using css attributes ([#2447](https://github.com/digdir/designsystemet/pull/2447))

## 1.0.0-next.33

### Patch Changes

- Pagination: Use data attrs instead of class names ([#2395](https://github.com/digdir/designsystemet/pull/2395))

- Badge: Style using css attributes ([#2391](https://github.com/digdir/designsystemet/pull/2391))

- TableHeaderCell: Remove `sortable` prop, `sort` now handles this ([#2393](https://github.com/digdir/designsystemet/pull/2393))

- dropdownmenu: Style using data attributes ([#2387](https://github.com/digdir/designsystemet/pull/2387))

- Chip: Text color is now `accent` ([#2371](https://github.com/digdir/designsystemet/pull/2371))

- List: Remove `List.Root` and `List.Heading`, which changes API ([#2348](https://github.com/digdir/designsystemet/pull/2348))

- Alert, Avatar, Button, Divider, Link: Use data-attributes for variant, size and color and move icons to CSS ([#2313](https://github.com/digdir/designsystemet/pull/2313))

- Box: Remove component ([#2372](https://github.com/digdir/designsystemet/pull/2372))

- Popover: ([#2369](https://github.com/digdir/designsystemet/pull/2369))
  - Rename `<Popover.Root>` to `<Popover.Context>`
  - use Popover API, allowing `<Popover>` to be used without `Popover.Context`
  - Remove `portal` prop

- Tooltip: Only expose background css variable ([#2389](https://github.com/digdir/designsystemet/pull/2389))

- Switch: don't show check when not checked in readonly ([#2377](https://github.com/digdir/designsystemet/pull/2377))

- Select: Rename from `NativeSelect` ([#2404](https://github.com/digdir/designsystemet/pull/2404))

- Accordion: Now uses details and summary HTML elements ([`5d1c5062b526e6829c322ce66c6df08568bb9f63`](https://github.com/digdir/designsystemet/commit/5d1c5062b526e6829c322ce66c6df08568bb9f63))

- Spinner: Style using data attributes ([#2390](https://github.com/digdir/designsystemet/pull/2390))

- Avatar: new component ([#2312](https://github.com/digdir/designsystemet/pull/2312))

- Tag: Make neutral default color in CSS ([#2397](https://github.com/digdir/designsystemet/pull/2397))

- Card: Use data attrs ([#2398](https://github.com/digdir/designsystemet/pull/2398))

## 1.0.0-next.32

### Patch Changes

- Chip: Support wrapping in group ([#2324](https://github.com/digdir/designsystemet/pull/2324))

## 0.11.0-next.12

### Minor Changes

- SkipLink: New style ([#2260](https://github.com/digdir/designsystemet/pull/2260))

### Patch Changes

- Table: New hover prop and class for toggling hover on rows ([#2285](https://github.com/digdir/designsystemet/pull/2285))

- Table: Width is now by default `100%` ([#2285](https://github.com/digdir/designsystemet/pull/2285))

- AccordionHeading: Correct name on types ([#2276](https://github.com/digdir/designsystemet/pull/2276))

## 0.11.0-next.11

### Patch Changes

- Fixes so spacing is the same in checkbox and radio groups ([#2234](https://github.com/digdir/designsystemet/pull/2234))

- Button: `text-align: inherit` when not in full width ([#2216](https://github.com/digdir/designsystemet/pull/2216))

- Breadcrumbs: ✨ new component ([#2226](https://github.com/digdir/designsystemet/pull/2226))

- Badge: ✨ New component ([#2220](https://github.com/digdir/designsystemet/pull/2220))

## 0.11.0-next.10

### Patch Changes

- [`2d1da9a`](https://github.com/digdir/designsystemet/commit/2d1da9a4f77a4d01b17a1987a79ea332465c1d99) Thanks [@mimarz](https://github.com/mimarz)! - Testing snapshot release

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

# [0.11.0-alpha.2](https://github.com/digdir/designsystemet/compare/@digdir/designsystemet-css@0.10.0...@digdir/designsystemet-css@0.11.0-alpha.2) (2024-06-11)

### Features

- 🎨 V1 Release candidate ([#1849](https://github.com/digdir/designsystemet/issues/1849)) ([917ac1f](https://github.com/digdir/designsystemet/commit/917ac1f4a90b7ec2f96247ee015ab47224117d86))

### Reverts

- Revert "Publish" ([8b3c1a1](https://github.com/digdir/designsystemet/commit/8b3c1a153d15997e7b95d21eb146a8f456415a33))

# [0.10.0](https://github.com/digdir/designsystemet/compare/@digdir/designsystemet-css@0.9.0...@digdir/designsystemet-css@0.10.0) (2024-06-07)

### Bug Fixes

- **Heading:** :coffin: Remove non-working `3xlarge`/`3xl` size ([#2074](https://github.com/digdir/designsystemet/issues/2074)) ([dad4c8e](https://github.com/digdir/designsystemet/commit/dad4c8e3fa96e7e3232960b9224b03afbf9b2f1c))

### Features

- **css:** use native selectors ([#2050](https://github.com/digdir/designsystemet/issues/2050)) ([f1747b0](https://github.com/digdir/designsystemet/commit/f1747b033dd61d42734fd1ede758dc8b86516c45))

# [0.9.0](https://github.com/digdir/designsystemet/compare/@digdir/designsystemet-css@0.8.0...@digdir/designsystemet-css@0.9.0) (2024-05-24)

### Bug Fixes

- **Combobox:** remove wrong padding ([#2067](https://github.com/digdir/designsystemet/issues/2067)) ([0a60499](https://github.com/digdir/designsystemet/commit/0a604992bec550efa15e2e98707a5f035406d2c3))
- **RadioGroup:** bigger horizontal gap between inputs ([#2068](https://github.com/digdir/designsystemet/issues/2068)) ([c9818ec](https://github.com/digdir/designsystemet/commit/c9818ec1b50c0cfa673dcbe39d8256e3aed3e4ad))
- **Tabs:** active tab has wrong hover style ([#2061](https://github.com/digdir/designsystemet/issues/2061)) ([104e16d](https://github.com/digdir/designsystemet/commit/104e16d1208ecdcfc5bcb2ff081a4e170f6f3a1c))

### Features

- **Alert:** add shorthand sizes ([#1995](https://github.com/digdir/designsystemet/issues/1995)) ([868d214](https://github.com/digdir/designsystemet/commit/868d2143bd59435a9bec7c61a2d7b7a675b4aa0b))
- **Box:** add shorthand sizes ([#2048](https://github.com/digdir/designsystemet/issues/2048)) ([05901c0](https://github.com/digdir/designsystemet/commit/05901c0d4bf8a91e9d30948eaab09b784c95f1a2))
- **Checkbox:** add shorthand sizes ([#2030](https://github.com/digdir/designsystemet/issues/2030)) ([e2ca09d](https://github.com/digdir/designsystemet/commit/e2ca09d8def52418065f7f71d099ded5e6a9e987))
- **Chips:** add shorthand sizes ([#2007](https://github.com/digdir/designsystemet/issues/2007)) ([318d1ee](https://github.com/digdir/designsystemet/commit/318d1eef8b9fe29318594de23d7298b7b6b760e8))
- **Combobox:** add shorthand sizes ([#2029](https://github.com/digdir/designsystemet/issues/2029)) ([f1ef9fe](https://github.com/digdir/designsystemet/commit/f1ef9feb4c317fe9dccb092267480b4ebf4e996b))
- **DropdownMenu:** add shorthand sizes ([#2021](https://github.com/digdir/designsystemet/issues/2021)) ([cf17310](https://github.com/digdir/designsystemet/commit/cf17310aec5c010e6b7e5d78b1fddd1b451c3cb6))
- **ErrorMessage:** add shorthand sizes ([#2019](https://github.com/digdir/designsystemet/issues/2019)) ([c511c59](https://github.com/digdir/designsystemet/commit/c511c59fc1065060f7982e43d778b793854de6f6))
- **Heading:** add shorthand sizes ([#1997](https://github.com/digdir/designsystemet/issues/1997)) ([265a3c7](https://github.com/digdir/designsystemet/commit/265a3c74345af473f7692552f95b8ae14f5158b2))
- **HelpText:** add shorthand sizes ([#2014](https://github.com/digdir/designsystemet/issues/2014)) ([ad97311](https://github.com/digdir/designsystemet/commit/ad9731117607af9c7b40ab91c88add938f6df4da))
- **Ingress:** add shorthand sizes ([#2020](https://github.com/digdir/designsystemet/issues/2020)) ([62caef5](https://github.com/digdir/designsystemet/commit/62caef5fae14f3447b5ca8b41fb82bbc8440ee03))
- **Label:** add shorthand sizes ([#1999](https://github.com/digdir/designsystemet/issues/1999)) ([919c43c](https://github.com/digdir/designsystemet/commit/919c43cabd4cd13fa1368448d72a8264bdf1a685))
- **NativeSelect:** add shorthand sizes ([#2033](https://github.com/digdir/designsystemet/issues/2033)) ([1d494d1](https://github.com/digdir/designsystemet/commit/1d494d121e9494634805537f1d6a9d58ba2ce8a2))
- **Pagination:** add shorthand sizes ([#2034](https://github.com/digdir/designsystemet/issues/2034)) ([1c549b7](https://github.com/digdir/designsystemet/commit/1c549b70b12cd59f57b47e9d30d769425012441e))
- **Paragraph:** add shorthand sizes ([#1996](https://github.com/digdir/designsystemet/issues/1996)) ([72a7824](https://github.com/digdir/designsystemet/commit/72a782426c26cdc79a0367eba739427660206a3c))
- **Popover:** add shorthand sizes ([#2006](https://github.com/digdir/designsystemet/issues/2006)) ([6637c52](https://github.com/digdir/designsystemet/commit/6637c529e53615fd129686b540f720f9ee2fa8e4))
- **Radio:** add shorthand sizes ([#2036](https://github.com/digdir/designsystemet/issues/2036)) ([20278fa](https://github.com/digdir/designsystemet/commit/20278fa5727e6ea1c3e2867835f1a31b23f86bc9))
- **Search:** add shorthand sizes ([#2028](https://github.com/digdir/designsystemet/issues/2028)) ([d8fc81d](https://github.com/digdir/designsystemet/commit/d8fc81d16a1e07d50466c08e819711edacf09706))
- **Switch:** add shorthand sizes ([#2027](https://github.com/digdir/designsystemet/issues/2027)) ([bd5160b](https://github.com/digdir/designsystemet/commit/bd5160b5de4371fee869551a833850cae832b418))
- **Table:** add shorthand sizes ([#2016](https://github.com/digdir/designsystemet/issues/2016)) ([50cbb8e](https://github.com/digdir/designsystemet/commit/50cbb8efebe9127d4cf2e171369e7ff5e8e3327e))
- **Tabs:** add shorthand sizes ([#2012](https://github.com/digdir/designsystemet/issues/2012)) ([806125d](https://github.com/digdir/designsystemet/commit/806125d27380de3ca3aec2c997de5db57637f1cc))
- **Tag:** add shorthand sizes ([#2017](https://github.com/digdir/designsystemet/issues/2017)) ([405f55d](https://github.com/digdir/designsystemet/commit/405f55dbaa6b92af3ac6c0e7aaa0a5caa94ae532))
- **Textarea:** add shorthand sizes ([#2031](https://github.com/digdir/designsystemet/issues/2031)) ([5932d5e](https://github.com/digdir/designsystemet/commit/5932d5e6ea883852d7edec6802de7d2bb5a1869a))
- **Textfield:** add shorthand sizes ([#2018](https://github.com/digdir/designsystemet/issues/2018)) ([9c52938](https://github.com/digdir/designsystemet/commit/9c52938b63cf661ee5d54044a7ed33174c2f5261))

# [0.8.0](https://github.com/digdir/designsystemet/compare/@digdir/designsystemet-css@0.7.0...@digdir/designsystemet-css@0.8.0) (2024-05-16)

### Features

- **Button:** add shorthand sizes ([#1986](https://github.com/digdir/designsystemet/issues/1986)) ([38a5232](https://github.com/digdir/designsystemet/commit/38a523270f17d3a58800921330706b39c51e4837))

# [0.7.0](https://github.com/digdir/designsystemet/compare/@digdir/designsystemet-css@0.6.0...@digdir/designsystemet-css@0.7.0) (2024-05-14)

### Bug Fixes

- **Combobox:** Improve performance ([#1771](https://github.com/digdir/designsystemet/issues/1771)) ([18cdd17](https://github.com/digdir/designsystemet/commit/18cdd17c71a49bbae88ade3e2b925dd28f17acb3))
- **Modal:** fix close button position ([#1877](https://github.com/digdir/designsystemet/issues/1877)) ([c866710](https://github.com/digdir/designsystemet/commit/c866710cc00760a8f1a4f1676e2c8a5eda235a72))

### Features

- **Button:** :lipstick: Add top & bottom padding ([#1910](https://github.com/digdir/designsystemet/issues/1910)) ([efd0582](https://github.com/digdir/designsystemet/commit/efd05828d8f4c29d36156e3b51a927b947b728f1))

## [0.6.1-alpha.1](https://github.com/digdir/designsystemet/compare/@digdir/designsystemet-css@0.6.1-alpha.0...@digdir/designsystemet-css@0.6.1-alpha.1) (2024-04-26)

### Bug Fixes

- **Modal:** fix close button position ([#1877](https://github.com/digdir/designsystemet/issues/1877)) ([c866710](https://github.com/digdir/designsystemet/commit/c866710cc00760a8f1a4f1676e2c8a5eda235a72))

## [0.6.1-alpha.0](https://github.com/digdir/designsystemet/compare/@digdir/designsystemet-css@0.6.0...@digdir/designsystemet-css@0.6.1-alpha.0) (2024-04-24)

**Note:** Version bump only for package @digdir/designsystemet-css

# [0.6.0](https://github.com/digdir/designsystemet/compare/@digdir/designsystemet-css@0.5.0...@digdir/designsystemet-css@0.6.0) (2024-04-23)

### Bug Fixes

- **Skiplink:** :bug: Should now show correctly ([#1866](https://github.com/digdir/designsystemet/issues/1866)) ([4afbe91](https://github.com/digdir/designsystemet/commit/4afbe91f7b42da0a3fb1ed26ecb919269db3a746))

### Features

- **Alert:** ✨ New design and sizes ([#1804](https://github.com/digdir/designsystemet/issues/1804)) ([14e707d](https://github.com/digdir/designsystemet/commit/14e707d254571084b1f03aa4b90acfa096b8609f))

# [0.5.0](https://github.com/digdir/designsystemet/compare/@digdir/designsystemet-css@0.4.0...@digdir/designsystemet-css@0.5.0) (2024-04-22)

### Bug Fixes

- **Textarea** Add missing error border ([#1853](https://github.com/digdir/designsystemet/issues/1853)) ([fc6c0c5](https://github.com/digdir/designsystemet/commit/fc6c0c58f6d9a3b4ce2f868ae1164fe673acefd6))

### Features

- **Button:** Removed `inverted` color ([#1828](https://github.com/digdir/designsystemet/issues/1828)) ([01ad9c5](https://github.com/digdir/designsystemet/commit/01ad9c52459d14270872d2f7e6a0c8a474e0ab2e))
- **Ingress:** add `xsmall`, `small`, `large` sizes ([#1838](https://github.com/digdir/designsystemet/issues/1838)) ([2ec7d2c](https://github.com/digdir/designsystemet/commit/2ec7d2c24d344d018e1bf2c959ea826b7a60ade5))

# [0.4.0](https://github.com/digdir/designsystemet/compare/@digdir/designsystemet-css@0.3.3-alpha.2...@digdir/designsystemet-css@0.4.0) (2024-04-15)

### Features

- 🎨 Use new sizing scale for typography and components ([#1696](https://github.com/digdir/designsystemet/issues/1696)) ([61b1af7](https://github.com/digdir/designsystemet/commit/61b1af79d96049b664c3fd5725fdffe0f34b27cb))
- **css:** Add cascade layer for every component ([#1805](https://github.com/digdir/designsystemet/issues/1805)) ([b40f95b](https://github.com/digdir/designsystemet/commit/b40f95b837355c402d081e6c89dcb8627e32a71b))
- **css:** Add autoprefixer with configuration ([#1669](https://github.com/digdir/designsystemet/issues/1669) [#1773](https://github.com/digdir/designsystemet/issues/1773)) ([#1783](https://github.com/digdir/designsystemet/issues/1783)) ([e870720](https://github.com/digdir/designsystemet/commit/e8707209a1ff2eaf1f3379736ff2ed99988493b3))

## [0.3.3-alpha.2](https://github.com/digdir/designsystemet/compare/@digdir/designsystemet-css@0.3.3-alpha.1...@digdir/designsystemet-css@0.3.3-alpha.2) (2024-04-10)

**Note:** Version bump only for package @digdir/designsystemet-css

## [0.3.3-alpha.1](https://github.com/digdir/designsystemet/compare/@digdir/designsystemet-css@0.3.3-alpha.0...@digdir/designsystemet-css@0.3.3-alpha.1) (2024-04-10)

### Features

- **css:** Add autoprefixer with configuration ([#1669](https://github.com/digdir/designsystemet/issues/1669) [#1773](https://github.com/digdir/designsystemet/issues/1773)) ([#1783](https://github.com/digdir/designsystemet/issues/1783)) ([e870720](https://github.com/digdir/designsystemet/commit/e8707209a1ff2eaf1f3379736ff2ed99988493b3))

## [0.3.3-alpha.0](https://github.com/digdir/designsystemet/compare/@digdir/designsystemet-css@0.3.2...@digdir/designsystemet-css@0.3.3-alpha.0) (2024-04-09)

### Features

- 🎨 Use new sizing scale for typography and components ([#1696](https://github.com/digdir/designsystemet/issues/1696)) ([61b1af7](https://github.com/digdir/designsystemet/commit/61b1af79d96049b664c3fd5725fdffe0f34b27cb))

## [0.3.2](https://github.com/digdir/designsystemet/compare/@digdir/designsystemet-css@0.3.1...@digdir/designsystemet-css@0.3.2) (2024-04-08)

### Bug Fixes

- **Radio:** :bug: Correct orientation of radio and label ([#1779](https://github.com/digdir/designsystemet/issues/1779)) ([c5c5f9f](https://github.com/digdir/designsystemet/commit/c5c5f9f358b50df7a9586829ab9605cc75371f78))

## [0.3.1](https://github.com/digdir/designsystemet/compare/@digdir/designsystemet-css@0.3.0...@digdir/designsystemet-css@0.3.1) (2024-04-08)

### Bug Fixes

- **Checkbox:** :bug: Removed unwanted spacing when no label is defined ([#1762](https://github.com/digdir/designsystemet/issues/1762)) ([439bf8c](https://github.com/digdir/designsystemet/commit/439bf8c1f0cc19b5b49fd65295186005a777038f))
- **Radio:** :bug: Removed unwanted spacing when no label is defined ([#1768](https://github.com/digdir/designsystemet/issues/1768)) ([03d2553](https://github.com/digdir/designsystemet/commit/03d25530808c70b850f637f71e48dbcd2fe94dbc))

# [0.3.0](https://github.com/digdir/designsystemet/compare/@digdir/designsystemet-css@0.2.3...@digdir/designsystemet-css@0.3.0) (2024-04-04)

### Features

- **css:** Add css layers ([#1756](https://github.com/digdir/designsystemet/issues/1756)) ([ac3a2b4](https://github.com/digdir/designsystemet/commit/ac3a2b4e289a061ec8f5d589cbcdf8647e19b5d4))

## [0.2.3](https://github.com/digdir/designsystemet/compare/@digdir/designsystemet-css@0.2.2...@digdir/designsystemet-css@0.2.3) (2024-03-21)

**Note:** Version bump only for package @digdir/designsystemet-css

## [0.2.2](https://github.com/digdir/designsystemet/compare/@digdir/designsystemet-css@0.2.1...@digdir/designsystemet-css@0.2.2) (2024-03-20)

### Bug Fixes

- **Accordion:** Missing hover & styling corrections ([#1710](https://github.com/digdir/designsystemet/issues/1710)) ([70fe406](https://github.com/digdir/designsystemet/commit/70fe406b3d03cdc70ec58b61e49bf6cdf01f3a49))

### BREAKING CHANGE:

- **Tabs:** Remove icon sizing ([#1715](https://github.com/digdir/designsystemet/issues/1715))) ([723bf27](https://github.com/digdir/designsystemet/commit/723bf27bebe849d2017f7fd296c0d8483107e01e))
- **Button:** Remove icon sizing ([#1709](https://github.com/digdir/designsystemet/issues/1709)) ([9737aae](https://github.com/digdir/designsystemet/commit/9737aae42eaff7fbaf0b893ea10efd61bcb0f716))

## [0.2.1](https://github.com/digdir/designsystemet/compare/@digdir/designsystemet-css@0.2.0...@digdir/designsystemet-css@0.2.1) (2024-03-13)

**Note:** Version bump only for package @digdir/designsystemet-css

# 0.2.0 (2024-03-13)

**Note:** Version bump only for package @digdir/designsystemet-css
