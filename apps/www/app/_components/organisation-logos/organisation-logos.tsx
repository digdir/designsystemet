import { Paragraph } from '@digdir/designsystemet-react';
import { useTranslation } from 'react-i18next';
import classes from './organisation-logos.module.css';

type Organisation = {
  no: string;
  en: string;
  width: number;
};

const organisations = {
  digdir: { no: 'Digdir', en: 'Digdir', width: 115 },
  'oslo-kommune': { no: 'Oslo kommune', en: 'City of Oslo', width: 105 },
  nav: { no: 'Nav', en: 'Nav', width: 80 },
  skatteetaten: {
    no: 'Skatteetaten',
    en: 'The Norwegian Tax Administration',
    width: 140,
  },
  bronnoysundregistrene: {
    no: 'Brønnøysundregistrene',
    en: 'The Brønnøysund Register Centre',
    width: 215,
  },
  politiet: {
    no: 'Politiet',
    en: 'Norwegian Police Service',
    width: 145,
  },
  entur: { no: 'Entur', en: 'Entur', width: 90 },
  nrk: { no: 'NRK', en: 'NRK', width: 75 },
  ssb: {
    no: 'Statistisk sentralbyrå (SSB)',
    en: 'Statistics Norway (SSB)',
    width: 180,
  },
  tolletaten: { no: 'Tolletaten', en: 'Norwegian Customs', width: 165 },
  udir: {
    no: 'Utdanningsdirektoratet (Udir)',
    en: 'The Norwegian Directorate for Education and Training',
    width: 145,
  },
  mattilsynet: {
    no: 'Mattilsynet',
    en: 'Norwegian Food Safety Authority',
    width: 155,
  },
  'ks-digital': { no: 'KS Digital', en: 'KS Digital', width: 130 },
} satisfies Record<string, Organisation>;

type OrganisationLogosProps = {
  logos: (keyof typeof organisations)[];
  caption: string;
};

export const OrganisationLogos = ({
  logos,
  caption,
}: OrganisationLogosProps) => {
  const { i18n } = useTranslation();
  const lang = i18n.language === 'en' ? 'en' : 'no';

  const names = new Intl.ListFormat(i18n.language).format(
    logos.map((logo) => organisations[logo][lang]),
  );

  return (
    <figure className={classes.container}>
      <div className={classes.logos}>
        {logos.map((logo) => (
          <img
            key={logo}
            src={`/img/logos/${logo}.svg`}
            alt=''
            width={organisations[logo].width}
          />
        ))}
      </div>
      <Paragraph asChild data-size='sm'>
        <figcaption>
          {caption}: {names}
        </figcaption>
      </Paragraph>
    </figure>
  );
};
