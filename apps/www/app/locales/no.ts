import no from '@internal/components/src/_locales/no';

export default {
  ...no,
  'version-banner': {
    message:
      'Denne dokumentasjonen gjelder Designsystemet {{version}}, som er en eldre versjon. For den nyeste versjonen, se',
  },
  'redirect-banner': {
    message:
      'Du kom hit via en gammel lenke ({{from}}) som slutter å virke {{date}}. Oppdater lenken eller bokmerket ditt til adressen på denne siden.',
  },
  frontpage: {
    heading: 'Bygg digitale tjenester',
    emphasis: 'for alle',
    description:
      'På designsystemet.no finner du tilgjengelige komponenter, mønstre og veiledning. Bruk det du trenger, med din egen visuelle profil.',
    start: 'Kom i gang',
    components: 'Se komponenter',
    preview: {
      label: 'Prøv tema på illustrasjonen',
      night: 'Natt',
      fjord: 'Fjordblå',
      forest: 'Skoggrønn',
      heather: 'Lynglilla',
      sunset: 'Solrød',
    },
    figma: {
      title: 'Design i Figma',
      description:
        'Hent komponentene og variablene fra vårt felles bibliotek i Figma.',
    },
    code: {
      title: 'Kom i gang med kode',
      description:
        'Sett opp prosjektet ditt med CSS, webkomponenter eller React.',
    },
    theme: {
      title: 'Bygg ditt eget tema',
      description:
        'Velg farger, typografi og former som passer din visuelle profil.',
    },
    guides: {
      title: 'Fra del til helhet',
      description:
        'Hvordan lager du et skjema som er lett å fylle ut? Se hvordan du kan kombinere komponenter og hjelpe folk gjennom en tjeneste.',
      patterns: 'Utforsk mønstre',
      accessibility: 'Les om universell utforming',
      practices: 'Finn råd om god praksis',
    },
    'latest-news': {
      title: 'Siste fra bloggen',
      seeAllPosts: 'Se alle blogginnlegg',
    },
    community: {
      title: 'Bli med i fellesskapet',
      description:
        'Vi utvikler designsystemet.no på tvers av offentlig sektor. Del erfaringer, still spørsmål eller bidra med kode.',
      about: 'Mer om samarbeidet',
      slack: 'Bli med på Slack',
      github: 'Bidra på GitHub',
      email: 'Send en e-post',
    },
    meta: {
      title: 'En felles digital verktøykasse',
      description:
        'Utforsk tilgjengelige komponenter for Figma og kode, felles mønstre og veiledning for å lage digitale tjenester med din egen visuelle profil.',
    },
  },
  blog: {
    tag: 'Bloggen',
    title: 'Bloggen',
    description:
      'Historier fra team som lager offentlige tjenester, og nytt fra designsystemet.no.',
    search: 'Søk i innlegg',
    subscribe: 'Abonner via',
    matches_one: '{{count}} innlegg',
    matches_other: '{{count}} innlegg',
    empty: 'Ingen treff. Prøv en annen tittel, forfatter eller et annet tema.',
    latest: 'Nyeste innlegg',
    write: {
      title: 'Vil du skrive for bloggen?',
      description:
        'Har du noe du ønsker å dele med andre i fellesskapet? Kontakt oss på ',
      slack: 'Slack',
      or: 'eller via',
      email: 'e-post',
    },
  },
  changelog: {
    title: 'Endringslogg',
    description:
      'Hva som er endret i hver versjon av kodepakkene, Figma-filen og dokumentasjonen.',
    search: 'Søk i endringsloggen',
    packages: 'Vis endringer i',
    documentation: 'Dokumentasjon',
    version: 'Versjon',
    matches_one: '{{count}} endring passer søket',
    matches_other: '{{count}} endringer passer søket',
    results_one: '{{count}} versjon',
    results_other: '{{count}} versjoner',
    reset: 'Nullstill filter',
    empty:
      'Ingen endringer passer filteret. Prøv andre ord eller pakker, eller nullstill filteret.',
    released: 'Utgitt',
    'figma-published': 'Publisert i Figma',
    'no-changes': 'Ingen endringer i denne versjonen.',
    'no-changes-in-packages': 'Ingen endringer i de valgte pakkene.',
    'packages-label': 'Pakker:',
    pagination: 'Sider i endringsloggen',
    'previous-page': 'Forrige side',
    'next-page': 'Neste side',
    page: 'Side {{page}}',
    'page-of': 'side {{page}} av {{total}}',
  },
  sidebar: {
    Components: 'Komponenter',
    Blogg: 'Blogg',
    Tokens: 'Tokens',
    categories: {
      'Getting Started': 'Kom i gang',
      'Design Principles': 'Designprinsipper',
      Figma: 'Figma',
      Code: 'Kode',
      About: 'Om',
      components: 'Komponenter',
      getStarted: 'Kom i gang',
      typography: 'Typografi',
      utilities: 'Hjelpeverktøy',
      utilitiesReact: 'Hjelpeverktøy for React',
    },
    items: {
      Introduction: 'Introduksjon',
      Installation: 'Installasjon',
      Typography: 'Typografi',
      Colors: 'Farger',
      Layout: 'Layout',
      Accessibility: 'Tilgjengelighet',
      Contribution: 'Bidrag',
    },
    show: 'Vis',
    hide: 'Skjul',
    sidebar: 'sidemeny',
    search: {
      label: 'Søk i sidemeny',
      noResults: 'Ingen treff',
    },
  },
  navigation: {
    intro: 'Intro',
    fundamentals: 'Kom i gang',
    'best-practices': 'God praksis',
    patterns: 'Mønstre',
    blog: 'Blogg',
    components: 'Komponenter',
    'theme-builder': 'Temabygger',
  },
  accessibility: {
    'skip-link': 'Hopp til hovedinnhold',
  },
  'consent-banner': {
    heading: 'Får vi samle informasjon om hvordan nettsiden brukes?',
    approve: 'Ja',
    decline: 'Nei',
    'desc-start':
      'Hvis du svarer ja, lagrer og analyserer vi informasjon som hjelper oss å forbedre nettsiden.',
    'desc-end': 'Du kan når som helst endre valget ditt nederst på siden.',
    'desc-link': 'Mer om hva vi lagrer og hvorfor.',
    'necessary-info-link': 'Vi lagrer også nødvendig informasjon',
    'necessary-info-end':
      'som ikke kan velges bort. Dette gjør at nettsiden fungerer og er trygg.',
  },
  errors: {
    default: {
      title: 'Oops!',
      details: 'En uventet feil oppstod.',
    },
    '404': {
      title: '404 - Vi finner ikke siden',
      details: 'Det kan hende siden har blitt flyttet eller slettet.',
    },
    generic: {
      title: 'Feil',
      'go-to-homepage': 'Gå til forsiden',
    },
  },
  components: {
    title: 'Komponenter',
    description:
      'Designsystemet inneholder grunnleggende komponenter som kan brukes uavhengig av rammeverk, og settes sammen på mange ulike måter og i forskjellige mønstre.',
    accessibility: {
      title: 'Universell utforming',
    },
    'css-variables': {
      caption: 'CSS-variabler',
      name: 'Navn',
      value: 'Verdi',
    },
    'no-relevant-data-attributes': 'Ingen relevante data-attributter funnet.',
    'no-relevant-css-variables': 'Ingen relevante css-variabler funnet.',
    'data-attributes': 'Data-attributter',
  },
  component: {
    overview: 'Oversikt',
    code: 'Kode',
    accessibility: 'Tilgjengelighet',
  },
  patterns: {
    meta: {
      title: 'Mønstre',
      description:
        'Mønstre er retningslinjer og anbefalinger for hvordan interaksjon og gjentagende brukeroppgaver skal løses. Når de samme mønstrene brukes på tvers, skaper vi gjenkjennelighet i tjenestene.',
    },
    title: 'Mønstre',
    description:
      'Mønstre er retningslinjer og anbefalinger for hvordan interaksjon og gjentagende brukeroppgaver skal løses. Når de samme mønstrene brukes på tvers, skaper vi gjenkjennelighet i tjenestene.',
  },
  fundamentals: {
    title: 'Kom i gang',
    description:
      'Lær mer om Designsystemet, de grunnleggende designelementene, og hvordan du kommer i gang som designer eller utvikler.',
  },
  intro: {
    title: 'Introduksjon',
    description:
      'Designsystemet løser felles utfordringer i utvikling av digitale tjenester gjennom gjenbruk, samarbeid og støtte for universell utforming.',
  },
  'best-practices': {
    title: 'God praksis',
    description:
      'Her deler vi god praksis med hverandre. Råd og veiledning som kan bidra til å lage bedre helhetlige tjenester samles her.',
    back: 'Tilbake',
    'breadcrumbs-label': 'Du er her:',
  },
  mdx: {
    error: {
      loading: 'Kunne ikke laste innhold',
    },
  },
  video: {
    'watch-video': 'Se video på {{url}}',
  },
  image: {
    'enlarged-text': 'Klikk på bildet eller trykk Escape for å lukke',
    'aria-label': {
      enlarged: 'Klikk for å minimisere bilde.',
      normal: 'Klikk for å forstørre bilde.',
    },
  },
  'color-examples': {
    colors: {
      red: 'Rød',
      orange: 'Oransje',
      yellow: 'Gul',
      green: 'Grønn',
      teal: 'Turkis',
      blue: 'Blå',
      purple: 'Lilla',
    },
  },
  'size-examples': {
    button: 'Knapp',
    'font-size': '{{size}} font',
    height: 'Høyde',
    'medium-title': 'Eksempel med Medium-komponenter',
    input: 'Input tekst',
    device: 'Enhet',
    desktop: 'Desktop',
    mobile: 'Mobil',
    search: 'Søk',
    'new-user': 'Ny bruker',
    'log-in': 'Logg inn',
  },
  'color-info-table': {
    name: 'Navn',
    usage: 'Bruksområde',
    contrast: 'Minimumskontrast',
    'contrast-against': '{{ratio}}:1 mot',
    'all-in-group': 'alle {{group}}-farger',
  },
  'image-banner': {
    'play-video': 'Spill av video',
    'pause-video': 'Sett video på pause',
  },
  'live-component': {
    'edit-code': 'Rediger React-kode',
    code: 'Kode',
    'code-error': 'Koden har en feil. Den vises under eksempelet.',
    'invert-color-scheme': 'flipp mellom mørk og lys modus',
    language: 'Kodespråk',
    copy: 'Kopier',
    copied: 'Kopiert',
    reset: 'Nullstill',
  },
  toc: {
    title: 'På denne siden',
    feedback: {
      link: 'Send innspill på GitHub',
      page: 'Har du innspill til denne siden?',
      component: 'Har du innspill til komponenten?',
    },
  },
  search: {
    title: 'Hva leter du etter?',
    placeholder: 'Søk etter komponenter, retningslinjer og mer…',
    label: 'Søk i dokumentasjonen',
    'no-results': 'Ingen resultater funnet for',
    'suggestions-title': 'Prøv å søke etter…',
    close: 'Lukk søk',
    results: 'Søkeresultater',
    srA: 'fant',
    srB: 'resultater for',
    type: {
      intro: 'Intro',
      component: 'Komponent',
      blog: 'Bloggen',
      fundamentals: 'Kom i gang',
      'best-practices': 'God praksis',
      patterns: 'Mønstre',
    },
    suggestions: {
      '1': 'Eksterne lenker',
      '2': 'Webkomponenter',
    },
  },
  do: 'Gjør slik',
  dont: 'Unngå dette',
  contributors: 'Bidragsytere',
  editOnGithub: 'Rediger denne siden på github.com (åpnes i ny fane)',
  updated: 'Oppdatert',
  'roi-calculator': {
    title: 'Hva kan din virksomhet spare?',
    description:
      'Bruk kalkulatoren til å se hvor mange timer din virksomhet kan spare ved å bruke Designsystemet i nye løsninger.',
    radios: {
      direct: 'Vi skal bruke det direkte i løsninger',
      build: 'Vi skal bygge eget designsystem på toppen av Designsystemet',
    },
    inputs: {
      newSolutions: {
        label: 'Antall nye løsninger per år',
        suffix: 'nye løsninger per år',
      },
      numberOfDevs: {
        label: 'Antall årsverk på design og frontend per løsning',
        suffix: 'årsverk',
      },
    },
    savedHours:
      'Virksomheten får frigjort {{hours}} timer per år ({{years}} årsverk)',
    usageLegend: 'Hvordan skal dere bruke Designsystemet?',
  },
};
