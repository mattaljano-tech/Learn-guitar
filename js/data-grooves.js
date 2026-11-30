/* ---------------------------------------------------------------- genrebank för Beatstudion */
// Autentiska grundkomp per genre: trummor med velocity per slag och ghost notes, variationstakt (B), fills,
// bas och ackordkomp som följer ett ackordschema, tempo, swing och mikrotiming. Spelas av groovemotorn (groove-engine.js).
//
// Rutnät: 16 rutor per takt (sextondelar):   1 e & a 2 e & a 3 e & a 4 e & a
//                                             0 1 2 3 4 5 6 7 8 9 . . 12 . 14 15
// Trumslag:  .  tyst   g ghost (0.22)   o svagt (0.45)   x normalt (0.75)   X accent (1.0)
//            ?  ghost som kommer ibland (50 %)   *  svagt slag som kommer ibland (50 %)
// Bas:       R grundton  3 ters  5 kvint  8 oktav  7 septima  6 sext  2 sekund  4 kvart  L kvint under
//            A kromatiskt närmande underifrån till nästa ackords grundton  B närmande uppifrån
//            W gående bas (kvartsnoter som väljs efter ackordet och leder till nästa)  x dött slag  - håll kvar
// Komp:      D ackord (håller till nästa)  d mjukare  S kort, hårt (skank/stab)  s kort, mjukt  U/u uppslag
//            k kort ackord (Freddie Green)  X dämpat skrap (chicken scratch)  B boogie (grundton + kvint/sext/septima)
// Swing:     swing 0 = rakt (50 %), 1 = triol (67 %). swingUnit 8 = åttondelsswing (jazz, shuffle), 16 = sextondelsswing (soul, hiphop, reggae).
// micro:     ms per röst, plus = efter slaget (laid back), minus = före (push). loose: hur mycket rösten vinglar (ms) med Mänskligt.
//
// Ackordscheman använder bara ackord som finns i CHORD_DB, så att gitarren kan spela dem.
const GROOVE_GENRES = {
  soul: {
    name: 'Soul', desc: '60-talets Motown och Stax: backbeat med tamburin, ghost notes och en bas som rör sig.',
    // Källor: Motowns Funk Brothers (Benny Benjamin, Uriel Jones) dubblar backbeaten med tamburin och slår ibland virvel på alla fyra slagen;
    // Stax (Al Jackson Jr.) är känd för en sen, tung backbeat. Basen efter James Jamerson: synkoper och kromatiska närmanden.
    // (Drumeo: "The ultimate guide to soul and funk drumming"; Allan Slutsky, "Standing in the Shadows of Motown".)
    bpm: [88, 124], swing: [0.12, 0.3], swingUnit: 16, human: 0.35,
    micro: { snare: 8, tamb: 6, hat: -2, clap: 8 }, loose: { tamb: 6 },
    kit: { kick: 'djup', snare: 'full', hat: 'tight' }, vol: { kick: 0.85, snare: 0.8, hat: 0.5, tamb: 0.5 },
    variants: [
      { id: 'motown', name: 'Motown', bpm: [108, 124], w: 3,
        tracks: { kick: 'X.....x.X.....x.', snare: '....X..?....X...', hat: 'x.o.x.o.x.o.x.o.', tamb: '....X.......X...' },
        B: { kick: 'X.....x.X.x.....' } },
      { id: 'motown4', name: 'Motown, virvel på alla slag', bpm: [112, 126], w: 2,
        tracks: { kick: 'X.....x.X.....x.', snare: 'x...X...x...X...', hat: 'o.o.o.o.o.o.o.o.', tamb: 'o.o.X.o.o.o.X.o.' },
        comp: [{ inst: 'piano', pat: 'D...D...D...D...', vol: 0.5 }] },
      { id: 'stax', name: 'Stax', bpm: [88, 108], w: 3, micro: { snare: 16 },
        tracks: { kick: 'X......xX.......', snare: '....X..g....X...', hat: 'X.x.X.x.X.x.X.x.', tamb: '....x.......x...' },
        B: { kick: 'X......xX.x...?.' },
        keys: [{ inst: 'orgel', pat: 'D.......D.......', vol: 0.45 }] },
    ],
    bass: ['R.....R.5...8.A.', 'R.....5.8..5..A.', 'R..5..8.R...5.A.'], bassCh: ['mjuk', 'akustisk'], bassLen: 'lang', bassVol: 0.85,
    comp: [{ inst: 'ren', pat: '....S.......S...', vol: 0.6, w: 3 }, { inst: 'piano', pat: 'D.....d.D.....d.', vol: 0.5, w: 1 }],
    progs: [['C', 'Am', 'F', 'G'], ['G', 'Em', 'C', 'D'], ['D', 'Bm', 'G', 'A'], ['A', 'F#m', 'D', 'E'], ['G', 'C', 'G', 'D'], ['Em7', 'A7']],
    fills: [
      { from: 12, ev: [['snare', 12, 0.5], ['snare', 13, 0.6], ['snare', 14, 0.75], ['snare', 15, 0.9]], crash: true },
      { from: 12, ev: [['tom', 12, 0.7, 'hog'], ['tom', 13, 0.6, 'hog'], ['tom', 14, 0.8, 'lag'], ['tom', 15, 0.7, 'lag']], crash: true },
      { from: 14, ev: [['snare', 14, 0.7], ['snare', 15, 0.9]], crash: false },
    ], fillEvery: [4, 8],
  },
  neosoul: {
    name: 'Neo-soul', desc: 'Laid back som D’Angelo och J Dilla: sen virvel, vinglig bastrumma, mjuka septimackord.',
    // Källor: J Dillas okvantiserade MPC-beats och Questloves spel på D'Angelos "Voodoo" (2000): virveln långt efter slaget,
    // hi-hatten före, bastrumman "full" (drunk). Se Sound On Sound, "Wonky beats in Logic", och Dan Charnas, "Dilla Time" (2022).
    bpm: [70, 92], swing: [0.35, 0.65], swingUnit: 16, human: 0.5,
    micro: { snare: 28, rim: 24, clap: 30, hat: -8, ohat: -6, comp: 18 }, loose: { kick: 14, hat: 8, snare: 6 },
    kit: { kick: 'djup', snare: 'tight', hat: 'luftig', ohat: 'tight' }, vol: { kick: 0.85, snare: 0.75, hat: 0.45, rim: 0.7, shaker: 0.4 },
    variants: [
      { id: 'voodoo', name: 'Voodoo', w: 3,
        tracks: { kick: 'X......x..x.....', snare: '....X......gX...', hat: 'x.o?x.o.x?o.x.o?' },
        B: { kick: 'X......x..x...g.' } },
      { id: 'dilla', name: 'Dilla', w: 3,
        tracks: { kick: 'X..g...x..X.....', snare: '....X.......X..?', hat: 'o.x.o.x.o.x.o.x.' },
        B: { kick: 'X..g...x..X..g..' } },
      { id: 'sidestick', name: 'Kantslag', w: 2,
        tracks: { kick: 'X.......X.x.....', rim: '....x.......x...', shaker: 'x.oox.oox.oox.oo' } },
    ],
    bass: ['R.......R..5.7..', 'R......8..5...3.', 'R.-.....7.....5.'], bassCh: ['mjuk'], bassLen: 'lang', bassVol: 0.85,
    comp: [{ inst: 'rhodes', pat: 'D.........d.....', vol: 0.6, w: 2 }, { inst: 'rhodes', pat: 'D.......D.....d.', vol: 0.6, w: 2 }, { inst: 'ren', pat: 'd.........u.....', vol: 0.45, w: 1 }],
    progs: [['Fmaj7', 'Em7', 'Dm7', 'Cmaj7'], ['Cmaj7', 'Am7', 'Dm7', 'G7'], ['Gmaj7', 'Bm7', 'Em7', 'Cmaj7'], ['Am7', 'Dm7', 'Gmaj7', 'Cmaj7'], ['Dm7', 'Em7', 'Fmaj7', 'Em7']],
    fills: [
      { from: 14, ev: [['snare', 14, 0.25], ['snare', 15, 0.35]], crash: false },
      { from: 13, keep: ['kick', 'snare'], ev: [['hat', 13, 0.3], ['ohat', 14, 0.5]], crash: false },
    ], fillEvery: [4, 8],
  },
  reggae: {
    name: 'Reggae', desc: 'One drop, rockers och steppers: allt tungt på 3, skank på 2 och 4, orgelbubbla och dubbas.',
    // Källor: Wikipedia "One drop rhythm" (bastrumma och kantslag bara på 3, ettan lämnas tom; populariserad av Carlton Barrett i The Wailers),
    // rockers och steppers efter Sly Dunbar (Sly & Robbie): stadigare bastrumma, i steppers på varje slag. Källorna skiljer sig något om rockers.
    // MusicRadar: "How to program a typical one drop reggae beat and add fills".
    bpm: [66, 88], swing: [0.25, 0.6], swingUnit: 16, human: 0.3,
    micro: { rim: 6, hat: -3, comp: 4 }, loose: { hat: 4 },
    kit: { kick: 'djup', hat: 'tight', ohat: 'tight' }, vol: { kick: 0.95, rim: 0.85, hat: 0.5, ohat: 0.45, shaker: 0.35 },
    variants: [
      { id: 'onedrop', name: 'One drop', bpm: [66, 80], w: 4,
        tracks: { kick: '........X.......', rim: '........X.......', hat: 'o.x?o.x.o.x?o.x.', ohat: '................', shaker: 'g.o.g.o.g.o.g.o.' },
        B: { ohat: '..............o.', hat: 'o.x?o.x.o.x?o...' } },
      { id: 'rockers', name: 'Rockers', bpm: [70, 84], w: 3,
        tracks: { kick: 'X.......X.......', rim: '........X.......', hat: 'xgxgxgxgxgxgxgxg', shaker: '..o...o...o...o.' },
        B: { kick: 'X.......X.....o.' } },
      { id: 'steppers', name: 'Steppers', bpm: [72, 88], w: 2,
        tracks: { kick: 'X...X...X...X...', rim: '........X.......', hat: 'o.x.o...o.x.o...', ohat: '......o.......o.' },
        bass: ['R.R.R.R.R.R.8.5.', 'R.R.R.R.8.8.5.5.'] },
    ],
    bass: ['R.....5.R...8...', '..R.R...5...8.R.', 'R...R.5.....8.5.'], bassCh: ['dub'], bassLen: 'lang', bassVol: 0.95,
    comp: [{ inst: 'ren', pat: '....S.......S...', vol: 0.7, w: 4 }, { inst: 'ren', pat: '....S......sS...', vol: 0.7, w: 1 }],
    keys: [{ inst: 'orgel', pat: '..sS..sS..sS..sS', vol: 0.4, p: 0.7 }],
    progs: [['Am', 'D'], ['C', 'G', 'Am', 'F'], ['G', 'C', 'D', 'C'], ['Em', 'D'], ['A', 'D', 'E', 'D'], ['Dm', 'Am']],
    fills: [
      { from: 12, ev: [['snare', 12, 0.6], ['snare', 13, 0.45], ['snare', 14, 0.7], ['tom', 15, 0.8, 'lag']], crash: false },
      { from: 10, ev: [['tom', 10, 0.7, 'hog'], ['tom', 11, 0.5, 'hog'], ['tom', 12, 0.8, 'lag'], ['tom', 14, 0.7, 'lag']], crash: false },
      { from: 14, ev: [['snare', 14, 0.8], ['snare', 15, 0.6]], crash: false },
    ], fillEvery: [4, 8],
  },
  jazz: {
    name: 'Jazz', desc: 'Swing på ride-cymbalen (ding, ding-a-ding), hi-hat på 2 och 4, borstar och gående kontrabas.',
    // Källor: Friberg & Sundström, "Swing ratios and ensemble timing in jazz performance", Music Perception 19 (2002): swingkvoten på ride
    // är nära 3,5:1 i låga tempon och går mot 1:1 i snabba (korta åttondelen ligger kring 100 ms). Ride-mönstret "spang-a-lang",
    // hi-hat med foten på 2 och 4 och "feathering" (fjäderlätt bastrumma på alla fyra) efter Jo Jones och Kenny Clarke.
    // Gående bas fyra-på-takten med kromatiska närmanden; pianots Charleston-komp (1 och "och" på 2).
    bpm: [96, 180], swing: [0.9, 1.2], swingUnit: 8, human: 0.35,
    // swingen följer tempot: kvot (lång:kort) från ca 2,6:1 vid 90 BPM till ca 1,6:1 vid 180 BPM
    swingAt: (bpm) => { const r = Math.max(1.4, 2.6 - (bpm - 90) * (1.0 / 90)); return Math.max(0.45, Math.min(1.3, (r / (r + 1) - 0.5) * 6)); },
    micro: { ride: 0, hat: 3, snare: 8, kick: 0, comp: 12, bass: -6 }, loose: { snare: 6 },
    kit: { kick: 'djup', snare: 'full', hat: 'fot', ride: 'jazz' }, vol: { kick: 0.55, snare: 0.6, hat: 0.5, ride: 0.6, sweep: 0.8 },
    variants: [
      { id: 'swing', name: 'Swing med stockar', w: 3,
        tracks: { ride: 'x...X.o.x...X.o.', hat: '....x.......x...', kick: 'g...g...g...g...', snare: '......?.....?.?.' },
        B: { snare: '..g.......g...?.' } },
      { id: 'brushes', name: 'Borstar', bpm: [72, 140], w: 3, kit: { snare: 'borste', hat: 'fot', ride: 'borste' },
        tracks: { snare: 'o...x.g.o...x.g.', sweep: 'x.......x.......', hat: '....x.......x...', kick: 'g.......g.......' } },
    ],
    bass: ['W...W...W...W...'], bassCh: ['akustisk'], bassLen: 'lang', bassVol: 0.85, bassMax: 4,
    comp: [{ inst: 'piano', pat: 'D.....s.........', B: '......s.....D...', vol: 0.5, w: 3 }, { inst: 'nylon', pat: 'k...k...k...k...', vol: 0.5, w: 1 }],
    progs: [['Dm7', 'G7', 'Cmaj7', 'Cmaj7'], ['Am7', 'D7', 'Gmaj7', 'Gmaj7'], ['Cmaj7', 'A7', 'Dm7', 'G7'], ['Gmaj7', 'Em7', 'Am7', 'D7'], ['Em7', 'A7', 'Dm7', 'G7']],
    fills: [
      { from: 12, keep: ['ride', 'hat'], ev: [['snare', 12, 0.55], ['snare', 14, 0.7], ['kick', 15, 0.6]], crash: true },
      { from: 6, keep: ['ride', 'hat', 'kick'], ev: [['snare', 6, 0.4], ['snare', 10, 0.5], ['snare', 14, 0.75]], crash: false },
      { from: 12, keep: ['ride', 'hat'], ev: [['tom', 12, 0.6, 'hog'], ['tom', 14, 0.7, 'lag']], crash: true },
    ], fillEvery: [8],
  },
  bossa: {
    name: 'Bossa nova', desc: 'Kantslag i bossa-klaven över två takter, mjuk surdo-bastrumma, shaker och nylongitarr.',
    // Källor: Bossa nova-klaven (3-2) X..X..X...X..X.. över 16 åttondelar, spelad som kantslag; bastrumman i "punkterad fjärdedel + åttondel"
    // som surdon i samba. Soundbrenner "Bossa nova rhythm", Attack Magazine "Beat dissected: bossa nova vibes" (rakt, ca 120 BPM, svaga
    // ghost-slag på bastrumman). Gitarren efter João Gilbertos batida.
    bpm: [112, 140], swing: [0, 0.08], swingUnit: 16, human: 0.3,
    micro: { shaker: -3, hat: -2 }, loose: { shaker: 4 },
    kit: { kick: 'djup', hat: 'borste' }, vol: { kick: 0.7, rim: 0.7, hat: 0.4, shaker: 0.45, cabasa: 0.35 },
    variants: [
      { id: 'classic', name: 'Klassisk', w: 3,
        tracks: { kick: 'x.....o.X.....o.', rim: 'x.....x.....x...', hat: 'x.o.x.o.x.o.x.o.', cabasa: 'xgogxgogxgogxgog' },
        B: { rim: '....x.....x.....' } },
      { id: 'praia', name: 'Med shaker', w: 2,
        tracks: { kick: 'x.....o.X.....o.', rim: 'x.....x.....x...', shaker: 'xgogxgogxgogxgog' },
        B: { rim: '....x.....x.....' } },
    ],
    bass: ['R.....5.5.......', 'R.....L.L.......', 'R.......5.......'], bassCh: ['akustisk'], bassLen: 'lang', bassVol: 0.85,
    comp: [{ inst: 'nylon', pat: 'D..U..D...U..D..', vol: 0.65 }],
    progs: [['Am7', 'D7', 'Gmaj7', 'Cmaj7'], ['Dm7', 'G7', 'Cmaj7', 'A7'], ['Cmaj7', 'Cmaj7', 'D7', 'D7', 'Dm7', 'G7', 'Cmaj7', 'Cmaj7'], ['Em7', 'A7', 'Dmaj7', 'Dmaj7'], ['Fmaj7', 'Em7', 'Dm7', 'G7']],
    fills: [
      { from: 14, keep: ['kick', 'hat', 'shaker'], ev: [['rim', 14, 0.6], ['rim', 15, 0.45]], crash: false },
      { from: 12, keep: ['kick', 'hat', 'shaker'], ev: [['tom', 12, 0.4, 'hog'], ['tom', 14, 0.5, 'lag']], crash: false },
    ], fillEvery: [8],
  },
  funk: {
    name: 'Funk', desc: 'Sextondelar på hi-hatten, ghost notes på virveln, allt på ettan och en snärtig bas.',
    // Källor: Clyde Stubblefield ("Funky Drummer", James Brown 1970) och Zigaboo Modeliste (The Meters, "Cissy Strut"):
    // synkoperad bastrumma, backbeat på 2 och 4 med ghost notes runt omkring, "the one" betonad. Mönstren är inspirerade, inte avskrifter.
    bpm: [90, 112], swing: [0.05, 0.25], swingUnit: 16, human: 0.3,
    micro: { snare: 4, hat: -2 }, loose: { hat: 3 },
    kit: { kick: 'tight', snare: 'tight', hat: 'tight', ohat: 'tight', conga: 'tumbao' }, vol: { kick: 0.9, snare: 0.85, hat: 0.5, ohat: 0.45, conga: 0.45 },
    variants: [
      { id: 'drummer', name: 'Funky drummer', w: 3,
        tracks: { kick: 'X.x.......x..x..', snare: '....X..g.g..X..g', hat: 'xoxoxoxoxoxoxoxo', ohat: '................' },
        B: { hat: 'xoxoxoxoxoxox.xo', ohat: '.............o..' } },
      { id: 'meters', name: 'New Orleans', w: 2,
        tracks: { kick: 'X..x..x...x.....', snare: '....X..g.g.gX...', hat: 'x.o.x.o.x.o.x.o.', conga: 'g.g.x.g.g.g.X.o.' },
        B: { kick: 'X..x..x...x..x..' } },
      { id: 'one', name: 'On the one', w: 2,
        tracks: { kick: 'X......x..X.....', snare: '....X..g.?..X.g.', hat: 'XoxoXoxoXoxoXoxo', conga: 'g.g.x.g.g.g.X.X.' } },
    ],
    bass: ['R..8..R...5.R.8.', 'R.xR..8.x.7..5..', 'R...x.R.8..7.5..'], bassCh: ['snartig', 'mjuk'], bassLen: 'kort', bassVol: 0.85,
    comp: [{ inst: 'ren', pat: 'x.xSx.x.x.xSx.x.', vol: 0.55, w: 3 }, { inst: 'ren', pat: '....S..S......S.', vol: 0.6, w: 2 }],
    progs: [['E7'], ['Em7', 'A7'], ['Am7', 'D7'], ['D7', 'G7'], ['E7', 'E7', 'A7', 'E7']],
    fills: [
      { from: 12, ev: [['snare', 12, 0.5], ['snare', 13, 0.4], ['snare', 14, 0.7], ['snare', 15, 0.9]], crash: true },
      { from: 13, ev: [['tom', 13, 0.7, 'hog'], ['tom', 14, 0.8, 'lag'], ['tom', 15, 0.7, 'lag']], crash: true },
      { from: 14, keep: ['kick', 'hat'], ev: [['ohat', 14, 0.6], ['snare', 15, 0.7]], crash: false },
    ], fillEvery: [4, 8],
  },
  hiphop: {
    name: 'Hiphop', desc: 'Boom bap: tung bastrumma, smällande virvel på 2 och 4, svängiga hi-hats som från en MPC.',
    // Källor: Roger Linns swing i MPC/SP-1200 (54–66 %, där 66 % är triol), boom bap som hos Pete Rock och DJ Premier.
    // Virveln en aning efter, sampleklippta jazziga ackord.
    bpm: [82, 96], swing: [0.45, 0.75], swingUnit: 16, human: 0.2,
    micro: { snare: 10, clap: 12, rim: 10 }, loose: { hat: 3 },
    kit: { kick: 'snartig', snare: 'full', hat: 'tight' }, vol: { kick: 1, snare: 0.9, hat: 0.45, clap: 0.45, rim: 0.75, shaker: 0.4 },
    variants: [
      { id: 'boombap', name: 'Boom bap', w: 3,
        tracks: { kick: 'X......x..X.....', snare: '....X.......X...', hat: 'x.o.x.o.x.o.x.o?' },
        B: { kick: 'X......x..X..x..' } },
      { id: 'premier', name: 'Skrapig', w: 2,
        tracks: { kick: 'X.....x...X.x...', snare: '....X.......X...', clap: '....o.......o...', hat: 'x.o.x.oox.o.x.o.' } },
      { id: 'lofi', name: 'Lo-fi', bpm: [74, 88], w: 2, kit: { kick: 'djup' },
        tracks: { kick: 'X.......x.X.....', rim: '....X.......X...', hat: 'o.x.o.x.o.x.o.x.', shaker: 'g.g.g.g.g.g.g.g.' } },
    ],
    bass: ['R......R..5.....', 'R.........R.....', 'R......8..5...3.'], bassCh: ['dub', 'sub'], bassLen: 'lang', bassVol: 0.9,
    comp: [{ inst: 'rhodes', pat: 'D.......D.......', vol: 0.55, w: 2 }, { inst: 'piano', pat: 'D.........D.....', vol: 0.5, w: 2 }],
    progs: [['Am7', 'Dm7'], ['Em7', 'Am7'], ['Fmaj7', 'Em7', 'Dm7', 'Am7'], ['Cmaj7', 'Am7'], ['Dm7', 'Am7']],
    fills: [
      { from: 14, ev: [['snare', 14, 0.4], ['snare', 15, 0.6]], crash: false },
      { from: 13, keep: ['hat', 'snare'], ev: [['kick', 13, 0.6], ['kick', 14, 0.75]], crash: false },
      { from: 12, keep: ['hat'], ev: [], crash: false },
    ], fillEvery: [4, 8],
  },
  rock: {
    name: 'Rock/pop', desc: 'Raka åttondelar, virvel på 2 och 4, tom-fills och crash in i nästa del.',
    // Källor: standardkompet i rock (Charlie Watts, Ringo Starr): hi-hat i åttondelar med betoning på slagen, bastrumma 1 och 3 med en
    // åttondel före trean, virvel på 2 och 4. Fills med pukor var fjärde eller åttonde takt och crash på nästa etta.
    bpm: [92, 140], swing: [0, 0.08], swingUnit: 16, human: 0.25,
    micro: { snare: 3 }, loose: {},
    kit: { kick: 'snartig', snare: 'full', hat: 'tight', ride: 'vanlig' }, vol: { kick: 1, snare: 0.9, hat: 0.5, ride: 0.5, clap: 0.45, tamb: 0.4 },
    variants: [
      { id: 'rock', name: 'Rock', w: 3,
        tracks: { kick: 'X.....x.X.......', snare: '....X.......X...', hat: 'X.x.X.x.X.x.X.x.' },
        B: { kick: 'X.....x.X.x.....' } },
      { id: 'pop', name: 'Pop', w: 3, kit: { kick: 'tight', snare: 'tight' },
        tracks: { kick: 'X......xX.x.....', snare: '....X.......X...', clap: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', tamb: '..o...o...o...o.' } },
      { id: 'ride', name: 'Refräng på ride', w: 1,
        tracks: { kick: 'X.....x.X.....x.', snare: '....X.......X...', ride: 'X.x.X.x.X.x.X.x.' } },
    ],
    bass: ['R.R.R.R.R.R.R.R.', 'R.....R.R...5...', 'R.....5.R...8.A.'], bassCh: ['mjuk', 'snartig'], bassLen: 'kort', bassVol: 0.85,
    comp: [{ inst: 'nylon', pat: 'D...D.U...U.D.U.', vol: 0.65, w: 3 }, { inst: 'crunch', pat: 'D.d.D.d.D.d.D.d.', vol: 0.55, w: 1 }],
    progs: [['G', 'D', 'Em', 'C'], ['C', 'G', 'Am', 'F'], ['A', 'D', 'E', 'D'], ['E', 'A', 'B7', 'A'], ['D', 'A', 'G', 'A'], ['Em', 'C', 'G', 'D']],
    fills: [
      { from: 8, ev: [['snare', 8, 0.6], ['snare', 9, 0.5], ['snare', 10, 0.7], ['snare', 11, 0.6], ['tom', 12, 0.8, 'hog'], ['tom', 13, 0.7, 'hog'], ['tom', 14, 0.9, 'lag'], ['tom', 15, 0.8, 'lag']], crash: true },
      { from: 12, ev: [['snare', 12, 0.7], ['snare', 13, 0.6], ['tom', 14, 0.8, 'hog'], ['tom', 15, 0.9, 'lag']], crash: true },
      { from: 14, ev: [['snare', 14, 0.8], ['snare', 15, 0.9]], crash: true },
    ], fillEvery: [4, 8],
  },
  blues: {
    name: 'Blues shuffle', desc: 'Shuffle i triol-känsla, 12-takters blues, boogie-komp och gående bas.',
    // Källor: Texas/Chicago-shuffle (hi-hat på trioleras första och tredje del, virvel på upptakten), Bernard Purdies halvtids-shuffle
    // (Steely Dan "Home at Last", "Babylon Sisters"; ghost notes på triolens mittendel, backbeat på 3) – MusicRadar och Soundbrenner
    // "Purdie shuffle". 12-takters blues I-IV-V och boogie-kompet (kvint, sext, septima) som hos Jimmy Reed.
    bpm: [56, 126], swing: [0.85, 1.05], swingUnit: 8, human: 0.3,
    micro: { snare: 6, comp: 4 }, loose: { snare: 4 },
    kit: { kick: 'djup', snare: 'full', hat: 'tight', ride: 'vanlig' }, vol: { kick: 0.85, snare: 0.85, hat: 0.5, ride: 0.5 },
    variants: [
      { id: 'texas', name: 'Texas shuffle', bpm: [96, 126], w: 3,
        tracks: { kick: 'X...o...X...o...', snare: '..g.X.g...g.X.g.', hat: 'X.x.X.x.X.x.X.x.' } },
      { id: 'purdie', name: 'Purdie shuffle', bpm: [72, 96], w: 2, swing: [0.95, 1.05],
        tracks: { kick: 'X.....x.......x.', snare: '.g...g..X....g..', hat: 'X.x.x.x.X.x.x.x.' },
        bass: ['R.....5.R...8.A.'] },
      { id: 'slow', name: 'Långsam blues (12/8)', bpm: [56, 72], w: 1, swing: [1, 1],
        tracks: { kick: 'X.......X.......', snare: '....X.......X.?.', ride: 'Xoo.xoo.Xoo.xoo.' },
        bass: ['R...5...6...5...'], comp: [{ inst: 'orgel', pat: 'D...............', vol: 0.45 }, { inst: 'ren', pat: '....s.......s...', vol: 0.5 }] },
    ],
    bass: ['R.3.5.6.8.6.5.3.', 'R.R.5.5.6.6.5.5.'], bassCh: ['mjuk', 'akustisk'], bassLen: 'kort', bassVol: 0.85,
    comp: [{ inst: 'crunch', pat: 'B.B.B.B.B.B.B.B.', vol: 0.55, w: 2 }, { inst: 'ren', pat: 'B.B.B.B.B.B.B.B.', vol: 0.6, w: 2 }, { inst: 'piano', pat: 'd.s.D.s.d.s.D.s.', vol: 0.45, w: 1 }],
    progs: [
      ['A7', 'A7', 'A7', 'A7', 'D7', 'D7', 'A7', 'A7', 'E7', 'D7', 'A7', 'E7'],
      ['E7', 'A7', 'E7', 'E7', 'A7', 'A7', 'E7', 'E7', 'B7', 'A7', 'E7', 'B7'],
      ['G7', 'G7', 'G7', 'G7', 'C7', 'C7', 'G7', 'G7', 'D7', 'C7', 'G7', 'D7'],
      ['D7', 'G7', 'D7', 'D7', 'G7', 'G7', 'D7', 'D7', 'A7', 'G7', 'D7', 'A7'],
    ],
    fills: [
      { from: 12, keep: ['kick', 'hat'], ev: [['snare', 12, 0.6], ['snare', 14, 0.8], ['kick', 14, 0.6]], crash: true },
      { from: 12, keep: ['kick'], ev: [['tom', 12, 0.7, 'hog'], ['tom', 13, 0.5, 'hog'], ['tom', 14, 0.8, 'lag']], crash: true },
    ], fillEvery: [4],
  },
  country: {
    name: 'Country', desc: 'Train beat med borstar i sextondelar, boom-chick och en bas som växlar grundton och kvint.',
    // Källor: train beat som W.S. Holland i Johnny Cashs band (borste i sextondelar på virveln, betoning på 2 och 4),
    // two-step/boom-chick med växelbas (grundton och kvint under) och upptakter mellan ackorden.
    bpm: [96, 132], swing: [0, 0.15], swingUnit: 16, human: 0.3,
    micro: { snare: 2 }, loose: { snare: 4 },
    kit: { kick: 'djup', snare: 'borste', hat: 'borste' }, vol: { kick: 0.75, snare: 0.85, rim: 0.7, hat: 0.4, shaker: 0.4 },
    variants: [
      { id: 'train', name: 'Train beat', w: 3,
        tracks: { kick: 'X.......X.......', snare: 'ogggXgggogggXggg' } },
      { id: 'twostep', name: 'Two-step', w: 3, kit: { kick: 'tight' },
        tracks: { kick: 'X.......X.......', rim: '....x.......x...', shaker: 'o.x.o.x.o.x.o.x.' } },
    ],
    bass: ['R.......L.......', 'R.......5.......'], bassB: ['R.......L...A...', 'R.......5.....A.'], bassCh: ['akustisk'], bassLen: 'lang', bassVol: 0.85,
    comp: [{ inst: 'nylon', pat: 'D...D.U.D...D.U.', vol: 0.65, w: 3 }, { inst: 'nylon', pat: 'X.U.D.U.X.U.D.U.', vol: 0.6, w: 1 }],
    progs: [['G', 'G', 'C', 'C', 'D', 'D', 'G', 'G'], ['C', 'F', 'G', 'C'], ['D', 'D', 'G', 'G', 'A', 'A', 'D', 'D'], ['A', 'D', 'E', 'A'], ['G', 'C', 'D', 'G']],
    fills: [
      { from: 12, ev: [['snare', 12, 0.6], ['snare', 13, 0.6], ['snare', 14, 0.8], ['snare', 15, 0.9]], crash: false },
      { from: 14, ev: [['snare', 14, 0.8], ['tom', 15, 0.7, 'lag']], crash: false },
    ], fillEvery: [4, 8],
  },
  afrobeat: {
    name: 'Afrobeat', desc: 'Tony Allens hi-hat-mönster, synkoperad bastrumma, koskälla i klave och en bas som går i cirkel.',
    // Källor: Tony Allen (Fela Kutis Africa 70): sextondelar på hi-hatten med öppna slag, ghost notes och bastrumma som undviker ettan
    // ibland; koskällan spelar son-klaven 3-2 (X..X..X...X.X...). Tony Allen & Michael Veal, "Tony Allen: Master Drummer of Afrobeat" (2013).
    bpm: [100, 124], swing: [0.05, 0.2], swingUnit: 16, human: 0.3,
    micro: { hat: -3, snare: 5, cowbell: 0 }, loose: { hat: 3 },
    kit: { kick: 'tight', snare: 'tight', hat: 'tight', ohat: 'tight', conga: 'tumbao', agogo: 'hog' }, vol: { kick: 0.85, snare: 0.75, hat: 0.45, ohat: 0.45, cowbell: 0.35, shaker: 0.4, conga: 0.5, shekere: 0.4, agogo: 0.3 },
    variants: [
      { id: 'allen', name: 'Tony Allen', w: 3,
        tracks: { kick: 'X......x..X..x..', snare: '..g.X.g...g.X..g', hat: 'xgxgxg.gxgxgxg.g', ohat: '......o.......o.', cowbell: 'X..x..x...x.x...', conga: 'g.x.o.g.g.x.X.X.', shekere: 'x.o.x.o.x.o.x.o.' } },
      { id: 'lagos', name: 'Lagos', w: 2,
        tracks: { kick: 'X..x......X..x..', snare: '....X..g.g..X...', hat: 'xgxgxgxgxgxgxgxg', shaker: 'x.o.x.o.x.o.x.o.', cowbell: 'X..x..x...x.x...', conga: 'g.g.x.g.g.g.X.o.', agogo: '..x...x...x.x...' } },
    ],
    bass: ['R.....R.5..8.7.5', 'R..R..7.R...5.7.'], bassCh: ['mjuk'], bassLen: 'kort', bassVol: 0.85,
    comp: [{ inst: 'ren', pat: '..x.S..x..x.S..x', vol: 0.55, w: 2 }, { inst: 'ren', pat: '..S...S...S...S.', vol: 0.55, w: 1 }],
    keys: [{ inst: 'orgel', pat: '......S.......S.', vol: 0.35, p: 0.5 }],
    progs: [['Am7'], ['Dm7', 'Em7'], ['Em7', 'A7'], ['Am7', 'D7']],
    fills: [
      { from: 12, ev: [['tom', 12, 0.7, 'hog'], ['tom', 13, 0.6, 'hog'], ['tom', 14, 0.8, 'lag'], ['tom', 15, 0.7, 'lag']], crash: false },
      { from: 13, ev: [['snare', 13, 0.5], ['snare', 14, 0.6], ['snare', 15, 0.8]], crash: false },
    ], fillEvery: [8],
  },
};
// ordningen på padsen i Beatstudion (högst åtta)
// (nya röster läggs till sist, så att padsens id i befintliga komp och Överraska mig-koder inte flyttas)
const GROOVE_PAD_ORDER = ['kick', 'snare', 'rim', 'clap', 'hat', 'ohat', 'ride', 'sweep', 'tamb', 'shaker', 'cowbell', 'wood', 'conga', 'bongo', 'agogo', 'cabasa', 'shekere', 'guiro', 'timbal', 'clave'];
// grundnivå per röst när genren inte säger något annat
const GROOVE_VOL = { kick: 0.9, snare: 0.8, rim: 0.75, clap: 0.6, hat: 0.55, ohat: 0.5, ride: 0.55, sweep: 0.7, tamb: 0.5, shaker: 0.5, cowbell: 0.4, wood: 0.5,
  conga: 0.5, bongo: 0.5, agogo: 0.35, cabasa: 0.4, shekere: 0.4, guiro: 0.4, timbal: 0.55, clave: 0.45 };
// hur hårt varje tecken i ett trummönster slås, och hur ofta tecken med frågetecken kommer
const GROOVE_VEL = { g: 0.22, o: 0.45, x: 0.75, X: 1, '?': 0.22, '*': 0.5 };
const GROOVE_PROB = { '?': 0.5, '*': 0.5 };
