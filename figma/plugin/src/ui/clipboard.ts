// Not the repo's ClipboardButton (@internal/components): it says "Copied" before the copy has finished, has no
// failure state, and brings react-i18next and CSS modules the plugin doesn't use.

/**
 * Copies text to the clipboard. Returns whether it was copied: false e.g. when the Clipboard API isn't allowed,
 * which Figma in the browser may not, as it runs the plugin in an iframe from another site.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
