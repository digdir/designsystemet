import {
  Alert,
  Button,
  Card,
  Dialog,
  Divider,
  Dropdown,
  Heading,
  Link,
  Paragraph,
  Tooltip,
} from '@digdir/designsystemet-react';
import {
  CheckmarkIcon,
  LanguageIcon,
  MagnifyingGlassIcon,
  MenuHamburgerIcon,
  XMarkIcon,
} from '@navikt/aksel-icons';
import { type CSSProperties, useState } from 'react';

export const LanguageChoiceInHeader = () => {
  const [languageOpen, setLanguageOpen] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);

  const languages = [
    { code: 'nb', name: 'Bokmål (norsk)', current: true },
    { code: 'nn', name: 'Nynorsk (norsk)' },
    { code: 'en', name: 'English' },
    { code: 'se', name: 'Davvisámegiella' },
  ];

  const languageLinks = languages.map(({ code, name, current }) => (
    <Dropdown.Item key={code}>
      <Dropdown.Button asChild>
        <a
          href={`/${code}/`}
          lang={code}
          hrefLang={code}
          onClick={(event) => event.preventDefault()}
          aria-current={current ? 'true' : undefined}
        >
          <CheckmarkIcon
            aria-hidden
            style={{ visibility: current ? 'visible' : 'hidden' }}
          />
          {name}
        </a>
      </Dropdown.Button>
    </Dropdown.Item>
  ));

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--ds-size-8)',
        width: '100%',
        containerType: 'inline-size',
      }}
    >
      <style>{`
        .page-header {
          display: grid;
          grid-template-columns: 1fr auto auto;
          grid-template-areas:
            'logo language menu'
            'nav nav nav';
          align-items: center;
          column-gap: var(--ds-size-3);
        }
        .page-header-logo { grid-area: logo; }
        .page-header-language { grid-area: language; }
        .page-header-menu { grid-area: menu; }

        .page-menu {
          grid-area: nav;
          display: grid;
          gap: var(--ds-size-2);
          margin-top: var(--ds-size-4);
          padding: var(--ds-size-4);
          border-radius: var(--ds-border-radius-lg);
          background: var(--ds-color-neutral-surface-tinted);
        }
        .page-menu[hidden] { display: none; }
        .page-menu ul {
          display: grid;
          list-style: none;
          margin: 0;
          padding: 0;
        }
        .page-menu .ds-button {
          width: 100%;
          justify-content: flex-start;
        }
        .page-menu-heading {
          display: flex;
          align-items: center;
          gap: var(--ds-size-2);
          margin: 0;
          padding: var(--ds-size-2) var(--ds-size-4);
          font-weight: 500;
        }
        .page-menu-heading svg {
          width: var(--ds-icon-size);
          height: var(--ds-icon-size);
        }
        .page-menu-narrow { display: none; }

        /* Not enough room: move language into the menu */
        @container (width < 42rem) {
          .page-header {
            grid-template-columns: 1fr auto;
            grid-template-areas:
              'logo menu'
              'nav nav';
          }
          .page-header-language,
          .page-header-language-dropdown { display: none; }
          .page-menu-narrow { display: contents; }
        }
      `}</style>
      <header data-size='sm'>
        <div className='page-header'>
          <span
            className='page-header-logo'
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--ds-size-2)',
              fontWeight: 500,
            }}
          >
            <span
              aria-hidden
              style={{
                width: 24,
                height: 24,
                background: 'currentColor',
                mask: 'url(/img/emblem.svg) center / contain no-repeat',
              }}
            />
            Avsender
          </span>
          <Dropdown.TriggerContext>
            <Dropdown.Trigger
              variant='tertiary'
              className='page-header-language'
            >
              <LanguageIcon aria-hidden />
              Language
            </Dropdown.Trigger>
            <Dropdown
              className='page-header-language-dropdown'
              placement='bottom-start'
              data-autoplacement='false'
              open={languageOpen}
              onOpen={() => setLanguageOpen(true)}
              onClose={() => setLanguageOpen(false)}
            >
              <Dropdown.List>{languageLinks}</Dropdown.List>
            </Dropdown>
          </Dropdown.TriggerContext>
          <Button
            variant='secondary'
            className='page-header-menu'
            aria-expanded={menuOpen}
            aria-controls='page-menu'
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? (
              <XMarkIcon aria-hidden />
            ) : (
              <MenuHamburgerIcon aria-hidden />
            )}
            Meny
          </Button>
          <nav
            id='page-menu'
            aria-label='Meny'
            className='page-menu'
            hidden={!menuOpen}
          >
            <Button variant='secondary'>
              <MagnifyingGlassIcon aria-hidden />
              Søk
            </Button>
            <Divider />
            <div className='page-menu-narrow'>
              <p className='page-menu-heading'>
                <LanguageIcon aria-hidden />
                Language
              </p>
              <ul>{languageLinks}</ul>
              <Divider />
            </div>
            <ul>
              <li>
                <Button variant='tertiary' asChild>
                  <a href='#'>Tjenester</a>
                </Button>
              </li>
              <li>
                <Button variant='tertiary' asChild>
                  <a href='#'>Om oss</a>
                </Button>
              </li>
            </ul>
          </nav>
        </div>
      </header>
      <main
        style={{
          display: 'grid',
          placeItems: 'center',
          minHeight: '12rem',
          background: 'var(--ds-color-neutral-background-tinted)',
          color: 'var(--ds-color-neutral-surface-active)',
          fontSize: '4rem',
        }}
      >
        Innhold
      </main>
    </div>
  );
};

export const LanguagePartlyTranslated = () => {
  const languages = [
    { code: 'nb', name: 'Bokmål (norsk)', current: true },
    { code: 'nn', name: 'Nynorsk (norsk)' },
    { code: 'en', name: 'English', note: 'Some pages are only in Norwegian' },
  ];

  return (
    <div style={{ minHeight: '14rem' }}>
      <Dropdown.TriggerContext>
        <Dropdown.Trigger
          variant='tertiary'
          style={{ background: 'var(--dsc-button-background--hover)' }}
        >
          <LanguageIcon aria-hidden />
          Language
        </Dropdown.Trigger>
        <Dropdown placement='bottom-start' data-autoplacement='false' open>
          <Dropdown.List>
            {languages.map(({ code, name, note, current }) => (
              <Dropdown.Item key={code}>
                <Dropdown.Button asChild>
                  <a
                    href={`/${code}/`}
                    lang={code}
                    hrefLang={code}
                    onClick={(event) => event.preventDefault()}
                    aria-current={current ? 'true' : undefined}
                  >
                    <CheckmarkIcon
                      aria-hidden
                      style={{ visibility: current ? 'visible' : 'hidden' }}
                    />
                    <span style={{ display: 'grid', textAlign: 'start' }}>
                      {name}
                      {note && (
                        <span
                          style={{
                            color: 'var(--ds-color-neutral-text-subtle)',
                          }}
                        >
                          {note}
                        </span>
                      )}
                    </span>
                  </a>
                </Dropdown.Button>
              </Dropdown.Item>
            ))}
          </Dropdown.List>
        </Dropdown>
      </Dropdown.TriggerContext>
    </div>
  );
};

export const LanguageChoiceInDialog = () => {
  const languages = [
    { code: 'nb', name: 'Bokmål (norsk)', current: true },
    { code: 'nn', name: 'Nynorsk (norsk)' },
    { code: 'se', name: 'Davvisámegiella' },
    { code: 'smj', name: 'Julevsámegiella' },
    { code: 'sma', name: 'Åarjelsaemien gïele' },
    { code: 'en', name: 'English' },
    { code: 'uk', name: 'Українська' },
    { code: 'pl', name: 'Polski' },
    { code: 'lt', name: 'Lietuvių' },
    { code: 'so', name: 'Soomaali' },
    { code: 'ti', name: 'ትግርኛ' },
    { code: 'ar', name: 'العربية' },
    { code: 'fa', name: 'فارسی' },
    { code: 'es', name: 'Español' },
    { code: 'fr', name: 'Français' },
    { code: 'de', name: 'Deutsch' },
    { code: 'sv', name: 'Svenska' },
    { code: 'da', name: 'Dansk' },
    { code: 'fi', name: 'Suomi' },
    { code: 'is', name: 'Íslenska' },
    { code: 'it', name: 'Italiano' },
    { code: 'pt', name: 'Português' },
    { code: 'nl', name: 'Nederlands' },
    { code: 'et', name: 'Eesti' },
    { code: 'lv', name: 'Latviešu' },
    { code: 'ro', name: 'Română' },
    { code: 'sq', name: 'Shqip' },
    { code: 'bs', name: 'Bosanski' },
    { code: 'ru', name: 'Русский' },
    { code: 'tr', name: 'Türkçe' },
    { code: 'ku', name: 'Kurdî' },
    { code: 'ur', name: 'اردو' },
    { code: 'ps', name: 'پښتو' },
    { code: 'am', name: 'አማርኛ' },
    { code: 'sw', name: 'Kiswahili' },
    { code: 'hi', name: 'हिन्दी' },
    { code: 'ta', name: 'தமிழ்' },
    { code: 'vi', name: 'Tiếng Việt' },
    { code: 'th', name: 'ไทย' },
    { code: 'tl', name: 'Filipino' },
    { code: 'zh', name: '中文' },
    { code: 'ja', name: '日本語' },
    { code: 'ko', name: '한국어' },
  ];

  return (
    <>
      <Button
        variant='tertiary'
        command='show-modal'
        commandfor='language-dialog'
      >
        <LanguageIcon aria-hidden />
        Language
      </Button>
      <Dialog
        id='language-dialog'
        closedby='any'
        style={{ '--dsc-dialog-max-width': '50rem' } as CSSProperties}
      >
        <Heading style={{ marginBottom: 'var(--ds-size-4)' }}>Language</Heading>
        <ul
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(12rem, 1fr))',
            gap: 'var(--ds-size-1)',
            margin: 0,
            padding: 0,
            listStyle: 'none',
          }}
        >
          {languages.map(({ code, name, current }) => (
            <li key={code}>
              <Button
                variant='tertiary'
                asChild
                style={{ width: '100%', justifyContent: 'start' }}
              >
                <a
                  href={`/${code}/`}
                  lang={code}
                  hrefLang={code}
                  onClick={(event) => event.preventDefault()}
                  aria-current={current ? 'true' : undefined}
                >
                  <CheckmarkIcon
                    aria-hidden
                    style={{ visibility: current ? 'visible' : 'hidden' }}
                  />
                  {name}
                </a>
              </Button>
            </li>
          ))}
        </ul>
      </Dialog>
    </>
  );
};

export const UntranslatedContent = () => {
  const languages = [
    { code: 'nb', name: 'Bokmål (norsk)' },
    { code: 'nn', name: 'Nynorsk (norsk)' },
    { code: 'en', name: 'English', current: true },
    { code: 'se', name: 'Davvisámegiella' },
  ];

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--ds-size-8)',
        width: '100%',
      }}
    >
      <header
        data-size='sm'
        lang='en'
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 'var(--ds-size-3)',
        }}
      >
        <span
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--ds-size-2)',
            fontWeight: 500,
          }}
        >
          <span
            aria-hidden
            style={{
              width: 24,
              height: 24,
              background: 'currentColor',
              mask: 'url(/img/emblem.svg) center / contain no-repeat',
            }}
          />
          Avsender
        </span>
        <span
          style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--ds-size-3)' }}
        >
          <Dropdown.TriggerContext>
            <Dropdown.Trigger variant='tertiary'>
              <LanguageIcon aria-hidden />
              Language
            </Dropdown.Trigger>
            <Dropdown placement='bottom-start' data-autoplacement='false'>
              <Dropdown.List>
                {languages.map(({ code, name, current }) => (
                  <Dropdown.Item key={code}>
                    <Dropdown.Button asChild>
                      <a
                        href={`/${code}/`}
                        lang={code}
                        hrefLang={code}
                        onClick={(event) => event.preventDefault()}
                        aria-current={current ? 'true' : undefined}
                      >
                        <CheckmarkIcon
                          aria-hidden
                          style={{ visibility: current ? 'visible' : 'hidden' }}
                        />
                        {name}
                      </a>
                    </Dropdown.Button>
                  </Dropdown.Item>
                ))}
              </Dropdown.List>
            </Dropdown>
          </Dropdown.TriggerContext>
          <Button variant='secondary'>
            <MenuHamburgerIcon aria-hidden />
            Menu
          </Button>
        </span>
      </header>
      <main
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--ds-size-4)',
        }}
      >
        <Alert data-color='info' lang='en'>
          This content is not yet translated to English and therefore shown in{' '}
          <span lang='nb'>Bokmål (norsk)</span>.
        </Alert>
        <div lang='nb'>
          <Heading level={1} data-size='md'>
            Søk om tilskudd
          </Heading>
          <Paragraph style={{ marginTop: 'var(--ds-size-2)' }}>
            Du kan søke om tilskudd hvis du skal starte en ny virksomhet.
            Søknaden må sendes inn før du starter.
          </Paragraph>
        </div>
      </main>
    </div>
  );
};

export const LanguageChoiceForPage = () => {
  const languages = [
    {
      code: 'nb',
      name: 'Norsk',
      title: 'Jeg vil levere søknad om beskyttelse',
      content: 'Innhold',
    },
    {
      code: 'en',
      name: 'English',
      title: 'I want to apply for protection',
      content: 'Content',
    },
    {
      code: 'uk',
      name: 'Українська',
      title: 'Я хочу подати заяву про захист',
      content: 'Зміст',
    },
    {
      code: 'ru',
      name: 'Русский',
      title: 'Я хочу подать заявление о защите',
      content: 'Содержание',
    },
  ];
  const [page, setPage] = useState(languages[0]);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--ds-size-8)',
        width: '100%',
      }}
    >
      <header
        data-size='sm'
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 'var(--ds-size-3)',
        }}
      >
        <span
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--ds-size-2)',
            fontWeight: 500,
          }}
        >
          <span
            aria-hidden
            style={{
              width: 24,
              height: 24,
              background: 'currentColor',
              mask: 'url(/img/emblem.svg) center / contain no-repeat',
            }}
          />
          Avsender
        </span>
        <span style={{ display: 'flex', gap: 'var(--ds-size-3)' }}>
          <Button variant='secondary'>
            <MenuHamburgerIcon aria-hidden />
            Meny
          </Button>
        </span>
      </header>
      <main
        lang={page.code}
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--ds-size-6)',
        }}
      >
        <nav
          aria-label='Content language'
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 'var(--ds-size-2) var(--ds-size-4)',
            padding: 'var(--ds-size-3) var(--ds-size-4)',
            borderRadius: 'var(--ds-border-radius-default)',
            background: 'var(--ds-color-neutral-surface-tinted)',
          }}
        >
          <span
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--ds-size-2)',
              color: 'var(--ds-color-neutral-text-subtle)',
            }}
          >
            <LanguageIcon aria-hidden />
            Content language
          </span>
          {languages.map((language) =>
            language.code === page.code ? (
              <span
                key={language.code}
                lang={language.code}
                aria-current='true'
              >
                {language.name}
              </span>
            ) : (
              <Link
                key={language.code}
                href={`/${language.code}/`}
                lang={language.code}
                hrefLang={language.code}
                onClick={(event) => {
                  event.preventDefault();
                  setPage(language);
                }}
              >
                {language.name}
              </Link>
            ),
          )}
        </nav>
        <Heading level={1} data-size='md'>
          {page.title}
        </Heading>
        <div
          style={{
            display: 'grid',
            placeItems: 'center',
            minHeight: '10rem',
            background: 'var(--ds-color-neutral-background-tinted)',
            color: 'var(--ds-color-neutral-surface-active)',
            fontSize: '4rem',
          }}
        >
          {page.content}
        </div>
      </main>
    </div>
  );
};

export const ImportantLanguageOnFrontPage = () => {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--ds-size-8)',
        width: '100%',
      }}
    >
      <header
        data-size='sm'
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 'var(--ds-size-3)',
        }}
      >
        <span
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--ds-size-2)',
            fontWeight: 500,
          }}
        >
          <span
            aria-hidden
            style={{
              width: 24,
              height: 24,
              background: 'currentColor',
              mask: 'url(/img/emblem.svg) center / contain no-repeat',
            }}
          />
          Avsender
        </span>
        <span
          style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--ds-size-3)' }}
        >
          <Button variant='secondary'>
            <MenuHamburgerIcon aria-hidden />
            Meny
          </Button>
        </span>
      </header>
      <main
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--ds-size-6)',
        }}
      >
        <Card data-color='accent' variant='tinted'>
          <Paragraph
            lang='nb'
            data-size='sm'
            style={{ color: 'var(--ds-color-text-subtle)' }}
          >
            Informasjon til personer som flykter fra krigen i Ukraina
          </Paragraph>
          <Heading level={2} data-size='xs' lang='uk'>
            Інформація для людей, які тікають від війни в Україні
          </Heading>
          <Paragraph lang='uk'>
            Тут ви знайдете інформацію про те, як подати заяву про захист у
            Норвегії та що відбувається після прибуття до Норвегії.
          </Paragraph>
          <Paragraph lang='uk'>
            <Link
              href='/uk/'
              hrefLang='uk'
              onClick={(event) => event.preventDefault()}
            >
              Інформація українською
            </Link>
          </Paragraph>
        </Card>
        <div
          style={{
            display: 'grid',
            placeItems: 'center',
            minHeight: '10rem',
            background: 'var(--ds-color-neutral-background-tinted)',
            color: 'var(--ds-color-neutral-surface-active)',
            fontSize: '4rem',
          }}
        >
          Innhold
        </div>
      </main>
    </div>
  );
};

export const LanguageNameTooltip = () => {
  const languages = [
    { code: 'nb', name: 'Norsk', label: 'Norwegian' },
    { code: 'en', name: 'English', label: 'English' },
    { code: 'it', name: 'Italiano', label: 'Italian' },
    { code: 'uk', name: 'Українська', label: 'Ukrainian' },
    { code: 'se', name: 'Davvisámegiella', label: 'Northern Sami' },
  ];

  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 'var(--ds-size-2) var(--ds-size-6)',
        paddingTop: 'var(--ds-size-12)',
      }}
    >
      {languages.map(({ code, name, label }) => (
        <Tooltip key={code} content={label}>
          <Link
            href={`/${code}/`}
            hrefLang={code}
            onClick={(event) => event.preventDefault()}
          >
            <span lang={code}>{name}</span>
          </Link>
        </Tooltip>
      ))}
    </div>
  );
};
