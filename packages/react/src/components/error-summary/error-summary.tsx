import type { DSErrorSummaryElement } from '@digdir/designsystemet-web';
import cl from 'clsx/lite';
import type { HTMLAttributes } from 'react';
import { forwardRef } from 'react';
import type { DefaultProps } from '../../types';

export type ErrorSummaryProps = HTMLAttributes<DSErrorSummaryElement> &
  DefaultProps;

/**
 * ErrorSummary component, used to display a list of errors.
 *
 * @example
 * <ErrorSummary>
 *   <Heading>Heading</Heading>
 *   <List.Unordered>
 *     <List.Item>
 *       <Link href='#'>Error 1</Link>
 *     </List.Item>
 *     <List.Item>
 *       <Link href='#'>Error 2</Link>
 *     </List.Item>
 *   </List.Unordered>
 * </ErrorSummary>
 */
export const ErrorSummary = forwardRef<
  DSErrorSummaryElement,
  ErrorSummaryProps
>(function ErrorSummary({ className, ...rest }, ref) {
  return (
    <ds-error-summary
      class={cl('ds-error-summary', className)} // Using "class" since React does not translate className on custom elements
      ref={ref}
      suppressHydrationWarning
      {...rest}
    />
  );
});
