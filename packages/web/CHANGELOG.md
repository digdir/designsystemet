# @digdir/designsystemet-web

## 1.27.0

### Patch Changes

- **focusgroup**: Fixed Shift+Tab getting stuck in a focusgroup that scrolls in Firefox. (thanks [@stianmorsund](https://github.com/stianmorsund)) ([#5805](https://github.com/digdir/designsystemet/pull/5805))

- Update npm non-major dependencies. ([#5791](https://github.com/digdir/designsystemet/pull/5791))

## 1.26.0

### Patch Changes

- **clickdelegatefor**: The hovered delegate target now sets attribute `data-clickdelegatehover`. The `.:click-delegate-hover` class is deprecated since CSS modules can rename it. ([#5735](https://github.com/digdir/designsystemet/pull/5735))

- Update npm non-major dependencies ([#5749](https://github.com/digdir/designsystemet/pull/5749))

- **Field, Fieldset**: Better DOM performance for pages with may fields or fieldsets and for browsers supporting native `field-sizing: content`. Behavior and styling is unchanged. ([#5755](https://github.com/digdir/designsystemet/pull/5755))

- **Tooltip**: Now inherits `data-color` from the nearest ancestor, unless a closer `data-color-scheme` resets it. ([#5760](https://github.com/digdir/designsystemet/pull/5760))

## 1.25.0

### Patch Changes

- **Readonly**: Read-only inputs and selects no longer accept dropped content ([#5696](https://github.com/digdir/designsystemet/pull/5696))

- Update npm non-major dependencies ([#5680](https://github.com/digdir/designsystemet/pull/5680))

- **Popover**: Positioned before it is first painted when opened with `popovertarget` or `commandfor`, so it no longer shows for a frame in the top left corner of the page, or where it was last open. The flash was most visible in Chromium, and with the fade-in animation turned off. (thanks [@olros](https://github.com/olros)) ([#5678](https://github.com/digdir/designsystemet/pull/5678))

- Update npm non-major dependencies ([#5713](https://github.com/digdir/designsystemet/pull/5713))

- **Tooltip**: Now repositions when text changes ([#5679](https://github.com/digdir/designsystemet/pull/5679))

## 1.24.1

### Patch Changes

- Update npm non-major dependencies ([#5613](https://github.com/digdir/designsystemet/pull/5613))

## 1.24.0

### Patch Changes

- **Suggestion:** No longer counts the hidden empty option in the screen reader hit count when other options are shown ([#5457](https://github.com/digdir/designsystemet/pull/5457))

- Update npm non-major dependencies ([#5479](https://github.com/digdir/designsystemet/pull/5479))

- **Dialog:** Fixed accessible name warning when heading is present ([#5473](https://github.com/digdir/designsystemet/pull/5473))

- Update npm non-major dependencies ([#5553](https://github.com/digdir/designsystemet/pull/5553))

- Update npm non-major dependencies ([#5521](https://github.com/digdir/designsystemet/pull/5521))

- Automatically load relevant helpers when using isolated component files (`dialog` loads `invokers`, `field` loads `readonly`, `togglegroup` loads `readonly` and `focusgroup`) ([#5447](https://github.com/digdir/designsystemet/pull/5447))

- **Dialog:** Automatically uses the first heading as its accessible name if one is missing, and warns when neither is provided. ([#5447](https://github.com/digdir/designsystemet/pull/5447))

## 1.23.0

### Patch Changes

- **Pagination:** Previous and next buttons now respect existing `aria-label` attributes. ([#5401](https://github.com/digdir/designsystemet/pull/5401)) by [@stianmorsund](https://github.com/stianmorsund)

- Update npm non-major dependencies ([#5373](https://github.com/digdir/designsystemet/pull/5373))

- **Popover:** Support floating positioning with `data-placement` without requiring `ds-popover` class name or the internal `--_ds-floating` CSS property. ([#5397](https://github.com/digdir/designsystemet/pull/5397))

- **Popover:** Patched polyfill to prevent issues in non-Node.js SSR environments ([#5395](https://github.com/digdir/designsystemet/pull/5395))

- **Suggestion:** Uses `u-combobox@2.1.5` to resolve correct input value when selecting datalist option in multiple mode ([#5407](https://github.com/digdir/designsystemet/pull/5407))

- **Suggestion:** The listbox now matches the width of the input before it is revealed, and keeps matching it when the input is resized while the listbox is open. ([#5393](https://github.com/digdir/designsystemet/pull/5393))

- **Suggestion:** Hide the "Create" option on initial render when input is empty ([#5411](https://github.com/digdir/designsystemet/pull/5411))

## 1.22.0

### Minor Changes

- **Suggestion:** Now supports setting localization through [CSS Custom Properties](https://designsystemet.no/no/components/docs/suggestion/code#css-variabler-og-data-attributter) (thanks @unekinn) ([#5321](https://github.com/digdir/designsystemet/pull/5321))

### Patch Changes

- **Utils:** Correctly unescapes quotes in localized CSS custom property texts (thanks @unekinn) ([#5321](https://github.com/digdir/designsystemet/pull/5321))

- **Search:** Now correctly sets state of clear button also when programmatically changing `value` (thanks @unekinn) ([#5321](https://github.com/digdir/designsystemet/pull/5321))

- **Suggestion:** Now correctly renders focus ring in Safari (thanks @ssb-cgn) ([#5321](https://github.com/digdir/designsystemet/pull/5321))

- **Suggestion:** Now correctly renders clear button state when rendered asynchronously (thanks @stianmorsund) ([#5321](https://github.com/digdir/designsystemet/pull/5321))

- **Tooltips:** Now only warns about missing `tabindex` if not explicitly set and not if label which has implicit interaction ([#5353](https://github.com/digdir/designsystemet/pull/5353))

- **Suggestion:** Now correctly handles internal state when preventing a selection (thanks @olemartinorg) ([#5321](https://github.com/digdir/designsystemet/pull/5321))

- **Suggestion:** Now correctly renders `data-empty` option when not creatable (thanks @lassopicasso) ([#5321](https://github.com/digdir/designsystemet/pull/5321))

## 1.21.1

### Patch Changes

- Update npm non-major dependencies ([#5334](https://github.com/digdir/designsystemet/pull/5334)) by [@renovate](https://github.com/apps/renovate)

- Restored the framework type imports in `dist/index.d.ts`, so the JSX/element type augmentations for `ds-*` custom elements resolve again ([#5331](https://github.com/digdir/designsystemet/pull/5331))

- Update npm non-major dependencies ([#5302](https://github.com/digdir/designsystemet/pull/5302)) by [@renovate](https://github.com/apps/renovate)

## 1.21.0

### Patch Changes

- Update npm non-major dependencies ([#5276](https://github.com/digdir/designsystemet/pull/5276)) by [@renovate](https://github.com/apps/renovate)

## 1.20.1

### Patch Changes

- Now bundling the `ESM`, `CJS`, and `UMD` formats using `tsdown`. ([#5222](https://github.com/digdir/designsystemet/pull/5222))

- Update npm non-major dependencies ([#5242](https://github.com/digdir/designsystemet/pull/5242))

- **Suggestion:** no longer moves focus to chip when clicking inside datalist ([#5216](https://github.com/digdir/designsystemet/pull/5216))

## 1.20.0

### Minor Changes

- **Search:** `Search` is now built on top of `<ds-suggestion>` supporting clear button also without React ([#5126](https://github.com/digdir/designsystemet/pull/5126))

### Patch Changes

- **Suggestion**: Hide the empty state when options are initially available. ([#5189](https://github.com/digdir/designsystemet/pull/5189))

- **clickdelegatefor**: Now allows native label click, avoiding duplicate input activation. ([#5201](https://github.com/digdir/designsystemet/pull/5201))

- **popover:** Prevent ResizeObserver loop errors when positioning the option list. ([#5164](https://github.com/digdir/designsystemet/pull/5164))

- **popover**: Won't resize overscroll on scroll while open ([#5175](https://github.com/digdir/designsystemet/pull/5175))

- **Suggestion:** Skip unnecessary matching after clicking option in single mode ([#5207](https://github.com/digdir/designsystemet/pull/5207))

- **ValidationMessage:** Now correctly sets `aria-invalid="true"` only if `danger` color ([#5149](https://github.com/digdir/designsystemet/pull/5149))

- Update npm non-major dependencies ([#5174](https://github.com/digdir/designsystemet/pull/5174))

## 1.19.1

## 1.19.0

### Minor Changes

- **focusgroup:** is now automatically polyfilled according to [upcoming specification](https://open-ui.org/components/scoped-focusgroup.explainer/) ([#5095](https://github.com/digdir/designsystemet/pull/5095))

- **Web:** All functionality now supports rendering inside Shadow DOM ([#5095](https://github.com/digdir/designsystemet/pull/5095))

- **ToggleGroup:** Deprecates `data-toggle-group` in favor of `focusgroup="radiogroup"` with `aria-label`. ([#5095](https://github.com/digdir/designsystemet/pull/5095))

- **Suggestion:** added toggle list button ([#5039](https://github.com/digdir/designsystemet/pull/5039))

### Patch Changes

- **clickdelegatefor**: Fixes an issue with using `data-clickdelegatefor` inside of `<details>` ([#5074](https://github.com/digdir/designsystemet/pull/5074))

- Update dependency tsdown to v0.22.14 ([#5102](https://github.com/digdir/designsystemet/pull/5102))

- **Breadcrumbs, Pagination, ToggleGroup:** support `aria-labelledby` ([#5081](https://github.com/digdir/designsystemet/pull/5081))

- Update npm non-major dependencies ([#5136](https://github.com/digdir/designsystemet/pull/5136))

- Update dependency @oddbird/popover-polyfill to v0.7.1 ([#5101](https://github.com/digdir/designsystemet/pull/5101))

- **Field:** now scopes internal cache to DSFieldElement class to avoid version conflicts ([#5077](https://github.com/digdir/designsystemet/pull/5077))

- **Tooltip:** allow `data-tooltip` with CSS ID selector like `#id` to retrieve text from another element ([#5081](https://github.com/digdir/designsystemet/pull/5081))

- **tooltip**: Now inherits nearest `data-size` ([#5119](https://github.com/digdir/designsystemet/pull/5119))

- Update npm non-major dependencies ([#5057](https://github.com/digdir/designsystemet/pull/5057))

- **clickdelegatefor:** now only skips interactive child elements ([#5080](https://github.com/digdir/designsystemet/pull/5080))

- **Dialog:** now adds `aria-haspopup` on focus event to enhance performance and support Shadow DOM rendering ([#5095](https://github.com/digdir/designsystemet/pull/5095))

- fix loading order for popover-polyfill ([#5027](https://github.com/digdir/designsystemet/pull/5027))

- Update npm non-major dependencies ([#5103](https://github.com/digdir/designsystemet/pull/5103))

- **Suggestion:** Now support `data-empty` on option, showing empty-state text in normal mode or a create button in `data-creatable` mode. ([#5097](https://github.com/digdir/designsystemet/pull/5097))

## 1.18.0

## 1.17.0

### Patch Changes

- **tooltip**: Fixes a bug where tooltip would reappear on mousedown outside trigger ([#5012](https://github.com/digdir/designsystemet/pull/5012))

## 1.16.1

### Patch Changes

- fix(deps): update npm non-major dependencies ([#4945](https://github.com/digdir/designsystemet/pull/4945))

## 1.16.0

### Patch Changes

- **Suggestion:** Updated VoiceOver compatibility - both with and without QuickNav ([#4970](https://github.com/digdir/designsystemet/pull/4970))

- **Popover, Tooltip, Dropdown:** No longer requires arrow to be drawn by `::before` element to correctly calculate arrow size ([#4951](https://github.com/digdir/designsystemet/pull/4951))

- **Popover:** Automatically run Popover API polyfill if needed in older browsers ([#4983](https://github.com/digdir/designsystemet/pull/4983))

## 1.15.0

### Patch Changes

- Update npm non-major dependencies ([#4889](https://github.com/digdir/designsystemet/pull/4889))

- **Error summary**: Now only sets `aria-labelledby` based on heading element if `aria-label` or `aria-labelledby` is not already set, and logs a warning if neither of these are set and no heading element is present. ([#4895](https://github.com/digdir/designsystemet/pull/4895))

- **Popover:** now correctly calculates width of source element also in Firefox ([#4921](https://github.com/digdir/designsystemet/pull/4921))

- **Error summary**: Set `role="group"` since the implicit role "generic" does not allow `aria-labelledby`, which is used in the component ([#4895](https://github.com/digdir/designsystemet/pull/4895))

## 1.14.0

### Patch Changes

- **Suggestion:** fixed an issue where value did not properly clear when moving focus between multiple instances ([#4816](https://github.com/digdir/designsystemet/pull/4816))

- **Suggestion**: fixed dropdown so it no longer has a brief flash in wrong position ([#4731](https://github.com/digdir/designsystemet/pull/4731))

- Update npm non-major dependencies ([#4809](https://github.com/digdir/designsystemet/pull/4809))

- Update `invokers-polyfill` to 1.0.3 ([#4784](https://github.com/digdir/designsystemet/pull/4784))

- **Tabs:** fix issue where `aria-controls` combined with `aria-selected` was not respected on initial render ([#4821](https://github.com/digdir/designsystemet/pull/4821))

- update dependencies to new major version: ([#4816](https://github.com/digdir/designsystemet/pull/4816))
  - @u-elements/u-combobox to 2.0.4
  - @u-elements/u-datalist to 2.0.1

- **Suggestion:** fix to ensure input has role `combobox` (not `textbox`) on first render. ([#4816](https://github.com/digdir/designsystemet/pull/4816))

- Update npm non-major dependencies ([#4783](https://github.com/digdir/designsystemet/pull/4783))

## 1.13.3

### Patch Changes

- **Tabs:** Has improved synchronous rendering for easier snapshot testing ([#4745](https://github.com/digdir/designsystemet/pull/4745))

- **Field:** Now respects manually set `aria-invalid` attribute ([#4765](https://github.com/digdir/designsystemet/pull/4765))

## 1.13.2

### Patch Changes

- update npm non-major dependencies ([#4694](https://github.com/digdir/designsystemet/pull/4694))

- **Field**: `<ds-field>` should now respect existing `aria-describedby` and `aria-invalid` ([#4672](https://github.com/digdir/designsystemet/pull/4672))

- **Field:** No longer uses `CSS.supports` to play nice with Jest + JSDOM ([#4672](https://github.com/digdir/designsystemet/pull/4672))

- fixed some native keystrokes being ignored if readonly fields were focused ([#4672](https://github.com/digdir/designsystemet/pull/4672))

- Pin `@digdir` dependencies ([#4725](https://github.com/digdir/designsystemet/pull/4725))

- update npm non-major dependencies ([#4677](https://github.com/digdir/designsystemet/pull/4677))

- `invokers-polyfill` is now bundled inline as part of source files for better compatibility with Jest module resolving. ([#4672](https://github.com/digdir/designsystemet/pull/4672))

- update dependency `invokers-polyfill` to v1 ([#4683](https://github.com/digdir/designsystemet/pull/4683))

- Remove `@u-elements/u-progress` as a dependency ([#4736](https://github.com/digdir/designsystemet/pull/4736))

- **All components:** Renders instantly for easier test setup ([#4672](https://github.com/digdir/designsystemet/pull/4672))

- update dependency @u-elements/u-details to v1 ([#4734](https://github.com/digdir/designsystemet/pull/4734))

- **Field Counter:** Now includes fallback texts to support test environments without CSS ([#4727](https://github.com/digdir/designsystemet/pull/4727))

## 1.13.1

### Patch Changes

- update npm non-major dependencies ([`cc33a61`](https://github.com/digdir/designsystemet/commit/cc33a615610dfd3c5ca43070e0247924828244ee))

- update dependency rolldown to v1.0.0-rc.9 ([#4642](https://github.com/digdir/designsystemet/pull/4642))

- Fixed an issue in **tooltip** that caused delay on all touch interactions on iOS devices ([#4657](https://github.com/digdir/designsystemet/pull/4657))

- **dropdown:** selector only targeting direct children ([#4656](https://github.com/digdir/designsystemet/pull/4656))

- **popover**: stop positioning non-popovers. ([#4651](https://github.com/digdir/designsystemet/pull/4651))
  - This fixes an issue with nested `<dialog>`s in popovers

## 1.13.0

### Minor Changes

- Add individual exports ([#4565](https://github.com/digdir/designsystemet/pull/4565))

### Patch Changes

- Tooltip now supports being changed programmatically ([#4562](https://github.com/digdir/designsystemet/pull/4562))

- update npm non-major dependencie ([#4607](https://github.com/digdir/designsystemet/pull/4607))

- **toggle-group**: re-introduce support for disabled items ([#4618](https://github.com/digdir/designsystemet/pull/4618))

- Update dependency rolldown to v1.0.0-rc.7 ([#4606](https://github.com/digdir/designsystemet/pull/4606))

## 1.12.1

### Patch Changes

- **tooltip:** prevent errors when pressing esc before tooltip is mounted ([#4535](https://github.com/digdir/designsystemet/pull/4535))

- **field**: update counter when `data-limit` attribute changes ([#4535](https://github.com/digdir/designsystemet/pull/4535))

## 1.12.0

### Minor Changes

- New package with custom elements and observers for Designsystemet. ([#4409](https://github.com/digdir/designsystemet/pull/4409))

  | Custom elements    |
  | ------------------ |
  | `ds-breadcrumbs`   |
  | `ds-error-summary` |
  | `ds-field`         |
  | `ds-pagination`    |
  | `ds-suggestion`    |
  | `ds-tabs`          |
  | `ds-tablist`       |
  | `ds-tab`           |
  | `ds-tabpanel`      |

  | Observer                |                                                                             |
  | ----------------------- | --------------------------------------------------------------------------- |
  | `data-clickdelegatefor` | Used for delegating click event                                             |
  | `data-toggle-group`     | Used for adding arrow navigation plus Enter-key support                     |
  | `data-tooltip`          | Used for adding tooltip text on element                                     |
  | `readonly`              | Used for fixing `readonly` support on `select` and `input` elements         |
  | `popover`               | Event listnener on `popovertarget` for placement of `ds-floating` elements. |

  | Polyfill                 |                                                                                                                |
  | ------------------------ | -------------------------------------------------------------------------------------------------------------- |
  | `details` & `summary`    | Bugfix for Firefox.                                                                                            |
  | `dialog`                 | Support for [closedby="any"](https://developer.mozilla.org/en-US/docs/Web/API/HTMLDialogElement/closedBy#any). |
  | `command` & `commandfor` | Support for [invokers](https://www.npmjs.com/package/invokers-polyfill).                                       |

### Patch Changes

- update npm non-major dependencies ([#4517](https://github.com/digdir/designsystemet/pull/4517))

## 1.12.0

### Minor Changes

- New package with custom elements and observers for Designsystemet. ([#4409](https://github.com/digdir/designsystemet/pull/4409))

  | Custom elements    |
  | ------------------ |
  | `ds-breadcrumbs`   |
  | `ds-error-summary` |
  | `ds-field`         |
  | `ds-pagination`    |
  | `ds-suggestion`    |
  | `ds-tabs`          |
  | `ds-tablist`       |
  | `ds-tab`           |
  | `ds-tabpanel`      |

  | Observer                |                                                                             |
  | ----------------------- | --------------------------------------------------------------------------- |
  | `data-clickdelegatefor` | Used for delegating click event                                             |
  | `data-toggle-group`     | Used for adding arrow navigation plus Enter-key support                     |
  | `data-tooltip`          | Used for adding tooltip text on element                                     |
  | `readonly`              | Used for fixing `readonly` support on `select` and `input` elements         |
  | `popover`               | Event listnener on `popovertarget` for placement of `ds-floating` elements. |

  | Polyfill                 |                                                                                                                |
  | ------------------------ | -------------------------------------------------------------------------------------------------------------- |
  | `details` & `summary`    | Bugfix for Firefox.                                                                                            |
  | `dialog`                 | Support for [closedby="any"](https://developer.mozilla.org/en-US/docs/Web/API/HTMLDialogElement/closedBy#any). |
  | `command` & `commandfor` | Support for [invokers](https://www.npmjs.com/package/invokers-polyfill).                                       |

### Patch Changes

- update npm non-major dependencies ([#4517](https://github.com/digdir/designsystemet/pull/4517))
