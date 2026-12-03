// Not the repo's ClipboardButton (@internal/components): it only uses the Clipboard API, which Figma blocks, has no
// failure state, and brings react-i18next and CSS modules the plugin doesn't use.

/** Copies text to the clipboard, from a hidden textarea if the Clipboard API fails. Returns whether it worked. */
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
      // Deprecated, but the only way to copy here: Figma's plugin iframe isn't allowed `clipboard-write`, so the
      // Clipboard API fails. Keep it until Figma allows that.
      return document.execCommand('copy');
    } catch {
      return false;
    } finally {
      textarea.remove();
      // Selecting the textarea took focus from the button, so give it back.
      focused?.focus();
    }
  }
}
