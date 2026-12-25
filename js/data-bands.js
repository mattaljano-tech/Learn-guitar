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
  // Stan (Eminem feat. Dido, 2000). Wikipedia: The 45 King producerade, med Didos "Thank You" som sampling och ett lätt ändrat
  // trumbreak från samma låt. Lugn hiphop (ca 80 BPM): tungt trumbreak, mjuk bas på ackordens grundton.
  stan: { genre: 'hiphop', variant: 'boombap', seed: 7, swing: 0.35,
    drums: { kick: 'X.....x...X.....', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.' },
    bass: { inst: 'mjuk', pat: 'R.......R.....R.', vol: 0.85 }, keys: null,
    parts: { Refräng: { e: 0.9 }, Vers: { e: 1 }, Outro: { e: 0.85 } } },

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

  // Over the Rainbow / What a Wonderful World (Facing Future, Israel Kamakawiwo'ole, 1993). Wikipedia: inspelad i en enda tagning
  // 1988 i Honolulu, bara Iz med ukulele och sång. Bandet är tyst, din gitarr är ukulelen. Ca 85 BPM (AcousticBrainz), tonart C.
  'over-the-rainbow': { genre: 'country', variant: 'twostep', drumsOnly: true, bass: null, keys: null, end: 'stopp' },

  // --- Del 3 (songs-3) ---

  // Lät du henne komma närmre (Säg ingenting till mig, 2009). Wikipedia (Melissa Horn): albumet 2009, genre pop/akustiskt.
  // Inspelningen bärs av Melissas plockade gitarr och rösten (egen beskrivning). Bandet är tyst, din gitarr är låten.
  'lat-du-henne': { genre: 'country', variant: 'twostep', drumsOnly: true, bass: null, keys: null },

  // Under löven (Innan jag kände dig, 2011, prod. Ola Gustafsson). Wikipedia (albumet): spår 5. Plockad gitarr och röst (egen beskrivning):
  // bandet är tyst.
  'under-loven': { genre: 'country', variant: 'twostep', drumsOnly: true, bass: null, keys: null },

  // Jag saknar dig mindre och mindre (Innan jag kände dig, 2011). Wikipedia (albumet): spår 2, producerad av Ola Gustafsson (pedal steel-
  // spelaren). Akustisk folkpop med band: gitarrerna börjar, sedan lätta trummor, rund bas och en orgel som ligger lågt (egen beskrivning).
  'saknar-dig-mindre': { genre: 'rock', variant: 'rock', seed: 3, swing: 0.04,
    drums: { kick: 'X.......X.......', snare: '....x.......x...', hat: 'x.o.x.o.x.o.x.o.' }, vol: { kick: 0.8, snare: 0.65, hat: 0.38 },
    bass: { inst: 'mjuk', pat: 'R.......R...5...', vol: 0.85 }, keys: { inst: 'orgel', pat: 'D.......D.......', vol: 0.22 },
    parts: { Intro: { off: ['drums', 'bass', 'keys'], e: 0.85 }, 'Vers#1': { off: ['hat', 'keys'], e: 0.85 }, Refräng: { e: 1.05, keys: { vol: 0.3 } },
      Mellandel: { e: 0.9, off: ['snare'] } } },

  // Du går nu (Jag går nu, 2015). Wikipedia (albumet): spår 3. Plockad gitarr och röst (egen beskrivning): bandet är tyst.
  'du-gar-nu': { genre: 'country', variant: 'twostep', drumsOnly: true, bass: null, keys: null },

  // Dancing the Whole Way Home (titelspåret på Dancing the Whole Way Home, 2009). Wikipedia (Miss Li): sång och piano, pop/kabaré.
  // Glad, studsig pop i 128: piano som studsar på offbeat, handklapp på 2 och 4, tamburin och blåsstötar i refrängen (egen beskrivning).
  'dancing-home': { genre: 'rock', variant: 'pop', seed: 5, swing: 0.06,
    drums: { kick: 'X.......X.......', snare: '....X.......X...', clap: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', tamb: '' },
    vol: { clap: 0.4, hat: 0.4 },
    bass: { inst: 'rund', pat: 'R...R...5...R...', vol: 0.85, len: 'kort' }, keys: { inst: 'piano', pat: 'd.S.d.S.d.S.d.S.', vol: 0.45 },
    parts: { Intro: { e: 0.9, off: ['clap'] }, Vers: { e: 0.92 },
      Refräng: { e: 1.05, perc: [{ kind: 'tamb', pat: '..x...x...x...x.', vol: 0.32 }], horns: { inst: 'blas', pat: 'S.....S.....S...', vol: 0.35 } },
      Brygga: { e: 0.95, keys: { pat: 'D.......D.......' } } } },

  // Hälsa Gud (Miss Li, 2022). Svängig pianopop i A-dur, ca 135 BPM (enligt ackordsajter; ej belagt i officiell källa).
  // Sättning: piano, bas och trummor med lätt swing, som växer i refrängen. Egen bedömning.
  'halsa-gud': { genre: 'rock', variant: 'pop', seed: 5, swing: 0.1,
    drums: { kick: 'X.......X.x.....', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.', clap: '', tamb: '' }, vol: { hat: 0.36 },
    bass: { inst: 'rund', pat: 'R.......R...5...', vol: 0.85 }, keys: { inst: 'piano', pat: 'D.d.D.d.D.d.D.d.', vol: 0.5 },
    parts: { Intro: { off: ['drums', 'bass'] }, Vers: { e: 0.9, off: ['snare'] }, 'Förrefräng': { e: 0.95 },
      Refräng: { e: 1.05, perc: [{ kind: 'tamb', pat: '....x.......x...', vol: 0.3 }] },
      'Sista refrängen': { e: 1.1, perc: [{ kind: 'tamb', pat: '..x...x...x...x.', vol: 0.32 }] } } },

  // Dancing in the Dark (Miss Li). Inspelningen gick inte att belägga (varken Wikipedia eller diskografin nämner den).
  // Miss Lis vanliga sättning (Wikipedia: sång och piano, pop/kabaré): piano, bas och trummor som växer mot sista refrängen. Egen bedömning.
  'dancing-dark-li': { genre: 'rock', variant: 'pop', seed: 2, swing: 0.04,
    drums: { kick: 'X.......X.x.....', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.', clap: '', tamb: '' }, vol: { hat: 0.38 },
    bass: { inst: 'rund', pat: 'R.......R...5...', vol: 0.85 }, keys: { inst: 'piano', pat: 'D...d.d.D...d.d.', vol: 0.45 },
    parts: { Intro: { off: ['drums', 'bass'] }, Vers: { e: 0.9, off: ['snare'] }, Stick: { e: 0.95, off: ['hat'] },
      'Upp ett': { e: 1.08, perc: [{ kind: 'tamb', pat: '....x.......x...', vol: 0.3 }] },
      'Sista refrängen': { e: 1.1, perc: [{ kind: 'tamb', pat: '....x.......x...', vol: 0.3 }] } } },

  // Tårar av guld (Albin Lee Meldau). Skivan och musikerna gick inte att belägga. Wikipedia (Albin Lee Meldau): neo-soul/pop, djup soulröst.
  // Lugn pianosoul: pianot bär, rund bas och mjuka trummor kommer i refrängen (egen bedömning).
  'tarar-av-guld': { genre: 'soul', variant: 'stax', seed: 2, swing: 0.15,
    drums: { kick: 'X.......X.......', snare: '....x.......x...', hat: 'o.o.o.o.o.o.o.o.', tamb: '' }, vol: { kick: 0.75, snare: 0.6, hat: 0.32 },
    bass: { inst: 'mjuk', pat: 'R.......R...5...', vol: 0.8 }, keys: { inst: 'piano', pat: 'D...d...D...d...', vol: 0.5 }, fills: 0,
    parts: { Mellanspel: { off: ['drums', 'bass'] }, 'Vers#1': { off: ['drums'], e: 0.85 }, Refräng: { e: 1.05, horns: { inst: 'orgel', pat: 'D.......D.......', vol: 0.22 } },
      Stick: { e: 0.95, off: ['snare'] } } },

  // Lou Lou (Lovers EP, 2016). Wikipedia: Björn Yttling producerade. Indie Shuffle: "Clapton-like acoustic guitar plucking" och
  // "delicately minimalistic instrumental accompaniment". Nästan bara gitarr: en kontrabas och ett mjukt knäpp (handklapp) på 2 och 4.
  'lou-lou': { genre: 'country', variant: 'twostep', seed: 2, swing: 0.1, drumsOnly: true,
    drums: { clap: '....o.......o...' }, vol: { clap: 0.3 },
    bass: { inst: 'akustisk', pat: 'R.......5.......', vol: 0.75 }, keys: null, fills: 0,
    parts: { Vers: { e: 0.85, off: ['clap'] }, Refräng: { e: 1 } } },

  // Bloodshot (Bloodshot EP, 2017). Pressmeddelande (Astralwerks): titelspåret spelades in live i studion; "brooding, melancholic pop"
  // och soulröst. Soulballad: piano och orgel, rund bas, trummorna kommer i förrefrängen (egen beskrivning av inspelningen).
  bloodshot: { genre: 'soul', variant: 'stax', seed: 4, swing: 0.2,
    drums: { kick: 'X.......X.......', snare: '....X.......X...', hat: 'x.o.x.o.x.o.x.o.', tamb: '' }, vol: { hat: 0.35 },
    bass: { inst: 'mjuk', pat: 'R.......R...5...', vol: 0.85 }, keys: { inst: 'piano', pat: 'D...d...D...d...', vol: 0.48 },
    horns: { inst: 'orgel', pat: 'D.......D.......', vol: 0.25 },
    parts: { Intro: { off: ['drums', 'bass', 'horns'] }, Vers: { off: ['drums', 'horns'], e: 0.88 }, Förrefräng: { off: ['hat'], e: 0.95 },
      Refräng: { e: 1.08, horns: { vol: 0.32 } } } },

  // Avundsjuk på regnet (Daniel Adams-Ray & Miriam Bryant, 2020, Döda hjärtan kan slå igen). Wikipedia (Daniel Adams-Ray).
  // Duett i lugnt tempo: piano, mjuk bas och ett sparsamt pop-beat med handklapp som lyfter i refrängen (egen beskrivning).
  'avundsjuk-regnet': { genre: 'rock', variant: 'pop', seed: 4, swing: 0.1,
    drums: { kick: 'X.......X.x.....', snare: '', clap: '....x.......x...', hat: 'o.x.o.x.o.x.o.x.', tamb: '' }, kit: { kick: 'djup' }, vol: { hat: 0.3, clap: 0.5 },
    bass: { inst: 'mjuk', pat: 'R.........R.....', vol: 0.85, len: 'lang' }, keys: { inst: 'piano', pat: 'D.......d.......', vol: 0.5 },
    parts: { 'Vers#1': { off: ['drums', 'bass'], e: 0.85 }, Vers: { e: 0.9, off: ['hat'] }, Brygga: { e: 0.95 },
      Refräng: { e: 1.08, drums: { snare: '....X.......X...' }, horns: { inst: 'strak', pat: 'D.......D.......', vol: 0.25 } } } },

  // Lilla lady (Daniel Adams-Ray, 2011). Wikipedia: platina i Sverige; Adams-Ray nämner Motown-disco och tidig 60-talspop som förebilder.
  // Glad soulpop: Motown-takt med tamburin på 2 och 4, rund bas som rör sig, piano (egen beskrivning).
  'lilla-lady': { genre: 'soul', variant: 'motown', seed: 3, swing: 0.15,
    drums: { kick: 'X.....x.X.......', snare: '....X.......X...', hat: 'x.o.x.o.x.o.x.o.', tamb: '....X.......X...' }, vol: { tamb: 0.38 },
    bass: { inst: 'rund', pat: 'R.....R.5...8.A.', vol: 0.85 }, keys: { inst: 'piano', pat: 'D.....d.D.....d.', vol: 0.42 },
    parts: { Intro: { off: ['drums'], e: 0.85 }, Vers: { e: 0.92, off: ['tamb'] }, Förrefräng: { e: 0.98 }, Refräng: { e: 1.08 }, Stick: { e: 0.9, off: ['tamb'] } } },

  // Doesn't Matter (Ellen Krauss, singel). Denniz Pop Awards: "stripped-down, cinematic" låtskrivare med gitarren i centrum.
  // Inspelningen gick inte att belägga i detalj: gitarr, mjuk bas och ett lätt komp med kantslag (egen bedömning).
  'doesnt-matter': { genre: 'rock', variant: 'pop', seed: 2, swing: 0.05,
    drums: { kick: 'X.......X.......', snare: '', rim: '....x.......x...', hat: 'o.o.o.o.o.o.o.o.', clap: '', tamb: '' }, vol: { kick: 0.7, rim: 0.55, hat: 0.3 },
    bass: { inst: 'mjuk', pat: 'R.......R.......', vol: 0.8 }, keys: null, fills: 0,
    parts: { Vers: { e: 0.85, off: ['hat'] }, Refräng: { e: 1.02 }, Stick: { e: 0.9, off: ['drums'] } } },

  // Better Luck (Ellen Krauss, singel). Som ovan: gitarrbaserad singer-songwriterpop. Fullare och snabbare: trummor från bryggan,
  // rund bas, orgel som ligger lågt i refrängen (egen bedömning).
  'better-luck': { genre: 'rock', variant: 'pop', seed: 6, swing: 0.04,
    drums: { kick: 'X.......X.x.....', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.', clap: '', tamb: '' }, vol: { hat: 0.35 },
    bass: { inst: 'rund', pat: 'R.......R...5...', vol: 0.85, len: 'kort' }, keys: null,
    parts: { Intro: { off: ['drums', 'bass'] }, Vers: { e: 0.88, off: ['snare', 'hat'] }, Brygga: { e: 0.95 },
      Refräng: { e: 1.06, keys: { inst: 'orgel', pat: 'D.......D.......', vol: 0.22 }, perc: [{ kind: 'tamb', pat: '....x.......x...', vol: 0.28 }] } } },

  // Left Me On Fire (Sarah Klang). SVT (recension av Creamy Blue): "countrypop" med retrokänsla, stråkar och nära, ekande sång.
  // 60-talsballad: tung, långsam bastrumma och virvel, kontrabas, stråkar som sväller i outrot (egen beskrivning av inspelningen).
  'left-me-on-fire': { genre: 'rock', variant: 'rock', seed: 5, swing: 0.15,
    drums: { kick: 'X.......X.......', snare: '....X.......X...', hat: '', ride: 'o.x.o.x.o.x.o.x.' }, vol: { ride: 0.3, kick: 0.8 },
    bass: { inst: 'akustisk', pat: 'R.......5.......', vol: 0.85 }, keys: { inst: 'strak', pat: 'D.......D.......', vol: 0.28 },
    parts: { Intro: { off: ['drums', 'keys'], e: 0.85 }, Vers: { e: 0.9, off: ['ride'] }, Outro: { e: 1.08, keys: { vol: 0.38 } } } },

  // Creamy Blue (titelspåret, 2018). SVT: retro countrypop, stråkar och handklapp i refrängen. Valsande 60-talskänsla i 4/4:
  // borstar, kontrabas, stråkar som lyfter förrefrängen och handklapp i refrängen.
  'creamy-blue': { genre: 'country', variant: 'train', seed: 3, swing: 0.2,
    drums: { kick: 'X.......X.......', snare: 'g.g.x.g.g.g.x.g.' }, kit: { snare: 'borste' }, vol: { snare: 0.6 },
    bass: { inst: 'akustisk', pat: 'R.......5.......', vol: 0.85 }, keys: null,
    parts: { Vers: { e: 0.88 }, Förrefräng: { e: 0.98, horns: { inst: 'strak', pat: 'D.......D.......', vol: 0.3 } },
      Refräng: { e: 1.08, drums: { clap: '....x.......x...' }, vol: { clap: 0.4 }, horns: { inst: 'strak', pat: 'D.......D.......', vol: 0.36 } } } },

  // Between the Lines (Sarah Klang). Som ovan (SVT: countrypop, stråkar, piano). Lugn ballad: piano och gitarr, kontrabas,
  // borstar från andra halvan av versen och stråkar i refrängen (egen beskrivning).
  'between-the-lines': { genre: 'country', variant: 'train', seed: 2, swing: 0.15,
    drums: { kick: 'X.......X.......', snare: 'g...x...g...x...' }, kit: { snare: 'borste' }, vol: { snare: 0.55, kick: 0.7 },
    bass: { inst: 'akustisk', pat: 'R.......5.......', vol: 0.8 }, keys: { inst: 'piano', pat: 'D.......d.......', vol: 0.4 }, fills: 0,
    parts: { Intro: { off: ['drums', 'bass'] }, 'Vers#1': { off: ['drums'], e: 0.85 }, 'Vers forts': { e: 0.92 },
      Refräng: { e: 1.05, horns: { inst: 'strak', pat: 'D.......D.......', vol: 0.32 } } } },

  // Från och med du (Vilja bli, 2010). Wikipedia (albumet): Linnros spelade och producerade själv, soul/pop med Al Greens mitt-70-tal
  // som förebild; Rockbjörnen för årets låt. Hi Records-soul: sen virvel, orgel som håller, piano, blåsstötar i refrängen.
  'fran-och-med-du': { genre: 'soul', variant: 'stax', seed: 5, swing: 0.2,
    drums: { kick: 'X......xX.......', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.', tamb: '....x.......x...' }, vol: { tamb: 0.32 },
    bass: { inst: 'mjuk', pat: 'R.....R.5...8.A.', vol: 0.85 }, keys: { inst: 'orgel', pat: 'D.......D.......', vol: 0.3 },
    horns: { inst: 'piano', pat: '..d...d...d...d.', vol: 0.32 },
    parts: { Vers: { e: 0.92 }, Refräng: { e: 1.08, horns: { inst: 'blas', pat: 'S.......S.....s.', vol: 0.35 } } } },

  // Känn ingen sorg för mig Göteborg (titelspåret, 2000). Wikipedia (albumet): Mattias Glavå och Hellström producerade, "ringy guitars",
  // "trumpet leads", jo-jo-kör, "a Swedish version of Born to Run-era Bruce Springsteen". Drivande åttondelar, tamburin, orgel och trumpet.
  'kann-ingen-sorg': { genre: 'rock', variant: 'rock', seed: 4, swing: 0,
    drums: { kick: 'X...X...X...X...', snare: '....X.......X...', hat: 'X.x.X.x.X.x.X.x.' },
    perc: [{ kind: 'tamb', pat: 'x.x.x.x.x.x.x.x.', vol: 0.3 }],
    bass: { inst: 'rund', pat: 'R.R.R.R.R.R.R.R.', vol: 0.85, len: 'kort' }, keys: { inst: 'orgel', pat: 'D.......D.......', vol: 0.28 },
    gtr: { inst: 'ren', pat: 'D.d.D.d.D.d.D.d.', vol: 0.28 },
    parts: { Intro: { horns: { inst: 'blas', pat: 'D.......D...S...', vol: 0.38 } }, Vers: { e: 0.92, off: ['perc'] },
      Refräng: { e: 1.08, horns: { inst: 'blas', pat: 'D.......D...S...', vol: 0.34 } } } },

  // Some Die Young (Sjung, 2012). Wikipedia: Laleh skrev och producerade, "rousing, building, mid-tempo"; albumet tog för första gången
  // in afrikanska trummor. Versen är piano och gitarr, refrängen byggs med pukor, bastrumma på alla fyra och conga.
  'some-die-young': { genre: 'rock', variant: 'pop', seed: 7, swing: 0.05,
    drums: { kick: 'X.......X.......', snare: '', clap: '', tom: 'X.....x.X...x...', hat: '', tamb: '' }, vol: { tom: 0.55 },
    perc: [{ kind: 'conga', ch: 'tumbao', pat: 'g.x.o.g.g.x.X.o.', vol: 0.25 }],
    bass: { inst: 'mjuk', pat: 'R.......R.......', vol: 0.85 }, keys: { inst: 'piano', pat: 'D...d...D...d...', vol: 0.45 },
    parts: { Vers: { e: 0.85, off: ['tom', 'perc'] },
      Refräng: { e: 1.1, drums: { kick: 'X...X...X...X...', snare: '....X.......X...' }, horns: { inst: 'strak', pat: 'D.......D.......', vol: 0.3 } },
      Mellandel: { e: 0.95, off: ['kick'] } } },

  // Hum hum från Humlegården (Lars Winnerbäck & Hovet, singel 2003; låten är Ragnar Borgedahls från 1974). Wikipedia: 25 veckor på
  // Svensktoppen. Glad folkrock i 120: rakt komp, rund bas, orgel och tamburin, mellanspelet fullt (egen beskrivning).
  'hum-hum': { genre: 'rock', variant: 'rock', seed: 5, swing: 0.06,
    drums: { kick: 'X.......X.x.....', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.' },
    bass: { inst: 'rund', pat: 'R...R...5...R...', vol: 0.85, len: 'kort' }, keys: { inst: 'orgel', pat: 'D.......D.......', vol: 0.3 },
    parts: { Vers: { e: 0.92 }, Refräng: { e: 1.05, perc: [{ kind: 'tamb', pat: '..x...x...x...x.', vol: 0.3 }] },
      Mellanspel: { e: 1.05, keys: { pat: 'D...d...D...d...', vol: 0.36 }, perc: [{ kind: 'tamb', pat: '..x...x...x...x.', vol: 0.3 }] } } },

  // Lågsäsong (Granit och morän, 2016). Wikipedia (diskografin). Lugn folkrock: kantslag, rund bas, piano och orgel under gitarren,
  // trummorna fylls ut i refrängen (egen beskrivning).
  lagsasong: { genre: 'rock', variant: 'rock', seed: 2, swing: 0.06,
    drums: { kick: 'X.......X.......', snare: '....x.......x...', hat: 'x.o.x.o.x.o.x.o.' }, kit: { snare: 'kant' }, vol: { hat: 0.32 },
    bass: { inst: 'mjuk', pat: 'R.......R...5...', vol: 0.85 }, keys: { inst: 'piano', pat: 'D.......d.......', vol: 0.4 },
    horns: { inst: 'orgel', pat: 'D.......D.......', vol: 0.2 },
    parts: { Vers: { e: 0.88, off: ['horns'] }, Refräng: { e: 1.05, kit: { snare: '' } } } },

  // Knockin' on Heaven's Door (Pat Garrett & Billy the Kid, 1973). Wikipedia: Dylan sång och gitarr, Roger McGuinn gitarr, Jim Keltner
  // trummor, Terry Paul bas, Carl Fortina harmonium, gospelkör. Långsamt och enkelt: bastrumma på 1, tung virvel på 2 och 4, harmonium.
  knockin: { genre: 'rock', variant: 'rock', seed: 3, swing: 0.1,
    drums: { kick: 'X.......X.......', snare: '....X.......X...', hat: 'x...x...x...x...' }, vol: { hat: 0.35, kick: 0.8 },
    bass: { inst: 'mjuk', pat: 'R.......R.......', vol: 0.85, len: 'lang' }, keys: { inst: 'harmonium', pat: 'D.......D.......', vol: 0.38 }, fills: 0,
    parts: { Intro: { e: 0.9, off: ['hat'] }, Vers: { e: 0.95 }, Refräng: { e: 1.05, keys: { vol: 0.45 } } } },

  // Zombie (No Need to Argue, 1994). Wikipedia: Stephen Street producerade, Fergal Lawler trummor ("more strength"), långsam rullande bas,
  // förvrängda elgitarrer, "melodic delicacy" i versen och en refräng "charged with distorted grungy guitars". Tungt rockkomp.
  zombie: { genre: 'rock', variant: 'rock', seed: 6, swing: 0,
    drums: { kick: 'X.......X.x.....', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.' },
    bass: { inst: 'mjuk', pat: 'R.......R.R.....', vol: 0.9 }, keys: null,
    gtr: { inst: 'crunch', pat: 'D.......D.......', vol: 0.35 },
    parts: { Intro: { e: 1, gtr: { pat: 'D...............' } }, Vers: { e: 0.9, off: ['gtr'], drums: { hat: 'x.o.x.o.x.o.x.o.' } },
      Refräng: { e: 1.12, drums: { kick: 'X.....x.X.x.....' } } } },

  // Stand By Me (Ben E. King, 1961). Wikipedia: Lloyd Trotman kontrabas (Stollers basfigur är låtens kännetecken), Gary Chester trummor,
  // Phil Kraus slagverk, Stanley Applebaums stråkar, Leiber & Stoller. Basfiguren, guiro och lätt trumkomp; stråkarna kommer i refrängen.
  'stand-by-me': { genre: 'soul', variant: 'motown', seed: 2, swing: 0.1,
    drums: { kick: 'X.......X.......', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', tamb: '' }, vol: { snare: 0.55, hat: 0.3 },
    perc: [{ kind: 'guiro', pat: '....x.......x...', vol: 0.35 }],
    bass: { inst: 'akustisk', pat: 'R.....R.5...6.5.', vol: 0.85 }, keys: null, fills: 0,
    parts: { Intro: { off: ['drums'] }, Vers: { e: 0.92 }, Refräng: { e: 1.05, horns: { inst: 'strak', pat: 'D.......D.......', vol: 0.32 } } } },

  // Mot toppen (Wahlberg). Viberate: svensk pop/indiepop med elektroniska inslag. Inspelningen gick inte att belägga i detalj:
  // modern pop med tät bastrumma, handklapp på 2 och 4, lång mjuk bas (i stället för synthbas) och piano. Egen bedömning.
  'mot-toppen': { genre: 'rock', variant: 'pop', seed: 8, swing: 0.05,
    drums: { kick: 'X.......X..x....', snare: '', clap: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.', tamb: '' }, kit: { kick: 'djup' }, vol: { hat: 0.35 },
    bass: { inst: 'mjuk', pat: 'R.......R..R....', vol: 0.85, len: 'lang' }, keys: { inst: 'piano', pat: 'D...d...D...d...', vol: 0.4 },
    parts: { Vers: { e: 0.88, off: ['hat'] }, Refräng: { e: 1.08 } } },

  // Wonderwall ((What's the Story) Morning Glory?, 1995). Wikipedia: Noel Gallagher gitarrer, bas och piano, Bonehead Mellotron (cello),
  // Alan White trummor med Hot Rods (mjukare), Liam tamburin. Svängigt mellantempo, mjuk virvel, cellon på grundtonerna från ca en minut in.
  wonderwall: { genre: 'rock', variant: 'rock', seed: 4, swing: 0.18, swingUnit: 16,
    drums: { kick: 'X.....x...X.....', snare: '....x.......x..g', hat: 'x.x.x.x.x.x.x.x.' }, vol: { snare: 0.6, hat: 0.35 },
    drumsB: { kick: 'X.....x...X...x.' },
    bass: { inst: 'mjuk', pat: 'R.....R...R.....', vol: 0.85 }, keys: null,
    parts: { Vers: { e: 0.9 }, Brygga: { e: 1, horns: { inst: 'strak', pat: 'D.......D.......', vol: 0.28 } },
      Refräng: { e: 1.08, horns: { inst: 'strak', pat: 'D.......D.......', vol: 0.32 }, keys: { inst: 'piano', pat: 'D...d...D...d...', vol: 0.3 },
        perc: [{ kind: 'tamb', pat: '....x.......x...', vol: 0.3 }] } } },

  // Wish You Were Here (1975). Wikipedia: Gilmour 12- och 6-strängad akustisk och pedal steel, Wright piano och Minimoog, Waters bas,
  // Mason trummor. Introt är gitarrer (radioljud), hela bandet kommer in efter första versen: "a very simple country song".
  'wish-you-were-here': { genre: 'rock', variant: 'rock', seed: 2, swing: 0.08,
    drums: { kick: 'X.......X.......', snare: '....x.......x...', hat: 'x.o.x.o.x.o.x.o.' }, vol: { hat: 0.35, snare: 0.65 },
    bass: { inst: 'mjuk', pat: 'R.......R...5...', vol: 0.85 }, keys: { inst: 'piano', pat: 'D.......d...d...', vol: 0.4 },
    parts: { Intro: { off: ['drums', 'bass', 'keys'] }, 'Vers#1': { off: ['drums', 'bass'], e: 0.8, keys: { vol: 0.3 } },
      Mellanspel: { e: 1 }, 'Vers#2': { e: 1.05 } } },

  // Hotel California (1976). Wikipedia: Henley trummor och slagverk, Meisner bas, Felder och Frey 12-strängade, Walsh elgitarr och orgel.
  // Arbetstiteln var "Mexican Reggae"; Cash Box hörde "a West Indian flavor" i de dämpade kompgitarrerna. Lugnt, tungt komp med lite gung,
  // dämpade gitarrstötar på offbeat och orgel under. Introt börjar med bara gitarren.
  'hotel-california': { genre: 'rock', variant: 'rock', seed: 5, swing: 0.2, swingUnit: 16,
    drums: { kick: 'X.......X.....x.', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.' }, vol: { hat: 0.4 },
    bass: { inst: 'mjuk', pat: 'R.....R.R...5...', vol: 0.9 }, keys: { inst: 'orgel', pat: 'D.......D.......', vol: 0.2 },
    gtr: { inst: 'ren', pat: '..s...s...s...s.', vol: 0.3 },
    parts: { 'Intro#1': { off: ['drums', 'bass', 'keys', 'gtr'] }, Vers: { e: 0.95, off: ['keys'] }, Refräng: { e: 1.08 } } },

  // Hey Jude (1968). Wikipedia: McCartney piano och bas, Starr trummor och tamburin, Lennon akustisk, Harrison elgitarr, 36-mannaorkester
  // i codan. Pianot ensamt i första versen, tamburin i andra, trummorna kommer i bryggan, hela bandet och orkestern i codan.
  'hey-jude': { genre: 'rock', variant: 'rock', seed: 3, swing: 0.1,
    drums: { kick: 'X.......X.......', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.' }, vol: { hat: 0.35 },
    bass: { inst: 'mjuk', pat: 'R.......R...5...', vol: 0.85 }, keys: { inst: 'piano', pat: 'D...d...D...d...', vol: 0.55 },
    parts: { 'Vers#1': { off: ['drums', 'bass'] }, 'Vers#2': { off: ['drums', 'bass'], perc: [{ kind: 'tamb', pat: '....x.......x...', vol: 0.3 }] },
      Brygga: { e: 1 }, 'Vers#3': { e: 1, perc: [{ kind: 'tamb', pat: '..x...x...x...x.', vol: 0.3 }] },
      Avslut: { e: 1.12, horns: { inst: 'blas', pat: 'D.......D.......', vol: 0.3 }, perc: [{ kind: 'tamb', pat: '..x...x...x...x.', vol: 0.32 }],
        drums: { clap: '....x.......x...' }, vol: { clap: 0.35 } } } },

  // The Scientist (A Rush of Blood to the Head, 2002). Wikipedia: "melancholic, piano-driven ballad", pianot öppnar ensamt och bandet
  // kommer in efter första refrängen; Audrey Riley stråkar. Will Champion trummor, Guy Berryman bas.
  'the-scientist': { genre: 'rock', variant: 'rock', seed: 2, swing: 0.05,
    drums: { kick: 'X.......X.......', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.' }, vol: { hat: 0.35 },
    bass: { inst: 'mjuk', pat: 'R.......R.......', vol: 0.85 }, keys: { inst: 'piano', pat: 'D...d...D...d...', vol: 0.55 },
    parts: { Intro: { off: ['drums', 'bass'] }, Vers: { off: ['drums', 'bass'] }, Refräng: { off: ['drums'], e: 0.95 },
      Mellanspel: { e: 1.08, horns: { inst: 'strak', pat: 'D.......D.......', vol: 0.32 } } } },

  // Ça reste là (mattaljano, egen låt gjord i Suno). Ingen källa: lyssnat på audio/ca-reste-la.mp3 (frekvensanalys per takt):
  // virvel på 2 och 4, hi-hat i åttondelar, bas på grundton och kvint, ackordmatta. Introt (ca 40 s) är utan bas, men formen har bara en
  // del, så bandet spelar fullt. Popballad med piano och mjuka stråkar.
  'ca-reste-la': { genre: 'rock', variant: 'pop', seed: 3, swing: 0.06,
    drums: { kick: 'X.......X.......', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.', clap: '', tamb: '' }, vol: { hat: 0.35 },
    bass: { inst: 'mjuk', pat: 'R.......5.......', vol: 0.85 }, keys: { inst: 'piano', pat: 'D...d...D...d...', vol: 0.42 },
    horns: { inst: 'strak', pat: 'D.......D.......', vol: 0.22 } },

  // JAG ÄR STÖRRE NU (mattaljano, egen låt gjord i Suno). Ingen källa: audio/jag-ar-storre-nu.mp3 har virvel på 2 och 4, hi-hat i
  // åttondelar och bastrumma på ettan, och basen går uppåt C–E–F–G. Popkomp med bas på varje ackord och piano.
  'jag-ar-storre-nu': { genre: 'rock', variant: 'pop', seed: 4, swing: 0.05,
    drums: { kick: 'X.......X.x.....', snare: '....X.......X...', clap: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', tamb: '' }, vol: { clap: 0.3, hat: 0.38 },
    bass: { inst: 'rund', pat: 'R...R...R...R...', vol: 0.85 }, keys: { inst: 'piano', pat: 'D...d...D...d...', vol: 0.42 } },

  // Needle Drop Dust (mattaljano, egen låt). Ingen källa: audio/needle-drop-dust.mp3 har tung, ihållande bas och mjuka trumslag utan tydlig
  // backbeat i 66 BPM, och titeln syftar på vinylknaster. Lo-fi: dov bastrumma, kantslag, mjuk bas och Rhodes. Egen bedömning.
  'needle-drop-dust': { genre: 'hiphop', variant: 'lofi', seed: 2, swing: 0.4,
    drums: { kick: 'X.........x.....', snare: '', rim: '....x.......x...', hat: 'o.o.o.o.o.o.o.o.' }, kit: { kick: 'djup' }, vol: { hat: 0.3, rim: 0.55 },
    bass: { inst: 'mjuk', pat: 'R.......R.......', vol: 0.85, len: 'lang' }, keys: { inst: 'rhodes', pat: 'D.......D.......', vol: 0.4 } },
  // --- Del 2 (songs-2) ---

  // Ring of Fire (Johnny Cash, 1963). Wikipedia: Columbia i Nashville 25 mars 1963, Don Law och Frank Jones; Cash lade till
  // "mariachi-style horns" (trumpeter) efter en dröm, och Carter-systrarna sjunger stämmor. Tennessee Three (Marshall Grant bas,
  // Luther Perkins boom-chick-gitarr, W.S. Holland trummor) är kända uppgifter. Boom-chick med borstar, växelbas, trumpetstötar i introt.
  'ring-of-fire': { genre: 'country', variant: 'train', seed: 11, swing: 0.05,
    drums: { kick: 'X.......X.......', snare: 'g.g.X.g.g.g.X.g.' }, kit: { snare: 'borste' }, vol: { snare: 0.55, kick: 0.6 },
    bass: { inst: 'akustisk', pat: 'R.......L.......', patB: 'R.......5.......', vol: 0.8 }, keys: null,
    gtr: { inst: 'ren', pat: '..s...s...s...s.', vol: 0.26 },
    parts: { Intro: { e: 0.95, horns: { inst: 'blas', pat: 'S..S..S.D.......', vol: 0.45 } }, Vers: { e: 0.85 },
      Refräng: { e: 0.95, horns: { inst: 'blas', pat: 'D...............', vol: 0.26 } } } },

  // Rockin' in the Free World (Freedom, 1989; den elektriska versionen). Wikipedia (Freedom): Chad Cromwell trummor, Rick Rosas bas,
  // Frank Sampedro gitarr, Ben Keith klaviatur på just den här låten; "hard rock, heartland rock". Rakt, drivande rockkomp,
  // bas i åttondelar, en distad kompgitarr och en orgel långt bak.
  'free-world': { genre: 'rock', variant: 'rock', seed: 12, swing: 0,
    drums: { kick: 'X.....x.X.x.....', snare: '....X.......X...', hat: 'X.x.X.x.X.x.X.x.' },
    bass: { inst: 'mjuk', pat: 'R.R.R.R.R.R.R.R.', vol: 0.85, len: 'kort' }, keys: { inst: 'orgel', pat: 'D.......D.......', vol: 0.2 },
    gtr: { inst: 'crunch', pat: 'D.d.D.d.D.d.D.d.', vol: 0.28 },
    parts: { Intro: { e: 0.95, off: ['keys'] }, Vers: { e: 0.92 }, Refräng: { e: 1.08, drums: { hat: '', ride: 'X.x.X.x.X.x.X.x.' } },
      Mellanspel: { e: 1.1 } } },

  // Dreams (Rumours, Fleetwood Mac, 1977). Wikipedia: Mick Fleetwood trummor och congas (lågt i mixen, in en bit in i första versen),
  // John McVie bas, Christine McVie Rhodes, orgel och vibrafon, Buckingham gitarrer; "simple, precise bass-drums line", en
  // åtta takters trumloop. Torr, exakt hi-hat i åttondelar, pulserande åttondelsbas, mjukt Rhodes.
  dreams: { genre: 'rock', variant: 'pop', seed: 13, swing: 0, fills: 8,
    drums: { kick: 'X.......X.x.....', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.ox', clap: '', tamb: '' }, vol: { hat: 0.4 },
    bass: { inst: 'rund', pat: 'R.R.R.R.R.R.R.R.', vol: 0.85, len: 'kort' }, keys: { inst: 'rhodes', pat: 'd.......d.......', vol: 0.3 },
    parts: { 'Vers#1': { e: 0.9 }, Vers: { e: 0.92, perc: [{ kind: 'conga', ch: 'tumbao', pat: 'g.g.x.g.g.g.x.o.', vol: 0.22 }] },
      Refräng: { e: 1.02, perc: [{ kind: 'conga', ch: 'tumbao', pat: 'g.g.x.g.g.g.x.o.', vol: 0.24 }] } } },

  // Good Riddance (Time of Your Life) (Nimrod, 1997). Wikipedia: Billie Joe Armstrong akustisk gitarr och sång, stråkar arrangerade av
  // David Campbell (Cavallo föreslog dem), ingen bas eller trummor. Din gitarr bär låten; stråkarna kommer i andra versen.
  'good-riddance': { genre: 'country', variant: 'twostep', drumsOnly: true, bass: null, keys: null, fills: 0,
    parts: { 'Vers#2': { keys: { inst: 'strak', pat: 'D.......D.......', vol: 0.32 } }, Refräng: { keys: { inst: 'strak', pat: 'D.......D.......', vol: 0.4 } },
      Solo: { keys: { inst: 'strak', pat: 'D...d...D...d...', vol: 0.42 } }, 'Mellanspel#2': { keys: { inst: 'strak', pat: 'D.......D.......', vol: 0.34 } },
      Avslut: { keys: { inst: 'strak', pat: 'D...............', vol: 0.36 } } } },

  // Boulevard of Broken Dreams (American Idiot, 2004). Wikipedia: Mike Dirnt bas, Tré Cool trummor, Armstrong gitarr; "moderate midtempo",
  // akustisk gitarr som driver, elgitarrens återkoppling från "Holiday". Introt är gitarren ensam, versen ett tungt men lugnt rockkomp,
  // refrängen öppnar upp med distade gitarrer och crash/ride.
  // Basket Case (Green Day, Dookie 1994). Hooktheory: 170 BPM, 4/4; appens version är den akustiska lektionen med capo 1 i ca 160 BPM. Första halvan av vers 1 är bara gitarr och sång,
  // sedan kommer trummor och bas in. Rak punk: åttondelar på hi-hat och bas, virvel på 2 och 4, mer ös och crash i refrängen.
  'basket-case': { genre: 'rock', variant: 'rock', seed: 21, swing: 0,
    drums: { kick: 'X.....x.X.......', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.' },
    bass: { inst: 'mjuk', pat: 'R.R.R.R.R.R.R.R.', vol: 0.9, len: 'kort' }, keys: null, fills: 8,
    parts: { 'Vers 1#1': { off: ['drums', 'bass'] }, Vers: { e: 0.92 }, Refräng: { e: 1.1, drums: { kick: 'X.x...x.X.x...x.', hat: '', ride: 'X.x.X.x.X.x.X.x.' } },
      Brygga: { e: 0.95 }, Avslut: { e: 1.1 } } },

  boulevard: { genre: 'rock', variant: 'rock', seed: 14, swing: 0,
    drums: { kick: 'X.....x.X.......', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.' }, drumsB: { kick: 'X.....x.X.x.....' },
    bass: { inst: 'mjuk', pat: 'R.R.R.R.R.R.R.R.', vol: 0.85, len: 'kort' }, keys: null,
    parts: { Intro: { off: ['drums', 'bass'] }, 'Vers#1': { e: 0.88 }, Vers: { e: 0.92 },
      Refräng: { e: 1.1, drums: { hat: '', ride: 'X.x.X.x.X.x.X.x.' }, gtr: { inst: 'crunch', pat: 'D.......D.......', vol: 0.32 } } } },

  // Mad World (Gary Jules och Michael Andrews, 2001). Wikipedia: "only a set of piano chords, a mellotron imitating a cello,
  // very light touches of electric piano", lite vocoder i refrängen. Inga trummor: pianoackord, cello under, ett svagt Rhodes i refrängen.
  'mad-world': { genre: 'rock', variant: 'rock', drumsOnly: true, fills: 0,
    bass: { inst: 'cello', pat: 'R.......R.......', vol: 0.6 }, keys: { inst: 'piano', pat: 'D...d...d...d...', vol: 0.5 },
    parts: { Intro: { off: ['bass'] }, Refräng: { horns: { inst: 'rhodes', pat: 'd.......d.......', vol: 0.18 } } } },

  // Viva la Vida (2008). Wikipedia: byggd kring en loopad stråksektion (Davide Rossi) och ett bearbetat piano, sedan läggs lager på;
  // Will Champion trummor och slagverk, Guy Berryman bas, Brian Eno kyrkklocka; 138 BPM. Stråkarna hugger på slagen, en djup
  // bastrumma (som en puka) på alla slag i versen, i refrängen även virvel och åttondelsbas.
  'viva-la-vida': { genre: 'rock', variant: 'rock', seed: 15, swing: 0, fills: 0,
    drums: { kick: 'x...x...x...x...', snare: '', hat: '' }, kit: { kick: 'djup' },
    bass: { inst: 'mjuk', pat: 'R.......R.......', vol: 0.8 }, keys: { inst: 'strak', pat: 'S...S.s.S...S.s.', vol: 0.55 },
    horns: { inst: 'piano', pat: 'd...d...d...d...', vol: 0.28 },
    parts: { Intro: { off: ['drums', 'bass', 'horns'] }, 'Vers#1': { e: 0.9 },
      Refräng: { e: 1.08, drums: { kick: 'X...X...X...X...', snare: '....x.......x...' }, bass: { pat: 'R.R.R.R.R.R.R.R.' } }, Avslut: { e: 0.9, off: ['drums'] } } },

  // Chasing Cars (Eyes Open, 2006). Wikipedia: "sparse guitars" och ett "ever-building crescendo"; Nathan Connolly gitarr,
  // Paul Wilson bas, Jonny Quinn trummor, Tom Simpson klaviatur. Elgitarren pulserar i åttondelar, basen kommer i första refrängen,
  // trummorna i andra versen och hela bandet i sista refrängen.
  'chasing-cars': { genre: 'rock', variant: 'rock', seed: 16, swing: 0, fills: 0,
    drums: { kick: 'X...X...X...X...', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.' },
    bass: { inst: 'mjuk', pat: 'R.R.R.R.R.R.R.R.', vol: 0.75, len: 'kort' }, keys: { inst: 'strak', pat: 'D.......D.......', vol: 0.26 },
    gtr: { inst: 'ren', pat: 's.s.s.s.s.s.s.s.', vol: 0.26 },
    parts: { Intro: { off: ['drums', 'bass', 'keys'] }, 'Vers#1': { off: ['drums', 'bass', 'keys'] }, 'Refräng#1': { off: ['drums'], e: 0.8, keys: { vol: 0.2 }, bass: { vol: 0.45 } },
      'Vers#2': { off: ['snare', 'hat'], e: 0.95, bass: { vol: 0.6 } }, 'Refräng#2': { e: 1.15 } } },

  // Fix You (X&Y, 2005). Wikipedia: börjar som en "hushed electric organ ballad", sedan akustisk gitarr och piano, stråkar i de första
  // refrängerna; bryggan "expands into a blend of piano, electric and bass guitar, drums"; slutar med långsamma pianotoner; 69 BPM.
  // Champion trummor, Berryman bas, Buckland gitarr. Orgeln bär, trummor, bas och elgitarr bara i mellandelen.
  'fix-you': { genre: 'rock', variant: 'rock', seed: 17, swing: 0, drumsOnly: true, bass: null, fills: 0,
    keys: { inst: 'orgel', pat: 'D.......D.......', vol: 0.42 },
    parts: { 'Refräng#1': { horns: { inst: 'strak', pat: 'D.......D.......', vol: 0.3 } }, 'Vers#2': { horns: { inst: 'piano', pat: 'd...d...d...d...', vol: 0.32 } },
      'Refräng#2': { horns: { inst: 'strak', pat: 'D.......D.......', vol: 0.34 } },
      Mellandel: { e: 1.12, drums: { kick: 'X.......X.x.....', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.' }, fills: 'del',
        bass: { inst: 'mjuk', pat: 'R.R.R.R.R.R.R.R.', vol: 0.85 }, horns: { inst: 'piano', pat: 'D...D...D...D...', vol: 0.36 },
        gtr: { inst: 'crunch', pat: 'D.......D.......', vol: 0.26 } },
      'Refräng#3': { e: 0.85, keys: { inst: 'piano', pat: 'd.......d.......', vol: 0.4 } } } },

  // Losing My Religion (Out of Time, 1991). Wikipedia: Peter Buck mandolin (riffet), Peter Holsapple akustisk gitarr, Mike Mills bas,
  // Bill Berry trummor och slagverk, stråkar arrangerade av Mark Bingham (Atlanta Symphony Orchestra). Stadigt, lätt komp, melodisk
  // bas i åttondelar, stråkar som sveper in i refrängen och mellandelen.
  'losing-religion': { genre: 'rock', variant: 'rock', seed: 18, swing: 0,
    drums: { kick: 'X.......X.x.....', snare: '....X.......X...', hat: 'x.o.x.o.x.o.x.o.' }, vol: { hat: 0.38 },
    perc: [{ kind: 'shaker', pat: 'o.x.o.x.o.x.o.x.', vol: 0.22 }],
    bass: { inst: 'rund', pat: 'R.R.R...R.R.5...', vol: 0.85, len: 'kort' }, keys: null,
    parts: { Intro: { e: 0.88, off: ['drums', 'perc'] }, Vers: { e: 0.92 }, Refräng: { e: 1.05, horns: { inst: 'strak', pat: 'D.......D.......', vol: 0.3 } },
      Mellandel: { e: 1.08, horns: { inst: 'strak', pat: 'D...d...D...d...', vol: 0.36 } } } },

  // More Than Words (Pornograffitti, Extreme, 1990). Wikipedia: "just two voices and a single acoustic guitar".
  // Bandet är tyst – din gitarr är hela låten.
  'more-than-words': { genre: 'country', variant: 'twostep', drumsOnly: true, bass: null, keys: null, fills: 0 },

  // With or Without You (The Joshua Tree, 1987). Wikipedia: 110 BPM; en gles åttondelstakt (Enos DX7-trummor genom en förstärkare),
  // Adam Claytons bas i åttondelar med bastrumman, Mullens riktiga trummor kommer senare, Infinite Guitar med långa toner; klimax med
  // sextondelar på cymbaler och tamburin, sedan tillbaka till lugnt. Låg pulserande bas, hållen orgel som ersätter de ändlösa gitarrtonerna.
  'with-or-without': { genre: 'rock', variant: 'rock', seed: 19, swing: 0, fills: 0,
    drums: { kick: 'x.......x.......', snare: '', hat: 'o.o.o.o.o.o.o.o.' }, vol: { hat: 0.35 },
    bass: { inst: 'rund', pat: 'R.R.R.R.R.R.R.R.', vol: 0.75, len: 'kort' }, keys: null,
    parts: { Intro: { e: 0.75 }, 'Vers#1': { e: 0.82 }, 'Refräng#1': { e: 0.92, horns: { inst: 'orgel', pat: 'D...............', vol: 0.22 } },
      'Vers#2': { e: 0.98, drums: { kick: 'X.......X.......', snare: '....x.......x...' }, horns: { inst: 'orgel', pat: 'D...............', vol: 0.22 } },
      'Refräng#2': { e: 1.05, drums: { kick: 'X.......X.......', snare: '....X.......X...' }, horns: { inst: 'orgel', pat: 'D.......D.......', vol: 0.26 } },
      Brygga: { e: 1.2, drums: { kick: 'X...X...X...X...', snare: '....X.......X...', hat: 'xoxoxoxoxoxoxoxo' }, fills: 'del',
        perc: [{ kind: 'tamb', pat: 'oxoxoxoxoxoxoxox', vol: 0.3 }], horns: { inst: 'orgel', pat: 'D.......D.......', vol: 0.3 } },
      'Refräng#3': { e: 0.85, drums: { kick: 'x.......x.......' }, horns: { inst: 'orgel', pat: 'D...............', vol: 0.2 } } } },

  // One (Achtung Baby, 1991). Wikipedia: rockballad i 4/4, 91 BPM, "builds with the stately grandeur of a Roy Orbison ballad";
  // Eno skalade bort den akustiska gitarren. Clayton bas, Mullen trummor. Introt är the Edges gitarr ensam, sedan ett lugnt komp
  // med mjuk virvel som växer mot mellandelen och sista refrängen.
  'one-u2': { genre: 'rock', variant: 'rock', seed: 20, swing: 0.08,
    drums: { kick: 'X.....x.X.......', snare: '....x.......x...', hat: 'x.o.x.o.x.o.x.o.' }, vol: { hat: 0.38 },
    bass: { inst: 'mjuk', pat: 'R.......R...5...', vol: 0.85 }, keys: null,
    parts: { Intro: { off: ['drums', 'bass'] }, 'Vers#1': { e: 0.85, off: ['snare'] }, Refräng: { e: 1.02 },
      Mellandel: { e: 1.1, drums: { snare: '....X.......X...' } }, 'Refräng#3': { e: 1.12, drums: { snare: '....X.......X...' } } } },

  // Summer of '69 (Reckless, 1984). Wikipedia: Keith Scott lead, Dave Taylor bas, Pat Steward trummor, Jim Vallance slagverk,
  // Tommy Mandel klaviatur; "high-energy", tjockt överdubbat gitarrljud. Gitarren ensam i introt, dämpade åttondelar i versen,
  // rakt rockkomp och orgel under refrängen.
  'summer-69': { genre: 'rock', variant: 'rock', seed: 21, swing: 0,
    drums: { kick: 'X.......X.x.....', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.' },
    bass: { inst: 'mjuk', pat: 'R.R.R.R.R.R.R.R.', vol: 0.85, len: 'kort' }, keys: null,
    gtr: { inst: 'crunch', pat: 'd.d.d.d.d.d.d.d.', vol: 0.28 },
    parts: { Intro: { off: ['drums', 'bass'] }, Vers: { e: 0.92 }, Förrefräng: { e: 1 },
      Refräng: { e: 1.1, keys: { inst: 'orgel', pat: 'D.......D.......', vol: 0.22 }, gtr: { pat: 'D.......D...D...' },
        perc: [{ kind: 'tamb', pat: '....x.......x...', vol: 0.28 }] },
      Mellandel: { e: 0.98, keys: { inst: 'orgel', pat: 'D.......D.......', vol: 0.22 } } } },

  // Otherside (Californication, 1999). Wikipedia: Chad Smith trummor, shaker och koskälla, Flea bas, Frusciante gitarr.
  // Rakt, lugnt komp med shaker, Fleas melodiska bas, en distad gitarr i mellandelen.
  otherside: { genre: 'rock', variant: 'rock', seed: 22, swing: 0.05,
    drums: { kick: 'X.....x.X.......', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.' }, vol: { hat: 0.4 },
    perc: [{ kind: 'shaker', pat: 'o.x.o.x.o.x.o.x.', vol: 0.26 }],
    bass: { inst: 'rund', pat: 'R...R.5.8...5.R.', vol: 0.9 }, keys: null,
    parts: { Intro: { e: 0.9, off: ['perc'] }, Vers: { e: 0.92 }, Refräng: { e: 1.05 },
      Mellandel: { e: 1.12, gtr: { inst: 'crunch', pat: 'D.......D.......', vol: 0.3 }, perc: [{ kind: 'cowbell', pat: 'x...x...x...x...', vol: 0.2 }] } } },

  // Save Tonight (Desireless, Eagle-Eye Cherry, 1997). Wikipedia: Mattias Torell akustisk och elgitarr, Klas Åhlund elgitarr,
  // Elias Modig bas, Magnus Persson trummor; Billboard: "strumming acoustic guitars and prickly electric licks". Rakt popkomp,
  // bas som rör sig, tamburin; formen är en enda del, så fill var 8:e takt.
  'save-tonight': { genre: 'rock', variant: 'rock', seed: 23, swing: 0, fills: 8,
    drums: { kick: 'X.......X.x.....', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.' },
    perc: [{ kind: 'tamb', pat: '..o...o...o...o.', vol: 0.24 }],
    bass: { inst: 'mjuk', pat: 'R.....R.R...5...', vol: 0.85 }, keys: null,
    parts: { 'Hela låten': { e: 1 } } },

  // Don't Look Back in Anger ((What's the Story) Morning Glory?, Oasis, 1996). Wikipedia: Bonehead piano (introt liknar "Imagine"),
  // kompgitarr, mellotron och Hammond, Guigsy bas, Alan White trummor, Liam tamburin, Noel lead och akustisk gitarr.
  // Pianot ensamt i introt, sedan rakt komp med orgel; tamburin från förrefrängen, mellotronstråkar och elgitarr i refrängen.
  'dont-look-back': { genre: 'rock', variant: 'rock', seed: 24, swing: 0,
    drums: { kick: 'X.......X.x.....', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.' },
    bass: { inst: 'mjuk', pat: 'R.......R...5...', vol: 0.85 }, keys: { inst: 'piano', pat: 'D...d...D...d...', vol: 0.45 },
    horns: { inst: 'orgel', pat: 'D.......D.......', vol: 0.24 },
    parts: { Intro: { off: ['drums', 'bass', 'horns'] }, Vers: { e: 0.9 },
      Förrefräng: { e: 1, perc: [{ kind: 'tamb', pat: '....x.......x...', vol: 0.3 }] },
      Refräng: { e: 1.1, horns: { inst: 'strak', pat: 'D.......D.......', vol: 0.36 }, gtr: { inst: 'crunch', pat: 'D.......D.......', vol: 0.26 },
        perc: [{ kind: 'tamb', pat: '..x...x...x...x.', vol: 0.3 }] } } },

  // Hey, Soul Sister (Save Me, San Francisco, Train, 2009). Wikipedia: byggd på Espen Linds ukulelemönster, "bouncy", folk rock-rötter;
  // Martin Terefe med flera producerade (resten av sättningen står inte). Ukulelen = din gitarr. Introt bara den, sedan ett studsigt,
  // lätt komp med handklapp, shaker och rund bas.
  'hey-soul-sister': { genre: 'rock', variant: 'pop', seed: 25, swing: 0.15,
    drums: { kick: 'X.......X.x.....', snare: '....x.......x...', clap: '....x.......x...', hat: 'o.x.o.x.o.x.o.x.', tamb: '' }, vol: { hat: 0.35 },
    perc: [{ kind: 'shaker', pat: 'g.o.g.o.g.o.g.o.', vol: 0.26 }],
    bass: { inst: 'rund', pat: 'R.....R.R.....5.', vol: 0.85 }, keys: null,
    parts: { Intro: { off: ['drums', 'perc', 'bass'] }, 'Vers#1': { e: 0.88, off: ['snare', 'clap'] }, Refräng: { e: 1.08 }, Efterrefräng: { e: 1 } } },

  // Counting Stars (Native, OneRepublic, 2013). Wikipedia: "folk pop", "indigenous folk sound", 107,6 → 122 BPM, harpa;
  // Ryan Tedder och Noel Zancanella producerade. Akustisk gitarr först, sedan lätt hi-hat, bastrumma på alla slag i förrefrängen
  // och full refräng med handklapp och tung bas.
  'counting-stars': { genre: 'rock', variant: 'pop', seed: 26, swing: 0.05,
    drums: { kick: 'X...X...X...X...', snare: '....X.......X...', clap: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.', tamb: '' },
    bass: { inst: 'mjuk', pat: 'R.R.R.R.R.R.R.R.', vol: 0.9, len: 'kort' }, keys: null,
    parts: { Intro: { off: ['drums', 'bass'] }, Vers: { e: 0.88, off: ['snare', 'clap', 'kick'], perc: [{ kind: 'shaker', pat: 'o.x.o.x.o.x.o.x.', vol: 0.26 }],
        bass: { pat: 'R.......R.......' } },
      Förrefräng: { e: 0.98, off: ['snare', 'hat'] }, Refräng: { e: 1.15 }, Brygga: { e: 0.9, off: ['kick'] } } },

  // Wake Me Up (True, Avicii, 2013). Wikipedia: Mike Einziger akustisk gitarr ("country-flecked guitar strums"), Peter Dyer klaviatur,
  // folktronica, 124 BPM; låten började akustisk och blev en dansversion. Versen är gitarr med svag bastrumma och handklapp,
  // refrängen fyra-på-golvet med öppen hi-hat på offbeat, pumpande syntbas och piano.
  'wake-me-up': { genre: 'rock', variant: 'pop', seed: 27, swing: 0, fills: 0,
    drums: { kick: 'X...X...X...X...', snare: '', clap: '....X.......X...', hat: '', ohat: '..x...x...x...x.', tamb: '' }, vol: { ohat: 0.4 },
    bass: { inst: 'synt', pat: '..R...R...R...R.', vol: 0.8 }, keys: { inst: 'piano', pat: 'D...D...D...D...', vol: 0.32 },
    parts: { Intro: { off: ['drums', 'bass', 'keys'] }, Vers: { e: 0.85, off: ['ohat', 'keys'], drums: { kick: 'x.......x.......' }, bass: { inst: 'mjuk', pat: 'R...............' } },
      Refräng: { e: 1.12 } } },

  // Riptide (Vance Joy, 2013). Wikipedia: Vance Joy skrev och producerade med trummisen Edwin White (John Castle extra produktion),
  // 100 BPM. Ukulelen = din gitarr. Introt bara den, sedan ett studsigt komp med bastrumma och virvel, rund bas, tamburin i refrängen;
  // bryggan glesare.
  riptide: { genre: 'rock', variant: 'rock', seed: 28, swing: 0.1,
    drums: { kick: 'X.......X.x.....', snare: '....x.......x...', hat: 'o.o.o.o.o.o.o.o.' }, vol: { hat: 0.35 },
    bass: { inst: 'rund', pat: 'R.....R.R...5...', vol: 0.85 }, keys: null,
    parts: { Intro: { off: ['drums', 'bass'] }, 'Vers#1': { e: 0.85, off: ['hat'] }, Refräng: { e: 1.08, perc: [{ kind: 'tamb', pat: '....x.......x...', vol: 0.28 }] },
      Brygga: { e: 0.85, off: ['hat', 'snare'] } } },

  // Island in the Sun (Weezer, 2001). Wikipedia: Patrick Wilson trummor, Mikey Welsh bas, Brian Bell gitarr, 114 BPM, "so laid back
  // it's practically catatonic". Lugnt, avslappnat komp, en ren elgitarr på offbeat, handklapp i bryggan ("hip hip").
  'island-in-the-sun': { genre: 'rock', variant: 'rock', seed: 29, swing: 0.1,
    drums: { kick: 'X.......X.x.....', snare: '....X.......X...', hat: 'x.o.x.o.x.o.x.o.' }, vol: { hat: 0.38, snare: 0.75 },
    bass: { inst: 'rund', pat: 'R.......R...5...', vol: 0.85 }, keys: null,
    gtr: { inst: 'ren', pat: '..s...s...s...s.', vol: 0.26 },
    parts: { Vers: { e: 0.92 }, Refräng: { e: 1.02 }, Brygga: { e: 1, drums: { clap: '....X.......X...' } } } },

  // Fast Car (Tracy Chapman, 1988). Wikipedia: Chapman akustisk och elgitarr, Denny Fongheiser trummor, Larry Klein bas,
  // Ed Black pedal steel; "subtle folk-rock". Gitarriffet ensamt i introt, sedan mjuk bastrumma och kantslag, rund bas,
  // full virvel först i refrängen.
  'fast-car': { genre: 'rock', variant: 'rock', seed: 30, swing: 0,
    drums: { kick: 'X.......X.x.....', snare: '....x.......x...', hat: 'x.o.x.o.x.o.x.o.' }, kit: { snare: 'kant' }, vol: { hat: 0.35, kick: 0.8 },
    bass: { inst: 'rund', pat: 'R.......R...5...', vol: 0.85 }, keys: null,
    parts: { Intro: { off: ['drums', 'bass'] }, Vers: { e: 0.88 }, Brygga: { e: 0.95 }, Refräng: { e: 1.08, kit: { snare: '' } } } },

  // Times Like These (One by One, Foo Fighters, 2003). Wikipedia: Grohl sång och kompgitarr, Shiflett lead, Mendel bas, Hawkins trummor,
  // 145 BPM, introt i 8/4 och 7/4 (här förenklat till 4/4). Gitarren ensam i introt, rakt rockkomp med åttondelsbas, ride i refrängen.
  'times-like-these': { genre: 'rock', variant: 'rock', seed: 31, swing: 0,
    drums: { kick: 'X.....x.X.......', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.' },
    bass: { inst: 'mjuk', pat: 'R.R.R.R.R.R.R.R.', vol: 0.85, len: 'kort' }, keys: null,
    gtr: { inst: 'crunch', pat: 'D.d.D.d.D.d.D.d.', vol: 0.26 },
    parts: { Intro: { off: ['drums', 'bass', 'gtr'] }, Vers: { e: 0.92 },
      Refräng: { e: 1.12, drums: { hat: '', ride: 'X.x.X.x.X.x.X.x.' } } } },

  // Best of You (In Your Honor, Foo Fighters, 2005). Wikipedia: Grohl sång och kompgitarr, Shiflett lead, Mendel bas, Hawkins trummor;
  // "a rhythm that we'd never really used", Grohl skriker hela vägen. Grohl ensam i första versen, sedan bastrumma på alla slag,
  // virvel på 2 och 4, åttondelsbas och distade gitarrer.
  'best-of-you': { genre: 'rock', variant: 'rock', seed: 32, swing: 0,
    drums: { kick: 'X...X...X...X...', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.' },
    bass: { inst: 'mjuk', pat: 'R.R.R.R.R.R.R.R.', vol: 0.9, len: 'kort' }, keys: null,
    gtr: { inst: 'crunch', pat: 'D.d.D.d.D.d.D.d.', vol: 0.3 },
    parts: { 'Vers#1': { off: ['drums', 'bass', 'gtr'] }, Förrefräng: { e: 1 }, Refräng: { e: 1.15, drums: { hat: '', ride: 'X.x.X.x.X.x.X.x.' } },
      Mellandel: { e: 0.92, off: ['gtr'] } } },

  // Home (Echoes, Silence, Patience & Grace, Foo Fighters, 2007). Wikipedia (albumet): Grohl spelar piano på "Home".
  // Låten är i 3/4 och spelar tills vidare stilkompet (låtarnas band stöder bara 4/4), så den har inget band här.

  // These Days (Wasting Light, Foo Fighters, 2011). Wikipedia: Butch Vig producerade; bandet Grohl, Hawkins, Mendel, Shiflett, Smear.
  // (Sidan säger inget om sättningen på just den här låten; dynamiken är egen beskrivning.) Lugna verser med ren gitarr och
  // sparsamma trummor, förrefrängen bygger, refrängen exploderar med ride, distade gitarrer och åttondelsbas.
  'these-days': { genre: 'rock', variant: 'rock', seed: 33, swing: 0,
    drums: { kick: 'X.......X.......', snare: '....x.......x...', hat: 'x.o.x.o.x.o.x.o.' }, vol: { hat: 0.38 },
    bass: { inst: 'mjuk', pat: 'R.......R.......', vol: 0.8 }, keys: null,
    parts: { Intro: { off: ['drums', 'bass'] }, Vers: { e: 0.85, off: ['snare'] },
      Förrefräng: { e: 1, drums: { kick: 'X.....x.X.x.....', snare: '....X.......X...' }, bass: { pat: 'R.R.R.R.R.R.R.R.', len: 'kort' } },
      Refräng: { e: 1.18, drums: { kick: 'X.....x.X.x.....', snare: '....X.......X...', hat: '', ride: 'X.x.X.x.X.x.X.x.' },
        bass: { pat: 'R.R.R.R.R.R.R.R.', len: 'kort' }, gtr: { inst: 'crunch', pat: 'D.d.D.d.D.d.D.d.', vol: 0.32 } } } },

  // Someone Like You (21, Adele, 2011). Wikipedia: "Accompanied only by a piano" (Dan Wilson), BBC: "just voice and piano", 67,5 BPM.
  // Bara pianot, som bryter ackorden i åttondelar.
  'someone-like-you': { genre: 'rock', variant: 'rock', drumsOnly: true, bass: null, fills: 0,
    keys: { inst: 'piano', pat: 'D.d.d.d.D.d.d.d.', vol: 0.42 },
    parts: { Vers: { e: 0.9 }, Refräng: { e: 1.05 }, Mellandel: { e: 1.08 } } },

  // Hello (25, Adele, 2015). Wikipedia: soulig pianoballad, 79 BPM; Greg Kurstin piano, trummor, bas, gitarr och klaviatur
  // (Adele trummor också); refrängen är "a very luscious wall of sound" med körer, piano och trummor. Pianot ensamt i versen,
  // tunga trummor och bas i refrängen.
  'hello-adele': { genre: 'rock', variant: 'rock', seed: 34, swing: 0, kit: { kick: 'djup' },
    drums: { kick: 'X.......X..x....', snare: '....X.......X...', hat: 'o.o.o.o.o.o.o.o.' }, vol: { hat: 0.3 },
    bass: { inst: 'mjuk', pat: 'R.......R.......', vol: 0.9 }, keys: { inst: 'piano', pat: 'D...d...D...d...', vol: 0.5 },
    parts: { Intro: { off: ['drums', 'bass'] }, Vers: { off: ['drums', 'bass'], e: 0.9 },
      Förrefräng: { e: 0.95, off: ['snare', 'hat'], drums: { kick: 'x.......x.......' } },
      Refräng: { e: 1.15, horns: { inst: 'strak', pat: 'D.......D.......', vol: 0.22 } }, Mellandel: { e: 1.18 } } },

  // Rolling in the Deep (21, Adele, 2011). Wikipedia: Neil Cowley piano, Leo Taylor trummor, Paul Epworth bas, gitarrer och slagverk;
  // "stroked acoustic guitar" i början och "martial beats, pounding piano keys", "stomping, hand-clapping climax", 105 BPM.
  // Gitarren ensam i introt, bastrumma på alla slag i versen, hamrande piano i förrefrängen, full refräng med handklapp.
  'rolling-deep': { genre: 'rock', variant: 'rock', seed: 35, swing: 0, kit: { kick: 'djup' },
    drums: { kick: 'X...X...X...X...', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.', clap: '....X.......X...' },
    bass: { inst: 'mjuk', pat: 'R.R.R.R.R.R.R.R.', vol: 0.9, len: 'kort' }, keys: { inst: 'piano', pat: 'D.d.D.d.D.d.D.d.', vol: 0.42 },
    parts: { Intro: { off: ['drums', 'bass', 'keys'] }, Vers: { e: 0.9, off: ['snare', 'hat', 'clap', 'keys', 'bass'] },
      'Vers#2': { on: ['bass'] }, Förrefräng: { e: 1, off: ['clap'] }, Refräng: { e: 1.15 },
      Brygga: { e: 0.92, off: ['hat', 'keys', 'snare'] } } },

  // Californication (1999). Wikipedia: Frusciante gitarrer (plock och slag), Flea bas, Chad Smith trummor, Greg Kurstin klaviatur;
  // huvudriffet är "a sparse combination of guitar and bass notes". Gitarr och bas i introt, lugnt, avslappnat komp, distad gitarr
  // i refrängen.
  californication: { genre: 'rock', variant: 'rock', seed: 36, swing: 0.05,
    drums: { kick: 'X.....x.X.......', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.' }, vol: { hat: 0.38 },
    bass: { inst: 'rund', pat: 'R.......R.5.....', vol: 0.85 }, keys: null,
    parts: { Intro: { off: ['drums'] }, Vers: { e: 0.9 }, Förrefräng: { e: 1 },
      Refräng: { e: 1.1, gtr: { inst: 'crunch', pat: 'D.......D.......', vol: 0.3 } }, Mellanspel: { e: 1 } } },

  // Om (Om!, Niklas Strömstedt, 1990). Wikipedia: producerad och arrangerad av Strömstedt och Bernard Löhr; sättningen står inte.
  // Egen beskrivning: svensk pop runt 1990 med trummor, elbas, piano och en klaviaturmatta (orgel är närmast). Formen är en enda del,
  // så fill var 8:e takt.
  'om-stromstedt': { genre: 'rock', variant: 'pop', seed: 37, swing: 0, fills: 8,
    drums: { kick: 'X.......X.x.....', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.', clap: '', tamb: '' },
    bass: { inst: 'rund', pat: 'R.....R.R...5...', vol: 0.85 }, keys: { inst: 'piano', pat: 'D.....d.D.......', vol: 0.36 },
    horns: { inst: 'orgel', pat: 'D.......D.......', vol: 0.18 } },

  // Jag kommer (Satan i gatan, Veronica Maggio, 2011). Wikipedia: Christian Walz producerade; "pop rock" med "guitars, drums,
  // a distorted synthesizer melody and looped background vocals", distad beat. Drivande poprock: rak takt, åttondelsbas (syntbas),
  // elgitarr i refrängen.
  // Oiga Mi Alero (Seba Campos & Lemurian). Ingen källa: lyssnat på ett klipp på 20 sekunder (frekvensanalys): G och Cm/G växlar
  // varannat slag i ca 110 BPM över en bas som ligger kvar på G. Lugn organisk house: rak bastrumma, offbeat-hi-hat, shaker och conga.
  'oiga-mi-alero': { genre: 'afrobeat', variant: 'lagos', seed: 39, swing: 0.08,
    drums: { kick: 'X...X...X...X...', snare: '', clap: '....o.......o...', hat: '..x...x...x...x.', cowbell: '' },
    vol: { kick: 0.8, hat: 0.35 },
    perc: [{ kind: 'shaker', pat: 'g.o.g.o.g.o.g.o.', vol: 0.28 }, { kind: 'conga', ch: 'tumbao', pat: '......x...g.x.o.', vol: 0.32 }],
    bass: { inst: 'mjuk', pat: 'R.....R.R.....R.', vol: 0.8 }, keys: null, fills: 8 },

  'jag-kommer': { genre: 'rock', variant: 'rock', seed: 38, swing: 0,
    drums: { kick: 'X.......X.x.....', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.' },
    bass: { inst: 'synt', pat: 'R.R.R.R.R.R.R.R.', vol: 0.5 }, keys: null,
    vol: { hat: 0.4, kick: 0.85 },
    parts: { Vers: { e: 0.85, perc: [{ kind: 'tamb', pat: '..o...o...o...o.', vol: 0.22 }] },
      Refräng: { e: 1, drums: { kick: 'X...X...X...X...' }, gtr: { inst: 'crunch', pat: 'D.d.D.d.D.d.D.d.', vol: 0.24 } } } },
};

// lägg banden på låtarna: song.band = { style: det gamla stilkompet, ...bandet }
INITIAL_SONGS.forEach((s) => { const b = SONG_BANDS[s.id]; if (b) s.band = { style: typeof s.band === 'string' ? s.band : songStyleOld(s), ...b }; });
