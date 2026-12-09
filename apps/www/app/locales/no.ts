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
    heading: 'Designsystemet hjelper deg å lage gode digitale tjenester',
    'get-started': {
      title: 'Kom i gang',
      description: 'Lær hvordan du kommer i gang med Designsystemet',
    },
    patterns: {
      title: 'Mønstre',
      description:
        'Forstå hvordan felles mønstre bidrar til gjenkjennelige brukeropplevelser',
    },
    components: {
      title: 'Komponenter',
      description: 'Se oversikten over rammeverkuavhengige UI-komponenter.',
    },
    toolbox: {
      title: 'En felles digital verktøykasse',
      description:
        'Designsystemet er en felles verktøykasse med rammeverkuavhengige UI-komponenter og retningslinjer for utvikling av digitale tjenester. Du kan bruke hele verktøykassen, eller plukke ut de delene som gir verdi i din løsning. Det er gratis, brukes sammen med virksomhetens egen visuelle profil og bidrar til effektiv produktutvikling og helhetlige brukeropplevelser.',
      link: 'Les mer om Designsystemet',
    },
    'components-section': {
      title: 'Tilgjengelige og fleksible komponenter',
      description:
        'Når vi lager de mest grunnleggende komponentene bare én gang, sikrer vi god kvalitet. Komponenten blir godt testet og ivaretar krav til universell utforming. Komponentene finnes for Figma, CSS, en rammeverkuavhengig web-pakke og React. Bruk de komponentene som gir verdi i din løsning, og bygg videre på toppen av dem når du trenger det.',
      link: 'Les mer om universell utforming',
      fallbackImgAlt:
        'Designskisse av en mobiltelefon som har komponenter fra Designsystemet i seg.',
    },
    'theme-section': {
      title: 'Bruk egne tema',
      description:
        'Designsystemet støtter ulike identiteter gjennom tema. Du kan bruke Temabyggeren for å komme i gang, og bygge videre på temaet slik at det passer din profil og løsning. På denne måten kan alle ta utgangspunkt i samme designsystem-fundament, men tilpasse det til ulike avsenderidentiteter.',
      link: 'Bygg ditt tema',
      fallbackImgAlt:
        'Designskisse av en nettside som viser hvordan Designsystemet kan tilpasses ulike identiteter.',
    },
    'latest-news': {
      title: 'Siste nytt fra Designsystemet',
      seeAllPosts: 'Se alle blogginnlegg',
    },
    'join-section': {
      title: 'Bli med å utvikle Designsystemet!',
      description:
        'Ved å samarbeide om Designsystemet kan vi lage mer gjenkjennelige brukeropplevelser på tvers av offentlig sektor. Samtidig sparer vi oss for å gjøre de samme oppgavene flere ganger. Designsystemet skal være et felles hjem for gjenbrukbare komponenter, god praksis, interaksjonsmønstre, brukerdialog, innsikt og mer. Vil du høre mer eller hjelpe? Ta kontakt med oss!',
      buttons: {
        slack: 'Bli med på Slack',
        github: 'Bidra på GitHub',
        email: 'Send en epost',
      },
    },
    'collaborators-section': {
      title: 'Lages på tvers av virksomheter',
      description:
        'Et felles løft for bedre brukeropplevelser på tvers. Sammen utvikler vi et felles fundament for gode, tilgjengelige og helhetlige digitale løsninger.',
    },
    meta: {
      title: 'En felles digital verktøykasse',
      description:
        'Designsystemet er en felles verktøykasse med grunnleggende UI-komponenter, retningslinjer og mønstre, som du kan bruke når du utvikler digitale tjenester. Designsystemet bidrar til effektiv produktutvikling og helhetlige brukeropplevelser.',
    },
  },
  blog: {
    tag: 'Bloggen',
    title: 'Bloggen',
    description:
      'Her finner du historier, erfaringer og oppdateringer fra Designsystemet. Et sted for å lære av hverandre og holde deg oppdatert. Du kan abonnere på bloggen gjennom <0>RSS</0> eller <1>Atom</1>',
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
  'color-name-anatomy': {
    name: 'Navn',
    group: 'Gruppe',
    variant: 'Variant',
  },
  'color-usage': {
    label: 'Eksempel på hvor fargene brukes',
    ai: 'Denne løsningen er laget med hjelp av AI',
    eyebrow: 'Skjema 1',
    title: 'Opprett ny bruker',
    username: 'Brukernavn',
    password: 'Passord',
    error: 'Passordet må inneholde minst 12 tegn',
    create: 'Opprett bruker',
    cancel: 'Avbryt',
    parts: {
      'ai-icon': 'sirkelen bak AI-ikonet',
      card: 'boksen med AI-merknaden',
      eyebrow: 'teksten «Skjema 1»',
      title: 'overskriften',
      username: 'kanten på feltet Brukernavn',
      page: 'bakgrunnen bak skjemaet',
      password: 'kanten på feltet Passord, som har en feil',
      'error-text': 'teksten og ikonet i feilmeldingen',
      'error-background': 'bakgrunnen i feilmeldingen',
      divider: 'skillelinjen over knappene',
      cancel: 'kanten på Avbryt-knappen',
      create: 'bakgrunnen på Opprett bruker-knappen',
      'create-text': 'teksten på Opprett bruker-knappen',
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
