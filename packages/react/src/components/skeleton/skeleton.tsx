import { Slot } from '@radix-ui/react-slot';
import cl from 'clsx/lite';
import { type ElementType, forwardRef, type HTMLAttributes } from 'react';

export type SkeletonProps = {
  /**
   * The width of the component.
   * Pixels, length or percentage, e.g. `200`, `'10rem'` or `'50%'` - no CSS variables.
   * For `variant="text"`, the number of characters to fill.
   */
  width?: string | number;
  /**
   * The height of the component.
   * Pixels, length or percentage, e.g. `100`, `'3rem'` or `'50%'` - no CSS variables.
   * Has no effect on `variant="text"`.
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
  const isSvg = isSized && !isText && !asChild && children == null;
  const Component: ElementType = asChild ? Slot : isSvg ? 'svg' : 'span';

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
