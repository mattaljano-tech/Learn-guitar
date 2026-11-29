# NylonGitarr Studio

Här ska jag lära mig spela gitarr.

Övningsapp för nylongitarr: kompband, en 3D-hand som visar greppen i takt med låten, skank-skola, ackordtabell, ackordbyten, lyssnande träning, stämmare och en nybörjarväg med XP, nivåer och märken.

Appen är en installerbar webbapp (PWA). Den fungerar offline efter första besöket och sparar dina framsteg på telefonen.

## Installera på telefonen (Android, Chrome)

1. Öppna appens adress i Chrome, till exempel `https://mattaljano-tech.github.io/Learn-guitar/`.
2. Tryck på menyn (tre prickar) och välj **Installera app** eller **Lägg till på startskärmen**.
3. Appen får en egen ikon och öppnas i helskärm.

Mikrofonen (stämmaren och ackordkollen) fungerar här, eftersom appen ligger på en egen säker adress. Chrome frågar om lov första gången.

## Publicera med GitHub Pages

1. Gå till repots **Settings → Pages**.
2. Under **Build and deployment** väljer du **Deploy from a branch**, grenen **main** och mappen **/ (root)**. Spara.
3. Efter någon minut visas adressen överst på sidan.

## Uppdatera appen

1. Ändra i `css/app.css` eller rätt fil under `js/` (se Filer nedan). `index.html` behöver bara ändras när en fil läggs till eller byter namn.
2. Ny fil under `js/`: lägg en `<script src>` på rätt plats i `index.html` och lägg till den i `SHELL` i `sw.js`.
3. Höj `VERSION` i `sw.js` (till exempel `v1` → `v2`).
4. Pusha till `main`. Telefonen hämtar den nya versionen nästa gång appen öppnas med nät (sidan, `css/` och `js/` hämtas från nätet först, ljud och bilder från cachen). Android-appen byggs om när `index.html`, `css/` eller `js/` ändras.

## Filer

- `index.html` – skalet: `<head>`, tryckresponsen, språkväljaren och `<script src>`-taggarna i rätt ordning (React via CDN, inga byggsteg)
- `css/app.css` – all CSS (färgteman, layout, komponenter, rörelse)
- `js/` – appens kod som vanliga skript utan moduler. Alla filer delar globalt scope (`const` och `function` på toppnivå syns i alla filer). **Ordningen i `index.html` är kontraktet:** kod som körs direkt när en fil laddas får bara använda namn från filer ovanför; inuti funktioner och komponenter går allt bra. Två filer får inte deklarera samma namn.
  - `base.js` – React-krokar, `html`-mallen, lagring (`ng-`), `NATIVE`, spara/dela fil
  - `data-chords.js` – strängar, `CHORD_DB`, grepp, kompmönster (`P_*`, `BEATS`)
  - `data-songs.js` – `INITIAL_SONGS` och hjälpare för låtlistan
  - `engine.js` – ljudmotorn (`Engine`, `engine`), samplingar
  - `data-course.js` – XP, nivåer, `PLAN`, `MISSIONS`, `BADGES`
  - `data-grooves.js` – genrebanken för Beatstudion (`GROOVE_GENRES`): soul, neo-soul, reggae, jazz, bossa nova, funk, hiphop, rock/pop, blues shuffle, country och afrobeat, med mönster, tempo, swing, mikrotiming, bas, komp, ackordscheman och fills
  - `groove-engine.js` – groovemotorn (`grooveStep`, `grooveStart`, `grooveMake`, `grooveRender`) och API:t `Groove` (se Groovemotorn nedan)
  - `components/` – vyerna: `song-library`, `ui` (ackordruta, greppbräda, konfetti), `rhythm`, `practice` (quiz, ackordbyten), `riffs`, `jam` (fritt spel, Jamma, slaganalys), `beats` (Beatstudion: välj stil eller Överraska mig, spelvy med takten, känsla, ljud och spår, spara/dela med kod, spara som WAV, spela gitarr till beatet med ackordrutan; stegsekvensern under Avancerat), `play-along`, `hand` (3D-handen, Skank), `mic` (stämmare, ackordkoll), `recordings`, `settings` (Android, synk, backup), `new-song` (klistra in ackordblad, ljudanalys)
  - `components/latstegen.js` – navigeringen (fyra flikar, Mer, tillbaka-knappar), Låtstegen, dagspasset och låtens delar (tidslinjen, ackordlinjen)
  - `components/repertoar.js` – Min repertoar (status per låt: Kan den, Nästan, Övar på, Vill lära mig, och förslag) och kurvan för ackordbyten per minut
  - `app.js` – `App` och uppstarten (laddas sist)
  - `i18n-en.js` – engelska ordlistan, läses bara in när engelska är valt
- `manifest.webmanifest` – namn, ikon och helskärmsläge
- `sw.js` – offline-stöd
- `icons/` – appikoner
- `hand/` – 3D-handens ackordbyten, ett kort WebM-klipp per byte (renderade i Blender)
- `audio/nylon/` – inspelade nylongitarrtoner till kompet (29 toner). Källa: [tonejs-instruments](https://github.com/nbrosowsky/tonejs-instruments) av Nicholaus P. Brosowsky, licens [CC-BY 3.0](https://creativecommons.org/licenses/by/3.0/). Klippta, mono och normaliserade.
- `audio/strums/` – egna inspelade slag på en Bjärton-nylongitarr (fingrar, utan plektrum): mjukt och kraftigt nedslag, uppslag och dämpat slag för 12 ackord. Klippta, rensade och nivåjusterade.
- `audio/bass/` (elbas, Karoryfer), `audio/kontrabas/` (kontrabas, VSO2) `audio/harmonium/` (harmonium, donyaquick via Freesound), `audio/piano/` och `audio/violin/` (VSO2) samt `audio/cello/` (flcellogrl via Freesound) och `audio/elgitarr/` (elgitarr, Karoryfer) – inspelade bastoner till kompbandet. Källa: [tonejs-instruments](https://github.com/nbrosowsky/tonejs-instruments) av Nicholaus P. Brosowsky, licens [CC-BY 3.0](https://creativecommons.org/licenses/by/3.0/). Klippta, mono och normaliserade.
- `audio/drums/` – riktiga trumljud till Beatstudion, klippta, mono och normaliserade:
  - Bastrumma, virvel, hi-hat, ride, crash och pukor från *Pearl Master Studio Pack 1* av enoe, licens [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), via [oramics/sampled](https://github.com/oramics/sampled).
  - Djup och tight bastrumma, kantslag, handklapp, halvöppen hi-hat, ride-klocka, tamburin, koskälla och maracas från *AVL Drumkits 1.1* (Glen MacArthur), licens [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), via [oramics/sampled](https://github.com/oramics/sampled). De bearbetade ljudfilerna delas under samma licens.
  - Borstvirvel och träkloss från *OLPC Berklee Sound Library*, licens [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), via [Tonejs/audio](https://github.com/Tonejs/audio).

## Groovemotorn (Beatstudion)

Beatstudions komp spelas av `js/groove-engine.js` med mönster ur `js/data-grooves.js`. Det som gör det äkta:

- **Swing** per genre: `swing` 0 = rakt (50 %), 1 = triol (67 %), upp till 1,3 (ca 72 %). `swingUnit` 8 = åttondelsswing (jazz, shuffle; sextondelarna däremellan hamnar på triolens mittendel), 16 = sextondelsswing (soul, hiphop, reggae). Jazzens swing följer tempot (Friberg & Sundström 2002).
- **Mikrotiming** (`micro`, ms per röst): sen virvel i neo-soul (+28 ms) och Stax (+16), hi-hat före i neo-soul (−8), basen på slaget i jazz (−6). `loose` = hur mycket en röst vinglar med Mänskligt (Dilla-bastrumman).
- **Velocity per slag** (`vel`) och **ghost notes**, även sådana som bara kommer ibland (`prob`). Mjuka slag låter mörkare, inte bara tystare (lågpass i `engine.drum`), öppen hi-hat tystas av stängd.
- **Variationstakt** (`bars.B`, varannan takt) och **fills** var 4:e/8:e takt (`fills`, `fillEvery`) med crash på nästa etta där det passar genren.
- **Bas och komp följer ackordschemat** (`chords`, ett ackord per takt): gående bas (`W`), kromatiska närmanden (`A`/`B`), boogie (`B` i kompet), skank, Charleston-komp, elpiano med tremolo och orgelbubbla (`keys`).
- Allt slumpmässigt är **seedat** (`seed`): samma kod ger samma komp, och Mänskligt ger samma små avvikelser varje gång.

### Kompformat (v2)

`{ v: 2, id, name, genre, variant, seed, code, bpm, swing, swingUnit, human, kit, pads: [{ id, kind, ch, vol, mute }], rows: { padId: [0|1|2 ×16] }, vel: { padId: [0–1 ×16] }, prob: { padId: [0–1 ×16] }, bars: { B: { padId: { vel, prob }, bass?, gtr? } }, micro, loose, fills: [{ from, keep, ev: [[sort, ruta, styrka, karaktär]], crash }], fillEvery, bass: [×16], bassCh, bassLen, bassVol, bassMax, gtr: [×16], gtrTone, gtrVol, keys: [×16] | null, keysInst, keysVol, chords, prog, *Mute, fillsMute, varOn }`

`rows` är rutnätet i Beatstudion (2 = slag, 1 = svagt), `vel` den exakta styrkan. Gamla sparade komp (utan `v`) flyttas över automatiskt med `grooveMigrate` när de läses: gamla `swing` (andel av en sextondel) blir `swing × 3` med `swingUnit: 16`, så de låter som förut. Tecknen i mönstren står överst i `data-grooves.js`. `gtrTone`/`keysInst`: `nylon`, `ren`, `crunch`, `piano`, `rhodes`, `orgel`.

### API: `Groove`

Alla funktioner som ändrar ett komp ger ett nytt objekt (bra med `setBeat`).

| Anrop | Gör |
|---|---|
| `Groove.genres()` | `[{ id, name, desc, bpm: [lo, hi], swingUnit, variants: [{ id, name, bpm }] }]` |
| `Groove.tempi()` | tempofönster för Överraska mig: `{ lugnt, mellan, snabbt }` → `[lo, hi, namn]` |
| `Groove.make({ genre, variant, bpm, seed, tempo }, old?)` | skapa ett komp ur genrebanken (tomt = slumpas, alltid genreäkta). `old`: ett eget inspelat ljud följer med |
| `Groove.surprise(genre = 'valfri', tempo?, old?)` | Överraska mig |
| `Groove.code(beat)` / `Groove.fromCode('soul.stax.98.abc12')` | dela ett komp som kort kod (genre.variant.bpm.frö) |
| `Groove.start(beatEllerFunktion, { gtr = true, onStep })` → `h` | spela i loop; ge en funktion `() => beat` så hörs ändringar direkt. `h.marks` = senaste rutorna `{ t, step, bar, sd16 }`, `h.t0`, `h.stop()` |
| `Groove.stop(h)` | stoppa |
| `Groove.set(beat, { bpm, swing, swingUnit, human, kit, gtrTone, keysInst, bassCh, fillEvery, chords, … })` | ändra inställningar |
| `Groove.tracks(beat)` | spåren: pads, `bass`, `gtr`, `keys`, `fills` med `mute` |
| `Groove.mute(beat, id, on = true)` | tysta ett spår: pad-id eller sort (`'snare'`), `'bass'`, `'gtr'`, `'keys'`, `'fills'`, eller `'var'` (variationstakten av) |
| `Groove.setStep(beat, padId, ruta, styrka)` | sätt ett slag (styrka 0–1, 0 = ta bort) |
| `Groove.editRow(beat, padId, rows)` / `Groove.touch(beat, 'bass' \| 'gtr' \| 'keys')` | det rutnätet i Beatstudion använder: ändrade rutor gäller i alla takter |
| `Groove.save(beat)` / `Groove.list()` / `Groove.load(id \| 'draft')` / `Groove.remove(id)` | sparade komp (`ng-beats`); sparade komp kan väljas som kompband i låtvyn (`beat:<id>`) och i Jamma |
| `Groove.render(beat, { bars = 8, only? })` → `Promise<AudioBuffer>` och `Groove.wav(buffer)` → `Blob` | rendera till en WAV-fil (OfflineAudioContext); `only` = lista med spår som ska höras |
| `Groove.step(beat, ruta, t, sd16, { key, next, root, bar, E, st })` | en sextondel, för egna schemaläggare (låtvyns kompband använder den) |

`engine.init(ctx)` tar nu en valfri egen ljudkontext och `engine.ready()` väntar tills allt som laddas är klart, vilket `Groove.render` använder.
