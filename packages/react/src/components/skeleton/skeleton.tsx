import { Slot } from '@radix-ui/react-slot';
import cl from 'clsx/lite';
import { type ElementType, forwardRef, type HTMLAttributes } from 'react';
import { warn } from '../../utilities';

export type SkeletonProps = {
  /**
   * The width of the component.
   * Pixels, length or percentage, e.g. `200`, `'10rem'` or `'50%'`.
   * CSS functions such as `var()` and `calc()` work, but Firefox and Safari report them as invalid in the console; prefer CSS for those.
   * For `variant="text"`, the number of characters to fill.
   * Has no effect with children or `asChild`.
   */
  width?: string | number;
  /**
   * The height of the component.
   * Pixels, length or percentage, e.g. `100`, `'3rem'` or `'50%'`.
   * CSS functions such as `var()` and `calc()` work, but Firefox and Safari report them as invalid in the console; prefer CSS for those.
   * Has no effect on `variant="text"`, with children or `asChild`.
   */
  height?: string | number;
  /**
   * The shape variant
   * @default 'rectangle'
   */
  variant?: 'rectangle' | 'circle' | 'text';
  /**
   * Change the default rendered element for the one passed as a child, merging their props and behavior.
   * @default false
   */
  asChild?: boolean;
} & HTMLAttributes<HTMLSpanElement | SVGSVGElement>;

/**
 * Skeleton is used to represent a draft of page while the content loads.
 *
 * Setting `width` or `height` renders an `<svg>` with native size attributes instead of
 * a `<span>` with inline style, so it works with a Content Security Policy that blocks inline styles.
 *
 * @example
 * <Skeleton variant="circle" />
 * <Skeleton variant="text" />
 * <Skeleton variant="rectangle" />
 */
export const Skeleton = forwardRef<
  HTMLSpanElement | SVGSVGElement,
  SkeletonProps
>(function Skeleton(
  { asChild, className, height, variant, width, children, ...rest },
  ref,
) {
  const isText = variant === 'text';
  const isSized = width !== undefined || height !== undefined;
  const isEmpty =
    children === null || children === '' || typeof children === 'boolean'; // Same as what React renders nothing for
  const isSvg = isSized && !isText && !isEmpty && !asChild;
  const Component: ElementType = asChild ? Slot : isSvg ? 'svg' : 'span';

  if (isSized && !isText && (isEmpty || asChild))
    warn(
      `Skeleton: width and height have no effect with ${asChild ? 'asChild' : 'children'}. Set the size with CSS instead.`,
    );

  return (
    <Component
      aria-hidden='true'
      className={cl('ds-skeleton', className)}
      data-text={isText ? '-'.repeat(Number(width) || 1) : undefined}
      data-variant={variant}
      height={isSvg ? height : undefined}
      ref={ref}
      width={isSvg ? width : undefined}
      {...rest}
    >
      {children}
    </Component>
  );
});
