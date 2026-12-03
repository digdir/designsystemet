// Not the repo's ClipboardButton (@internal/components): it only uses the Clipboard API, has no failure state, and
// brings react-i18next and CSS modules the plugin doesn't use.

/**
 * Copies text to the clipboard. Figma's plugin iframe may not allow the Clipboard API, so when it fails the text
 * is copied from a hidden textarea instead. Returns whether it was copied.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const focused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.readOnly = true;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.append(textarea);
    textarea.select();
    try {
      // Deprecated, but browsers still support it, and it's the only way to copy when the Clipboard API is
      // blocked, as Figma's plugin iframe isn't allowed `clipboard-write`. Keep it until Figma allows that.
      return document.execCommand('copy');
    } catch {
      return false;
    } finally {
      textarea.remove();
      // Back to the button, which selecting the textarea took focus from.
      focused?.focus();
    }
  }
}
