# CSS Code Convention

## Naming and classes

- To the best of our abilities, use only one class
- Use DOM structure and attributes to target other elements
- Use `ds-` prefix for all classes
- Use kebab-case for class names

## CSS Properties

- Use `var(--ds-color-X)` where we want `data-color` to cascade
- Only use `background` not `background-color`
- Avoid using shorthands (`font:`, `border:`)
- Avoid `position: relative` and change of display unless necessary
- Avoid set sizes, such as `100px`, use `var(--ds-size-X)` or `var(--ds-font-size-X)` instead
  - If our custom properties don't work, try to use `em`
- Use `--dsc-{COMPONENT}-{PROPERTY}` prefix for custom properties
  - Avoid reassigning
  - Use the word `spacing` when we use it to do more than just set a property. For example in `padding`, but also in a calc for `margin-inline`
  - States should be in this pattern: `--dsc-{COMPONENT}-{PROPERTY}--{STATE}`
  - `--_dsc` for internal
- Prefix keyframes with `ds-{COMPONENT}`
- Use logical properties
  - See [MDN's article on logical properties](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_Logical_Properties)

## Structure

- Custom properties should be set in the root element
- Properties should come right after the custom properties
- Use CSS nesting

## Other

- Icons should be data-uri encoded, and set in custom properties ending in `-icon`
  - We place the icons using pseudo elements with `mask`
  - When an icon is a global source, shared by more than one component, name it `--ds-icon-{NAME}` instead. Components then point their own icon custom property at it, so the graphic stays overridable per component. For example `--dsc-spinner-icon-url: var(--ds-icon-spinner)`.
- When using duplicate code, try to use `@composes`
- When a certain DOM structure is needed, target for this structure. It should break if another structure is used.
- Use `@media(hover: hover) and (pointer: fine)` to only get hover on devices that benefit from it

## Manifest

Each CSS file has a manifest file beside it, such as `button.manifest.ts` for `button.css`. It describes the class names and `data-*` attributes the CSS responds to as TypeScript interfaces with JSDoc, and is published as JSON Schema in `manifest.json` for editor suggestions and lint rules.

- When you add, rename or remove a class name, a `data-*` attribute or one of its values, update the manifest file too. `pnpm test --project css` fails until the two agree.
- A component is an interface with its class name as `class`, which extends `GlobalAttributes`. A new interface must be added to `src/manifest.ts`.
- A component can narrow an attribute from `GlobalAttributes`, such as `data-color` on alert, by declaring it again with its own JSDoc.
- Every interface and attribute needs a JSDoc description. Use `@default` for the value that applies when the attribute is not set, and `@deprecated` with what to use instead.
- Use `boolean` for an attribute that is on when it is present, whatever its value.
- When an attribute only has an effect with the JavaScript in `@digdir/designsystemet-web`, end its description with "Needs the JavaScript in \`@digdir/designsystemet-web\`."
- Attributes that can be set on any element, such as `data-tooltip`, go in an interface of their own, which `GlobalAttributes` in `src/manifest.ts` extends.
- Class names and attributes that are not meant to be written by hand are left out, and listed in `scripts/manifest.test.ts` instead.
