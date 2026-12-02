import { Heading, Link, List, Paragraph } from '@digdir/designsystemet-react';
import { version } from '../../../package.json';
import { postToPlugin } from '../plugin-messages';

const SLACK_URL = 'https://www.designsystemet.no/slack';
const FIGMA_PRICING_URL = 'https://www.figma.com/pricing/';

// Explains what the plugin's tools do to the file. Opened from the start view. Keep in sync with the README.
export function AboutView(): React.JSX.Element {
  return (
    <div className='about-view'>
      <section className='about-section' aria-labelledby='about-import'>
        <Heading level={2} data-size='xs' id='about-import'>
          Import theme
        </Heading>
        <Paragraph>
          Makes the variables and styles in this file match your config.
        </Paragraph>
        <List.Unordered>
          <List.Item>
            Saves a version of the file first, named "Before theme import". You
            can restore it from the file's version history.
          </List.Item>
          <List.Item>
            Creates the variable collections, modes, variables, text styles and
            effect styles in the config.
          </List.Item>
          <List.Item>
            Updates the ones that already exist, matched by name, so layers
            using them stay connected. Values you changed by hand are replaced.
          </List.Item>
          <List.Item>
            Deletes what earlier imports made that isn't in the config any more.
          </List.Item>
          <List.Item>
            Keeps what you added by hand, renamed or duplicated, and lists what
            isn't in the config. Other collections and styles are left alone.
          </List.Item>
        </List.Unordered>
        <Paragraph data-size='sm' className='about-note'>
          A variable or style you added with a name from the config is updated
          by the import, and counts as the import's from then on. Imports with
          older versions of this plugin didn't record what they made, so what
          they left behind is kept and listed instead.
        </Paragraph>
        <Paragraph data-size='sm' className='about-note'>
          Each theme, color scheme and size becomes a mode. Figma limits how
          many modes a collection can have, depending on your plan. See{' '}
          <ExternalLink href={FIGMA_PRICING_URL}>Figma's plans</ExternalLink>.
        </Paragraph>
      </section>

      <section className='about-section' aria-labelledby='about-update'>
        <Heading level={2} data-size='xs' id='about-update'>
          Update UI kit
        </Heading>
        <Paragraph>
          Changes the components in your copy of the UI kit when a new release
          changes which variables they use. Import the new config first.
        </Paragraph>
        <List.Unordered>
          <List.Item>
            Shows what will change in each component before anything is changed.
          </List.Item>
          <List.Item>
            Saves a version of the file first, named after the update, e.g.
            "Before UI kit update: Muted colors". Undo in Figma takes back the
            whole update.
          </List.Item>
          <List.Item>
            Changes the UI kit's own components, including layers you added
            inside them. Renamed pages are found by their components, and you
            can choose pages yourself.
          </List.Item>
          <List.Item>
            Leaves your own components and layers alone. Instances keep the
            colors you changed yourself.
          </List.Item>
          <List.Item>
            Remembers which updates this file has had. The number on the card
            shows the ones not applied yet.
          </List.Item>
        </List.Unordered>
      </section>

      <section className='about-section' aria-labelledby='about-help'>
        <Heading level={2} data-size='xs' id='about-help'>
          Need help?
        </Heading>
        <Paragraph>
          Ask in our <ExternalLink href={SLACK_URL}>Slack</ExternalLink>{' '}
          community.
        </Paragraph>
      </section>

      <Paragraph data-size='sm' className='about-version'>
        Version {version}
      </Paragraph>
    </div>
  );
}

// The plugin has no network access, so links are opened by Figma in the browser.
function ExternalLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <Link
      data-color='accent'
      href={href}
      onClick={(event) => {
        event.preventDefault();
        postToPlugin('open-external', { url: href });
      }}
    >
      {children}
    </Link>
  );
}
