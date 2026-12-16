import type { Size } from '@digdir/designsystemet-types';
import { Slot, Slottable } from '@radix-ui/react-slot';
import cl from 'clsx/lite';
import type { HTMLAttributes, ReactNode } from 'react';
import { forwardRef, isValidElement } from 'react';
import type { DefaultProps } from '../../types';
import type { MergeRight } from '../../utilities';

type AriaHidden = HTMLAttributes<HTMLSpanElement>['aria-hidden'];
type AriaAttributes =
  | {
      'aria-label': string; // Require aria-label if no data-tooltip
      'data-tooltip'?: never;
      'aria-hidden'?: AriaHidden;
    }
  | {
      'aria-label'?: never;
      'data-tooltip': string; // Require data-tooltip if no aria-label
      'aria-hidden'?: AriaHidden;
    }
  | {
      'aria-label'?: string; // Make both optional if aria-hidden
      'data-tooltip'?: string;
      'aria-hidden': true | 'true';
    };

export type AvatarProps = MergeRight<
  DefaultProps & HTMLAttributes<HTMLSpanElement>,
  AriaAttributes & {
    /**
     * The size of the avatar.
     */
    'data-size'?: 'xs' | Size;
    /**
     * The shape of the avatar.
     *
     * @default 'circle'
     * @deprecated Set `--dsc-avatar-radius` in CSS instead, for example `.my-avatar { --dsc-avatar-radius: var(--ds-border-radius-md); }`
     */
    variant?: 'circle' | 'square';
    /**
     * Initials to display inside the avatar.
     * @deprecated Please use text content as children instead
     */
    initials?: string;
    /**
     * Initials to display inside the avatar.
     * @deprecated Please use text content as children instead
     */
    'data-initials'?: string;
    /**
     * Change the default rendered element for the one passed as a child, merging their props and behavior.
     * @default false
     */
    asChild?: boolean;
    /**
     * Image, icon or initials to display inside the avatar.
     */
    children?: ReactNode;
  }
>;

/**
 * Avatars are used to represent people or entities.
 *
 * @example
 * <Avatar aria-label="John Doe">JD</Avatar>
 *
 * @example
 * <Avatar aria-label="John Doe">
 *  <img src='…' alt='John Doe' />
 * </Avatar>
 *
 * @example
 * <Avatar aria-label="John Doe">
 *  <Icon />
 * </Avatar>
 */
export const Avatar = forwardRef<HTMLSpanElement, AvatarProps>(function Avatar(
  {
    'aria-label': label,
    'data-tooltip': tooltip,
    'data-initials': dataInitials,
    children,
    variant,
    className,
    initials: propInitials,
    asChild,
    ...rest
  },
  ref,
) {
  const Component = asChild ? Slot : 'span';
  const initials = propInitials ?? dataInitials;
  const hasSlottedChildren =
    asChild &&
    isValidElement<{ children?: ReactNode }>(children) &&
    children.props.children !== undefined &&
    children.props.children !== null;

  return (
    <Component
      aria-label={label || tooltip}
      className={cl('ds-avatar', className)}
      data-initials={initials}
      data-tooltip={tooltip}
      data-variant={variant}
      ref={ref}
      role={asChild ? undefined : 'img'}
      tabIndex={tooltip ? 0 : undefined} // Tooltips require focusability for accessibility
      {...rest}
    >
      {asChild
        ? [
            <Slottable key='slottable'>{children}</Slottable>,
            hasSlottedChildren ? null : initials,
          ]
        : (children ?? initials)}
    </Component>
  );
});
