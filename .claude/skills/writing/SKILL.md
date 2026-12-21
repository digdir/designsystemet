---
name: writing
description: Slik skriver vi på designsystemet.no – klarspråk, komponentnavn, målform, teksttyper og oppbyggingen av komponentsidene. Bruk når du skriver, redigerer eller språkvasker blogginnlegg, komponentsider eller annen dokumentasjon under apps/www/app/content, eller tekst i eksemplene (stories) som vises der.
---

# Slik skriver vi på designsystemet.no

Alt vi publiserer skal høres ut som én avsender, uansett hvem i teamet som har skrevet det. Denne skillen handler om språket. Hvor filene ligger, frontmatter og de to språkversjonene står i `www-content`-skillen.

## Les først

Reglene ligger i tre nivåer, og hver regel står bare ett sted:

1. Klarspråk, som gjelder for alle: `apps/www/public/skills/klarsprak/SKILL.md`. Les den hver gang, før du skriver eller redigerer.
2. Digdirs tekstregler.
   <!-- Kommer i design.digdir.no. Legg inn adressen her når skillen er publisert. -->
3. Denne skillen, med det som bare gjelder designsystemet.no.

Er nivåene uenige, går det mest spesifikke foran: denne skillen før Digdirs regler, og Digdirs regler før klarspråkskillen.

## Arbeidsflyt

1. Les hele teksten. Finn ut om siden er på bokmål, nynorsk eller engelsk, og hvilken teksttype den er.
2. Rett språk, form og struktur etter de tre nivåene.
3. Ikke endre hva en komponent gjør, kode eller anbefalinger. Spør først.

## Du, vi og brukerne

- «Du» er leseren: designeren, utvikleren eller innholdsdesigneren som bruker designsystemet.
- «Vi» er teamet bak designsystemet.no.
- «Brukerne» er de som bruker tjenestene leseren lager. Omtal dem i flertall: brukere, brukerne, de. Da slipper du hen, han og hun.
- Ikke skriv «brukeren» når du mener leseren.

## Målform og språk

- Sidene under `no/` er på bokmål eller nynorsk. 25 % av komponentdokumentasjonen på de norske sidene skal være på nynorsk.
- Hver side beholder målformen sin.
- Den engelske siden har det samme innholdet som den norske.
- Vi har ikke bestemt om vi bruker britisk eller amerikansk stavemåte. Følg den siden allerede bruker, og ikke bland på samme side.

## Navn og begreper

### Navn

- Prosjektet heter designsystemet.no i løpende tekst, ikke Designsystemet. Det gjelder ikke `author:` i frontmatter, som styrer avatarene.
- Digdir skrives Digdir, ikke DigDir eller DIGDIR.
- Produktnavn vi bruker ofte: GitHub, Figma, React, Storybook, npm.

### Komponenter, props og kode

- Komponentnavn skrives på engelsk med liten forbokstav og uten kodeformatering: «Bruk button når …», «Legg en tooltip på …». Stor forbokstav bare først i en setning.
- Kodeformatering rundt komponentnavnet bare når du mener React-komponenten: `<Button>`, `HelpText`.
- Du trenger ikke alltid komponentnavnet. Ofte er det tydeligere å skrive om konseptet: ledetekst, beskrivelse, valideringsmelding.
- Attributter og props har alltid kodeformatering og liten forbokstav: `data-color`, `variant`. Det samme gjelder varianter og CSS-variabler: `primary`, `--ds-size-4`.
- HTML-elementer skrives med krokodilletegn og kodeformatering: `<a>`, `<button>`.
- På norske sider er komponentnavn og attributter på engelsk, og resten av teksten på norsk.

### Fagtermer

Behold disse på engelsk: token, design tokens, props, story, popover, commit, branch, pull request, release, changeset.

Skriv disse på norsk: mørk modus, lys modus, skjermleser, komponentbibliotek, tilgjengelighet, avhengighet, oppgradering.

Med bindestrek: CSS-variabel, Figma-biblioteket, React-komponenten, `Button`-komponenten, PR-en.

## Teksttyper

### Blogginnlegg

- Start med det som er nytt, eller det leseren må gjøre. Ikke start med historikk eller en definisjon av temaet.
- Tittelen sier hva som skjer. Beskrivelsen er én eller to hele setninger.
- Skriver vi sammen med en annen virksomhet, er det deres erfaringer som er stoffet. Ikke legg ord i munnen på dem, og ikke finn på sitater.

### Komponentsider

Hver komponent har en ingress og tre faner: Oversikt (`overview.mdx`), Kode (`code.mdx`) og Tilgjengelighet (`accessibility.mdx`). Følg denne oppbyggingen, og se på en eksisterende komponentside når du er i tvil.

**Tittel og ingress**

- Tittelen er komponentnavnet på engelsk.
- Ingressen er `subtitle` i `metadata.json`. Den sier hva komponenten er og hva den brukes til, og skal passe til alle tre fanene.
- Ingressen er maks to setninger og helst under 150 tegn, så komponenten vises uten at du må scrolle.

**Oversikt**

1. Et eksempel (`<Story>`) øverst.
2. «Bruk [komponent] når» og «Unngå [komponent] når», hver med en punktliste. Peker du til en annen komponent, lenk til den.
3. `## Eksempel`: kort oppsummering av eksemplene og variantene ved behov, så én `###` per eksempel med ett avsnitt om når du bruker det.
4. `## Retningslinjer`: det som er viktig å tenke på når du bruker komponenten. Gjør- og ikke gjør-eksempler der det passer, men ikke gjenta eksemplene over.
5. `## Tekst`: det du bør tenke på om tekst, språk og formulering i komponenten.

**Kode**

1. Et eksempel øverst, med koden vist: `<Story story="Preview" defaultOpen />`.
2. `## Bruk`: hva du bør vite når du bruker komponenten i HTML.
3. `## CSS-variabler og data-attributter`, som starter med denne setningen: «Størrelser styres med [`data-size`](/no/fundamentals/code/sizes) og farger med [`data-color`](/no/fundamentals/code/colors). Komponenten vil arve nærmeste forelder med disse satt.» Tabellene lages fra koden, så ikke skriv dem selv.
4. `## Eksempel`: én `###` per eksempel, med det du bør vite om koden.
5. `## React`: React-spesifikke eksempler og logikk, med `<Story story="…" language="react" />`. Propstabellen lages fra koden.

Fanen er for utviklere. Hold den kort og nær koden, og ikke forklar grunnleggende React eller HTML.

**Tilgjengelighet**

- `## Dette må du sjekke selv`: ett punkt per krav, skrevet som «Hvis …, skal …», med et eksempel og en lenke til WCAG-kriteriet hos Uutilsynet. Skill punktene med `---`.
- `## Annen relevant informasjon` for det som ellers er nyttig å vite.

Teksten rundt et eksempel forklarer hvorfor og når. Den gjentar ikke det eksemplet viser.

### Mønstre og grunnleggende

Start med anbefalingen, så begrunnelsen og eksemplene.

### Tekst i eksemplene (stories)

Leserne kopierer eksemplene, så teksten i dem skal være god mikrotekst etter klarspråkskillen. Bruk realistiske tekster fra en tenkt tjeneste, ikke «Knappetekst» eller lorem ipsum.

## Eksempler

### Komponentside

```text
Ikke skriv:
Komponenten skal benyttes i situasjoner der det er behov for at
brukeren gjennomfører en handling.

Skriv heller:
Bruk button når brukerne skal gjøre noe, for eksempel lagre eller
sende inn et skjema.
```

### Blogginnlegg

```text
Ikke skriv:
Designsystemer har lenge vært et viktig verktøy for mange virksomheter.
I denne artikkelen skal vi se nærmere på HelpText.

Skriv heller:
Vi fjerner HelpText i versjon 1. Her er hva du gjør i stedet.
```
