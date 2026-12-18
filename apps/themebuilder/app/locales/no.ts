import no from '@internal/components/src/_locales/no';
import colorStepDialog from './no/color-step-dialog';
import exportTheme from './no/export-theme';

export default {
  ...no,
  navigation: {
    intro: 'Intro',
    fundamentals: 'Kom i gang',
    'best-practices': 'God praksis',
    patterns: 'Mønstre',
    blog: 'Blogg',
    components: 'Komponenter',
    'theme-builder': 'Temabygger',
  },
  errors: {
    default: {
      title: 'Oops!',
      details: 'En uventet feil oppstod.',
    },
    '404': {
      title: 'Beklager, vi fant ikke siden',
      details:
        'Denne siden kan være slettet eller flyttet, eller det er en feil i lenken.',
    },
    generic: {
      'go-to-homepage': 'Gå til forsiden',
    },
  },
  accessibility: {
    'skip-link': 'Hopp til hovedinnhold',
  },
  common: {
    save: 'Lagre',
    cancel: 'Avbryt',
  },
  meta: {
    title: 'Temabygger',
    description: 'Bygg ditt eget tema med Designsystemet',
  },
  themeBuilder: {
    title: 'Temabygger',
    'active-theme': 'Tema',
    'toggle-editor': 'Åpne eller lukke temaredigering',
    'documentation-link': 'Les dokumentasjon om eget tema',
  },
  editThemes: {
    'edit-themes': 'Rediger temaer',
    'theme-names': 'Temanavn',
    'remove-theme': 'Slett tema {{name}}',
    'add-theme': 'Legg til tema',
    'theme-name': 'Temanavn',
    'invalid-theme-name':
      'Bruk kun små bokstaver a-z og tall, med enkle bindestreker mellom.',
    'duplicate-theme-name': 'Et tema med dette navnet finnes allerede.',
  },
  shareTheme: {
    share: 'Del som lenke',
    description:
      'Lag lenker som åpner temaene dine i temabyggeren. Temaene lagres da på serveren vår, og endringene dine lagres mens du jobber.',
    'two-links':
      'Du får én lenke for å se temaene, og én som også lar andre endre dem.',
    linked:
      'Endringene dine lagres mens du jobber. Del visningslenken for å vise temaene dine, eller redigeringslenken for å la andre endre dem.',
    create: 'Lag lenker',
    creating: 'Lager lenker...',
    'view-link': 'Lenke for visning',
    'view-link-description':
      'Åpner temaene dine. Endringer som gjøres fra denne lenken lagres ikke.',
    'edit-link': 'Lenke for redigering',
    'edit-link-description':
      'Alle som har denne lenken kan endre temaene dine.',
    'copy-view': 'Kopier visningslenke',
    'copy-edit': 'Kopier redigeringslenke',
    'copied-view': 'Visningslenken er kopiert.',
    'copied-edit': 'Redigeringslenken er kopiert.',
    'copy-failed':
      'Lenken kunne ikke kopieres. Den er markert, så du kan kopiere den selv.',
    'copy-description':
      'Vil du jobbe videre uten å endre det andre ser på disse lenkene?',
    'create-copy': 'Lag en kopi med nye lenker',
    'copy-created':
      'Du jobber nå i en kopi. Endringene dine lagres til de nye lenkene.',
    close: 'Lukk',
    'error-generic': 'Lenkene kunne ikke lages. Prøv igjen senere.',
    'error-rate-limited':
      'Du har laget mange lenker på kort tid. Vent noen minutter og prøv igjen.',
    'error-too-large':
      'Det er for mange temaer eller farger til å dele som lenke.',
    synced: 'Synkronisert',
    syncing: 'Synkroniserer...',
    'sync-failed': 'Ikke synkronisert. Prøver igjen...',
    retry: 'Prøv nå',
    'sync-too-large':
      'Ikke synkronisert. Det er for mange temaer eller farger.',
    'sync-rejected': 'Ikke synkronisert. Disse endringene kan ikke lagres.',
    'sync-gone': 'Lenken finnes ikke lenger. Endringene dine lagres ikke.',
    'view-only': 'Kun visning. Endringene dine lagres ikke.',
  },
  importConfig: {
    title: 'Importer fra konfigurasjonsfil',
    description:
      'Har du allerede en konfigurasjonsfil? Velg den eller lim den inn her for å velge og redigere et tema. Den erstatter temaene du jobber med nå.',
    placeholder: 'Lim inn innholdet fra designsystemet.config.json her...',
    validate: 'Valider konfigurasjon',
    'select-theme': 'Velg et tema å redigere',
    'validation-error': 'Ugyldig konfigurasjonsfil',
    'validation-success': 'Konfigurasjonen er gyldig! Velg et tema nedenfor.',
    'no-themes': 'Ingen temaer funnet i konfigurasjonen',
    'edit-theme': 'Rediger tema',
    'import-config': 'Importer config',
    upload: 'Velg fil',
  },
  viewTabs: {
    label: 'Visning',
    examples: 'Eksempler',
    colorsystem: 'Fargesystem',
  },
  editorTabs: {
    colors: 'Farger',
    dimensions: 'Dimensjoner',
  },
  colorPreview: {
    title: 'Se fargene dine i bruk',
    description:
      'Hver farge som blir valgt med verktøyet får sitt eget kort i seksjonen til høyre slik at du kan se hvordan fargene harmonerer sammen.',
    note: 'Merk at kontrastfargen inne i knappen endrer seg fra hvit til svart, avhengig av om den valgte fargen er lys eller mørk for å oppnå best mulig kontrast.',
    view: 'Visning:',
    'example-heading': 'Farger gjør livet mer fargerikt',
    checkbox: 'Checkbox',
    switch: 'Switch',
    primary: 'Primær',
    secondary: 'Sekundær',
    grid: 'Rutenett',
    list: 'Liste',
  },
  examples: {
    'login-title': 'Logg inn i portalen',
    name: 'Navn',
    password: 'Passord',
    'forgot-password': 'Glemt passord?',
    login: 'Logg inn',
    mobile: 'Mobil',
    tablet: 'Tablet',
    computer: 'Datamaskin',
    tv: 'TV',
    sports: 'Sport',
    news: 'Nyheter',
    'news-title': 'Reiste alene til storbyen',
    'news-description': 'Mona kvist ville finne drømmen i New York City',
    search: 'Søk',
    'people-you-may-know': 'Folk du kanskje kjenner',
    follow: 'Følg',
    'all-users': 'Alle brukere',
    'select-action': 'Velg handling',
    duplicate: 'Dupliser',
    delete: 'Slett',
    update: 'Oppdater',
    execute: 'Utfør',
    'search-user': 'Søk etter bruker',
    email: 'Epost',
    phone: 'Telefon',
    settings: 'Innstillinger',
    'admin-display': 'Her kan du administrere visning',
    'display-mode': 'Visningsmodus',
    'select-color': 'Velg farge',
  },
  colorStepDialog,
  exportTheme,
  colorEditor: {
    'confirm-add-title': 'Legg til en farge i alle temaer?',
    'confirm-add-description':
      'Dette legger til en farge med samme startverdi i alle {{count}} temaer. Hvert tema kan deretter ha sin egen fargeverdi.',
    'confirm-add': 'Legg til i alle temaer',
    'confirm-remove-title': 'Slett en farge fra alle temaer?',
    'confirm-remove-description':
      'Dette sletter «{{name}}» og dens tokenoverstyringer fra alle {{count}} temaer. Dette kan ikke angres.',
    'confirm-remove': 'Slett fra alle temaer',
    'confirm-rename-title': 'Endre fargenavn i alle temaer?',
    'confirm-rename-description':
      'Dette endrer navnet fra «{{from}}» til «{{to}}» i alle {{count}} temaer, inkludert tokenoverstyringene. Eksisterende fargeverdier beholdes.',
    'confirm-rename': 'Endre navn i alle temaer',
    'name-duplicate-error': 'En farge med dette navnet finnes allerede',
    'add-color': 'Legg til Farge',
    'edit-color': 'Rediger farge',
    'remove-color': 'Fjern farge',
    'neutral-info': 'Neutral fargen kan ikke fjernes eller endres navn på.',
    name: 'Navn',
    'name-placeholder': 'Skriv navnet her...',
    'name-description':
      'Bruk kun små bokstaver a-z og tall, med enkle bindestreker mellom',
    'name-invalid-error':
      'Navnet må starte og slutte med en bokstav eller et tall, med enkle bindestreker mellom',
    'name-empty-error': 'Navnet på fargen kan ikke være tomt',
    'severity-info': 'Severity-farger kan ikke få nytt navn.',
    'name-reserved-error': 'Fargen kan ikke hete «neutral»',
    color: 'Farge',
  },
  appearanceToggle: {
    label: 'Utseende',
    light: 'Lys',
    dark: 'Mørk',
  },
  colorGroup: {
    'see-more': 'Se mer om {{namespace}} {{color}}',
  },
  colorPreviewTokens: {
    title: 'Fargetokens',
    description:
      'Her ser du hvilke tokens som er brukt for å lage kortene i seksjonen over.',
  },
  colorContrasts: {
    title: 'Kontraster mellom farger',
    description:
      'Her vises kontrastene mellom de ulike trinnene i fargeskalaene, samt om fargene oppfyller WCAG-kravene.',
    'aaa-description':
      'Tekst og bakgrunn må ha en kontrast på minst 7:1 for å oppfylle WCAG AAA-kravet.',
    'aa-description':
      'Tekst og bakgrunn må ha en kontrast på minst 4.5:1 for å oppfylle WCAG AA-kravet.',
    'aa18-description':
      'Tekst og bakgrunn må ha en kontrast på minst 3:1 og en skriftstørrelse på 18 px eller større for å oppfylle WCAG AA-kravet.',
    'deco-description':
      'Oppfyller ingen kontrastkrav i WCAG og bør kun brukes til dekorative formål.',
    'text-vs-background': 'Text og Border mot Background og Surface',
    'text-vs-background-desc':
      'Når du bytter mellom fargeskalaene, vil du se at kontrastene mellom fargene i seksjonen nedenfor er nesten identiske. Dette gjør at du kun trenger å vurdere kontrastene for én fargeskala for å forstå hvordan alle fungerer. Siden kontrastene er konsistente, kan du også kombinere ulike farger på tvers av skalaene.',
    'base-colors': 'Base fargene',
    'base-colors-description':
      'Fargene som blir valgt i verktøyet får tokenet Base Default i hver fargeskala. Dette betyr at det er viktig å velge en farge som har over 3:1 kontrast mot overflatefarger om den skal brukes som en viktig, meningsbærende farge. Verktøyet lager også to kontrastfarger som trygt kan brukes oppå base fargene. Disse kontrastfargene blir enten lyse eller mørke avhengig av base fargen.',
    'select-color': 'Velg farge for å se kontraster',
    'min-contrast': 'Krav: {{ratio}}:1',
    'min-contrast-failed': 'Under kravet på {{ratio}}:1',
    'min-contrast-description':
      'Minimumskontrasten disse trinnene skal ha mot hverandre i alle fargeskalaer, enten 3:1 eller 4.5:1. Kravene kommer fra fargespesifikasjonen.',
  },
  borderRadius: {
    label: 'Hjørneavrunding',
    suggested: 'Foreslått hjørneavrunding',
    manual: 'Manuell hjørneavrunding',
    'define-value': 'Definer basisverdien for hjørneavrunding',
    none: 'Ingen',
    small: 'Liten',
    medium: 'Middels',
    large: 'Stor',
    full: 'Maksimal',
  },
  overrides: {
    open: 'Tokenoverstyringer',
    heading: 'Fargeoverstyringer',
    'invalid-hex': 'Skriv inn en gyldig hex-farge, for eksempel #0062BA.',
    'color-picker': 'fargevelger',
    description:
      'Overstyr spesifikke tokenfarger for lys og mørk modus. Sørg for å sjekke kontraster etter endringer.',
  },
};
