import { Link, type LinkProps } from '@digdir/designsystemet-react';
import { postToPlugin } from './plugin-messages';

/** Links in the plugin UI can't open the browser, so the plugin opens them with figma.openExternal. */
export function ExternalLink({
  href,
  ...rest
}: LinkProps & { href: string }): React.JSX.Element {
  return (
    <Link
      data-color='accent'
      {...rest}
      href={href}
      onClick={(event) => {
        event.preventDefault();
        postToPlugin('open-external', { url: href });
      }}
    />
  );
}
