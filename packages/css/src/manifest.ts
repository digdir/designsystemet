import type { Alert } from './alert.manifest.ts';
import type { Avatar } from './avatar.manifest.ts';
import type { AvatarStack } from './avatar-stack.manifest.ts';
import type { Badge, BadgePosition } from './badge.manifest.ts';
import type { BaseAttributes, PrintPreserve } from './base.manifest.ts';
import type { Breadcrumbs } from './breadcrumbs.manifest.ts';
import type { Button } from './button.manifest.ts';
import type { Card, CardBlock } from './card.manifest.ts';
import type { Chip } from './chip.manifest.ts';
import type { Details } from './details.manifest.ts';
import type { Dialog, DialogBlock } from './dialog.manifest.ts';
import type { Divider } from './divider.manifest.ts';
import type { Dropdown } from './dropdown.manifest.ts';
import type { ErrorSummary } from './error-summary.manifest.ts';
import type {
  Field,
  FieldAffix,
  FieldAffixes,
  FieldAttributes,
} from './field.manifest.ts';
import type { Fieldset } from './fieldset.manifest.ts';
import type { FileUpload } from './file-upload.manifest.ts';
import type { Heading } from './heading.manifest.ts';
import type { Input } from './input.manifest.ts';
import type { Label } from './label.manifest.ts';
import type { Link } from './link.manifest.ts';
import type { List } from './list.manifest.ts';
import type { Pagination } from './pagination.manifest.ts';
import type { Paragraph } from './paragraph.manifest.ts';
import type { Popover, PopoverAttributes } from './popover.manifest.ts';
import type { Skeleton } from './skeleton.manifest.ts';
import type { SkipLink } from './skip-link.manifest.ts';
import type { Spinner } from './spinner.manifest.ts';
import type { Suggestion } from './suggestion.manifest.ts';
import type { Table } from './table.manifest.ts';
import type { Tabs } from './tabs.manifest.ts';
import type { Tag } from './tag.manifest.ts';
import type { ToggleGroup } from './toggle-group.manifest.ts';
import type { Tooltip, TooltipAttributes } from './tooltip.manifest.ts';
import type {
  Focus,
  FocusHide,
  FocusInset,
  FocusVisible,
  FocusVisibleInset,
  FocusWithin,
  SrOnly,
} from './utils.manifest.ts';
import type { ValidationMessage } from './validation-message.manifest.ts';

export type * from './alert.manifest.ts';
export type * from './avatar.manifest.ts';
export type * from './avatar-stack.manifest.ts';
export type * from './badge.manifest.ts';
export type * from './base.manifest.ts';
export type * from './breadcrumbs.manifest.ts';
export type * from './button.manifest.ts';
export type * from './card.manifest.ts';
export type * from './chip.manifest.ts';
export type * from './details.manifest.ts';
export type * from './dialog.manifest.ts';
export type * from './divider.manifest.ts';
export type * from './dropdown.manifest.ts';
export type * from './error-summary.manifest.ts';
export type * from './field.manifest.ts';
export type * from './fieldset.manifest.ts';
export type * from './file-upload.manifest.ts';
export type * from './heading.manifest.ts';
export type * from './input.manifest.ts';
export type * from './label.manifest.ts';
export type * from './link.manifest.ts';
export type * from './list.manifest.ts';
export type * from './pagination.manifest.ts';
export type * from './paragraph.manifest.ts';
export type * from './popover.manifest.ts';
export type * from './skeleton.manifest.ts';
export type * from './skip-link.manifest.ts';
export type * from './spinner.manifest.ts';
export type * from './suggestion.manifest.ts';
export type * from './table.manifest.ts';
export type * from './tabs.manifest.ts';
export type * from './tag.manifest.ts';
export type * from './toggle-group.manifest.ts';
export type * from './tooltip.manifest.ts';
export type * from './utils.manifest.ts';
export type * from './validation-message.manifest.ts';

/** Every component the CSS responds to, by an id that stays the same if the class name is changed. */
export interface Components {
  alert: Alert;
  avatar: Avatar;
  avatarStack: AvatarStack;
  badge: Badge;
  badgePosition: BadgePosition;
  printPreserve: PrintPreserve;
  breadcrumbs: Breadcrumbs;
  button: Button;
  card: Card;
  cardBlock: CardBlock;
  chip: Chip;
  details: Details;
  dialog: Dialog;
  dialogBlock: DialogBlock;
  divider: Divider;
  dropdown: Dropdown;
  errorSummary: ErrorSummary;
  field: Field;
  fieldAffixes: FieldAffixes;
  fieldAffix: FieldAffix;
  fieldset: Fieldset;
  fileUpload: FileUpload;
  heading: Heading;
  input: Input;
  label: Label;
  link: Link;
  list: List;
  pagination: Pagination;
  paragraph: Paragraph;
  popover: Popover;
  skeleton: Skeleton;
  skipLink: SkipLink;
  spinner: Spinner;
  suggestion: Suggestion;
  table: Table;
  tabs: Tabs;
  tag: Tag;
  toggleGroup: ToggleGroup;
  tooltip: Tooltip;
  srOnly: SrOnly;
  focus: Focus;
  focusInset: FocusInset;
  focusWithin: FocusWithin;
  focusVisible: FocusVisible;
  focusVisibleInset: FocusVisibleInset;
  focusHide: FocusHide;
  validationMessage: ValidationMessage;
}

/** Attributes that can be set on any element. */
export interface GlobalAttributes
  extends BaseAttributes,
    FieldAttributes,
    PopoverAttributes,
    TooltipAttributes {}

/** Everything the CSS responds to. */
export interface Manifest {
  components: Components;
  attributes: GlobalAttributes;
}

// Replaces attributes of a component, or components of `Components`, with your own:
// `Override<Button, { class: 'my-button' }>`. Use `Omit` to remove some.
// With `&` alone, an attribute that is in both gets a type that nothing matches.
// Not a JSDoc comment, as that would become the description of everything made with it.
export type Override<T, U> = Omit<T, keyof U> & U;
