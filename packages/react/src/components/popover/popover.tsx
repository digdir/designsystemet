import { Slot } from '@radix-ui/react-slot';
import cl from 'clsx/lite';
import type { HTMLAttributes } from 'react';
import { forwardRef, useContext, useEffect, useRef, useState } from 'react';
import '@digdir/designsystemet-web'; // Import _ds-floating functionality
import type { DefaultProps, Placement } from '../../types';
import type { MergeRight } from '../../utilities';
import { useMergeRefs } from '../../utilities/hooks';
import { Context } from './popover-trigger-context';

const IS_DROPDOWN = /(?:^|\s)ds-dropdown(?:\s|$)/;

export type PopoverProps = MergeRight<
  DefaultProps & HTMLAttributes<HTMLDivElement>,
  {
    /**
     * id to connect the trigger with the popover, using `popovertarget` on the trigger.
     */
    id?: string;
    /**
     * Placement of the popover on the trigger.
     * @default 'top'
     */
    placement?: Placement;
    /**
     * When a boolean is provided, the popover will be controlled.
     * @default undefined
     */
    open?: boolean;
    /**
     * Change the background color of the popover.
     *
     * @default 'default'
     */
    variant?: 'default' | 'tinted';
    /**
     * Callback when the popover wants to open.
     */
    onOpen?: () => void;
    /**
     * Callback when the popover wants to close.
     */
    onClose?: () => void;
    /**
     * Whether to enable auto placement.
     * @default true
     */
    autoPlacement?: boolean;
    /**
     * Change the default rendered element for the one passed as a child, merging their props and behavior.
     * @default false
     */
    asChild?: boolean;
  }
>;

/**
 * Popover component, used to display content in a popover over an element.
 *
 * @example
 * <Button popovertarget="my-popover">Open Popover</Button>
 * <Popover id="my-popover">
 *   Content
 * </Popover>
 */
export const Popover = forwardRef<HTMLDivElement, PopoverProps>(
  function Popover(
    {
      id,
      className = '',
      onClose,
      onOpen,
      open,
      variant,
      placement = 'top',
      autoPlacement = true,
      asChild = false,
      ...rest
    },
    ref,
  ) {
    const Component = asChild ? Slot : 'div';
    const popoverRef = useRef<HTMLDivElement>(null);
    const mergedRefs = useMergeRefs([popoverRef, ref]);
    const { popoverId, setPopoverId } = useContext(Context);
    const [internalOpen, setInternalOpen] = useState(false);
    const controlledOpen = open ?? internalOpen;

    // NOTE: This code is purely to add React controlled component ability to Popover API
    useEffect(() => {
      const popover = popoverRef.current;
      const trigger = `[popovertarget="${popover?.id}"],[commandfor="${popover?.id}"]`;
      const handleClick = (event: MouseEvent) => {
        const el = event.target as Element | null;
        const isTrigger = el?.closest?.(trigger);
        const isOutside = !isTrigger && !popover?.contains(el as Node);

        if (isTrigger) event.preventDefault(); // Prevent native Popover API
        if (controlledOpen && (isTrigger || isOutside)) {
          setInternalOpen(false);
          onClose?.();
        } else if (!controlledOpen && isTrigger) {
          setInternalOpen(true);
          onOpen?.();
        }
      };

      const handleKeydown = (event: KeyboardEvent) => {
        if (event.key === 'Escape' && controlledOpen && isTopLayer(popover)) {
          event.preventDefault(); // Prevent closing fullscreen in Safari
          document.querySelector<HTMLElement>(trigger)?.focus?.(); // Move focus back to trigger since `popover="manual"` doesn't do this
          setInternalOpen(false);
          onClose?.();
        }
      };

      // Keep state in sync when using the native Popover API, e.g. `showPopover()` or `hidePopover()`
      const handleToggle = (event: Partial<ToggleEvent>) => {
        const isOpen = event.newState === 'open';
        setInternalOpen(isOpen);
        if (isOpen !== controlledOpen) (isOpen ? onOpen : onClose)?.(); // Skip toggle events caused by this effect
      };

      // Skip if DOM already matches, e.g. after `showPopover({ source })`, to preserve the native source
      if (popover && isPopoverOpen(popover) !== controlledOpen) {
        popover.togglePopover?.(controlledOpen);
        if (controlledOpen)
          popover.dispatchEvent(
            new CustomEvent('ds-toggle-source', {
              bubbles: true,
              composed: true, // Enable bubbling out of shadow DOM boundaries
              detail: document.querySelector(trigger), // Since togglePopover({ source }) is not supported in all browsers yet
            }),
          );
      }

      popover?.addEventListener('toggle', handleToggle);
      document.addEventListener('click', handleClick, true); // Use capture to execute before React event API
      document.addEventListener('keydown', handleKeydown);
      return () => {
        popover?.removeEventListener('toggle', handleToggle);
        document.removeEventListener('click', handleClick, true);
        document.removeEventListener('keydown', handleKeydown);
      };
    }, [controlledOpen]);

    // Update context with id
    useEffect(() => {
      if (id) setPopoverId?.(id);
    }, [id]);

    return (
      <Component
        className={
          // Prevent double className when using Dropdown component
          cl(IS_DROPDOWN.test(className) ? undefined : 'ds-popover', className)
        }
        id={id || popoverId}
        popover='manual'
        data-placement={placement}
        data-variant={variant}
        data-autoplacement={autoPlacement}
        ref={mergedRefs}
        suppressHydrationWarning // Since _ds-floating adds attributes
        {...rest}
      />
    );
  },
);

const isPopoverOpen = (el: Element) =>
  el.classList.contains(':popover-open') || el.matches(':popover-open'); // Polyfill || native support

// NOTE: This is not able to check if the popover is the most recently added #topLayer,
// so we need another method in time, or remove the controlled popover="manual" in a v2
const isTopLayer = (checkElement?: Element | null) => {
  if (!checkElement) return false;
  const { x, y, width, height } = checkElement.getBoundingClientRect();
  const topElement = document.elementFromPoint(x + width / 2, y + height / 2);

  // If the element on top is on browser #top-layer but not same as provided element, then provided element is not on top
  for (let el = topElement; el; el = el.parentElement) {
    if (checkElement === el) return true; // If the topElement is same as provided element, it's on top
    if (el instanceof HTMLDialogElement && el.open) return false; // Check for open dialog
    if (el.classList.contains(':popover-open')) return false; // Polyfill support
    if (el.matches(':popover-open')) return false; // Native support
  }
  return false;
};
