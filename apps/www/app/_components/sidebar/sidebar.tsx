import {
  Button,
  Details,
  Link,
  Paragraph,
  EXPERIMENTAL_Suggestion as Suggestion,
} from '@digdir/designsystemet-react';
import { useDebounceCallback } from '@internal/components';
import {
  ChevronDownIcon,
  ComponentFillIcon,
  HexagonGridIcon,
  InformationIcon,
  TasklistIcon,
  XMarkIcon,
} from '@navikt/aksel-icons';
import cl from 'clsx/lite';
import {
  type HTMLAttributes,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink, useParams } from 'react-router';
import classes from './sidebar.module.css';

const sections = {
  intro: { icon: <InformationIcon aria-hidden />, color: 'brand2' },
  fundamentals: { icon: <TasklistIcon aria-hidden />, color: 'brand2' },
  patterns: { icon: <HexagonGridIcon aria-hidden />, color: 'brand1' },
  components: { icon: <ComponentFillIcon aria-hidden />, color: 'brand3' },
} as const;

export type SidebarProps = {
  cats: {
    [key: string]: {
      title: string;
      url: string;
      keywords?: string;
    }[];
  };
  section: keyof typeof sections;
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
  section,
  searchable = false,
  suffix = {},
  className,
  ...props
}: SidebarProps) => {
  const { t } = useTranslation();
  const { lang } = useParams();
  const { color, icon } = sections[section];
  const title = t(`${section}.title`);
  const closeMenuRef = useRef<HTMLButtonElement>(null);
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

  return (
    <div
      className={cl(className, 'l-sidebar-left', classes.sidebar)}
      data-color='neutral'
      {...props}
    >
      <Button
        className={classes.toggleBtn}
        data-size='md'
        data-color={color}
        variant='tertiary'
        popoverTarget='sidebar-nav'
        popoverTargetAction='show'
      >
        {icon}
        {title}
        <span className='ds-sr-only'>
          {t('sidebar.show')} {t('sidebar.sidebar')}
        </span>
        <ChevronDownIcon aria-hidden />
      </Button>

      <nav
        popover='auto'
        id='sidebar-nav'
        aria-label={title}
        className={classes.menu}
      >
        <div className={classes.tools}>
          <div className={classes.title}>
            <Link asChild data-color={color}>
              <NavLink
                to={`/${lang}/${section}`}
                end
                onClick={() => closeMenuRef.current?.click()}
              >
                {icon}
                {title}
              </NavLink>
            </Link>
            <Button
              data-color='neutral'
              ref={closeMenuRef}
              icon={true}
              popoverTarget='sidebar-nav'
              popoverTargetAction='hide'
              variant='tertiary'
              aria-label={t('header.close-menu')}
              className={classes.closeButton}
            >
              <XMarkIcon aria-hidden />
            </Button>
          </div>
          {searchable ? (
            <Suggestion className={classes.search} data-size='sm'>
              <Suggestion.Input
                type='search'
                aria-label={t('sidebar.search.label')}
                placeholder={t('sidebar.search.label')}
                onInput={(e) => setQuery(e.currentTarget.value)}
              />
              <Suggestion.Clear onClick={() => setQuery('')} />
            </Suggestion>
          ) : null}
        </div>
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
        {Object.entries(filteredCats).map(([key, value]) => {
          if (!value.length) {
            return null;
          }
          const label = t(`sidebar.categories.${key}`, key);
          const links = (
            <ul className={classes.list}>
              {value.map((item) => (
                <li key={item.url}>
                  <Link asChild data-color='accent' data-size='sm'>
                    <NavLink
                      to={item.url + (suffix[key] || '')}
                      className={classes.link}
                      onClick={() => closeMenuRef.current?.click()}
                    >
                      {t(`sidebar.items.${item.title}`, item.title)}
                    </NavLink>
                  </Link>
                </li>
              ))}
            </ul>
          );
          if (!key.trim()) return <div key={key}>{links}</div>;
          if (query.trim())
            return (
              <div key={key}>
                <Paragraph className={classes.resultTitle} data-size='sm'>
                  {label}
                </Paragraph>
                {links}
              </div>
            );
          return (
            <Details
              key={key}
              className={classes.group}
              defaultOpen
              data-size='sm'
            >
              <Details.Summary>
                {label}
                <span>{value.length}</span>
              </Details.Summary>
              <Details.Content>{links}</Details.Content>
            </Details>
          );
        })}
      </nav>
    </div>
  );
};
