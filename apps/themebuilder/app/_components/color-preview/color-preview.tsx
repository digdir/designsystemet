import {
  Button,
  Card,
  Checkbox,
  Heading,
  Paragraph,
  Switch,
  ToggleGroup,
} from '@digdir/designsystemet-react';
import cl from 'clsx/lite';
import { type HTMLAttributes, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useColorScheme } from '~/_hooks/use-color-scheme';
import { generateColorVars, type ThemeColor } from '~/model/theme-colors';
import { useThemeStore } from '~/model/theme-store';
import listClasses from './card.module.css';
import classes from './color-preview.module.css';

type ViewType = 'list' | 'grid';

const DEFAULT_VIEW: ViewType = 'grid';

const CardWrapper = ({ color, view, ...rest }: CardProps) =>
  view === 'list' ? (
    <VerticalCard color={color} {...rest} />
  ) : (
    <HorizontalCard color={color} {...rest} />
  );

export const ColorPreview = () => {
  const { t } = useTranslation();
  const [colorScheme] = useColorScheme();
  const { colors } = useThemeStore();
  const [view, setView] = useState<ViewType>(DEFAULT_VIEW);

  return (
    <div className='panelContainer'>
      <div className='panelLeft'>
        <div className='panelTop'>
          <Heading data-size='xs'>{t('colorPreview.title')}</Heading>
          <Paragraph data-size='sm'>{t('colorPreview.description')}</Paragraph>
          <Paragraph data-size='sm'>{t('colorPreview.note')}</Paragraph>
        </div>
        <div className='panelBottom'>
          <div className={classes.label}>{t('colorPreview.view')}</div>
          <ToggleGroup
            aria-label={t('colorPreview.view')}
            data-size='sm'
            defaultValue={DEFAULT_VIEW}
            onChange={(value: string) => setView(value as ViewType)}
          >
            <ToggleGroup.Item value='grid'>
              {t('colorPreview.grid')}
            </ToggleGroup.Item>
            <ToggleGroup.Item value='list'>
              {t('colorPreview.list')}
            </ToggleGroup.Item>
          </ToggleGroup>
        </div>
      </div>
      <div
        className={cl(
          'panelRight',
          view === 'grid' ? classes.grid : classes.list,
        )}
      >
        {colors.map((color) => (
          <CardWrapper
            view={view}
            key={color.name}
            color={color}
            style={generateColorVars(color.colors, colorScheme)}
          />
        ))}
      </div>
    </div>
  );
};

type CardProps = {
  color: ThemeColor;
  view?: ViewType;
} & Omit<HTMLAttributes<HTMLDivElement>, 'color'>;

const HorizontalCard = ({ color, ...rest }: CardProps) => {
  const { t } = useTranslation();

  return (
    <Card variant='tinted' className={classes.card} {...rest}>
      <Heading className={classes.title} data-size='2xs'>
        {color.name}
      </Heading>
      <Paragraph data-size='sm' className={classes.desc}>
        {t('colorPreview.example-heading')}
      </Paragraph>
      <div className={classes.checkGroup}>
        <Checkbox
          data-size='sm'
          label={`${t('colorPreview.checkbox')} 1`}
          value='one'
          defaultChecked
        />
        <Checkbox
          data-size='sm'
          label={`${t('colorPreview.checkbox')} 2`}
          value='two'
        />
      </div>
      <div className={classes.btnGroup}>
        <Button data-size='sm'>{t('colorPreview.primary')}</Button>
        <Button data-size='sm' variant='secondary'>
          {t('colorPreview.secondary')}
        </Button>
      </div>
    </Card>
  );
};
const VerticalCard = ({ color, ...rest }: CardProps) => {
  const { t } = useTranslation();

  return (
    <Card
      variant='tinted'
      className={cl(classes.card, listClasses.card)}
      {...rest}
    >
      <div className={listClasses.text}>
        <Heading className={listClasses.title} data-size='2xs'>
          {color.name}
        </Heading>
        <Paragraph className={classes.desc} data-size='sm'>
          {t('colorPreview.example-heading')}
        </Paragraph>
      </div>
      <div className={listClasses.checkGroup}>
        <Checkbox
          data-size='sm'
          label={t('colorPreview.checkbox')}
          value='value'
        />
        <Switch
          position='start'
          data-size='sm'
          label={t('colorPreview.switch')}
        />
      </div>
      <div className={classes.btnGroup}>
        <Button data-size='sm'>{t('colorPreview.primary')}</Button>
        <Button data-size='sm' variant='secondary'>
          {t('colorPreview.secondary')}
        </Button>
      </div>
    </Card>
  );
};
