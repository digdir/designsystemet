import { Link, Paragraph } from '@digdir/designsystemet-react';
import cl from 'clsx/lite';
import type { HTMLAttributes } from 'react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { TableOfContentsItem } from '~/_utils/extract-toc';
import classes from './toc.module.css';

export type TableOfContentsProps = {
  items: TableOfContentsItem[];
  level?: number;
} & HTMLAttributes<HTMLDivElement>;

export const TableOfContents = ({
  children,
  items,
  level = 2,
  className,
  ...props
}: TableOfContentsProps) => {
  const [activeItem, setActiveItem] = useState<string>('');

  const { t } = useTranslation();

  const filteredItems = items.filter((item) => item.level <= level);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.id;
            setActiveItem(id);
          }
        });
      },
      { rootMargin: '0px 0px -60% 0px' },
    );

    const headingElements = filteredItems.map((item) =>
      document.getElementById(item.id),
    );

    headingElements.forEach((element) => {
      if (element) observer.observe(element);
    });

    return () => {
      headingElements.forEach((element) => {
        if (element) observer.unobserve(element);
      });
      observer.disconnect();
    };
  }, [filteredItems]);

  return (
    <aside
      data-color='neutral'
      data-size='md'
      data-toc
      className={cl(classes['table-of-contents'], className)}
      {...props}
    >
      {filteredItems.length > 1 && (
        <>
          <Paragraph data-size='sm' asChild>
            <h2>{t('toc.title')}</h2>
          </Paragraph>
          <ol>
            {filteredItems.map((item) => (
              <li key={item.id}>
                <Link
                  data-size='sm'
                  data-color={activeItem === item.id ? 'accent' : 'neutral'}
                  href={`#${item.id}`}
                  data-level={item.level}
                  aria-current={activeItem === item.id}
                >
                  {item.title}
                </Link>
              </li>
            ))}
          </ol>
        </>
      )}
      {children}
    </aside>
  );
};
