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
  - `components/` – vyerna: `song-library`, `ui` (ackordruta, greppbräda, konfetti), `rhythm`, `practice` (quiz, ackordbyten), `riffs`, `jam` (fritt spel, Jamma, slaganalys), `beats` (Beatstudion), `play-along`, `hand` (3D-handen, Skank), `mic` (stämmare, ackordkoll), `recordings`, `settings` (Android, synk, backup), `new-song` (klistra in ackordblad, ljudanalys)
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
