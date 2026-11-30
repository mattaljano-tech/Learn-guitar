/* ---------------------------------------------------------------- låtarnas band (Originalet) */
// Hur bandet runt dig spelar i varje låt, så att det liknar originalinspelningen: trummor, slagverk, bas, klaviatur, blås
// och tempo/känsla. Din nylongitarr är gitarren; bandets gitarr (gtr) är bara stöd där originalet bärs av en till gitarr,
// och tystnar med "Appens gitarr". Formatet står i README, avsnittet "Låtarnas band". Spelas av groovemotorn (groove-engine.js).
//
// Rutnät: 16 rutor per takt   1 e & a 2 e & a 3 e & a 4 e & a   (samma tecken som i data-grooves.js)
//                             0 1 2 3 4 5 6 7 8 9 . . 12 . 14 15
// Trummor: . tyst  g ghost  o svagt  x normalt  X accent  ? ghost ibland  * svagt ibland
// Bas: R 3 5 8 7 6 2 4 L A B W x -   Komp: D d S s U u k X B
// Varje låt har en kort källa i en kommentar. Det som inte finns bland appens ljud står i audit/band-*.md.
//
// SONG_BANDS[id] läggs på låten som song.band = { style: <det gamla stilkompet>, ...spec } när filen laddas.
// En låt kan också ha band: { genre, … } direkt i data-songs.js; det fungerar likadant.

// Byggstenar som används i flera låtar
const SB_ONEDROP = { kick: '........X.......', rim: '........X.......', hat: 'o.x?o.x.o.x?o.x.' };
const SB_BUBBLE = '..sS..sS..sS..sS'; // orgelbubbla: kort ackord på & och a
const SB_SKANK = '....S.......S...'; // skank på 2 och 4
const SB_ROCK = { kick: 'X.......X.x.....', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.' };

const SONG_BANDS = {
  /* ---------- Del 1: låt 1–33 i INITIAL_SONGS ---------- */

  // July (Noah Cyrus & Leon Bridges, 2019). Wikipedia: "simple acoustic instrumentation", en folkballad.
  // Originalet är akustisk gitarr och två röster: bandet är tyst, din gitarr bär låten. Bara en mjuk kontrabas i mellanspelet.
  july: { genre: 'country', variant: 'twostep', drumsOnly: true, bass: null, keys: null,
    parts: { Mellanspel: { bass: { inst: 'akustisk', pat: 'R.......5.......', vol: 0.55 } } } },

  // Three Little Birds (Exodus, 1977). Wikipedia (Exodus): Carlton Barrett trummor, Aston Barrett bas, Tyrone Downie orgel och elpiano,
  // Junior Marvin och Marley gitarr, Seeco Patterson slagverk. One drop i lugnt tempo, orgelbubbla och skank på 2 och 4.
  'three-little-birds': { genre: 'reggae', variant: 'onedrop', seed: 3, swing: 0.45, drums: { ...SB_ONEDROP, shaker: '' },
    perc: [{ kind: 'shaker', pat: 'g.o.g.o.g.o.g.o.', vol: 0.3 }],
    bass: { inst: 'dub', pat: 'R.......R...5.3.', vol: 0.95 }, keys: { inst: 'orgel', pat: SB_BUBBLE, vol: 0.38 },
    gtr: { inst: 'ren', pat: SB_SKANK, vol: 0.45 },
    parts: { Refräng: { e: 1 }, Vers: { e: 0.92 } } },

  // One Love/People Get Ready (Exodus, 1977). Wikipedia (Exodus): samma band; Downie på orgel och elpiano. Ljusare, studsig one drop
  // med hi-hat i sextondelar, pianoskank på 2 och 4 och orgelbubbla.
  'one-love': { genre: 'reggae', variant: 'onedrop', seed: 5, swing: 0.35,
    drums: { kick: '........X.......', rim: '........X.......', hat: 'xgxgxgxgxgxgxgxg', shaker: '' },
    drumsB: { hat: 'xgxgxgxgxgxgxgo.' },
    bass: { inst: 'dub', pat: 'R.....R.5...8.5.', vol: 0.95 }, keys: { inst: 'orgel', pat: SB_BUBBLE, vol: 0.35 },
    horns: { inst: 'piano', pat: SB_SKANK, vol: 0.42 }, gtr: { inst: 'ren', pat: SB_SKANK, vol: 0.4 },
    parts: { Refräng: { e: 1.02 }, Vers: { e: 0.92 } } },

  // Get Up, Stand Up (Burnin', 1973). Wikipedia (Burnin'): Carlton Barrett trummor, Aston Barrett bas, Earl Lindo och Peter Tosh klaviatur,
  // Bunny Wailer slagverk. Tung, mörk one drop i moll, orgeln håller och skankar, gitarren skankar på 2 och 4, sparsam bongo.
  'get-up-stand-up': { genre: 'reggae', variant: 'onedrop', seed: 7, swing: 0.4, drums: { ...SB_ONEDROP, shaker: '' },
    drumsB: { hat: 'o.x?o.x.o.x?o.o.', ohat: '..............o.' },
    perc: [{ kind: 'bongo', ch: 'hog', pat: '......o.......x.', vol: 0.3 }],
    bass: { inst: 'dub', pat: 'R.......R.R.5.8.', vol: 1 }, keys: { inst: 'orgel', pat: '....S.......S...', vol: 0.4 },
    gtr: { inst: 'ren', pat: SB_SKANK, vol: 0.45 },
    parts: { Vers: { e: 0.92 } } },

  // Eleanor Rigby (Revolver, 1966). Wikipedia: en stråkoktett (fyra fioler, två altfioler, två cellor), arrangerad av George Martin efter
  // Bernard Herrmann. Inga trummor, ingen bas, ingen gitarr. Korta, bitande stråkackord på varje slag; cellon tar basen.
  'eleanor-rigby': { genre: 'rock', variant: 'rock', drumsOnly: true, fills: 0,
    bass: { inst: 'cello', pat: 'R...R...R...R...', vol: 0.8, len: 'kort' }, keys: { inst: 'strak', pat: 'S...S...S...S...', vol: 0.7 },
    parts: { Intro: { keys: { pat: 'D.......D.......' }, bass: { pat: 'R.......R.......' } }, Slut: { keys: { pat: 'D.......D.......' } } } },

  // What's Up? (Bigger, Better, Faster, More!, 1992). Wikipedia (albumet): Linda Perry akustisk gitarr, Christa Hillhouse bas,
  // Dawn Richardson trummor. Den akustiska gitarren bär låten; trummor och bas spelar ett rakt, lugnt rockkomp under.
  'whats-up': { genre: 'rock', variant: 'rock', seed: 2, swing: 0, drums: { kick: 'X.......X.x.....', snare: '....X.......X...', hat: 'x.o.x.o.x.o.x.o.' },
    drumsB: { kick: 'X.....x.X.......' },
    bass: { inst: 'mjuk', pat: 'R.......R...R...', vol: 0.85 }, keys: null, fills: 8,
    parts: { 'Hela låten': { e: 0.95 } } },

  // Rivers of Babylon (The Melodians, 1970). Wikipedia: Leslie Kong producerade, Brent Dowe gjorde psalmen till "the new reggae style".
  // Tidig reggae: snabbare, studsande, backbeat på 2 och 4 med kantslag, piano och gitarr skankar på varje &, orgel under.
  'rivers-of-babylon': { genre: 'reggae', variant: 'rockers', seed: 4, swing: 0.3,
    drums: { kick: 'X.......X.......', rim: '....X.......X...', hat: 'x.o.x.o.x.o.x.o.', shaker: '' },
    bass: { inst: 'mjuk', pat: 'R.....5.R...5.3.', vol: 0.9 }, keys: { inst: 'orgel', pat: '..s...s...s...s.', vol: 0.35 },
    horns: { inst: 'piano', pat: '..S...S...S...S.', vol: 0.38 },
    parts: { Vers: { e: 0.92 }, Avslut: { e: 1 } } },

  // No Woman, No Cry (Live!, Lyceum 1975 – versionen låten följer). Wikipedia (Live!): Carlton Barrett trummor, Aston Barrett bas,
  // Tyrone Downie klaviatur, Al Anderson leadgitarr, Seeco Patterson slagverk. Långsam one drop, orgeln håller ackorden (introt är orgel),
  // gitarrskank på 2 och 4, en bas som går genom C, G/B, Am, F.
  'no-woman-no-cry': { genre: 'reggae', variant: 'onedrop', seed: 9, swing: 0.4, drums: { ...SB_ONEDROP, shaker: '' },
    drumsB: { hat: 'o.x?o.x.o.x?o...', ohat: '..............o.' },
    bass: { inst: 'dub', pat: 'R.......R.......', vol: 1 }, keys: { inst: 'orgel', pat: 'D.......D.......', vol: 0.42 },
    gtr: { inst: 'ren', pat: SB_SKANK, vol: 0.45 },
    parts: { Intro: { e: 0.85, off: ['gtr'] }, Vers: { e: 0.9 }, Refräng: { e: 1 }, Slutdel: { e: 1.05 } } },

  // Redemption Song (Uprising, 1980). Wikipedia: albumversionen är Marley ensam med akustisk gitarr, utan rytmsektion.
  // Bandet är tyst – din gitarr är hela låten (bandversionen från singeln är en annan inspelning).
  'redemption-song': { genre: 'country', variant: 'twostep', drumsOnly: true, bass: null, keys: null, end: 'stopp' },

  // The Tide Is High (The Paragons, 1967). Wikipedia: Duke Reid producerade på Treasure Isle, Tommy McCook and the Supersonics
  // backade, med fiol av "White Rum" Raymond. Rocksteady: luftigt, bas som sjunger, skank på 2 och 4, fiolen ovanpå.
  'tide-is-high': { genre: 'reggae', variant: 'onedrop', seed: 6, swing: 0.3,
    drums: { kick: 'X.......X.......', rim: '........X.......', hat: 'x.o.x.o.x.o.x.o.', shaker: '' },
    bass: { inst: 'mjuk', pat: 'R...R.5.R...5.R.', vol: 0.9 }, keys: { inst: 'strak', pat: 'D.......D.......', vol: 0.32 },
    horns: { inst: 'piano', pat: SB_SKANK, vol: 0.38 }, gtr: { inst: 'ren', pat: SB_SKANK, vol: 0.4 },
    parts: { Vers: { e: 0.92, keys: { vol: 0.24 } } } },

  // Red Red Wine (UB40, Labour of Love, 1983). Wikipedia: lättare reggaeversion av Neil Diamonds ballad, med Astros toast.
  // UB40: Jim Brown trummor, Earl Falconer bas, Mickey Virtue klaviatur, Brian Travers sax, Astro trumpet, Norman Hassan slagverk.
  // Stadig rockers-takt, djup bas, orgelbubbla, blåsstötar i introt och mellanspelet, conga.
  'red-red-wine': { genre: 'reggae', variant: 'rockers', seed: 8, swing: 0.35,
    drums: { kick: 'X.......X.......', rim: '........X.......', hat: 'xgxgxgxgxgxgxgxg', shaker: '' },
    drumsB: { kick: 'X.......X.....o.' },
    perc: [{ kind: 'conga', ch: 'tumbao', pat: 'g.g.x.g.g.g.X.o.', vol: 0.3 }],
    bass: { inst: 'dub', pat: 'R.....5.R...8.5.', vol: 1 }, keys: { inst: 'orgel', pat: SB_BUBBLE, vol: 0.36 },
    gtr: { inst: 'ren', pat: SB_SKANK, vol: 0.4 },
    parts: { Vers: { e: 0.95 }, Mellanspel: { e: 1.05, horns: { inst: 'blas', pat: 'D.....S.....S...', vol: 0.5 } } } },

  // What I Got (Sublime, 1996). Wikipedia: David Kahne producerade; refrängen kommer från Half Pints "Loving", versen har samma rytm som
  // "Lady Madonna". Sublime: Bradley Nowell akustisk gitarr, Eric Wilson bas, Bud Gaugh trummor. Hiphop-trummor med svängiga
  // sextondelar under en akustisk gitarr, melodisk bas. (Skivans scratch finns inte i appen.)
  'what-i-got': { genre: 'hiphop', variant: 'boombap', seed: 2, swing: 0.55,
    drums: { kick: 'X......x..X.....', snare: '....X.......X...', hat: 'x.o.x.o.x.o.x.o.' },
    drumsB: { kick: 'X......x..X..x..' },
    bass: { inst: 'mjuk', pat: 'R.....R.R.....5.', vol: 0.9 }, keys: null,
    parts: { Intro: { off: ['drums'] }, Vers: { e: 0.95 }, Refräng: { e: 1.05 } } },

  // Many Rivers to Cross (Jimmy Cliff, 1969). Wikipedia: en av få Cliff-låtar med orgel, som tillsammans med kören ger gospelkänslan;
  // Leslie Kong producerade. Långsam gospelballad i triolkänsla (12/8): orgeln håller, pianot bryter ackorden i trioler.
  'many-rivers': { genre: 'blues', variant: 'slow', seed: 1, swing: 1,
    drums: { kick: 'X.......X.......', snare: '....X.......X...', ride: '', hat: 'xoo.xoo.xoo.xoo.' },
    bass: { inst: 'mjuk', pat: 'R.......5.......', vol: 0.85 }, keys: { inst: 'orgel', pat: 'D.......D.......', vol: 0.45 },
    horns: { inst: 'piano', pat: 'd.s.d.s.d.s.d.s.', vol: 0.3 }, fills: 0,
    parts: { Vers: { e: 0.9 }, Refräng: { e: 1.05 } } },

  // I Can See Clearly Now (Johnny Nash, 1972). Wikipedia (albumet): inspelad med det jamaicanska bandet Fabulous Five Inc.
  // Poppig reggae: bastrumma 1 och 3, kantslag på 2 och 4, orgel som studsar, och stråkar som lyfter bryggan.
  'i-can-see-clearly': { genre: 'reggae', variant: 'rockers', seed: 3, swing: 0.25,
    drums: { kick: 'X.......X.......', rim: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.', shaker: '' },
    perc: [{ kind: 'shaker', pat: 'o.x.o.x.o.x.o.x.', vol: 0.3 }],
    bass: { inst: 'dub', pat: 'R.....5.R.....5.', vol: 0.95 }, keys: { inst: 'orgel', pat: '..s...s...s...s.', vol: 0.36 },
    gtr: { inst: 'ren', pat: SB_SKANK, vol: 0.4 },
    parts: { Brygga: { e: 1.08, horns: { inst: 'strak', pat: 'D.......D.......', vol: 0.45 } }, Mellanspel: { horns: { inst: 'strak', pat: 'D...............', vol: 0.4 } } } },

  // Stir It Up (Catch a Fire, 1973). Wikipedia (Catch a Fire): Robbie Shakespeare bas och Tyrone Downie orgel på just den här låten,
  // Carlton Barrett trummor, Bunny Wailer bongo, Wayne Perkins wah-gitarr (pålagd). Lugn one drop med bongo och orgel.
  'stir-it-up': { genre: 'reggae', variant: 'onedrop', seed: 4, swing: 0.45, drums: { ...SB_ONEDROP, shaker: '' },
    perc: [{ kind: 'bongo', ch: 'hog', pat: '..o...o...o.x.o.', vol: 0.32 }],
    bass: { inst: 'dub', pat: 'R.......R...5.8.', vol: 1 }, keys: { inst: 'orgel', pat: SB_BUBBLE, vol: 0.36 },
    gtr: { inst: 'ren', pat: SB_SKANK, vol: 0.4 } },

  // Don't Worry, Be Happy (Bobby McFerrin, 1988). Wikipedia: helt a cappella, bara McFerrins pålagda röster (åtta spår), "reggae-style
  // vocals and a snappy rhythm". Rösternas bas och slag på bröstet blir här en mjuk elbas, ett dovt bastrumsslag och knäpp på 2 och 4.
  'dont-worry': { genre: 'reggae', variant: 'onedrop', seed: 2, swing: 0.5, drumsOnly: true,
    drums: { kick: 'x.......x.......', clap: '....o.......o...' }, kit: { kick: 'djup' }, vol: { kick: 0.6, clap: 0.35 },
    bass: { inst: 'mjuk', pat: 'R.....R...R.5...', vol: 0.8 }, keys: null, fills: 0,
    parts: { Intro: { e: 0.85 } } },

  // I'm Yours (Jason Mraz, 2008). Wikipedia: Martin Terefe producerade, "lite-reggae", 70 BPM. Akustisk gitarr med skank,
  // lätta trummor med kantslag och shaker, rund bas. Introt är bara gitarren.
  'im-yours': { genre: 'reggae', variant: 'onedrop', seed: 6, swing: 0.4,
    drums: { kick: 'X.......X.......', rim: '........X.......', hat: 'x.o.x.o.x.o.x.o.', shaker: '' },
    perc: [{ kind: 'shaker', pat: 'o.x.o.x.o.x.o.x.', vol: 0.32 }],
    bass: { inst: 'mjuk', pat: 'R.....R...R.5...', vol: 0.85 }, keys: null,
    parts: { Intro: { off: ['drums', 'perc', 'bass'] }, 'Vers#1': { e: 0.85, off: ['hat'] }, Refräng: { e: 1.05 } } },

  // Take Me Home, Country Roads (John Denver, 1971). Wikipedia: Denver 6- och 12-strängad akustisk gitarr, Eric Weissberg banjo och steel,
  // Richard Kniss kontrabas, Gary Chester trummor, 82 BPM. Kontrabas på 1 och 3, mjuka trummor som kommer in i refrängen.
  'country-roads': { genre: 'country', variant: 'twostep', seed: 3,
    drums: { kick: 'X.......X.......', snare: '....x.......x...', rim: '', hat: 'o.x.o.x.o.x.o.x.', shaker: '' },
    kit: { snare: 'borste', hat: 'borste' },
    bass: { inst: 'akustisk', pat: 'R.......L.......', patB: 'R.......5.....A.', vol: 0.9 }, keys: null,
    parts: { Intro: { off: ['drums', 'bass'] }, 'Vers#1': { off: ['drums'] }, Refräng: { e: 1.05 }, Brygga: { e: 0.9, off: ['hat'] } } },

  // Brown Eyed Girl (Van Morrison, 1967). Wikipedia: Al Gorgoni elgitarr, Hugh McCracken akustisk, Russ Savakus bas, Garry Sherman orgel,
  // Gary Chester trummor. Rakt, glatt popkomp i högt tempo, bas som rör sig, orgeln diskret under.
  'brown-eyed-girl': { genre: 'rock', variant: 'pop', seed: 2, swing: 0.05,
    drums: { kick: 'X.......X.......', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.', clap: '', tamb: '' },
    bass: { inst: 'rund', pat: 'R.......5...8...', vol: 0.85, len: 'kort' }, keys: { inst: 'orgel', pat: 'D.......D.......', vol: 0.28 },
    parts: { Intro: { off: ['keys'] }, Förrefräng: { e: 0.95 }, Refräng: { e: 1.05, perc: [{ kind: 'tamb', pat: '....x.......x...', vol: 0.3 }] } } },

  // Sweet Home Alabama (Lynyrd Skynyrd, 1974). Wikipedia: Ed King leadgitarr (introriffet), Rossington och Collins kompgitarr,
  // Leon Wilkeson bas, Bob Burns trummor, Billy Powell piano. Rakt rockkomp med lite gung, honky tonk-piano på åttondelar.
  'sweet-home': { genre: 'rock', variant: 'rock', seed: 4, swing: 0.12,
    drums: { kick: 'X.......X.x.....', snare: '....X.......X...', hat: 'X.x.X.x.X.x.X.x.' },
    bass: { inst: 'mjuk', pat: 'R.....R.R...5...', vol: 0.9 }, keys: { inst: 'upright', pat: 'd.d.D.d.d.d.D.d.', vol: 0.32 },
    gtr: { inst: 'ren', pat: 'D.....D...D.....', vol: 0.35 },
    parts: { Intro: { e: 0.9, off: ['keys'] }, Refräng: { e: 1.05 } } },

  // Bad Moon Rising (Green River, CCR, 1969). Wikipedia (albumet): John Fogerty sång och leadgitarr, Tom Fogerty kompgitarr,
  // Stu Cook bas, Doug Clifford trummor; "swamp rock, rockabilly". Snabb boom-chick: bas på 1 och 3, virvel på 2 och 4.
  'bad-moon': { genre: 'country', variant: 'twostep', seed: 2,
    drums: { kick: 'X.......X.......', snare: '....X.......X...', rim: '', hat: 'x.x.x.x.x.x.x.x.', shaker: '' },
    kit: { kick: 'djup', snare: '', hat: '' },
    bass: { inst: 'mjuk', pat: 'R.......5.......', patB: 'R.......5...3...', vol: 0.9 }, keys: null,
    gtr: { inst: 'ren', pat: '....S.......S...', vol: 0.4 },
    parts: { Intro: { e: 0.95 }, Refräng: { e: 1.05 } } },

  // Have You Ever Seen the Rain (Pendulum, CCR, 1970). Wikipedia (Pendulum): John Fogerty spelar Hammond B-3 på låten. Rakt komp med
  // åttondelar på hi-hatten, orgeln håller ackorden under gitarrerna, bas på slagen.
  'seen-the-rain': { genre: 'rock', variant: 'rock', seed: 6, swing: 0,
    drums: { kick: 'X.......X.x.....', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.' },
    bass: { inst: 'mjuk', pat: 'R...R...R...R...', vol: 0.85, len: 'kort' }, keys: { inst: 'orgel', pat: 'D.......D.......', vol: 0.4 },
    parts: { Vers: { e: 0.9, keys: { vol: 0.3 } }, Refräng: { e: 1.05 } } },

  // Jolene (Dolly Parton, 1973). Wikipedia: Chip Young spelar det fingerplockade introt (efter Joe South), Wayne Moss en stålsträngad
  // gitarr från andra refrängen; RCA Studio B, Nashville. Mjuka trummor och bas under den galopperande gitarren.
  jolene: { genre: 'country', variant: 'train', seed: 5,
    drums: { kick: 'X.......X.......', snare: 'g.g.x.g.g.g.x.g.' }, kit: { snare: 'borste' }, vol: { snare: 0.7 },
    bass: { inst: 'rund', pat: 'R.......5.......', vol: 0.85 }, keys: null,
    parts: { 'Refräng#1': { e: 0.8, off: ['drums'] }, Vers: { e: 0.9 }, 'Refräng#2': { e: 1, gtr: { inst: 'ren', pat: 'D.u.D.u.D.u.D.u.', vol: 0.3 } } } },

  // Heart of Gold (Harvest, 1972). Wikipedia: Neil Young akustisk gitarr och munspel, Teddy Irwin gitarr, Ben Keith pedal steel,
  // Tim Drummond bas, Kenny Buttrey trummor (Nashville, 1971). Sparsamt och lugnt: mjuk bastrumma, virvel på 2 och 4, rund bas.
  'heart-of-gold': { genre: 'rock', variant: 'rock', seed: 7, swing: 0.08,
    drums: { kick: 'X.......X.......', snare: '....x.......x...', hat: 'o.x.o.x.o.x.o.x.' }, vol: { snare: 0.6, hat: 0.4, kick: 0.75 },
    bass: { inst: 'mjuk', pat: 'R.......R...5...', vol: 0.85 }, keys: null, fills: 0,
    parts: { Intro: { e: 0.85 }, Mellanspel: { e: 0.95 }, Avslut: { e: 0.85 } } },

  // A Horse with No Name (America, 1972). Wikipedia: Gerry Beckley och Dewey Bunnell 12-strängade akustiska, Dan Peek bas,
  // Kim Haworth trummor, Ray Cooper slagverk. Gitarrerna börjar ensamma, sedan ett stadigt komp med congas och melodisk bas.
  'horse-no-name': { genre: 'rock', variant: 'rock', seed: 3, swing: 0.1,
    drums: { kick: 'X.......X.......', snare: '....X.......X...', hat: 'xoxoxoxoxoxoxoxo' }, vol: { hat: 0.35 },
    perc: [{ kind: 'conga', ch: 'tumbao', pat: 'g.x.o.g.g.x.X.o.', vol: 0.28 }],
    bass: { inst: 'mjuk', pat: 'R.......R.5.8...', vol: 0.85 }, keys: null, fills: 0,
    parts: { Intro: { off: ['drums', 'perc', 'bass'] }, Refräng: { e: 1.05 } } },

  // Leaving on a Jet Plane (John Denver, 1969; hit med Peter, Paul and Mary). Wikipedia: folk, producerad av Milt Okun.
  // Akustiska gitarrer bär låten; här en kontrabas på 1 och 3 och borstar som kommer i refrängen.
  'jet-plane': { genre: 'country', variant: 'train', seed: 2,
    drums: { kick: 'X.......X.......', snare: 'g.g.x.g.g.g.x.g.' }, kit: { snare: 'borste' }, vol: { snare: 0.6, kick: 0.6 },
    bass: { inst: 'akustisk', pat: 'R.......5.......', vol: 0.85 }, keys: null,
    parts: { 'Vers#1': { off: ['drums'] }, Refräng: { e: 1 } } },

  // Wagon Wheel (Old Crow Medicine Show, 2004). Wikipedia: "swing 2/4" ca 76 halvnoter per minut, A-dur, RCA Studio B.
  // Ett strängband utan trumset: kontrabas på 1 och 3, fiolen huggar på 2 och 4 (banjo och munspel finns inte i appen).
  'wagon-wheel': { genre: 'country', variant: 'twostep', seed: 4, drumsOnly: true, fills: 0,
    bass: { inst: 'akustisk', pat: 'R.......5.......', patB: 'R.......L.....A.', vol: 0.95 },
    keys: { inst: 'strak', pat: '....s.......s...', vol: 0.45 },
    parts: { Intro: { keys: { pat: 'D...............' } }, Refräng: { e: 1.05 } } },

  // La Bamba (Ritchie Valens, 1958). Wikipedia: Earl Palmer trummor och claves, Buddy Clark kontrabas, Ernie Freeman piano,
  // Carol Kaye akustisk kompgitarr, René Hall barytongitarr (riffet). Rak rock'n'roll med claves och piano på offbeat.
  'la-bamba': { genre: 'rock', variant: 'rock', seed: 5, swing: 0.05,
    drums: { kick: 'X.......X.......', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.' },
    perc: [{ kind: 'clave', pat: 'X..X..X...X.X...', vol: 0.4 }],
    bass: { inst: 'akustisk', pat: 'R...3...5...3...', vol: 0.9 }, keys: { inst: 'upright', pat: '..d...d...d...d.', vol: 0.35 },
    gtr: { inst: 'ren', pat: '..s...s...s...s.', vol: 0.3 },
    parts: { Intro: { off: ['keys'] }, Refräng: { e: 1.05 } } },

  // Free Fallin' (Tom Petty, 1989). Wikipedia: Petty akustisk gitarr, Mike Campbell 12-strängad elgitarr, Jeff Lynne akustisk gitarr,
  // bas och synt, Phil Jones trummor och tamburin. Versen är gitarrer och bas, trummorna och tamburinen kommer i refrängen.
  'free-fallin': { genre: 'rock', variant: 'pop', seed: 3, swing: 0,
    drums: { kick: 'X.......X.......', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.', clap: '', tamb: '' }, vol: { hat: 0.3 },
    perc: [{ kind: 'tamb', pat: '..x...x...x...x.', vol: 0.3 }],
    bass: { inst: 'mjuk', pat: 'R...............', vol: 0.75 }, keys: null, fills: 0,
    parts: { Intro: { off: ['drums', 'perc', 'bass'] }, Vers: { off: ['drums', 'perc'] },
      Refräng: { e: 1.05, keys: { inst: 'orgel', pat: 'D.......D.......', vol: 0.22 }, bass: { pat: 'R.......R.......' } } } },

  // Wonderful Tonight (Slowhand, 1977). Wikipedia: Dick Sims Fender Rhodes och Hammond, Carl Radle bas, Jamie Oldaker trummor och
  // slagverk, Glyn Johns producerade; Cash Box: "gentle beat and organ accompaniment". Lugn ballad med orgel och Rhodes.
  'wonderful-tonight': { genre: 'rock', variant: 'rock', seed: 2, swing: 0.1,
    drums: { kick: 'X.......X.......', snare: '....x.......x...', hat: 'x.o.x.o.x.o.x.o.' }, kit: { snare: 'kant' }, vol: { kick: 0.75, hat: 0.38 },
    bass: { inst: 'mjuk', pat: 'R.......R...5...', vol: 0.85 }, keys: { inst: 'orgel', pat: 'D.......D.......', vol: 0.32 },
    horns: { inst: 'rhodes', pat: 'd.......d.......', vol: 0.3 },
    parts: { Intro: { e: 0.9, off: ['horns'] }, Riff: { e: 1 }, Mellandel: { e: 1.05, kit: { snare: '' } } } },

  // Let It Be (The Beatles, 1970). Wikipedia: McCartney piano, Billy Preston Hammond, Ringo Starr trummor, Harrison gitarr,
  // McCartney bas (ersatte Lennons sexsträngade bas). Pianot bär låten ensamt i början; orgeln, basen och hi-hatten kommer i andra
  // versen och hela bandet i andra refrängen.
  'let-it-be': { genre: 'rock', variant: 'rock', seed: 4, swing: 0,
    drums: { kick: 'X.......X.......', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.' }, vol: { kick: 0.8 },
    bass: { inst: 'mjuk', pat: 'R.......R...5...', vol: 0.85 }, keys: { inst: 'piano', pat: 'D...d...D...d...', vol: 0.55 },
    horns: { inst: 'orgel', pat: 'D.......D.......', vol: 0.32 },
    parts: { Intro: { off: ['drums', 'bass', 'horns'] }, 'Vers#1': { off: ['drums', 'bass', 'horns'] }, 'Refräng#1': { off: ['drums', 'bass'], e: 0.95 },
      'Vers#2': { off: ['snare', 'kick'], e: 0.95 }, 'Refräng#2': { e: 1.05 } } },

  // Imagine (John Lennon, 1971). Wikipedia: Lennon piano, Klaus Voormann bas, Alan White trummor, Flux Fiddlers stråkar
  // (arr. Torrie Zito), ca 75 BPM, fyra takters pianointro. Pianot bär, bas och mjuka trummor under, stråkarna kommer i andra versen.
  imagine: { genre: 'rock', variant: 'rock', seed: 3, swing: 0,
    drums: { kick: 'X.......X.......', snare: '....x.......x...', hat: 'o.o.o.o.o.o.o.o.' }, vol: { kick: 0.7, snare: 0.55, hat: 0.35 },
    bass: { inst: 'mjuk', pat: 'R.......R.......', vol: 0.8 }, keys: { inst: 'piano', pat: 'D...d...D...d...', vol: 0.55 }, fills: 0,
    parts: { Intro: { off: ['drums', 'bass'] }, 'Vers#1': { e: 0.85 }, 'Vers#2': { horns: { inst: 'strak', pat: 'D.......D.......', vol: 0.35 } },
      'Mellandel#2': { horns: { inst: 'strak', pat: 'D.......D.......', vol: 0.35 } }, Refräng: { e: 1.05, horns: { inst: 'strak', pat: 'D.......D.......', vol: 0.4 } } } },

  // Blowin' in the Wind (The Freewheelin' Bob Dylan, 1963). Wikipedia: inspelad 9 juli 1962 i Columbias studio i New York,
  // producerad av John H. Hammond. Dylan ensam med akustisk gitarr och munspel: bandet är tyst.
  blowin: { genre: 'country', variant: 'twostep', drumsOnly: true, bass: null, keys: null },
};

// lägg banden på låtarna: song.band = { style: det gamla stilkompet, ...bandet }
INITIAL_SONGS.forEach((s) => { const b = SONG_BANDS[s.id]; if (b) s.band = { style: typeof s.band === 'string' ? s.band : songStyleOld(s), ...b }; });
