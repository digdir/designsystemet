---
name: writing
description: Slik skriver vi på designsystemet.no – hvem vi skriver til, komponentnavn og fagtermer, teksttyper og oppbyggingen av komponentsidene. Bruk når du skriver, redigerer eller språkvasker blogginnlegg, komponentsider eller annen dokumentasjon under apps/www/app/content, eller tekst i eksemplene (stories) som vises der.
---

# Slik skriver vi på designsystemet.no

Denne skillen handler om språket. Hvor filene ligger, frontmatter og de to språkversjonene står i `www-content`-skillen.

## Les først

Reglene ligger i tre nivåer, og hver regel står bare ett sted:

1. Klarspråk, som gjelder for alle: `apps/www/public/skills/klarsprak/SKILL.md`. Les den hver gang, før du skriver eller redigerer.
2. Digdirs tekstregler: https://design.digdir.no/skills/digdir-tekst/SKILL.md. Den viser videre til de sidene i Digdirs språkprofil du skal lese.
3. Denne skillen, med det som bare gjelder designsystemet.no.

Er nivåene uenige, går det mest spesifikke foran: denne skillen før Digdirs regler, og Digdirs regler før klarspråkskillen.

Faglig innhold, som du ikke endrer uten å spørre, er her også kode og hva en komponent gjør.

## Du, vi og brukerne

- «Du» er leseren: designeren, utvikleren eller innholdsdesigneren som bruker designsystemet.
- «Vi» er teamet bak designsystemet.no.
- «Brukerne» er de som bruker tjenestene leseren lager. Omtal dem i flertall: brukere, brukerne, de.
- Ikke skriv «brukeren» når du mener leseren.

## Navn og begreper

### Komponenter, props og kode

- Komponentnavn skrives på engelsk med liten forbokstav og uten kodeformatering: «Bruk button når …», «Legg en tooltip på …». Stor forbokstav bare først i en setning.
- Kodeformatering rundt komponentnavnet bare når du mener React-komponenten: `<Button>`, `HelpText`, `Button`-komponenten.
- Du trenger ikke alltid komponentnavnet. Ofte er det tydeligere å skrive om konseptet: ledetekst, beskrivelse, valideringsmelding.
- Attributter og props har alltid kodeformatering og liten forbokstav: `data-color`, `variant`. Det samme gjelder varianter og CSS-variabler: `primary`, `--ds-size-4`.
- HTML-elementer skrives med krokodilletegn og kodeformatering: `<a>`, `<button>`.

### Fagtermer

Behold disse på engelsk: token, design tokens, props, story, popover, changeset.

Skriv disse på norsk: mørk modus, lys modus, skjermleser, komponentbibliotek.

### Virksomheter

Skriv Uu-tilsynet, slik tilsynet skriver det selv: stor U og bindestrek. Bare domenet og e-postadressen har liten u, uten bindestrek: uutilsynet.no.

## Teksttyper

Finn ut hvilken teksttype siden er, og følg reglene for den.

### Blogginnlegg

- Start med det som er nytt, eller det leseren må gjøre. Ikke start med historikk eller en definisjon av temaet.
- Tittelen sier hva som skjer. Beskrivelsen er én eller to hele setninger.
- Skriver vi sammen med en annen virksomhet, er det deres erfaringer som er stoffet. Ikke legg ord i munnen på dem, og ikke finn på sitater.

### Komponentsider

Hver komponent har en ingress og tre faner: Oversikt (`overview.mdx`), Kode (`code.mdx`) og Tilgjengelighet (`accessibility.mdx`). Følg denne oppbyggingen, og se på en eksisterende komponentside når du er i tvil.

De norske sidene er på bokmål eller nynorsk, og 25 % av komponentdokumentasjonen skal være på nynorsk.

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
3. `## CSS-variabler og data-attributter`, som starter med denne setningen: «Størrelser styres med [`data-size`](/no/fundamentals/code/sizes) og farger med [`data-color`](/no/fundamentals/code/colors). Komponenten vil arve nærmeste forelder med disse satt.»
4. `## Eksempel`: én `###` per eksempel, med det du bør vite om koden.
5. `## React`: React-spesifikke eksempler og logikk, med `<Story story="…" language="react" />`.

Fanen er for utviklere. Hold den kort og nær koden, og ikke forklar grunnleggende React eller HTML.

**Tilgjengelighet**

- `## Dette må du sjekke selv`: ett punkt per krav. Skill punktene med `<Divider/>`.
- `## Annen relevant informasjon` for det som ellers er nyttig å vite.

Hvert punkt har tre deler:

1. Kravet i fet skrift, som én setning. Bruk «skal» når WCAG krever det: «Klikkbar avatar skal ha et tilgjengelig navn.» Bruk «bør» når det er noe vi anbefaler, men som WCAG ikke krever: «Tabellen bør ha et tilgjengelig navn.»
2. En forklaring på hvordan du oppfyller kravet, og et eksempel der det passer.
3. En linje som lenker til WCAG-kriteriet både hos Uu-tilsynet og W3C, i `<span data-size="sm">`.

```mdx
**Klikkbar avatar skal ha et tilgjengelig navn.**

Tilgjengelig navn kan legges til med `aria-label`, for eksempel «Profil for Ola Nordmann».

<span data-size="sm">
WCAG: [4.1.2 Navn, rolle, verdi (Uu-tilsynet)](https://www.uutilsynet.no/veiledning/412-navn-rolle-verdi/1267) <span aria-hidden="true">·</span> [4.1.2 Name, role, value (W3C, engelsk)](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html)
</span>

<Divider/>
```

I WCAG-linjen står lenken på sidens eget språk først, og den andre lenken sier hvilket språk den er på. På engelsk blir linjen:

```mdx
WCAG: [4.1.2 Name, role, value (W3C)](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html) <span aria-hidden="true">·</span> [4.1.2 Name, role, value (Uu-tilsynet, Norwegian)](https://www.uutilsynet.no/veiledning/412-navn-rolle-verdi/1267)
```

- Bruk kriteriets offisielle navn på sidens språk: det norske hos Uu-tilsynet, det engelske hos W3C.
- Lenk til WCAG 2.2-versjonen hos W3C (`/WAI/WCAG22/Understanding/`).
- Prikken mellom lenkene har `aria-hidden="true"`, så skjermlesere ikke leser den opp.

Teksten rundt et eksempel forklarer hvorfor og når. Den gjentar ikke det eksemplet viser.

### Mønstre og grunnleggende

Start med anbefalingen, så begrunnelsen og eksemplene.

### Tekst i eksemplene (stories)

Leserne kopierer eksemplene, så teksten i dem skal være god mikrotekst etter klarspråkskillen. Bruk realistiske tekster fra en tenkt tjeneste, ikke «Knappetekst» eller lorem ipsum.

## Eksempel på blogginnlegg

```text
Ikke skriv:
Designsystemer har lenge vært et viktig verktøy for mange virksomheter.
I denne artikkelen skal vi se nærmere på HelpText.

Skriv heller:
Vi fjerner HelpText i versjon 1. Her er hva du gjør i stedet.
```
