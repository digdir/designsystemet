export type {
  /** @deprecated This export is deprecated. Use `Size` from `@digdir/designsystemet-types` */
  Size,
} from '@digdir/designsystemet-types';
export type {
  PaginationOptions,
  PaginationResult,
  PaginationStep,
} from '@digdir/designsystemet-web/pagination'; // Re-export pagination-helper
export { pagination } from '@digdir/designsystemet-web/pagination'; // Re-export pagination-helper
export * from './components';
export type { DefaultProps, LabelRequired, Placement } from './types';
export type {
  UseCheckboxGroupProps,
  /** @deprecated This export is deprecated. Use pagination utility function instead. */
  UsePaginationProps,
  UseRadioGroupProps,
} from './utilities';
export {
  useCheckboxGroup,
  /** @deprecated This export is deprecated. Use pagination utility function instead. */
  usePagination,
  useRadioGroup,
} from './utilities';
