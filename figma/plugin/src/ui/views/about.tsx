import { Heading, Link, List, Paragraph } from '@digdir/designsystemet-react';
import { postToPlugin } from '../plugin-messages';

const SLACK_URL = 'https://www.designsystemet.no/slack';
const FIGMA_PRICING_URL = 'https://www.figma.com/pricing/';

// Explains what the plugin's tools do to the file, in short groups that are easy to scan. Opened with How it works
// on the start view. Keep in sync with the README.
export function AboutView(): React.JSX.Element {
  return (
    <div className='about-view'>
      <Paragraph className='about-intro'>
        The plugin imports your theme, and updates the components in your copy
        of the UI kit. You can do both at once.
      </Paragraph>

      <section className='about-section' aria-labelledby='about-steps'>
        <Heading level={2} data-size='xs' id='about-steps'>
          Steps
        </Heading>
        <AboutGroup title='Update file' ordered>
          <List.Item>
            The plugin checks what your file needs: an import of your theme,
            updates to the UI kit’s components, or both. You can change what’s
            ticked.
          </List.Item>
          <List.Item>
            Add your config, and choose the UI kit updates to apply, when
            they’re part of it.
          </List.Item>
          <List.Item>
            Answer any questions, e.g. whether to keep a mode you made. Each
            already has the safe answer chosen.
          </List.Item>
          <List.Item>
            Check the preview. Nothing changes until you click Apply changes.
          </List.Item>
          <List.Item>
            Apply. A version of your file is saved first, so you can go back.
            You find it under File → Show version history.
          </List.Item>
        </AboutGroup>
        <Paragraph data-size='sm'>
          Under Utilities, Import theme and Update UI kit do one part on its
          own, with the same steps.
        </Paragraph>
      </section>

      <section className='about-section' aria-labelledby='about-import'>
        <Heading level={2} data-size='xs' id='about-import'>
          Import theme
        </Heading>
        <Paragraph>
          Makes the variables and styles in this file match your config file
          from the theme builder.
        </Paragraph>
        <AboutGroup title='What it changes'>
          <List.Item>
            Adds the variable collections, modes, variables, text styles and
            effect styles in your config.
          </List.Item>
          <List.Item>
            Updates the ones that are already there. They’re matched by name, so
            layers that use them stay connected.
          </List.Item>
          <List.Item>
            Replaces values you’ve changed by hand with the ones in your config.
          </List.Item>
          <List.Item>
            Deletes what an earlier import added that isn’t in your config any
            more.
          </List.Item>
          <List.Item>
            Replaces the UI kit’s example colors with the colors in your config,
            in the same order. Layers without a Color mode get the first one.
          </List.Item>
        </AboutGroup>
        <AboutGroup title='What it keeps'>
          <List.Item>
            Variables, modes and styles you’ve added yourself, and ones you’ve
            renamed or duplicated after an import. You’re asked about the ones
            that aren’t in your config, and they’re kept unless you choose to
            remove them.
          </List.Item>
          <List.Item>Other collections and styles.</List.Item>
        </AboutGroup>
        <AboutGroup title='Good to know'>
          <List.Item>
            The version it saves is called “Before theme import”.
          </List.Item>
          <List.Item>
            Your config is kept in the file, so the next import starts from it.
          </List.Item>
          <List.Item>
            If you add a variable or style with a name from your config, the
            import takes it over and updates it.
          </List.Item>
          <List.Item>
            Older versions of the plugin didn’t keep track of what they added.
            What they left behind is kept, and you’re asked about it.
          </List.Item>
          <List.Item>
            Each theme, color scheme and size becomes a mode. How many modes you
            can have depends on your Figma plan. See{' '}
            <ExternalLink href={FIGMA_PRICING_URL}>Figma’s plans</ExternalLink>.
          </List.Item>
        </AboutGroup>
      </section>

      <section className='about-section' aria-labelledby='about-update'>
        <Heading level={2} data-size='xs' id='about-update'>
          Update UI kit
        </Heading>
        <Paragraph>
          Changes the components in your copy of the UI kit when a new release
          changes which variables they use. Do it with your theme import, or on
          its own after it. The number on the Update UI kit card shows how many
          updates this file hasn’t had yet.
        </Paragraph>
        <AboutGroup title='What it changes'>
          <List.Item>
            The UI kit’s own components, including layers you’ve added inside
            them.
          </List.Item>
          <List.Item>
            Pages you’ve renamed are found by their components. If one isn’t
            found, you’re asked which page it is.
          </List.Item>
        </AboutGroup>
        <AboutGroup title='What it keeps'>
          <List.Item>Your own components and layers.</List.Item>
          <List.Item>Colors you’ve changed on instances.</List.Item>
        </AboutGroup>
        <AboutGroup title='Good to know'>
          <List.Item>
            The version it saves is named after the update, e.g. “Before UI kit
            update: Muted colors”, or “Before theme import and UI kit update:
            Muted colors” with an import.
          </List.Item>
          <List.Item>
            Undo in Figma takes back a whole update of the components at once.
          </List.Item>
        </AboutGroup>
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
    </div>
  );
}

// A small heading and a list, e.g. what a tool changes.
function AboutGroup({
  title,
  ordered = false,
  children,
}: {
  title: string;
  ordered?: boolean;
  children: React.ReactNode;
}): React.JSX.Element {
  const ListOf = ordered ? List.Ordered : List.Unordered;
  return (
    <div className='about-group'>
      <Heading level={3} data-size='2xs' className='about-group-title'>
        {title}
      </Heading>
      <ListOf>{children}</ListOf>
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
