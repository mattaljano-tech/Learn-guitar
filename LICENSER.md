# Licenser – att hålla koll på

> **Viktigt:** NylonGitarr används just nu **bara privat**. Innan appen säljs eller delas ut till andra måste varje ljud, bild och låt i listan nedan vara godkänd för **kommersiellt bruk**. Allt som är märkt ⚠️ måste bytas ut eller licensieras först.

Regler för nya tillägg:
1. Skriv in varje ny ljudkälla, bild eller låtdata här **innan** den läggs in i appen: källa (länk), licens (länk), datum du kontrollerade den, och om den får användas kommersiellt.
2. Märk med ⚠️ allt som bara är okej för privat bruk (t.ex. CC BY-NC, "free for personal use").
3. Repot och APK-filerna på GitHub är **publika**. Ljud som inte får spridas vidare alls ("no redistribution") ska inte checkas in – de hålls utanför repot.

## Ljud

| Mapp / ljud | Källa | Licens | Kommersiellt? | Kontrollerad |
|---|---|---|---|---|
| audio/drums (reserv) | se README | se README; AVL Drumkits är CC BY-SA 3.0 | kontrollera | – |
| audio/nylon, harmonium, violin, cello, elgitarr | tonejs-instruments (N. Brosowsky) | CC BY 3.0 | ja, med attribution | 2026-11 |
| audio/elbas | Karoryfer Swagbass | CC0 1.0 | ja | 2026-11-29 |
| audio/funkbas | Karoryfer Growlybass | CC0 1.0 | ja | 2026-11-29 |
| audio/kontrabas | Karoryfer Meatbass | CC0 1.0 | ja | 2026-11-29 |
| audio/piano (flygel) | Salamander Grand Piano | CC BY 3.0 | ja, med attribution | 2026-11-29 |
| Rhodes | jRhodes3d | CC BY 4.0 enligt upstream-repots LICENSE (bytt från CC BY-NC 2026-11-22; speglar visar fortfarande NC) | ⚠️ dubbelkolla före försäljning | 2026-11-29 |
| Orgel, clavinet | FluidR3_GM | MIT (Frank Wen) / CC BY 3.0 (gleitz) | ja, kontrollera attribution | 2026-11-29 |
| Blås (trumpet, trombon) | VSCO 2 Community Edition | CC0 | ja | 2026-11-29 |
| Tenorsax | VCSL | CC0 | ja | 2026-11-29 |
| audio/trummor (trumset med borstar, velocity-lager) | [Karoryfer Big Rusty Drums](https://github.com/sfzinstruments/karoryfer.big-rusty-drums) (LICENSE i repot, commit f07ce00) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | ja | 2026-11-30 |
| audio/trummor/jazzride, audio/slagverk (conga, tumba, bongo, koskälla, agogo, cabasa, shaker, claves, guiro, tamburin, timbales) | [Versilian Virtuosity Drums](https://github.com/sfzinstruments/virtuosity_drums) (LICENSE i repot, commit 9f04cf9) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | ja | 2026-11-30 |
| audio/slagverk/shekere (ersättning för shekere) | [kinwie Dim Cabasa](https://github.com/sfzinstruments/kinwie.dim-cabasa) (LICENSE i repot, commit 016457e) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | ja, med attribution (kinwie, spelad av Dimas Syah) | 2026-11-30 |
| audio/b3 (orgel) | renderad med [setBfree](https://github.com/pantherb/setBfree) (commit 39a2106) som verktyg | programmet GPL-2 ([COPYING](https://github.com/pantherb/setBfree/blob/master/COPYING)); ingen setBfree-kod i appen, de renderade tonerna är ren syntes utan andras samplingar | ja | 2026-11-30 |
| audio/barisax | [Karoryfer Bear Sax](https://github.com/sfzinstruments/karoryfer.bear-sax) (LICENSE + readme.txt, commit 7abb3c6) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) ("Royalty-free for all commercial and non-commercial use") | ja | 2026-11-30 |
| audio/tenorsax | [MTG Solo Saxophones](https://github.com/sfzinstruments/MTG.SoloSax) (kinwie, inspelningar av MTG/UPF via Freesound; LICENSE i repot, commit b494d25) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | ja, med attribution | 2026-11-30 |
| audio/wurli | [Greg Sullivan E-Pianos, Wurlitzer EP200](https://github.com/sfzinstruments/GregSullivan.E-Pianos) (LICENSE i repot, commit 8c3e581) | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) | ja, med attribution | 2026-11-30 |
| audio/upright | [VCSL, Upright Piano Yamaha](https://github.com/sgossner/VCSL) (LICENSE i repot, commit c1ea7bc) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | ja | 2026-11-30 |

Detaljer och fler kandidater: se README (avsnittet om `audio/`).

## Låtar

- Appen visar titel, artist, ackord och kompmönster till kända låtar – **inga sångtexter**.
- ⚠️ Före försäljning: kontrollera med jurist/STIM om ackordföljder och arrangemang av upphovsrättsskyddade låtar kräver licens i en betald app (se affärsagentens rapport).

## Bilder och typsnitt

| Fil | Källa | Licens | Kommersiellt? | Kontrollerad |
|---|---|---|---|---|
| Appikonen (icons/app-icon.svg, icons/*.png, app/assets/icon-*.png): texten "Nylon Gitarr" som former | [Lobster Two Bold Italic](https://github.com/google/fonts/tree/main/ofl/lobstertwo) (Pablo Impallari, Igino Marini) | [SIL OFL 1.1](https://openfontlicense.org) | ja (typsnittet säljs inte separat; texten är omgjord till former) | 2026-12-07 |
| Appikonens band | eget mönster efter gitarrbandet på Bjärton-gitarren | eget | ja | 2026-12-07 |

## Övrigt

- ⚠️ Signeringsnyckeln (app/signing/) och dess lösenord ligger i det publika repot – byt nyckel och flytta till GitHub Secrets före försäljning.
