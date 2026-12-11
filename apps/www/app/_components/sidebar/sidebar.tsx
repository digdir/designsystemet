import {
  Button,
  Dialog,
  Paragraph,
  EXPERIMENTAL_Suggestion as Suggestion,
} from '@digdir/designsystemet-react';
import { useDebounceCallback } from '@internal/components';
import { ChevronRightLastIcon } from '@navikt/aksel-icons';
import cl from 'clsx/lite';
import {
  type HTMLAttributes,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router';
import classes from './sidebar.module.css';

export type SidebarProps = {
  cats: {
    [key: string]: {
      title: string;
      url: string;
      keywords?: string;
    }[];
  };
  title: string;
  hideCatTitle?: boolean;
  /**
   * Show a search input above the sidebar navigation that filters items by
   * title and keywords.
   */
  searchable?: boolean;
  /**
   * mapped list of suffixes to it's category key
   */
  suffix?: {
    [categoryKey: string]: string;
  };
} & HTMLAttributes<HTMLDivElement>;

export const Sidebar = ({
  cats,
  title,
  hideCatTitle = false,
  searchable = false,
  suffix = {},
  className,
  ...props
}: SidebarProps) => {
  const { t } = useTranslation();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState('');

  const filteredCats = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) {
      return cats;
    }

    const result: SidebarProps['cats'] = {};
    for (const [key, value] of Object.entries(cats)) {
      const items = value.filter((item) => {
        const itemTitle = t(`sidebar.items.${item.title}`, item.title);
        const haystack =
          `${itemTitle} ${item.title} ${item.keywords ?? ''}`.toLowerCase();
        return haystack.includes(normalizedQuery);
      });
      if (items.length) {
        result[key] = items;
      }
    }
    return result;
  }, [cats, query, t]);

  const hasResults = Object.values(filteredCats).some(
    (value) => value.length > 0,
  );

  const resultCount = useMemo(
    () =>
      Object.values(filteredCats).reduce((sum, value) => sum + value.length, 0),
    [filteredCats],
  );

  const [announce, setAnnounce] = useState('');
  /* delay announce so it is not interrupted while the user is typing */
  const debouncedAnnounce = useDebounceCallback((value: string) => {
    setAnnounce(value);
  }, 1000);

  useEffect(() => {
    if (!searchable || !query.trim()) {
      debouncedAnnounce('');
      return;
    }
    debouncedAnnounce(
      `${t('search.srA')} ${resultCount} ${t('search.srB')} ${query}`,
    );
  }, [searchable, query, resultCount, t, debouncedAnnounce]);

  /* Rendered twice: inline on wide screens, and in a drawer on narrow screens. Only one is shown at a time */
  const nav = (
    <nav aria-label={t(`sidebar.${title}`, title)}>
      {hideCatTitle ? null : (
        <Paragraph data-size='md' className={classes.title}>
          {t(`sidebar.${title}`, title)}
        </Paragraph>
      )}
      {searchable ? (
        <Suggestion className={classes.search} data-size='sm'>
          <Suggestion.Input
            type='search'
            aria-label={t('sidebar.search.label', 'Search')}
            onInput={(e) => setQuery(e.currentTarget.value)}
          />
          <Suggestion.Clear onClick={() => setQuery('')} />
        </Suggestion>
      ) : null}
      {searchable ? (
        <div
          className='ds-sr-only'
          aria-live='assertive'
          aria-atomic='true'
          aria-relevant='text'
        >
          {announce}
        </div>
      ) : null}
      {searchable && !hasResults ? (
        <Paragraph data-size='sm' className={classes.noResults}>
          {t('sidebar.search.noResults', 'No results')}
        </Paragraph>
      ) : null}
      <ul className='ds-list--unstyled'>
        {Object.entries(filteredCats).map(([key, value]) => {
          if (!value.length) {
            return null;
          }
          return (
            <li key={key} className={classes.listGroup}>
              <Paragraph data-size='sm' className={classes.innerTitle} asChild>
                <div>{t(`sidebar.categories.${key}`, key)}</div>
              </Paragraph>
              <ul className={cl('ds-list--unstyled', classes.innerList)}>
                {value.map((item) => (
                  <li key={item.url}>
                    <Button
                      asChild
                      variant='tertiary'
                      data-size='sm'
                      className={classes.link}
                    >
                      <NavLink
                        to={item.url + (suffix[key] || '')}
                        onClick={() => dialogRef.current?.close()}
                      >
                        {t(`sidebar.items.${item.title}`, item.title)}
                      </NavLink>
                    </Button>
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ul>
    </nav>
  );

  return (
    <div
      className={cl(className, 'l-sidebar-left', classes.sidebar)}
      {...props}
    >
      <Button
        className={classes.toggleBtn}
        data-size='md'
        data-color='neutral'
        variant='secondary'
        command='show-modal'
        commandfor='sidebar-nav'
      >
        {t('sidebar.show')} {t(`sidebar.sidebar`)}
        <ChevronRightLastIcon aria-hidden />
      </Button>
      <div className={classes.inline}>{nav}</div>
      <Dialog
        id='sidebar-nav'
        ref={dialogRef}
        placement='left'
        closedby='any'
        closeButton={t('header.close-menu')}
        className={classes.drawer}
      >
        {nav}
      </Dialog>
    </div>
  );
};
