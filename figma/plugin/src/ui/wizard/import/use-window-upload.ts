import { type RefObject, useEffect, useState } from 'react';

// Clicking these does something else, or nothing. The footer is here so a click beside its buttons doesn't open the
// file picker, and messages so their text can be copied.
const NOT_UPLOAD = 'a, button, label, input, footer, .ds-alert, [role="alert"]';

/**
 * Makes the whole plugin window an upload area for a file input. The returned `dragging` is true while a file is
 * dragged over the window. The input must then cover the window, so the file is dropped on it, and the browser gives it
 * the file as if it was chosen. With `clickAnywhere`, a click in the window also opens the file picker.
 *
 * It's extra for the mouse. The input is what the keyboard and screen readers use.
 */
export function useWindowUpload(
  input: RefObject<HTMLInputElement | null>,
  { clickAnywhere }: { clickAnywhere: boolean },
): boolean {
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    let over: EventTarget | null = null;
    const stop = () => setDragging(false);

    window.addEventListener(
      'dragenter',
      (event) => {
        if (!event.dataTransfer?.types.includes('Files')) return;
        over = event.target;
        // Cleared so the same file can be dropped again, e.g. after fixing it.
        if (input.current) input.current.value = '';
        setDragging(true);
      },
      { signal },
    );
    window.addEventListener(
      'dragleave',
      (event) => {
        // Going from one element to another enters the new one first, so leaving the last one entered is leaving the
        // window.
        if (event.target === over) stop();
      },
      { signal },
    );
    // Not until the browser has given the input the file, which it does after this event.
    window.addEventListener('drop', () => setTimeout(stop), { signal });
    // The pointer doesn't move during a drag, so it's over. Otherwise a missed dragleave would leave the input on top.
    window.addEventListener('pointermove', stop, { signal });

    return () => controller.abort();
  }, [input]);

  useEffect(() => {
    if (!clickAnywhere) return;
    const openPicker = ({ target }: MouseEvent) => {
      if (!(target instanceof Element) || target.closest(NOT_UPLOAD)) return;
      input.current?.click();
    };
    window.addEventListener('click', openPicker);
    return () => window.removeEventListener('click', openPicker);
  }, [input, clickAnywhere]);

  return dragging;
}
