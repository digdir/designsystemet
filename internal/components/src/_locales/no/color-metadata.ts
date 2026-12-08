/**
 * Translations for the color metadata we get from `@digdir/designsystemet/color`.
 *
 * The keys map to the semantic color names in `semanticColorSpec`.
 */
export default {
  'background-default': {
    long: 'Background Default er den mest nøytrale bakgrunnsfargen.',
    short: 'Standard bakgrunnsfarge.',
  },
  'background-tinted': {
    long: 'Background Tinted er en bakgrunnsfarge som har et hint av farge i seg.',
    short: 'Bakgrunn med et hint av farge i seg.',
  },
  'surface-default': {
    long: 'Surface Default brukes på flater som ligger oppå bakgrunnsfargene. Dette er den mest nøytrale surface fargen.',
    short: 'Standardfarge for overflater / komponenter.',
  },
  'surface-tinted': {
    long: 'Surface Tinted brukes på flater som ligger oppå bakgrunnsfargene. Denne har et hint av farge i seg.',
    short: 'Overflater / komponenter med et hint av farge i seg.',
  },
  'surface-hover': {
    long: 'Surface Hover brukes på interaktive flater som ligger oppå bakgrunnsfargene i en hover state.',
    short: 'Hover-farge til overflater / komponenter.',
  },
  'surface-active': {
    long: 'Surface Active brukes på interaktive flater som ligger oppå bakgrunnsfargene i en active state.',
    short: 'Active-farge til overflater / komponenter.',
  },
  'border-subtle': {
    long: 'Border Subtle er den lyseste border-fargen. Den brukes på dekorative kanter rundt innhold, som kort, tabeller, details, chips og tags. Den har lav kontrast, så ikke bruk den på kanter brukerne må kunne se, som på felt.',
    short:
      'Border-farge med lav kontrast, til dekorative kanter på kort og tabeller.',
  },
  'border-default': {
    long: 'Border Default er en border-farge som brukes når man ønsker god kontrast mot bakgrunnsfargene.',
    short:
      'Standard border-farge til skjemakomponenter og meningsbærende elementer.',
  },
  'border-strong': {
    long: 'Border Strong er den mørkeste border-fargen og brukes når man ønsker en veldig tydelig og sterk border.',
    short: 'Border-farge med høy kontrast for ekstra synlighet.',
  },
  'text-subtle': {
    long: 'Text Subtle er den lyseste tekstfargen og brukes på tekst som skal være litt mindre synlig eller for å skape variasjon i typografien.',
    short: 'Tekst- og ikonfarge med lavere kontrast.',
  },
  'text-default': {
    long: 'Text Default er den mørkeste tekstfargen og brukes på tekst som skal være mest synlig. Denne fargen bør brukes på mesteparten av teksten på en side.',
    short: 'Tekst- og ikonfarge med høy kontrast og god synlighet.',
  },
  'base-default': {
    long: 'Base Default får den samme hex-koden som fargen som er valgt i verktøyet. Den er ment som aksenten i grensesnittet ditt: den solide fargen på knapper, avkrysningsbokser, badges og andre viktige elementer som skal fange brukerens oppmerksomhet.',
    short:
      'Standardfarge for solide bakgrunner, og aksenten i grensesnittet ditt.',
  },
  'base-hover': {
    long: 'Base Hover brukes som hover farge på elementer som bruker Base Default fargen.',
    short: 'Hover-farge for solide bakgrunner.',
  },
  'base-active': {
    long: 'Base Active brukes som active farge på elementer som bruker Base Default fargen.',
    short: 'Active-farge for solide bakgrunner.',
  },
  'base-contrast-subtle': {
    long: 'Contrast Subtle brukes som en viktig meningsbærende farge oppå Base Default fargen.',
    short: 'Farge med god kontrast mot Base-default.',
  },
  'base-contrast-default': {
    long: 'Contrast Default brukes som en viktig meningsbærende farge oppå alle Base fargene.',
    short: 'Farge med god kontrast mot Base-default og Base-hover.',
  },
  'surface-muted': {
    long: 'Surface Muted er en dempet versjon av fargen: nesten grå, med et hint av fargetonen. Den brukes på flater som ikke skal skille seg ut i fargen, som skrivebeskyttede felt, prefiks og suffiks i felt, og skeletons.',
    short: 'Nesten grå flate, f.eks. til skrivebeskyttede felt.',
  },
  'border-muted': {
    long: 'Border Muted er en dempet versjon av fargen: nesten grå, med et hint av fargetonen. Den har nok kontrast mot bakgrunns- og surface-fargene til å markere kantene på skjemakomponenter, og brukes på felt, nedtrekkslister, faner og skillelinjer.',
    short: 'Nesten grå border-farge til skjemakomponenter og skillelinjer.',
  },
  'text-muted': {
    long: 'Text Muted er en dempet versjon av fargen: nesten grå, med et hint av fargetonen. Den har god kontrast mot bakgrunns- og surface-fargene, og brukes på tekst som ikke skal skille seg ut i fargen, som skrivebeskyttede felt og faner som ikke er valgt.',
    short: 'Nesten grå tekst- og ikonfarge, f.eks. til skrivebeskyttede felt.',
  },
};
