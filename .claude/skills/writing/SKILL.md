---
name: writing
description: Slik skriver vi på designsystemet.no – klarspråk, tone, bokmål, nynorsk og engelsk, navn og fagtermer, tegnsetting og KI-markører. Bruk når du skriver, redigerer eller språkvasker blogginnlegg, komponentsider eller annen dokumentasjon under apps/www/app/content, eller tekst i eksemplene (stories) som vises der.
---

# Slik skriver vi på designsystemet.no

Alt vi publiserer skal høres ut som én avsender, uansett hvem i teamet som har skrevet det. Denne skillen handler om språket. Hvor filene ligger, frontmatter og de to språkversjonene står i `www-content`-skillen.

## Arbeidsflyt

1. Les hele teksten. Finn ut om siden er på bokmål, nynorsk eller engelsk, og hvilken teksttype den er.
2. Rett språk, form og struktur etter reglene under.
3. Ikke endre faglig innhold: hva en komponent gjør, kode, anbefalinger og beslutninger. Spør først.
4. Redigerer du noe andre har skrevet, foreslår du endringer med en kort begrunnelse. Gjør dem direkte bare hvis du er bedt om det.

## Reglene vi følger

designsystemet.no er Digdirs nettsted, og språkloven sier at offentlige organer skal bruke klart og korrekt språk som er tilpasset mottakerne. Vi følger derfor Språkrådet:

- [Språkrådets klarspråkråd](https://sprakradet.no/klarsprak/) gjelder all tekst vi skriver. Reglene i denne skillen bygger på dem.
- Rettskrivingen følger [ordbøkene.no](https://ordbokene.no/) for bokmål og nynorsk. Der ordbøkene tillater flere former, velger vi etter reglene under Bokmål og Nynorsk.
- Det denne skillen ikke sier noe om, avgjør du etter Språkrådets råd.

Våre egne regler kommer i tillegg, og går foran der de er mer presise, for eksempel om komponentnavn, formvalg og tegnsetting i mikrotekst.

Nettstedet har også egne sider om tekst. De er kilden, og denne skillen oppsummerer dem. Er de uenige, gjelder siden, og skillen bør rettes. Les siden som gjelder når du er i tvil:

- Skriveråd: `apps/www/app/content/best-practices/no/content-work/writing-advice.mdx`
- Skumlesing: `apps/www/app/content/best-practices/no/content-work/skim-reading.mdx`
- Tegnsetting i mikrotekster: `apps/www/app/content/best-practices/no/content-work/microtexts.mdx`
- Vanlige begreper (knappetekster): `apps/www/app/content/best-practices/no/content-work/terms.mdx`

## Klarspråk

### Det viktigste først

Start med det leseren trenger å vite eller gjøre. Bakgrunn og begrunnelse kommer etterpå.

### Du og vi

- «Du» er leseren: designeren, utvikleren eller innholdsdesigneren som bruker designsystemet.
- «Vi» er teamet bak designsystemet.no.
- «Brukerne» er de som bruker tjenestene leseren lager. Omtal dem i flertall: brukere, brukerne, de. Da slipper du hen, han og hun.
- Ikke skriv «brukeren» når du mener leseren.
- Ikke bruk «man».

### Aktiv form og verb

- Skriv aktivt, så det er tydelig hvem som gjør hva: «Bruk komponenten når …», ikke «Komponenten skal benyttes når …».
- Unngå substantivsjuke. Se etter ord på -ing og -else med «av» etter: «foreta en oppdatering av» → «oppdatere».
- Sett verbet tidlig i setningen.

### Kort og konkret

- Ett poeng per setning, helst under 15 ord.
- 3–4 setninger per avsnitt, ett tema per avsnitt.
- Vanlige ord fremfor fagspråk, moteord og gammeldagse ord («i henhold til», «per dags dato»).
- Kutt fyllord: «i bunn og grunn», «i stor grad», «på mange måter».

### Struktur

- Overskrifter sier hva delen handler om, gjerne som en hel setning. Den som bare leser overskriftene, skal forstå det viktigste.
- Bare første ord og egennavn har stor forbokstav i overskrifter. Det gjelder også på engelsk.
- Ikke bruk fet, kursiv eller store bokstaver for å fremheve ord i løpende tekst.

### Avsnitt først, lister når du ramser opp

Teksten skal for det meste være avsnitt. Lister gjør teksten lett å skumlese, men for mange lister gjør den hakkete, og sammenhengen forsvinner.

- Bruk en punktliste når du ramser opp tre eller flere likeverdige ting, for eksempel når du skal bruke en komponent.
- Bruk en nummerert liste når rekkefølgen betyr noe, for eksempel steg i en oppskrift.
- Maks én setning per punkt.
- Forklaringer, begrunnelser og resonnementer skal være avsnitt. «Fordi», «derfor» og «men» skal binde setningene sammen, ikke deles opp i punkter.
- Ikke lag lister med ett eller to punkter. Skriv det som en setning.
- Ikke lag lister i lister.
- Ikke gjør hvert avsnitt om til en liste med fet tekst først i hvert punkt.

## Tone

- Skriv som en kollega som forklarer, ikke som en pressemelding.
- Ikke selg designsystemet. Si hva det gjør og hvorfor.
- Ingen superlativer og ingen utropstegn.
- Er teksten stiv og formell, løs den opp.

## Bokmål, nynorsk og engelsk

### Behold språkformen til siden

Sidene under `no/` er skrevet på bokmål eller nynorsk. Begge deler er riktig, og 25 % av komponentdokumentasjonen på de norske sidene skal være på nynorsk.

- Ikke gjør en nynorskside om til bokmål, eller omvendt.
- Ikke bland bokmål og nynorsk på samme side.
- Skal du skrive en ny side og ingen har sagt hvilken målform den skal ha, spør.

### Bokmål

Vi bruker moderat, konservativt bokmål:

- «frem», ikke «fram» (fremheve, fremover)
- -en i hunkjønnsord: «gruppen», «løsningen», ikke «gruppa», «løsninga»
- Velg én form og hold deg til den gjennom hele teksten.

### Nynorsk

- Følg gjeldende rettskriving, og vær konsekvent innenfor siden, for eksempel enten «vi» eller «me».
- Bruk de samme reglene for klarspråk som på bokmål.

### Engelsk

- Den engelske siden har det samme innholdet som den norske. Skriv naturlig engelsk, ikke ord for ord.
- Klarspråkreglene gjelder også på engelsk: aktiv form, kort, det viktigste først.
- Vi har ikke bestemt om vi bruker britisk eller amerikansk stavemåte. Følg den siden allerede bruker, og ikke bland på samme side.

### Etterstilte pronomen

Eiendomsordet kommer etter substantivet på norsk:

| Ikke skriv       | Skriv              |
| ---------------- | ------------------ |
| «ditt tema»      | «temaet ditt»      |
| «din tjeneste»   | «tjenesten din»    |
| «dine komponenter» | «komponentene dine» |

## Navn og begreper

### Navn

- Prosjektet heter designsystemet.no i løpende tekst, ikke Designsystemet. Det gjelder ikke `author:` i frontmatter, som styrer avatarene.
- Skriv virksomhetsnavn slik virksomheten selv gjør: Digdir (ikke DigDir eller DIGDIR), Nav (ikke NAV), KS, Skatteetaten, Brønnøysundregistrene.
- Produktnavn: GitHub (ikke Github), Figma, React, Storybook, npm.

### Komponenter, props og kode

- Komponentnavn skrives på engelsk med liten forbokstav og uten kodeformatering: «Bruk button når …», «Legg en tooltip på …». Stor forbokstav bare først i en setning.
- Kodeformatering rundt komponentnavnet bare når du mener React-komponenten: `<Button>`, `HelpText`.
- Du trenger ikke alltid komponentnavnet. Ofte er det tydeligere å skrive om konseptet: ledetekst, beskrivelse, valideringsmelding.
- Attributter og props har alltid kodeformatering og liten forbokstav: `data-color`, `variant`. Det samme gjelder varianter og CSS-variabler: `primary`, `--ds-size-4`.
- HTML-elementer skrives med krokodilletegn og kodeformatering: `<a>`, `<button>`.
- På norske sider er komponentnavn og attributter på engelsk, og resten av teksten på norsk.

### Fagtermer

Behold engelske termer som har festet seg i fagmiljøet: token, design tokens, props, story, popover, commit, branch, pull request, release, changeset.

Bruk norsk der vi har gode ord: mørk modus, lys modus, skjermleser, brukergrensesnitt, komponentbibliotek, tilgjengelighet, avhengighet, oppgradering.

### Sammensatte ord

- Skriv sammensatte ord i ett: komponentbibliotek, fargesystem, designsystem.
- Bruk bindestrek mellom forkortelser eller engelske ord og norske ord: CSS-variabel, Figma-biblioteket, React-komponenten, `Button`-komponenten, PR-en.

## Tegnsetting

- Tankestrek er kort tankestrek med mellomrom på begge sider ( – ). Ikke bruk lang tankestrek (—). Bruk den sparsomt, og varier med kolon, parentes eller en ny setning.
- Anførselstegn er «» på norsk og “ ” på engelsk.
- Tall: mellomrom som tusenskille («1 000») og før prosent («20 %»).
- Bruk semikolon sjelden.
- Kolon i hver overskrift og hvert kulepunkt er et KI-tegn.

### Mikrotekst

Gjelder tekst i eksemplene og når vi gir råd om tekst i komponenter. Detaljene står i «Tegnsetting i mikrotekster».

- Titler, ledetekster og knappetekster har ikke punktum.
- Ledetekster har ikke kolon. Er ledeteksten et spørsmål, får den spørsmålstegn.
- Beskrivelser, hjelpetekster og meldinger er setninger og har punktum.
- Bruk de anbefalte knappetekstene fra «Vanlige begreper»: Slett (ikke Fjern), Endre (ikke Rediger), Neste og Forrige, Lukk, Vis og Skjul.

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

Leserne kopierer eksemplene, så teksten i dem skal være god mikrotekst:

- Bruk realistiske tekster fra en tenkt tjeneste, ikke «Knappetekst» eller lorem ipsum.
- Følg reglene for mikrotekst over.

## KI-markører

Mønstrene under er typiske for KI-generert tekst. De gjør teksten vag og tung å lese, uansett hvem som har skrevet den. Fjern dem eller skriv om.

### Svulstige ord

| KI-markør                                       | Gjør i stedet                           |
| ----------------------------------------------- | --------------------------------------- |
| «banebrytende», «revolusjonerende», «innovativ» | Beskriv konkret hva det er              |
| «representerer et betydelig skritt fremover»    | Si hva det gjør                         |
| «robust», «sømløs», «holistisk»                 | Skriv om eller dropp                    |
| «helhetlig» uten forklaring                     | Si hva som henger sammen, og for hvem   |
| «spiller en avgjørende rolle»                   | Gå rett på sak                          |
| «muliggjør», «tilrettelegger for»               | Si hva som skjer                        |
| «sette brukeren i sentrum»                      | Si hva vi faktisk gjør for brukerne     |

### Fraser som kan kuttes

- «Det er verdt å merke seg», «det er viktig å påpeke», «det bør nevnes at»
- «I dagens verden», «i en verden der»
- «La oss utforske», «la oss dykke ned i»
- «Oppsummert kan man si», «kort sagt», «avslutningsvis»
- «Videre», «Dessuten», «I tillegg» som start på mange avsnitt

På engelsk: «delve into», «leverage», «seamless», «robust», «crucial», «empower», «in today's world», «Furthermore», «Moreover».

### Oppbygging og gjentakelser

- Ikke avslutt en del med en oppsummering av det du nettopp har skrevet.
- Ikke gjenta et poeng med andre ord.
- Ikke tving frem balanse («begge har sine fordeler») når ett alternativ er bedre.
- Ikke forklar det målgruppen allerede vet.
- Varier formen på kulepunktene. Helt lik form i alle er et KI-tegn.
- Lister overalt, og fet tekst først i hvert punkt, er et KI-tegn. Skriv om til avsnitt.

## Anglisismer

| Anglisisme                          | Naturlig norsk                  |
| ----------------------------------- | ------------------------------- |
| «adressere et problem»              | «løse», «ta tak i»              |
| «ta eierskap til»                   | «ha ansvar for»                 |
| «på slutten av dagen»               | «til syvende og sist», eller kutt |
| «basert på» (overbrukt)             | «ut fra», «med utgangspunkt i»  |
| «har du noe input?»                 | «har du innspill?»              |
| «være på samme side»                | «være enige»                    |
| «ha en god dialog»                  | «snakke med», «samarbeide med»  |

## Eksempler

### Rett på sak

```text
Ikke skriv:
I en verden der digitale tjenester blir stadig viktigere, representerer
et felles designsystem et betydelig skritt fremover.

Skriv heller:
Med designsystemet.no slipper du å lage de samme komponentene på nytt.
De er testet med skjermleser og fungerer i mørk modus.
```

### Substantivsjuke og passiv

```text
Ikke skriv:
Det er foretatt en oppdatering av fargesystemet, og det anbefales
at gjennomgang av egne farger gjennomføres.

Skriv heller:
Vi har oppdatert fargesystemet. Gå gjennom fargene dine og sjekk
at kontrasten fortsatt er god nok.
```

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

### Liste som skulle vært et avsnitt

```text
Ikke skriv:
Hvorfor fjerner vi HelpText?
- **Enkel å lage selv:** Det er en popover knyttet til en knapp.
- **Uklar bruk:** Vi har ikke klare råd om når den skal brukes.

Skriv heller:
Vi fjerner HelpText fordi det er uklart når den skal brukes, og fordi
du enkelt kan lage den selv med en popover og en knapp.
```

### Tekst i eksempler

```text
Ikke skriv:
<Button>Klikk her for å lagre endringene dine.</Button>

Skriv heller:
<Button>Lagre</Button>
```

## Grenser

### Spør først

- Endringer som kan påvirke faglig innhold eller anbefalinger
- Å bygge om strukturen i hele dokumentet
- Å fjerne hele avsnitt eller deler, ikke bare setninger
- Å bytte målform på en side

### Aldri
- Oversette etablerte engelske fagtermer
- Blande bokmål og nynorsk på samme side
- Legge til påstander, tall eller sitater som ikke finnes i originalen

## Kilder

- [Språkrådet om klarspråk](https://sprakradet.no/klarsprak/)
- [Språkrådet om KI-språkets fallgruver](https://sprakradet.no/aktuelt/ki-sprakets-fallgruver/)