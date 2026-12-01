import { createElement, useContext, useEffect } from 'react';
import { LiveContext } from 'react-live';

type HtmlCaptureProps = {
  /** Whether the code in the editor differs from the story as written */
  isEdited: boolean;
  /** Called with the HTML of the edited code, or `undefined` when the code is as written */
  onHtmlCapture: (html: string | undefined) => void;
};

/**
 * Renders nothing. Captures the HTML of edited code using renderToString, which gives us the
 * HTML that React produces before hydration rather than the DOM after client-side rendering.
 */
export const HtmlCapture = ({ isEdited, onHtmlCapture }: HtmlCaptureProps) => {
  const { element: Element, code, newCode } = useContext(LiveContext);
  // react-live forgets the code when the edit throws while rendering, and has not been given it
  // yet while the edit waits to run. Either way the last HTML we captured is the closest we have.
  const hasRunEdit = newCode !== undefined && newCode !== code;

  useEffect(() => {
    // The loader has already rendered the story as it was written
    if (!isEdited) return onHtmlCapture(undefined);
    if (!Element || !hasRunEdit) return;

    let isCurrent = true;
    // Only needed once someone edits, so it isn't part of what every page loads
    import('react-dom/server').then(({ renderToString }) => {
      if (!isCurrent) return;
      try {
        onHtmlCapture(renderToString(createElement(Element)));
      } catch {
        onHtmlCapture('Unable to render HTML');
      }
    });
    return () => {
      isCurrent = false;
    };
  }, [Element, isEdited, hasRunEdit, onHtmlCapture]);

  return null;
};
