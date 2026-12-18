# Change Log

## 1.26.1

### Patch Changes

- Update npm non-major dependencies. ([#5791](https://github.com/digdir/designsystemet/pull/5791))

## 1.26.0

### Patch Changes

- Update npm non-major dependencies ([#5749](https://github.com/digdir/designsystemet/pull/5749))

## 1.25.0

### Patch Changes

- Update npm non-major dependencies ([#5680](https://github.com/digdir/designsystemet/pull/5680))

- Update npm non-major dependencies ([#5713](https://github.com/digdir/designsystemet/pull/5713))

## 1.24.1

### Patch Changes

- **Typography:** Font sizes in the Small and Large size modes now match code. Headings change the most: they get bigger in Small and smaller in Large. Medium does not change. ([#5609](https://github.com/digdir/designsystemet/issues/5609)) (thanks @ssb-cgn) ([#5647](https://github.com/digdir/designsystemet/pull/5647))

  | Variable | Small | Large |
  |---|---|---|
  | `font-size/1` | 11 → 11 | 13 → 14 |
  | `font-size/2` | 13 → 12 | 16 → 16 |
  | `font-size/3` | 14 → 14 | 18 → 19 |
  | `font-size/4` | 16 → 16 | 21 → 21 |
  | `font-size/5` | 18 → 19 | 24 → 25 |
  | `font-size/6` | 21 → 21 | 30 → 28 |
  | `font-size/7` | 24 → 27 | 36 → 35 |
  | `font-size/8` | 30 → 32 | 48 → 42 |
  | `font-size/9` | 36 → 43 | 60 → 56 |
  | `font-size/10` | 48 → 53 | 72 → 70 |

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

- **config**: A theme with exactly three colors named `main`, `support` and `neutral` is no longer mistaken for the old color categories and migrated. ([#5633](https://github.com/digdir/designsystemet/pull/5633))

- Update npm non-major dependencies ([#5613](https://github.com/digdir/designsystemet/pull/5613))

- `base-contrast-default` is now chosen so it has enough contrast against both `base-default` and `base-hover`, not only `base-default`. Some mid-tone colors get black instead of white, mostly in dark mode, and `base-contrast-subtle` follows the same direction. ([#5623](https://github.com/digdir/designsystemet/pull/5623))

- **config**: Color names can no longer start or end with a hyphen, or have two hyphens in a row. Names like `-brand`, `brand-` and `brand--2` are rejected; `brand-2` is still valid. ([#5633](https://github.com/digdir/designsystemet/pull/5633))

## 1.24.0

### Minor Changes

- New `types` output for generating TypeScript declarations for your theme's colors (`types.d.ts`). The `css` output no longer creates type declarations by default, so add `"types"` to `output` to get them. ([#5444](https://github.com/digdir/designsystemet/pull/5444))

- **CLI:** New `output` field for choosing what the CLI creates. It defaults to `["css"]`. Each output is saved in a default folder, which you can change with `dir`: ([#5416](https://github.com/digdir/designsystemet/pull/5416))
  - `"css"`: CSS, in `designsystemet`
  - `"types"`: type declarations, in `designsystemet`
  - `"design-tokens"`: design tokens, in `designsystemet/design-tokens`
- **CLI:** Set `cleanDir` to `true` on an output in the new `output` field to delete the files in its `dir` before generating files. `cleanDir` is `false` by default, like `clean`. Design tokens that are built from (`tokensDir`), and folders of outputs with `cleanDir: false`, are kept when they are inside a cleaned folder. Before deleting anything, the CLI stops with an error if a cleaned folder contains the config file, is one of those folders, is a symlink, or has a symlink on the way to one of them or to another output. ([#5416](https://github.com/digdir/designsystemet/pull/5416))

- New `tailwind` option on the `css` output. Set this to the desired Tailwind version to generate `<theme>.tailwind.css`. Defaults to `false`, which does not generate a Tailwind file. ([#5438](https://github.com/digdir/designsystemet/pull/5438))
  - `"v3"` generates the same file as before.
  - `"v4"` uses `@theme inline`, so Tailwind utilities reference the `--ds-*` variables directly and `data-color`, `data-color-scheme` and `data-size` also apply to them, at any depth in the DOM.

### Patch Changes

- Fix `<theme>.tailwind.css` missing variables `--text-sm`, `--text-md` and `--text-lg`, mapped to the body font sizes. Generate a new theme file to get the updated fixed file. ([#5451](https://github.com/digdir/designsystemet/pull/5451))

- **Deprecated:** Commands `token create` and `token build`. Use `designsystemet` with new `output` field in `designsystemet.config.json` to configure outputs. ([#5416](https://github.com/digdir/designsystemet/pull/5416))

- Deprecated unused design token `link.color.visited`, CSS custom property `--ds-link-color-visited` and config option `overrides.linkVisited`. To style visited links, style `.ds-link:visited` instead. ([#5574](https://github.com/digdir/designsystemet/pull/5574))

- Replace `fast-glob` with Node's built-in `fs.glob` in CSS migrations. Thanks @wfeiring ([#5505](https://github.com/digdir/designsystemet/pull/5505))

- Update npm non-major dependencies ([#5506](https://github.com/digdir/designsystemet/pull/5506))

- Update npm non-major dependencies ([#5479](https://github.com/digdir/designsystemet/pull/5479))

- Update npm non-major dependencies ([#5553](https://github.com/digdir/designsystemet/pull/5553))

- Update npm non-major dependencies ([#5588](https://github.com/digdir/designsystemet/pull/5588))

- Update npm non-major dependencies ([#5521](https://github.com/digdir/designsystemet/pull/5521))

- **Deprecated:** `outDir` and `clean` are deprecated in the Config schema, and replaced by `output[].dir` and `output[].cleanDir` for the respective output type. ([#5416](https://github.com/digdir/designsystemet/pull/5416))

- **CLI:** The config file (`designsystemet.config.json`), including `typography`, is no longer experimental. Future changes to the config schema follow semver and come with automatic migrations. ([#5597](https://github.com/digdir/designsystemet/pull/5597))

- **Tailwind:** Sets CSS `@layer` in `<theme>.tailwind.css` for easier usage ([#5570](https://github.com/digdir/designsystemet/pull/5570))

- Add banner about usage to generated CSS theme and tailwind files. ([#5570](https://github.com/digdir/designsystemet/pull/5570))

## 1.23.0

### Patch Changes

- **CLI:** Generated theme CSS now includes forced-colors support for high contrast mode. ([#5403](https://github.com/digdir/designsystemet/pull/5403))

- Update npm non-major dependencies ([#5373](https://github.com/digdir/designsystemet/pull/5373))

- **CLI** Remove internal functions that were exposed by default. ([#5410](https://github.com/digdir/designsystemet/pull/5410))

- **cli**: Color names in `themes.<theme>.colors` are now validated and may only contain lowercase letters (a-z), digits (0-9) and hyphens (-), matching the names produced by the theme builder. ([#5357](https://github.com/digdir/designsystemet/pull/5357))

## 1.22.0

No changes in this release.

## 1.21.1

### Patch Changes

- Update npm non-major dependencies ([#5334](https://github.com/digdir/designsystemet/pull/5334)) by [@renovate](https://github.com/apps/renovate)

- Update npm non-major dependencies ([#5302](https://github.com/digdir/designsystemet/pull/5302)) by [@renovate](https://github.com/apps/renovate)
- Updated dependencies []:
  - @digdir/designsystemet-types@1.21.1

## 1.21.0

### Patch Changes

- fix color generation for severity colors defined in `colors` which were previously ignored. ([#5239](https://github.com/digdir/designsystemet/pull/5239))

- Update npm non-major dependencies ([#5276](https://github.com/digdir/designsystemet/pull/5276)) by [@renovate](https://github.com/apps/renovate)

- Updated dependencies []:
  - @digdir/designsystemet-types@1.21.0

## 1.20.1

### Patch Changes

- Updated dependencies []:
  - @digdir/designsystemet-types@1.20.1

## 1.20.0

### Patch Changes

- Reduce minimum required node version to `>=22.0.0`. ([#5165](https://github.com/digdir/designsystemet/pull/5165))

- Update npm non-major dependencies ([#5174](https://github.com/digdir/designsystemet/pull/5174))

- Bump minimum required Node.js version to `>=22.12.0` as required by `commander`. ([#5212](https://github.com/digdir/designsystemet/pull/5212))

- Change url for config schema on www.designsystemet.no, from `cli` to `config` to better reflect which file the schema is for. ([#5211](https://github.com/digdir/designsystemet/pull/5211))
  ```json
  "$schema": "https://designsystemet.no/schemas/config/[VERSION].json"
  ```
- Updated dependencies []:
  - @digdir/designsystemet-types@1.20.0

## 1.19.1

### Patch Changes

- Updated dependencies []:
  - @digdir/designsystemet-types@1.19.1

## 1.19.0

### Minor Changes

- **cli**: Add support for JSONC config files. Config files may now contain comments and trailing commas, and a `designsystemet.config.jsonc` file is auto-detected in addition to `designsystemet.config.json`. ([#5051](https://github.com/digdir/designsystemet/pull/5051))

### Patch Changes

- Update dependency tsdown to v0.22.14 ([#5102](https://github.com/digdir/designsystemet/pull/5102))

- Update npm non-major dependencies ([#5122](https://github.com/digdir/designsystemet/pull/5122))

- fixed missing types error that might occur for `@tokens-studio/types`. ([#5061](https://github.com/digdir/designsystemet/pull/5061))

- Update dependency colorjs.io to ^0.7.1 ([#5121](https://github.com/digdir/designsystemet/pull/5121))

- Update dependency colorjs.io to ^0.7.0 ([#5108](https://github.com/digdir/designsystemet/pull/5108))

- Reduced package size by removing unintended declaration map files being generated. ([#5065](https://github.com/digdir/designsystemet/pull/5065))

- Clarified error message when different theme colors are detected ([#5068](https://github.com/digdir/designsystemet/pull/5068))

- New exports for internal use (not documented). ([#5068](https://github.com/digdir/designsystemet/pull/5068))

- Update npm non-major dependencies ([#5136](https://github.com/digdir/designsystemet/pull/5136))

- **Tailwind:** `--experimental-tailwind` now also generates `--shadow-*` and `--opacity-disabled` config ([#5139](https://github.com/digdir/designsystemet/pull/5139))

- `typography` and `borderRadius` are no longer required in the config file. If omitted, defaults will be used: `typography.fontFamily = "Inter"` and `borderRadius = 4`. ([#5099](https://github.com/digdir/designsystemet/pull/5099))

- Update npm non-major dependencies ([#5057](https://github.com/digdir/designsystemet/pull/5057))

- - add option `-v` and `--version` for display version number. ([#5098](https://github.com/digdir/designsystemet/pull/5098))
  - add option `-h` and `--help` for display help.

- Update npm non-major dependencies ([#5103](https://github.com/digdir/designsystemet/pull/5103))

- Update dependency colorjs.io to ^0.7.1 ([#5121](https://github.com/digdir/designsystemet/pull/5121))

- Updated dependencies []:
  - @digdir/designsystemet-types@1.19.0

## 1.18.0

### Patch Changes

- Now correctly creates CSS variables when color name has hyphen ([#5044](https://github.com/digdir/designsystemet/pull/5044))

- Updated dependencies []:
  - @digdir/designsystemet-types@1.18.0

## 1.17.0

### Minor Changes

- Removed color categories `main` and `support`. All colors are now defined in config file under `themes.<name>.colors` (just like neutral). ([#4917](https://github.com/digdir/designsystemet/pull/4917))

- Remove `UNSAFE_COLOR_GROUPS` env variable as its no longer relevant ([#4917](https://github.com/digdir/designsystemet/pull/4917))

- Added support for auto-migrations which checks files and prompts users about needed migrations. ([#4917](https://github.com/digdir/designsystemet/pull/4917))

### Patch Changes

- Increased minimum required `node` version 24.16.0. ([#4917](https://github.com/digdir/designsystemet/pull/4917))

- Updated dependencies []:
  - @digdir/designsystemet-types@1.17.0

## 1.16.1

### Patch Changes

- fix(deps): update npm non-major dependencies ([#4945](https://github.com/digdir/designsystemet/pull/4945))

- Updated dependencies []:
  - @digdir/designsystemet-types@1.16.1

## 1.16.0

### Patch Changes

- Updated dependencies []:
  - @digdir/designsystemet-types@1.16.0

## 1.15.0

### Patch Changes

- Update npm non-major dependencies ([#4889](https://github.com/digdir/designsystemet/pull/4889))

- Add deprecation warning for cli options `--main-colors`, `--support-colors`, `--neutral-color`, `--font-family`, `--border-radius` and `--theme`. Use JSON config file instead. ([#4912](https://github.com/digdir/designsystemet/pull/4912))

- Update npm non-major dependencies ([#4910](https://github.com/digdir/designsystemet/pull/4910))

- Updated dependencies []:
  - @digdir/designsystemet-types@1.15.0

## 1.14.0

### Patch Changes

- Update npm non-major dependencies ([#4809](https://github.com/digdir/designsystemet/pull/4809))

- Update npm non-major dependencies ([#4859](https://github.com/digdir/designsystemet/pull/4859))

- Update npm non-major dependencies ([#4783](https://github.com/digdir/designsystemet/pull/4783))

- Updated dependencies []:
  - @digdir/designsystemet-types@1.14.0

## 1.13.3

### Patch Changes

- Remove included `/configs` files that were used internally ([#4763](https://github.com/digdir/designsystemet/pull/4763))

- Updated dependencies []:
  - @digdir/designsystemet-types@1.13.3

## 1.13.2

### Patch Changes

- update npm non-major dependencies ([#4694](https://github.com/digdir/designsystemet/pull/4694))

- Pin `@digdir` dependencies ([#4725](https://github.com/digdir/designsystemet/pull/4725))

- update npm non-major dependencies ([#4677](https://github.com/digdir/designsystemet/pull/4677))

- update npm non-major dependencies ([#4668](https://github.com/digdir/designsystemet/pull/4668))

- Updated dependencies []:
  - @digdir/designsystemet-types@1.13.2

## 1.13.1

### Patch Changes

- fix: add missing references for token sync in Figma ([#4659](https://github.com/digdir/designsystemet/pull/4659))

- Updated dependencies []:
  - @digdir/designsystemet-types@1.13.1

## 1.13.0

### Patch Changes

- update npm non-major dependencie ([#4607](https://github.com/digdir/designsystemet/pull/4607))

- update npm non-major dependencies ([#4548](https://github.com/digdir/designsystemet/pull/4548))

- update npm non-major dependencies ([#4573](https://github.com/digdir/designsystemet/pull/4573))

- Updated dependencies []:
  - @digdir/designsystemet-types@1.13.0

## 1.12.1

### Patch Changes

- Updated dependencies []:
  - @digdir/designsystemet-types@1.12.1

## 1.12.0

### Patch Changes

- update npm non-major dependencies ([#4517](https://github.com/digdir/designsystemet/pull/4517))

- update npm non-major dependencies ([#4497](https://github.com/digdir/designsystemet/pull/4497))

- Updated dependencies []:
  - @digdir/designsystemet-types@1.12.0

## 1.11.1

### Patch Changes

- update npm non-major dependencies ([#4469](https://github.com/digdir/designsystemet/pull/4469))

- update dependency colorjs.io to ^0.6.1 ([#4422](https://github.com/digdir/designsystemet/pull/4422))

- update npm non-major dependencies ([#4445](https://github.com/digdir/designsystemet/pull/4445))

- update npm non-major dependencies ([#4423](https://github.com/digdir/designsystemet/pull/4423))

- Updated dependencies []:
  - @digdir/designsystemet-types@1.11.1

## 1.11.0

### Minor Changes

- **Version `1.10.0` was released by accident, and we are skipping to `1.11.0`** ([#4392](https://github.com/digdir/designsystemet/pull/4392))
  - Version `1.10.0` is deprecated on npm, and not accessible on Github. Use `1.11.0` or newer.

### Patch Changes

- update npm non-major dependencies ([#4373](https://github.com/digdir/designsystemet/pull/4373))

- Update dependency zod-validation-error to v5 ([#4401](https://github.com/digdir/designsystemet/pull/4401))

- Update dependency colorjs.io to ^0.6.0 ([#4372](https://github.com/digdir/designsystemet/pull/4372))

- Remove `change-case` as dependency ([#4343](https://github.com/digdir/designsystemet/pull/4343))

- Update `@types/node` to `24.10.7` ([#4396](https://github.com/digdir/designsystemet/pull/4396))
  - This does not affect the node versions we support

- update npm non-major dependencies ([#4336](https://github.com/digdir/designsystemet/pull/4336))

- update npm non-major dependencies ([#4398](https://github.com/digdir/designsystemet/pull/4398))

- Update npm non-major dependencies ([#4347](https://github.com/digdir/designsystemet/pull/4347))

- Updated dependencies [[`4d48a81`](https://github.com/digdir/designsystemet/commit/4d48a815c67114f4ff3d102b7b271a343cd491c4)]:
  - @digdir/designsystemet-types@1.11.0

## 1.9.0

### Minor Changes

- Add ability to override focus colors from config: ([#4320](https://github.com/digdir/designsystemet/pull/4320))

  ```json
  {
    "overrides": {
      "focus": {
        "inner": { "light": "HEX", "dark": "HEX" },
        "outer": { "light": "HEX", "dark": "HEX" }
      }
    }
  }
  ```

  This comes with a change to you design tokens, where focus colors are now on the theme layer.
  Make sure you rebuild your tokens: `npx @digdir/designsystemet tokens create <options> --clean`

### Patch Changes

- Update `@tokens-studio/sd-transforms` to `2.0.3` ([#4315](https://github.com/digdir/designsystemet/pull/4315))

- Updated dependencies []:
  - @digdir/designsystemet-types@1.9.0

## 1.8.0

### Minor Changes

- Move submodule `@digdir/designsystemet/types` to a new package `@digdir/designsystemet-types` and change all references. ([#4241](https://github.com/digdir/designsystemet/pull/4241))

  After re-running `tokens build` downstream, this removes transitive dependencies on runtime dependencies on CLI tools like `commander` and `style-dictionary` which are never used in runtime, but are required for the CLI to function. It also makes code which doesn't use the CLI unaffected by our node version limitations (currently >= 22 due to `style-dictionary`).

  `@digdir/designsystemet/types` is preserved for now as a deprecated re-export of `@digdir/designsystemet-types` to avoid breaking people's builds.

### Patch Changes

- Update npm non-major dependencies ([#4275](https://github.com/digdir/designsystemet/pull/4275))

- Update npm non-major dependencies ([#4242](https://github.com/digdir/designsystemet/pull/4242))

- Update npm non-major dependencies ([#4262](https://github.com/digdir/designsystemet/pull/4262))

- Update dependency @tokens-studio/sd-transforms to v2 ([#4271](https://github.com/digdir/designsystemet/pull/4271))

- Updated dependencies [[`c2faf2e`](https://github.com/digdir/designsystemet/commit/c2faf2ee545628ca03fef0409c7b5811edd22d74)]:
  - @digdir/designsystemet-types@1.8.0

## 1.7.3

## 1.7.2

### Patch Changes

- Add option to override `linkVisited` color in config: ([#4182](https://github.com/digdir/designsystemet/pull/4182))

  ```json
  "theme": {
    "overrides": {
      "linkVisited": {
        "light": "#ff1234",
        "dark": "#1234ff"
      }
    }
  }
  ```

- New command that lets you generate a config file from your design tokens: ([#4207](https://github.com/digdir/designsystemet/pull/4207))
  `npx @digdir/designsystemet generate-config-from-tokens --dir <path to design tokens>`
  - This command does not include any overrides you may have done.

- Update npm non-major dependencies ([#4193](https://github.com/digdir/designsystemet/pull/4193))

- Update npm non-major dependencies ([#4214](https://github.com/digdir/designsystemet/pull/4214))

- For your config file, you can now get the schema file from designsystemet.no ([#4195](https://github.com/digdir/designsystemet/pull/4195))
  ```json
  "$schema": "https://designsystemet.no/schemas/cli/[VERSION].json"
  ```

## 1.7.1

## 1.7.0

### Minor Changes

- Restructure design tokens: ([#4105](https://github.com/digdir/designsystemet/pull/4105))
  - Removes `primitives/modes/color-scheme/[dark/light]/global.json`
  - Removes global colors (red, green, blue, orange, purple)
  - Moved severity colors directly to your theme file
  - `"link.color.visited"` now references `"$value": "color.link.visited"` from your theme file

  Make sure to regenerate your design tokens: `npx @digdir/designsystemet tokens create <options> --clean`

### Patch Changes

- Update npm non-major dependencies ([#4147](https://github.com/digdir/designsystemet/pull/4147))

- Export zod schema and type for config file: ([#4170](https://github.com/digdir/designsystemet/pull/4170))
  - `configSchema`
  - `type ConfigSchema`

- Add option override severity colors from config. ([#4105](https://github.com/digdir/designsystemet/pull/4105))
  You can override the base-hexcode, as well as individual steps:

  ```json
  "theme": {
    "overrides": {
      "colors": {
        "danger": {
          "background-default": {
            "light": "#0000ff",
            "dark": "#0000ff"
          }
        }
      },
      "severity": {
        "danger": "#ff00ff"
      }
    }
  }
  ```

- Update npm non-major dependencies ([#4167](https://github.com/digdir/designsystemet/pull/4167))

- Update dependency ramda to ^0.32.0 ([#4146](https://github.com/digdir/designsystemet/pull/4146))

## 1.6.1

### Patch Changes

- Update npm non-major dependencies ([#4129](https://github.com/digdir/designsystemet/pull/4129))

- Update npm non-major dependencies ([#4110](https://github.com/digdir/designsystemet/pull/4110))

## 1.6.0

### Patch Changes

- Add possiblity to override colors in config: ([#4073](https://github.com/digdir/designsystemet/pull/4073))

  ```json
  {
    "theme": {
      "overrides": {
        "colors": {
          "dominant": {
            "background-default": {
              "light": "#ff0000",
              "dark": "#000fff"
            },
            "background-tinted": {
              "light": "#f0ff00",
              "dark": "#ff00ff"
            }
          }
        }
      }
    }
  }
  ```

- Font size variables are now rounded to the nearest pixel. This affects size modes "sm" and "lg", which had subpixel values after v1.5.0. ([#4070](https://github.com/digdir/designsystemet/pull/4070))

- Update npm non-major dependencies ([#4093](https://github.com/digdir/designsystemet/pull/4093))

- Update supported engines. Now supports node `>=20 <25` ([#3925](https://github.com/digdir/designsystemet/pull/3925))

## 1.5.1

### Patch Changes

- Update dependency @types/ramda to ^0.31.1 ([#4060](https://github.com/digdir/designsystemet/pull/4060))

## 1.5.0

### Minor Changes

- Sizing and size modes have been reimplemented align code and Figma implementations, and to support setting size mode in css queries. ([#3866](https://github.com/digdir/designsystemet/pull/3866))

  `--ds-size-*` variables are now independent of the element's font size, and only depend on the size mode, which aligns the code implementation with how the modes already worked in Figma. **Important**: This will have a large visual impact on existing code where size variables have been used to style Heading elements (e.g. margin).

  Read [Sizes in code](https://www.designsystemet.no/en/fundamentals/code/sizes) for info on how size modes work after these changes.

### Patch Changes

- Update npm non-major dependencies ([#4039](https://github.com/digdir/designsystemet/pull/4039))

## 1.4.0

### Patch Changes

- Update npm non-major dependencies ([#3989](https://github.com/digdir/designsystemet/pull/3989))

- Update npm non-major dependencies ([#4014](https://github.com/digdir/designsystemet/pull/4014))

## 1.3.0

### Minor Changes

- Renamed $designsystemet.json to $designsystemet.jsonc so token-studio ignores the file ([#3970](https://github.com/digdir/designsystemet/pull/3970))

### Patch Changes

- Update npm non-major dependencies ([#3973](https://github.com/digdir/designsystemet/pull/3973))

## 1.2.0

### Patch Changes

- Update npm non-major dependencies ([#3923](https://github.com/digdir/designsystemet/pull/3923))

- Replace `chalk` with `picocolors` ([#3910](https://github.com/digdir/designsystemet/pull/3910))

## 1.1.10

### Patch Changes

- Update dependency zod-validation-error to v4 ([#3897](https://github.com/digdir/designsystemet/pull/3897))

- update dependency @types/ramda to ^0.31.0 ([#3922](https://github.com/digdir/designsystemet/pull/3922))

- Update dependency zod to v4 ([#3896](https://github.com/digdir/designsystemet/pull/3896))

- Updated non-major dependencies ([#3890](https://github.com/digdir/designsystemet/pull/3890))

- Updated non-major dependencies ([#3894](https://github.com/digdir/designsystemet/pull/3894))

## 1.1.9

## 1.1.8

### Patch Changes

- Add typings for `ColorScheme` (used for `data-color-scheme`) ([#3879](https://github.com/digdir/designsystemet/pull/3879))

## 1.1.7

## 1.1.6

### Patch Changes

- Added new type declaration files for theme types when building tokens; `types.d.ts`. **_Use this instead of `colors.d.ts`._** ([#3837](https://github.com/digdir/designsystemet/pull/3837))

- Deprecate `colors.d.ts` from `tokens build`. Replaced by `types.d.ts`. ([#3837](https://github.com/digdir/designsystemet/pull/3837))

- Updated non-major dependencies ([#3868](https://github.com/digdir/designsystemet/pull/3868))

- Add new export for augmented theme types; `@digdir/designsystemet/types`. ([#3837](https://github.com/digdir/designsystemet/pull/3837))
  Use this with generated theme declaration file for types for your theme.

## 1.1.5

## 1.1.4

### Patch Changes

- Updated non-major dependencies ([#3803](https://github.com/digdir/designsystemet/pull/3803))

- Fixed type declaration producing invalid syntax when a color name includes hyphens ([#3802](https://github.com/digdir/designsystemet/pull/3802))

- fix: letter-spacing now uses `em` unit instead of invalid percentage unit ([#3759](https://github.com/digdir/designsystemet/pull/3759))
  - **Note:** Users should run `npx @digdir/designsystemet@latest tokens build <options>` to rebuild css-variables with now valid letter-spacing. This will result in a slight visual change in the typography.

- Removed non-working `--preview` option ([#3758](https://github.com/digdir/designsystemet/pull/3758))

- Updated non-major dependencies ([#3838](https://github.com/digdir/designsystemet/pull/3838))

## 1.1.3

## 1.1.2

## 1.1.1

### Patch Changes

- Updated non-major dependencies ([#3774](https://github.com/digdir/designsystemet/pull/3774))

- Fix zod schema error when creating tokens from config file ([#3774](https://github.com/digdir/designsystemet/pull/3774))

## 1.1.0

### Patch Changes

- Update dependency `@commander-js/extra-typings` to v14 ([#3734](https://github.com/digdir/designsystemet/pull/3734))

- Add experimental option to generate Tailwind config. ([#3710](https://github.com/digdir/designsystemet/pull/3710))
  Use `--experimental-tailwind` when running `tokens build` to generate.

- Round `--ds-size-*` CSS variables by 1px instead of by 0.0625rem. With the ([#3681](https://github.com/digdir/designsystemet/pull/3681))
  default root font size (16px) the result is the same, but if the user has
  changed the browser's font size we now avoid fractional pixels.

- Remove unused dependencies ([#3737](https://github.com/digdir/designsystemet/pull/3737))

- Updated non-major dependencies ([#3696](https://github.com/digdir/designsystemet/pull/3696))

- Updated non-major dependencies ([#3732](https://github.com/digdir/designsystemet/pull/3732))

## 1.0.8

## 1.0.7

### Patch Changes

- Updated non-major dependencies ([#3594](https://github.com/digdir/designsystemet/pull/3594))

- Updated non-major dependencies ([#3630](https://github.com/digdir/designsystemet/pull/3630))

- Updated non-major dependencies ([#3656](https://github.com/digdir/designsystemet/pull/3656))

- Remove outdated `@layer` definition in generated theme file ([#3551](https://github.com/digdir/designsystemet/pull/3551))

- Update zod to v4 ([#3639](https://github.com/digdir/designsystemet/pull/3639))

## 1.0.6

### Patch Changes

- Added `convertColor` and `getLuminanceFromColor` functions ([#3512](https://github.com/digdir/designsystemet/pull/3512))

- Updated non-major dependencies ([#3514](https://github.com/digdir/designsystemet/pull/3514))

- Added colorjs.io as dependency ([#3512](https://github.com/digdir/designsystemet/pull/3512))

## 1.0.5

### Patch Changes

- Fix empty theme file being built when no `support-color` were defined ([#3511](https://github.com/digdir/designsystemet/pull/3511))

- Add design-token version to metadata in built theme file ([#3510](https://github.com/digdir/designsystemet/pull/3510))

## 1.0.4

### Patch Changes

- Remove incomplete `react-beta-to-v1` migration. ([#3495](https://github.com/digdir/designsystemet/pull/3495))

- Improved `tokens build` console log and when files are written to disk ([#3338](https://github.com/digdir/designsystemet/pull/3338))

- Updated metadata in theme file ([#3479](https://github.com/digdir/designsystemet/pull/3479))

- Add file (`$designsystemet.json`) with metadata for `tokens create` ([#3498](https://github.com/digdir/designsystemet/pull/3498))

- Refactored `tokens build` and `create` code to support future features ([#3338](https://github.com/digdir/designsystemet/pull/3338))

- Updated non-major dependencies ([#3351](https://github.com/digdir/designsystemet/pull/3351))

- Remove individual theme CSS files from `tokens build`. ([#3475](https://github.com/digdir/designsystemet/pull/3475))

- `tokens build` should no longer pick up unwanted CSS files when making single theme file ([#3338](https://github.com/digdir/designsystemet/pull/3338))

## 1.0.3

### Patch Changes

- Fix `data-color` and `data-color-scheme` used on the same element not working in some browsers ([#3354](https://github.com/digdir/designsystemet/pull/3354))

- Dark mode color adjustments ([#3386](https://github.com/digdir/designsystemet/pull/3386))
  - Reduced the saturation of the colors in dark mode by about 50%.
  - Made the background- and surface colors a bit darker.
  - Made the text-default color a bit brighter for better contrast.

- General color adjustments ([#3386](https://github.com/digdir/designsystemet/pull/3386))
  - Changed the luminance of border-default to work on top of surface-hover with 3:1 contrast.
  - Changed the luminance of text-subtle and border-strong to work on top of surface-hover with 4.5:1 contrast.

## 1.0.2

### Patch Changes

- Improve build for built in colors. ([#3247](https://github.com/digdir/designsystemet/pull/3247))

- Fix missing `--ds-color-surface-default` for colors `danger`, `warning`, `info`, `success` and `neutral`. ([#3247](https://github.com/digdir/designsystemet/pull/3247))

## 1.0.1

## 1.0.0

### Major Changes

- 🎉 Version 1.0 of Designsystemet! 🎉 ([#3290](https://github.com/digdir/designsystemet/pull/3290))

  We are excited to announce the release of Version 1.0 of Designsystemet! This marks a significant milestone as we establish a solid foundation for future development. 🚀

## 0.101.0

### Patch Changes

- **tokens**: Renamed `font.family` to `font-family` ([#3264](https://github.com/digdir/designsystemet/pull/3264))

- **tokens**: `extra-bold` token should now have correct value according to Token Studio ([#3264](https://github.com/digdir/designsystemet/pull/3264))

- **tokens**: Added `font-weight` to token name for fontWeight tokens (e.g. `font-weight.medium`) ([#3264](https://github.com/digdir/designsystemet/pull/3264))

- Removed `--ds-global` colors from tokens build ([#3250](https://github.com/digdir/designsystemet/pull/3250))

- Some options supplied to the CLI were being overridden by their default values ([#3267](https://github.com/digdir/designsystemet/pull/3267))

- Added `--ds-link-color-visited` for styling visited links ([#3250](https://github.com/digdir/designsystemet/pull/3250))

## 0.100.52

### Patch Changes

- Invalidate system colors as color names (success, danger, warning, info, blue, green, orange, red, purple) ([#3228](https://github.com/digdir/designsystemet/pull/3228))

## 0.100.52-next.0

### Patch Changes

- Invalidate system colors as color names (success, danger, warning, info, blue, green, orange, red, purple) ([#3194](https://github.com/digdir/designsystemet/pull/3194))

## 0.100.51

- 2d1da9a: Testing snapshot release
- 10e7b55: Fix wrong base default color beeing set by the themebuilder
- 0f7418e: Added token `border-width-focus`
- 882c206: Create & build tokens correctly if support-color is missing
- 418b31a: chore: Fix rollup build warnings for react package
- 482f765: Renamed background, surface and contrast color tokens and CSS variables
- b9c5deb: Fix design-token warning contrast color reference
- 58724b7: tokens: fix wrong reference for focus color.
- a42f6f7: refactor: Changed border-radius token to dimension type
- a9f0528: refactor: single CSS file for theme
- d146fbe: `clean` should only run once during `tokens create` when multiple themes are defined using config file
- c25920a: Add JSON schema for CLI config file, which enables editor hints. To use it, do something like this:
  ```jsonc
  {
    "$schema": "node_modules/@digdir/designsystemet/dist/config.schema.json",
    // ...config options here...
  }
  ```
- d679d0c: fix: Correct name on Figma collection for color schemes
- bcd50d9: cli: better error messages for wrong or missing options
- cc236ab: Changed name of Tokens Studio theme "Mode" to "Color scheme", and updated the path in the token structure from `primitives/modes/colors` to `primitives/modes/color-scheme`
- 957d418: Increased lightness of global `orange` color
- 3109699: Add json config file support for `tokens create`
- 2f94b73: Added option dry run using `--dry` on `tokens create` & `tokens build`
- 24d8f90: Update init script to new design-tokens format
- 0f7418e: Removed token `border-width-highlight`
- 38a0843: **fix(cli)**: 🚑 include missing build files for designsystemet bin
- 482f765: Added migration for color tokens renaming. Run `designsystemet migrate css-renames-next48-to-next49 --glob "./**/*.css"`
- 2f94b73: `tokens create` now writes by default
- 7ed2b22: Disable contrast color-scheme in tokens create script
- 188bd19: CLI: `tokens build` command now generates a `colors.d.ts` file which enables type safety for the `data-color` attribute when included in your `tsconfig.json`. The `@digdir/designsystemet-theme` package has been updated to include types for those themes.
- e6325af: fix: Export correct types for color
- 58724b7: Changed focus color to use neutral instead of accent color
- dc6ab52: Rename `data-ds-typography` to `data-typography`
- 1a37354: Renamed color step `contrast-1` to `16`
- 7115f38: Removed predefined `accent` variables added during `tokens build`. Use `data-color` or generated named color variables instead.
- 0f7418e: Reduced `font-size` scale by one, from 11 to 10. All sizes above and including `font-size-2` have shifted down size by one
- 1a37354: Added new step to color scale, now with a total of 16
- d146fbe: `typography` and `borderRadius` are now optional in config file
- db678d4: Removed `init` command. Use `tokens create` instead.
- 1767724: React components and css now support custom colors through the `data-color` attribute.

  **BREAKING CHANGE**: All React components that had a `color` prop have been changed to use `data-color`.

  All<sup>1</sup> css targeting `data-color` has been changed to work with all custom colors generated by the CLI.

  `Avatar`, `Badge`, `Button`, and `Link` use `--ds-color-accent-*`<sup>2</sup>, unless `data-color` is set directly on the element.

  For components that had a `color` prop, but defaulted to something other than `"accent"`, `data-color` must also be set directly on the element.

  All other components that defaulted to `"accent"`, or previously only existed in `"accent"` color, now support `data-color`. They will also inherit their color from the closest `data-color` attribute. If none is found, they use `--ds-color-accent-*`<sup>2</sup>.

  <sup>1</sup>: ...except `Alert`, which only supports `info`, `warning`, `danger` and `success` colors.
  <sup>2</sup>: If an `"accent"` color is not defined in the theme, the `--ds-color-accent-*` variables will point to the first `main-color`.

- cd1c607: New create tokens script with color options support
- 6998d4b: **BREAKING CHANGE**: The attribute / prop `data-ds-color-mode` has been renamed to `data-color-scheme`
- 347bb61: Rename config option from `--json` to `--config`
- f2b9922: chore: Reset `data-color` to degfault color when setting `data-color-scheme`
- 83e083b: Increased the luminance of the Surface Tinted color in light mode and made Surface Tinted stand out more against Surface Default in dark mode.
- 65c1d54: bump version
- 1a37354: Changed order for semantic color tokens in design-tokens
- a452813: CSS variables: `--ds-color-*-{1,2,...,13,contrast-1,contrast-2}`, which were generated from the `primitives` layer of design tokens, have been removed since they are always 1-to-1 with the semantic layer. Use the equivalent variables from the semantic layer instead

  Example, for the `neutral` scale:

  ```css
    var(--ds-color-neutral-background-default); /* instead of: var(--ds-color-neutral-1) */
    var(--ds-color-neutral-background-subtle);  /* instead of: var(--ds-color-neutral-2) */
    var(--ds-color-neutral-surface-default);    /* instead of: var(--ds-color-neutral-3) */
    var(--ds-color-neutral-surface-hover);      /* instead of: var(--ds-color-neutral-4) */
    var(--ds-color-neutral-surface-active);     /* instead of: var(--ds-color-neutral-5) */
    var(--ds-color-neutral-border-subtle);      /* instead of: var(--ds-color-neutral-6) */
    var(--ds-color-neutral-border-default);     /* instead of: var(--ds-color-neutral-7) */
    var(--ds-color-neutral-border-strong);      /* instead of: var(--ds-color-neutral-8) */
    var(--ds-color-neutral-base-default);       /* instead of: var(--ds-color-neutral-9) */
    var(--ds-color-neutral-base-hover);         /* instead of: var(--ds-color-neutral-10) */
    var(--ds-color-neutral-base-active);        /* instead of: var(--ds-color-neutral-11) */
    var(--ds-color-neutral-text-subtle);        /* instead of: var(--ds-color-neutral-12) */
    var(--ds-color-neutral-text-default);       /* instead of: var(--ds-color-neutral-13) */
    var(--ds-color-neutral-contrast-default);   /* instead of: var(--ds-color-neutral-contrast-1) */
    var(--ds-color-neutral-contrast-subtle);    /* instead of: var(--ds-color-neutral-contrast-2) */
  ```

  ...and similarly for `accent`, `brand1`, `brand2` and `brand3`.

- 829ec13: Update global colors
- 957d418: Changed `warning` colors to use global `orange`
- 1a37354: Renamed color step `contrast-2` to `15`
- f304115: CLI now supports creating themes with 1 or more "main" colors, a neutral color, and 1 or more "support" colors. The "main" and "support" colors can have arbitrary names. There can not be more than 4 colors of each category unless you're using Figma on the Enterprise plan, due to plan-based restrictions on the number of variable modes per collection.
- 9d54191: Moved typography based sizing formula to design-tokens
- 4ff02ff: **Feat**: New `clean` option for cleaning `outDir` before `tokens create/build`
- 48bd80e: Fix crash when running CLI command `tokens build`:
  - add --verbose option to `tokens build` for easier debugging
  - `tokens build` crashed when run on result of `tokens create`

  Update tokens template used by CLI command `tokens create`
  - removes `ingress`, renames `paragraph` to `body`, and adds `xl` size

- 9b6401b: Fix crash when running @digdir/designsystemet CLI due to differences in module resolution when used as a package
- 6959e9d: chore: Replace eslint with biomejs
- 019e723: fix: Export correct bin files
- f32f1fb: feat: Convert to W3C design token format
- 5f51c95: Implemented a more flexible system of semantic border-radius tokens.
- 2a3c4d3: Removed design-tokens `sizing` & `spacing`, use `size`.
- c3da81b: tokens build: fix invalid values in --ds-size calculations
- 9d54191: Support for building typography based sizing design-tokens
- f8eeb6c: outDir option was required, but it should have a default value
- 957d418: Removed global `yellow` color.
- 2f94b73: Changed `-w, --write` to `-o, --out-dir` on `tokens create` & `tokens build` for defining output dir
- f8986b8: chore: change default tokens build output folder
- 5fe5050: Make sure the internal order of sections in the CSS generated by the CLI is deterministic, to avoid unnecessary git diffs

## 0.100.51-next.52

### Patch Changes

- bump version ([`65c1d54`](https://github.com/digdir/designsystemet/commit/65c1d54deab3538f00f27746fefc07df181c2962))

## 1.0.0-next.51

## 1.0.0-next.50

## 1.0.0-next.49

### Minor Changes

- Added token `border-width-focus` ([#3138](https://github.com/digdir/designsystemet/pull/3138))

- Renamed background, surface and contrast color tokens and CSS variables ([#3053](https://github.com/digdir/designsystemet/pull/3053))

- Increased lightness of global `orange` color ([#3094](https://github.com/digdir/designsystemet/pull/3094))

- Removed token `border-width-highlight` ([#3138](https://github.com/digdir/designsystemet/pull/3138))

- Renamed color step `contrast-1` to `16` ([#2911](https://github.com/digdir/designsystemet/pull/2911))

- Reduced `font-size` scale by one, from 11 to 10. All sizes above and including `font-size-2` have shifted down size by one ([#3138](https://github.com/digdir/designsystemet/pull/3138))

- Added new step to color scale, now with a total of 16 ([#2911](https://github.com/digdir/designsystemet/pull/2911))

- Changed order for semantic color tokens in design-tokens ([#2911](https://github.com/digdir/designsystemet/pull/2911))

- Changed `warning` colors to use global `orange` ([#3094](https://github.com/digdir/designsystemet/pull/3094))

- Renamed color step `contrast-2` to `15` ([#2911](https://github.com/digdir/designsystemet/pull/2911))

- Removed global `yellow` color. ([#3094](https://github.com/digdir/designsystemet/pull/3094))

### Patch Changes

- `clean` should only run once during `tokens create` when multiple themes are defined using config file ([#3104](https://github.com/digdir/designsystemet/pull/3104))

- Added migration for color tokens renaming. Run `designsystemet migrate css-renames-next48-to-next49 --glob "./**/*.css"` ([#3053](https://github.com/digdir/designsystemet/pull/3053))

- `typography` and `borderRadius` are now optional in config file ([#3104](https://github.com/digdir/designsystemet/pull/3104))

- Increased the luminance of the Surface Tinted color in light mode and made Surface Tinted stand out more against Surface Default in dark mode. ([#3116](https://github.com/digdir/designsystemet/pull/3116))

## 1.0.0-next.48

### Minor Changes

- Rename config option from `--json` to `--config` ([#3012](https://github.com/digdir/designsystemet/pull/3012))

### Patch Changes

- Create & build tokens correctly if support-color is missing ([#3035](https://github.com/digdir/designsystemet/pull/3035))

- Removed predefined `accent` variables added during `tokens build`. Use `data-color` or generated named color variables instead. ([#3041](https://github.com/digdir/designsystemet/pull/3041))

## 1.0.0-next.47

### Minor Changes

- **Feat**: New `clean` option for cleaning `outDir` before `tokens create/build` ([#2999](https://github.com/digdir/designsystemet/pull/2999))

### Patch Changes

- **fix(cli)**: 🚑 include missing build files for designsystemet bin ([#3001](https://github.com/digdir/designsystemet/pull/3001))

## 1.0.0-next.46

### Minor Changes

- Add JSON schema for CLI config file, which enables editor hints. To use it, do something like this: ([#2972](https://github.com/digdir/designsystemet/pull/2972))

  ```jsonc
  {
    "$schema": "node_modules/@digdir/designsystemet/dist/config.schema.json",
    // ...config options here...
  }
  ```

- cli: better error messages for wrong or missing options ([#2970](https://github.com/digdir/designsystemet/pull/2970))

### Patch Changes

- tokens: fix wrong reference for focus color. ([#2989](https://github.com/digdir/designsystemet/pull/2989))

- refactor: Changed border-radius token to dimension type ([#2990](https://github.com/digdir/designsystemet/pull/2990))

- Add json config file support for `tokens create` ([#2847](https://github.com/digdir/designsystemet/pull/2847))

- Changed focus color to use neutral instead of accent color ([#2989](https://github.com/digdir/designsystemet/pull/2989))

- tokens build: fix invalid values in --ds-size calculations ([#2975](https://github.com/digdir/designsystemet/pull/2975))

- outDir option was required, but it should have a default value ([#2969](https://github.com/digdir/designsystemet/pull/2969))

## 1.0.0-next.45

### Minor Changes

- Fix wrong base default color beeing set by the themebuilder ([#2953](https://github.com/digdir/designsystemet/pull/2953))

- Moved typography based sizing formula to design-tokens ([#2796](https://github.com/digdir/designsystemet/pull/2796))

- Removed design-tokens `sizing` & `spacing`, use `size`. ([#2939](https://github.com/digdir/designsystemet/pull/2939))

- Support for building typography based sizing design-tokens ([#2796](https://github.com/digdir/designsystemet/pull/2796))

### Patch Changes

- Rename `data-ds-typography` to `data-typography` ([#2959](https://github.com/digdir/designsystemet/pull/2959))

## 1.0.0-next.44

## 1.0.0-next.43

### Patch Changes

- Fix crash when running @digdir/designsystemet CLI due to differences in module resolution when used as a package ([#2909](https://github.com/digdir/designsystemet/pull/2909))

## 1.0.0-next.42

### Minor Changes

- Added option dry run using `--dry` on `tokens create` & `tokens build` ([#2884](https://github.com/digdir/designsystemet/pull/2884))

- `tokens create` now writes by default ([#2884](https://github.com/digdir/designsystemet/pull/2884))

- Changed `-w, --write` to `-o, --out-dir` on `tokens create` & `tokens build` for defining output dir ([#2884](https://github.com/digdir/designsystemet/pull/2884))

## 1.0.0-next.41

## 1.0.0-next.40

## 1.0.0-next.39

### Patch Changes

- Disable contrast color-scheme in tokens create script ([#2827](https://github.com/digdir/designsystemet/pull/2827))

- chore: Reset `data-color` to degfault color when setting `data-color-scheme` ([#2826](https://github.com/digdir/designsystemet/pull/2826))

## 1.0.0-next.38

### Patch Changes

- fix: Correct name on Figma collection for color schemes ([#2819](https://github.com/digdir/designsystemet/pull/2819))

## 1.0.0-next.37

### Minor Changes

- Changed name of Tokens Studio theme "Mode" to "Color scheme", and updated the path in the token structure from `primitives/modes/colors` to `primitives/modes/color-scheme` ([#2808](https://github.com/digdir/designsystemet/pull/2808))

- CLI: `tokens build` command now generates a `colors.d.ts` file which enables type safety for the `data-color` attribute when included in your `tsconfig.json`. The `@digdir/designsystemet-theme` package has been updated to include types for those themes. ([#2795](https://github.com/digdir/designsystemet/pull/2795))

- **BREAKING CHANGE**: The attribute / prop `data-ds-color-mode` has been renamed to `data-color-scheme` ([#2798](https://github.com/digdir/designsystemet/pull/2798))

## 1.0.0-next.36

### Minor Changes

- React components and css now support custom colors through the `data-color` attribute. ([#2703](https://github.com/digdir/designsystemet/pull/2703))

  **BREAKING CHANGE**: All React components that had a `color` prop have been changed to use `data-color`.

  All<sup>1</sup> css targeting `data-color` has been changed to work with all custom colors generated by the CLI.

  `Avatar`, `Badge`, `Button`, and `Link` use `--ds-color-accent-*`<sup>2</sup>, unless `data-color` is set directly on the element.

  For components that had a `color` prop, but defaulted to something other than `"accent"`, `data-color` must also be set directly on the element.

  All other components that defaulted to `"accent"`, or previously only existed in `"accent"` color, now support `data-color`. They will also inherit their color from the closest `data-color` attribute. If none is found, they use `--ds-color-accent-*`<sup>2</sup>.

  <sup>1</sup>: ...except `Alert`, which only supports `info`, `warning`, `danger` and `success` colors.
  <sup>2</sup>: If an `"accent"` color is not defined in the theme, the `--ds-color-accent-*` variables will point to the first `main-color`.

- CSS variables: `--ds-color-*-{1,2,...,13,contrast-1,contrast-2}`, which were generated from the `primitives` layer of design tokens, have been removed since they are always 1-to-1 with the semantic layer. Use the equivalent variables from the semantic layer instead ([#2641](https://github.com/digdir/designsystemet/pull/2641))

  Example, for the `neutral` scale:

  ```css
    var(--ds-color-neutral-background-default); /* instead of: var(--ds-color-neutral-1) */
    var(--ds-color-neutral-background-subtle);  /* instead of: var(--ds-color-neutral-2) */
    var(--ds-color-neutral-surface-default);    /* instead of: var(--ds-color-neutral-3) */
    var(--ds-color-neutral-surface-hover);      /* instead of: var(--ds-color-neutral-4) */
    var(--ds-color-neutral-surface-active);     /* instead of: var(--ds-color-neutral-5) */
    var(--ds-color-neutral-border-subtle);      /* instead of: var(--ds-color-neutral-6) */
    var(--ds-color-neutral-border-default);     /* instead of: var(--ds-color-neutral-7) */
    var(--ds-color-neutral-border-strong);      /* instead of: var(--ds-color-neutral-8) */
    var(--ds-color-neutral-base-default);       /* instead of: var(--ds-color-neutral-9) */
    var(--ds-color-neutral-base-hover);         /* instead of: var(--ds-color-neutral-10) */
    var(--ds-color-neutral-base-active);        /* instead of: var(--ds-color-neutral-11) */
    var(--ds-color-neutral-text-subtle);        /* instead of: var(--ds-color-neutral-12) */
    var(--ds-color-neutral-text-default);       /* instead of: var(--ds-color-neutral-13) */
    var(--ds-color-neutral-contrast-default);   /* instead of: var(--ds-color-neutral-contrast-1) */
    var(--ds-color-neutral-contrast-subtle);    /* instead of: var(--ds-color-neutral-contrast-2) */
  ```

  ...and similarly for `accent`, `brand1`, `brand2` and `brand3`.

- CLI now supports creating themes with 1 or more "main" colors, a neutral color, and 1 or more "support" colors. The "main" and "support" colors can have arbitrary names. There can not be more than 4 colors of each category unless you're using Figma on the Enterprise plan, due to plan-based restrictions on the number of variable modes per collection. ([#2733](https://github.com/digdir/designsystemet/pull/2733))

- Implemented a more flexible system of semantic border-radius tokens. ([#2497](https://github.com/digdir/designsystemet/pull/2497))

### Patch Changes

- Removed `init` command. Use `tokens create` instead. ([#2616](https://github.com/digdir/designsystemet/pull/2616))

- Update global colors ([#2662](https://github.com/digdir/designsystemet/pull/2662))

- chore: change default tokens build output folder ([`f8986b8316894ef5cd55f6ee232e4f6aaae6486a`](https://github.com/digdir/designsystemet/commit/f8986b8316894ef5cd55f6ee232e4f6aaae6486a))

## 1.0.0-next.35

### Minor Changes

- Fix crash when running CLI command `tokens build`: ([#2549](https://github.com/digdir/designsystemet/pull/2549))
  - add --verbose option to `tokens build` for easier debugging
  - `tokens build` crashed when run on result of `tokens create`

  Update tokens template used by CLI command `tokens create`
  - removes `ingress`, renames `paragraph` to `body`, and adds `xl` size

### Patch Changes

- Make sure the internal order of sections in the CSS generated by the CLI is deterministic, to avoid unnecessary git diffs ([#2560](https://github.com/digdir/designsystemet/pull/2560))

## 1.0.0-next.34

## 1.0.0-next.33

## 1.0.0-next.32

### Minor Changes

- Fix design-token warning contrast color reference ([#2339](https://github.com/digdir/designsystemet/pull/2339))

- New create tokens script with color options support ([#2290](https://github.com/digdir/designsystemet/pull/2290))

## 0.1.0-next.23

### Minor Changes

- Update init script to new design-tokens format ([#2255](https://github.com/digdir/designsystemet/pull/2255))

## 0.1.0-next.22

### Minor Changes

- feat: Convert to W3C design token format ([#2240](https://github.com/digdir/designsystemet/pull/2240))

### Patch Changes

- refactor: single CSS file for theme ([#2204](https://github.com/digdir/designsystemet/pull/2204))

- fix: Export correct types for color ([`e6325afa14e349698daf1082ba8844e80f46c5c0`](https://github.com/digdir/designsystemet/commit/e6325afa14e349698daf1082ba8844e80f46c5c0))

## 0.1.0-next.21

### Patch Changes

- chore: Fix rollup build warnings for react package ([#2187](https://github.com/digdir/designsystemet/pull/2187))

- chore: Replace eslint with biomejs ([#2189](https://github.com/digdir/designsystemet/pull/2189))

- fix: Export correct bin files ([`019e72314eff58e9ea575ab5dfb7b7eba6ddaa43`](https://github.com/digdir/designsystemet/commit/019e72314eff58e9ea575ab5dfb7b7eba6ddaa43))

## 0.1.0-next.20

### Patch Changes

- [`2d1da9a`](https://github.com/digdir/designsystemet/commit/2d1da9a4f77a4d01b17a1987a79ea332465c1d99) Thanks [@mimarz](https://github.com/mimarz)! - Testing snapshot release

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

# 0.1.0-alpha.6 (2024-06-11)

### Features

- 🎨 V1 Release candidate ([#1849](https://github.com/digdir/designsystemet/issues/1849)) ([917ac1f](https://github.com/digdir/designsystemet/commit/917ac1f4a90b7ec2f96247ee015ab47224117d86))
