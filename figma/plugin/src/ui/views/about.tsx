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
        of the UI kit.
      </Paragraph>

      <section className='about-section' aria-labelledby='about-steps'>
        <Heading level={2} data-size='xs' id='about-steps'>
          Steps
        </Heading>
        <AboutGroup title='Import and Migrate' ordered>
          <List.Item>
            Add your config, or choose a migration. If the migration needs a
            newer config, you add it next.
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
      </section>

      <section className='about-section' aria-labelledby='about-import'>
        <Heading level={2} data-size='xs' id='about-import'>
          Import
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
            Replaces the UI kit’s example colors with the colors in your config.
            Your first color comes first, as layers without a Color mode get it.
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
          <List.Item>
            Not color modes you’ve added: the Color collection always has the
            colors in your config, so a mode there that isn’t in it is removed.
          </List.Item>
        </AboutGroup>
        <AboutGroup title='Good to know'>
          <List.Item>
            The version it saves is called “Before import”, and its description
            names your themes.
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

      <section className='about-section' aria-labelledby='about-migrate'>
        <Heading level={2} data-size='xs' id='about-migrate'>
          Migrate
        </Heading>
        <Paragraph>
          Changes the components in your copy of the UI kit when a new release
          changes which variables they use. If a migration needs variables from
          a newer config, you import it in the same go. The Migrate card shows
          how many migrations this file hasn’t had yet.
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
            The version it saves is called “Before migration”, or “Before import
            and migration” with an import. Its description names the migration.
          </List.Item>
          <List.Item>
            Undo in Figma takes back a whole migration at once.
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
