# DESIGN.md — NylonGitarr Studio

> Den gemensamma källan för gränssnittets värden. Läs hela filen före UI-arbete.
> Använd värden via roll/token. Saknas en roll: lägg till den här och i koden i samma ändring.
> Skapad med better-design (`.claude/skills/better-design`), härledd ur koden som den ser ut, inte påhittad.

Uppdaterad: 2026-11-29

## Riktning (ärvd, inte ny)

- **Koncept:** en klassisk nylongitarr på ett köksbord: cedertopp, mörkt trä och pappas gitarrband.
- **Kvaliteter:** lugn, varm, inbjudande att plocka upp gitarren.
- **Undvik:** många boxar och ramar, neon och gradienter, ytor som tävlar med 3D-handen.
- **Rörelse:** som ett anslag på en sträng: snabbt ner, mjuk fjädrande retur. Inga pulser som aldrig slutar.
- **Signaturdetaljer:** gitarrbandet (`--band`) som logga och avdelare; 3D-handen som byter grepp i takt.
- **Effekter ur poolen:** inga.

## Kodtokens

| Plattform | Fil | Namn |
| --- | --- | --- |
| Webb + Android (Capacitor) | `css/app.css`, `:root` och `:root[data-skin=…]` | `--bg`, `--surface`, `--text`, `--ember` … |
| Rörelse | `css/app.css`, sista avsnittet ("better-design: systemlager", förr `<style id="bd-system">`) | `--m-press-down`, `--m-spring-pop` … |

Teman: `ceder` (standard, ljust), `valnot` (mörkt, används vid `auto` + mörkt läge), `sol` (mörkt). Grundvärdena i `:root` utan tema är en äldre neonpalett som bara syns innan temat satts.

## Typsnitt

| Roll | Familj | Reserv | Vikter | Laddning |
| --- | --- | --- | --- | --- |
| Rubriker (h1–h3) | Plus Jakarta Sans (`--f-display`, `--f-serif`) | system-ui | 800 | Google Fonts på webben, `@fontsource/plus-jakarta-sans` i Android-appen |
| Text / UI | Plus Jakarta Sans (`--f-body`) | system-ui | 400–800 | samma |
| Siffror | JetBrains Mono (`--f-mono`, bara i grundvärdet och `sol`; ceder/valnöt använder Plus Jakarta Sans) | ui-monospace | 500, 700 | samma |
| Logga | ingen, loggan är en bild (`icons/logo.png`, `logo-dark.png`) | – | – | – |

Inga andra familjer. `app/build-www.sh` bäddar in Plus Jakarta Sans 400–800 och JetBrains Mono, och bygget avbryts om Plus Jakarta Sans saknas.

## Typskala (som den används)

| Roll | Storlek | Vikt | Användning |
| --- | --- | --- | --- |
| display (`.home-h1`) | 46 dator / ~32 mobil | 800 | en gång per skärm |
| h2 (`.h2-mission h2`) | ~38 dator / 26 mobil | 800 | dagens mål |
| sektionsrubrik / fällbar rad | 16–22 | 700 | "Jamma direkt", "Mixer och känsla" |
| brödtext | 15 | 400 | |
| sekundär | 13–14 | 400–600 | artist, hjälptext |
| etikett / kicker | 12–13 | 700, ingen versal, ingen spärrning | "Dagens mål", "Veckans utmaning" |

Ingen text under 12 px, inte heller på mobil (slagetiketter, greppsiffror, metadata).

## Färg (Ceder)

| Roll | Token | Ceder | Valnöt | Användning |
| --- | --- | --- | --- | --- |
| bakgrund | `--bg` | #f6efe4 | #1c1511 | |
| yta | `--surface` / `-2` / `-3` | #fbf7f0 / #ede3d3 / #e1d4bf | #241b16 / #2e231c / #3a2d24 | |
| text | `--text` | #3b2a1e | #f1e6d2 | |
| dämpad | `--muted` | #6b5646 | #c9b8a0 | |
| svag | `--faint` | **#756354** (var #8a7563) | #9c8a74 | klara steg, tidsstämplar |
| linje | `--line` | #d3c3ab | #4a3a2e | dekorativa linjer, aldrig ensam kontroll-kant |
| handling | `--ember` | **#985527** (var #b5652e) | #d4a24c | huvudknapp, ackordnamn, kicker |
| på handling | `--ember-ink` | #fff8ef | #2a1c08 | |
| fokus | `--brass` | #9a5426 | #e3bd6e | fokusring 2 px |

Uppmätta kontraster (WCAG, beräknade på tokenparen):

| Par | Tema | Före | Efter | Krav |
| --- | --- | --- | --- | --- |
| text / bg | ceder | 11.97 | 11.97 | 4.5 |
| ember (liten text) / bg | ceder | 3.78 | 5.02 | 4.5 |
| ember / surface-2 | ceder | — | 4.51 | 4.5 |
| ember-ink / ember (knapptext) | ceder | 4.10 | 5.44 | 4.5 |
| faint / bg | ceder | 3.83 | 5.01 | 4.5 |
| fokus / bg | ceder | 5.01 | 5.01 | 3 |
| ember-ink / ember | valnöt | 7.15 | 7.15 | 4.5 |

Tillstånd visas aldrig bara med färg (klara steg har bock, aktuellt steg fet text).

## Avstånd

Skala som används: 2, 4, 6, 8, 10, 12, 14, 16, 18, 22, 24, 28, 32, 40, 48.
- Inuti en grupp: 4–8. Mellan objekt: 10–14. Mellan grupper: 22–32. Kolumngap på dator: 40.
- Idag på dator: hela sidan följer två kolumner `1.25fr | 1fr` med 40 px gap, så att hand/låtlista och dagens mål/veckans utmaning delar kanter.

## Former

Radier: 3 (bandet), 10–12 (små knappar, rader), 14 (`--r` i ceder/valnöt, huvudknapp), 18 (handvideo dator), 999 (chips).
Skuggor: inga på knappar i teman (borttagna medvetet).

## Rörelse

| Token | Värde | Roll |
| --- | --- | --- |
| `--m-press-down` | 80 ms, `--m-ease-out` | knapp trycks ner |
| `--m-release` | 520 ms, `--m-spring-pop` | fjädrande retur (~1 % överslag i skala) |
| `--m-hover` | 200 ms, `--m-ease-color` | hover med mus |
| `--m-focus` | 160 ms | fokusringen glider in |
| `--m-spring-snap` | ≈3 % överslag | indikatorer, reglage |

- Alla knappar, `summary` och länkar får tryckrespons från skriptet i `<head>` i `index.html` (better-design-blocket): djup ≈ 4 px oavsett storlek (`1 − 8/(b+h)`, 0.90–0.985), ljusa ytor mörknar till 0.9, fyllda knappar ljusnar till 1.12, minst 90 ms. Det använder Web Animations, så komponenternas egna `transition` behöver inte röras.
- Minskad rörelse: ingen skalning, fyllningssteget finns kvar.
- Aldrig `transition: all`.

## CSS-struktur

- All CSS ligger i `css/app.css`, i samma ordning som förut: grund, layout och komponenter, sist systemlagret. Senare regler vinner, så lägg inte nya regler i slutet för att överrösta; ändra grunddefinitionen.
- `.card`, `.play`, `.h2-hero`, `.h2-mission` och `.h2-go` har en grunddefinition var (sök efter klassnamnet följt av `{` i början av raden). Ändra där, lägg inte till ett nytt lager längre ner.
- Använd inte `:root:is([data-skin=…])` eller `!important` för att vinna över en äldre regel; ändra den äldre regeln i stället.

## Navigering och mönster (Låtstegen, alternativ C)

- **Fyra flikar:** Idag · Låtar · Öva · Jamma (`NAV_MAIN` i `js/components/latstegen.js`). Mer (Stämmare, Ackordtabell, Följder, Framsteg, Inställningar) nås via ⚙ i toppraden på mobil och som femte rad i menyn på dator. Stämmaren har även en egen ikon i toppraden, streak-lågan leder till Framsteg.
- **Undervyer** hör till en förälder (`TAB_PARENT`): föräldern markeras i menyn och vyn får en tillbaka-knapp (`.sub-back`) överst. Gamla sparade flik-id mappas om i `tabFromStore` (`bib` → `ova`).
- **Menyknappar** är vanliga knappar med `aria-current="page"`, aldrig `role="tab"`.
- **Listor i stället för kort:** Öva och Mer är rader (`RowList`, `.rowlist`) med rubrik, en rad förklaring och en pil. Inga ikonrutor.
- **Idag:** handen med "Din nästa låt", Dagens pass i tre rader (`.pass-steps`: siffra eller bock, rubrik, minuter), en huvudknapp (`.h2-go`), sedan Låtstegen (`.ladder`): låtar i sidled med en 3 px linje ovanför (ember = nu, löv = klar, linje = sedan) i stället för rutor. Nivå visas bara i Framsteg, streak bara i toppraden.
- **Låtvyn:** huvud på en rad (`.sv-head`: tillbaka, titel/artist, Förenklat, ⋯), segmentval Lyssna / Öva delen / Spela hela (`.sv-mode`), segmentval Hand / Ackord ovanför scenen (`.sv-view`, sparas i `ng-sv-view`). Hand = 3D-handen med mätare, greppbild + stort ackord + nästa grepp i mindre storlek med "om 2 slag" (`.sv-now`, `.sv-next`: nedtonat, full styrka och ember på sista slaget). Ackord = ackordrutan (`PlayAlong`, `.pa`): nu, nästa och därnäst i en rad, bollen studsar på varje slag och gör ett större hopp på sista slaget så att den landar på nästa ackord när det ska slås; vid minskad rörelse står bollen still som markör och korten byts utan glidning. Huvudet är sticky på mobil. komp, tidslinje över delarna (`PartLine`, `.partline`; tryck = loopa delen med tempotrappan). Spela och tempo ligger fast längst ner (`.mbar.song-bar`, sticky även på dator). Allt annat i ⋯-arket (`.sheet`): underifrån på mobil, mitt på skärmen på dator.
- **Kompkartan** (`KompMap`, `.kmap` i `js/components/latstegen.js`): i stället för en enda rad visar låtvyn hela delens komp (eller loopen): en rad per slagmönster med takternas ackord ovanför (`.km-bar`, nu = ember med understrykning, nästa = full textfärg), nuvarande slag markerat i raden (`.km-row.on`, 2 px ember-linje till vänster). Takter med samma mönster blir en rad med ×N; mönster som går över flera takter (barPats, Lärarens variant) blir en rad per takt i mönstret. Ersätter ackordlinjen (`.barline`) när kompet visas. Ovanför ligger **Kompet i låten** (`KompList`, `.klist`): öppen före start, hopfälld medan låten spelar; en rad per del med mönstret i kort form (↓ ↑ × ·, p i m a) eller "samma som …" och kraftigare/mjukare; tryck = loopa delen. Kartan visar bara låtens gitarrkomp, aldrig bandets variationer eller fills.
- **Dator ≥ 1000 px:** låtvyn i två spalter (hand + greppbild | ackordlinje `.barline`, komp, delar), högst 1240 px. **≥ 1400 px:** sidomenyn och innehållet är en grid som centreras tillsammans (max 1608 px), så att menyn aldrig står ensam med tomrum. **Ultrabred (≥ 2400 × 1100):** låtlistan står som en smal spalt (300 px) bredvid låten.
- **På/av** i arket är riktiga reglage (`.sw-row input`), spåret blir ember när det är på; knoppen glider med `--m-spring-snap`.
- **Min repertoar:** segmentval Alla låtar / Min repertoar överst under Låtar (`.lib-view`), sammanfattning på Framsteg. Samma rader som biblioteket; status är ett ord i en pill till höger (`.rep-st`, färg + text: löv = Kan den, mässing = Nästan, ember = Övar på, neutral = Vill lära mig). Tryck på statusen öppnar valen på raden. Gitarrbandet (`.band-div`) skiljer listan från kurvan.
- **Kurvor:** inline SVG utan bibliotek (`ChgChart`): en linje i `--ember` 2 px, punkter med ring i bakgrundsfärgen, tre stödlinjer i `--line`, axeltext 12 px i `--faint`, bara senaste värdet skrivs ut (tryck/hovra på en punkt för dess värde).
- **Beatstudion** (Jamma › Beatstudio, `js/components/beats.js`, `.bsx-*`): två vyer. *Välj stil*: Överraska mig som enda fyllda knapp (`.bsx-supbtn`, ember, spelar direkt) med stil och tempo bredvid, sedan stilarna som tunna kort (`.bsx-g`: genrens rytm i miniatyr av prickar, namn, en rad, BPM) och Mina beats som rader (spalt till höger på dator). *Spelvyn*: tillbaka till Stilar, varianter som chips, takten (`.bsx-live`: ackordet nu i ember, sedan, 16 steg där bastrumman är prick och virveln streck; det aktuella steget tonas, ingen glöd), Spela + tempo, Överraska mig och Spela gitarr till det här (byter takten mot ackordrutan `PlayAlong`). Reglagen: Känsla (Gung, Känsla, Fills), Ljud (komp, bas, klaviatur som `.seg`), Spår (riktiga reglage + nivå). Gitarrbandet skiljer reglagen från Spara och dela. Stegsekvensern, ackord, längd, tonart och Slå själv ligger under Avancerat. Stegen som lyser sätts med klassen `is-now` direkt i DOM (inte React) för att spara batteri.
- **Namn:** Förenklat (inte Nybörjargrepp), Stämmare (inte Stämning), Rytm med Skank | Tjack, Riff, Rytmbanan (låtens rytmspel), Helskärm (förr Övning).

## Kända motsägelser

- Grundpaletten i `:root` (neon) används inte av något tema, men Jamma-ringens standardpalett (`RING_SKINS.neon`) och `data-jam="neon"` finns kvar.
- Andra klasser (`.seg`, `.wrap`, `.top-in`) definieras fortfarande i flera lager.
