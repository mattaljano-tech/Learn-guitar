/* ---------------------------------------------------------------- audio engine */
const NYLON_SAMPLES = [['B1', 35], ['D2', 38], ['E2', 40], ['Fs2', 42], ['Gs2', 44], ['A2', 45], ['B2', 47], ['Cs3', 49], ['D3', 50], ['E3', 52], ['Fs3', 54], ['G3', 55], ['A3', 57], ['B3', 59], ['Cs4', 61], ['Ds4', 63], ['E4', 64], ['Fs4', 66], ['Gs4', 68], ['A4', 69], ['B4', 71], ['Cs5', 73], ['D5', 74], ['E5', 76], ['Fs5', 78], ['G5', 79], ['Gs5', 80], ['A5', 81], ['As5', 82]];
// Harmonium (donyaquick), fiol (VSO2), cello (flcellogrl, Freesound) och elgitarr (Karoryfer) från tonejs-instruments, CC-BY 3.0. De laddas först när en låt behöver dem.
// Dina egna slag, inspelade på din Bjärton (nylon, utan plektrum): mjukt och kraftigt nedslag, uppslag och dämpat slag per ackord
const MY_STRUM_CHORDS = ['G', 'C', 'D', 'Em', 'Am', 'E', 'A', 'Dm', 'F', 'Bm', 'Cadd9', 'Fmaj7'];
const MY_STRUM_TYPES = ['mjuk', 'hard', 'upp', 'dampat'];
const BASS_SAMPLES = { harmonium: [['A2', 45], ['C3', 48], ['Ds3', 51], ['Fs3', 54], ['A3', 57], ['C4', 60], ['Ds4', 63], ['F4', 65], ['A4', 69], ['C5', 72]], violin: [['G3', 55], ['A3', 57], ['C4', 60], ['E4', 64], ['G4', 67], ['A4', 69], ['C5', 72], ['E5', 76], ['G5', 79], ['A5', 81]], cello: [['C2', 36], ['D2', 38], ['E2', 40], ['G2', 43], ['A2', 45], ['C3', 48], ['D3', 50], ['E3', 52], ['G3', 55], ['A3', 57], ['C4', 60]], elgitarr: [['E2', 40], ['Fs2', 42], ['A2', 45], ['C3', 48], ['Ds3', 51], ['Fs3', 54], ['A3', 57], ['C4', 60], ['Ds4', 63], ['Fs4', 66], ['A4', 69], ['C5', 72]] };
// Riktiga multisamplade instrument till kompbandet och Beatstudion (källor och licenser i README, Ljudkällor):
//   elbas     Karoryfer Swagbass (flatwound, halsmikrofon), CC0          funkbas  Karoryfer Growlybass (Squier Jazz Bass, roundwound), CC0
//   kontrabas Karoryfer Meatbass, pizzicato, CC0                          flygel   Salamander Grand Piano v3 (Alexander Holm), CC BY 3.0
//   rhodes    jRhodes3d (Jeffrey Learman, Rhodes Mark I Stage 73), CC BY 4.0  orgel, clav  FluidR3_GM (Frank Wen) via gleitz/midi-js-soundfonts, CC BY 3.0
//   trumpet, trombon  VSCO 2 CE (Versilian Studios), CC0                  sax      VCSL tenorsax (Versilian Studios), CC0
// Varje ton: [fil, midi (uppmätt tonhöjd), lager (1 = mjukt anslag, 2 = hårt)], orgeln även [loopstart, loopslut] i sekunder.
// Tonerna ligger var tredje halvton (Rhodes var fjärde till femte), två styrkelager. Laddas först när ett instrument behövs.
const INST_SETS = {
  elbas: [["C1-1",24.12,1],["C1-2",24.17,2],["Ds1-1",26.96,1],["Ds1-2",26.96,2],["Fs1-1",29.92,1],["Fs1-2",29.95,2],["A1-1",33.06,1],["A1-2",33.08,2],["C2-1",36.05,1],["C2-2",36.07,2],["Ds2-1",39.05,1],["Ds2-2",39.03,2],["Fs2-1",41.94,1],["Fs2-2",41.97,2],["A2-1",45,1],["A2-2",45.06,2],["C3-1",48.03,1],["C3-2",48.04,2],["Ds3-1",51.03,1],["Ds3-2",51.05,2],["Fs3-1",54.01,1],["Fs3-2",54.05,2],["A3-1",57.02,1],["A3-2",57.05,2],["C4-1",59.99,1],["C4-2",60.02,2]],
  funkbas: [["Cs1-1",25.01,1],["Cs1-2",25.09,2],["E1-1",28.22,1],["E1-2",28.23,2],["Fs1-1",29.97,1],["Fs1-2",30.05,2],["A1-1",32.98,1],["A1-2",32.97,2],["C2-1",36,1],["C2-2",36.02,2],["Ds2-1",39.02,1],["Ds2-2",39.02,2],["Fs2-1",41.97,1],["Fs2-2",41.96,2],["A2-1",45.02,1],["A2-2",44.94,2],["C3-1",48.05,1],["C3-2",48.07,2],["Ds3-1",51.03,1],["Ds3-2",51.03,2],["Fs3-1",53.94,1],["Fs3-2",53.92,2],["A3-1",57.04,1],["A3-2",57.03,2],["C4-1",60.04,1],["C4-2",60.05,2]],
  kontrabas: [["C1-1",23.64,1],["C1-2",23.74,2],["Ds1-1",27,1],["Ds1-2",26.83,2],["Fs1-1",30.01,1],["Fs1-2",30.07,2],["A1-1",33,1],["A1-2",33.06,2],["C2-1",35.95,1],["C2-2",35.93,2],["Ds2-1",39,1],["Ds2-2",39.12,2],["Fs2-1",42.05,1],["Fs2-2",41.99,2],["A2-1",45,1],["A2-2",44.9,2],["C3-1",48.02,1],["C3-2",48.05,2],["Ds3-1",50.87,1],["Ds3-2",50.88,2],["Fs3-1",53.99,1],["Fs3-2",54.01,2],["A3-1",56.94,1],["A3-2",56.97,2],["C4-1",59.89,1],["C4-2",60,2]],
  flygel: [["A1-1",33,1],["A1-2",33,2],["C2-1",36,1],["C2-2",36,2],["Ds2-1",39,1],["Ds2-2",39,2],["Fs2-1",42,1],["Fs2-2",42,2],["A2-1",45,1],["A2-2",45,2],["C3-1",48,1],["C3-2",48,2],["Ds3-1",51,1],["Ds3-2",51,2],["Fs3-1",54,1],["Fs3-2",54,2],["A3-1",57,1],["A3-2",57,2],["C4-1",60,1],["C4-2",60,2],["Ds4-1",63,1],["Ds4-2",63,2],["Fs4-1",66,1],["Fs4-2",66,2],["A4-1",69,1],["A4-2",69,2],["C5-1",72,1],["C5-2",72,2],["Ds5-1",75,1],["Ds5-2",75,2],["Fs5-1",78,1],["Fs5-2",78,2],["A5-1",81,1],["A5-2",81,2],["C6-1",84,1],["C6-2",84,2]],
  rhodes: [["E2-1",40,1],["E2-2",40,2],["A2-1",45,1],["A2-2",45,2],["D3-1",50,1],["D3-2",50,2],["G3-1",55,1],["G3-2",55,2],["B3-1",59,1],["B3-2",59,2],["D4-1",62,1],["D4-2",62,2],["F4-1",65,1],["F4-2",65,2],["B4-1",71,1],["B4-2",71,2],["E5-1",76,1],["E5-2",76,2],["A5-1",81,1],["A5-2",81,2]],
  orgel: [["G2",43,1,0.45,1.7],["As2",46,1,0.45,1.7],["Cs3",49,1,0.45,1.7],["E3",52,1,0.45,1.7],["G3",55,1,0.45,1.7],["As3",58,1,0.45,1.7],["Cs4",61,1,0.45,1.7],["E4",64,1,0.45,1.7],["G4",67,1,0.45,1.7],["As4",70,1,0.45,1.7],["Cs5",73,1,0.45,1.7],["E5",76,1,0.45,1.7],["G5",79,1,0.45,1.7],["As5",82,1,0.45,1.7],["Cs6",85,1,0.45,1.7]],
  clav: [["A2",45,1],["C3",48,1],["Ds3",51,1],["Fs3",54,1],["A3",57,1],["C4",60,1],["Ds4",63,1],["Fs4",66,1],["A4",69,1],["C5",72,1],["Ds5",75,1],["Fs5",78,1],["A5",81,1],["C6",84,1]],
  trumpet: [["F3",53,1],["A3",57,1],["C4",60,1],["Ds4",62.98,1],["F4",64.99,1],["G4",67.07,1],["As4",69.97,1],["D5",74,1],["F5",76.98,1],["A5",80.96,1]],
  trombon: [["F2",41,1],["As2",46,1],["F3",53.02,1],["As3",58.02,1],["D4",62.03,1],["F4",65.02,1]],
  sax: [["Gs2",43.9,1],["As2",45.97,1],["C3",47.94,1],["D3",49.9,1],["E3",51.95,1],["Fs3",54.02,1],["Gs3",55.99,1],["A3",56.97,1],["C4",59.96,1],["D4",61.94,1],["E4",63.96,1],["Fs4",66.01,1],["Gs4",68.02,1],["As4",70.04,1],["C5",72.03,1],["D5",74,1],["E5",75.98,1]],
  // b3: setBfree-renderad tonewheelorgel, torr (mjukt lager 868000000, hårt 888000000 + slagverk), loopad. wurli: Greg Sullivan Wurlitzer EP200 (mp/f).
  // upright: VCSL Yamaha upright (vl1/vl3). barisax: Karoryfer Bear Sax staccato (vl2/vl4) + growl (lager 3). tenorsax: MTG Solo Sax tenor (p/f), loopad.
  b3: [["G2-1",43.0,1,0.579342,1.729342],["G2-2",43.0,2,0.579478,1.729501],["As2-1",46.0,1,0.58161,1.731565],["As2-2",46.0,2,0.581429,1.731406],["Cs3-1",49.0,1,0.583447,1.733469],["Cs3-2",49.0,2,0.566984,1.716961],["E3-1",52.0,1,0.574898,1.724898],["E3-2",52.0,2,0.578957,1.724898],["G3-1",55.0,1,0.584626,1.724422],["G3-2",55.0,2,0.574626,1.714422],["As3-1",58.0,1,0.586009,1.727438],["As3-2",58.0,2,0.568526,1.72712],["Cs4-1",61.0,1,0.585782,1.728549],["Cs4-2",61.0,2,0.554104,1.712993],["E4-1",64.0,1,0.588753,1.732676],["E4-2",64.0,2,0.588095,1.732041],["G4-1",67.0,1,0.588254,1.733152],["G4-2",67.0,2,0.581746,1.731723],["As4-1",70.0,1,0.575692,1.729977],["As4-2",70.0,2,0.575692,1.729977],["Cs5-1",73.0,1,0.59161,1.730771],["Cs5-2",73.0,2,0.59161,1.730771],["E5-1",76.0,1,0.578889,1.72585],["E5-2",76.0,2,0.579002,1.732041],["G5-1",79.0,1,0.584104,1.734104],["G5-2",79.0,2,0.584104,1.734104],["As5-1",82.0,1,0.589274,1.728549],["As5-2",82.0,2,0.589433,1.728707],["Cs6-1",85.0,1,0.571202,1.732041],["Cs6-2",85.0,2,0.572948,1.733787]],
  wurli: [["E2-1",40.09,1],["A2-1",45.02,1],["Ds3-1",51.1,1],["Gs3-1",56.12,1],["Cs4-1",61.02,1],["Fs4-1",65.98,1],["B4-1",71.06,1],["Cs5-1",73.0,1],["G5-1",79.1,1],["Cs6-1",85.01,1],["F2-2",41.06,2],["B2-2",47.08,2],["E3-2",52.05,2],["Gs3-2",56.12,2],["Cs4-2",61.01,2],["Gs4-2",68.0,2],["Cs5-2",72.98,2],["G5-2",79.08,2],["Cs6-2",85.0,2]],
  upright: [["G2-1",43.0,1],["G2-2",43.09,2],["C3-1",47.99,1],["C3-2",48.02,2],["G3-1",55.01,1],["G3-2",55.05,2],["C4-1",60.0,1],["C4-2",60.0,2],["G4-1",67.07,1],["G4-2",67.11,2],["C5-1",72.02,1],["C5-2",72.08,2],["G5-1",78.97,1],["G5-2",79.04,2],["C6-1",84.01,1],["C6-2",83.99,2]],
  barisax: [["D2-1",38.0,1],["D2-2",38.0,2],["F2-1",41.0,1],["F2-2",41.0,2],["Gs2-1",44.16,1],["Gs2-2",44.09,2],["B2-1",47.2,1],["B2-2",47.15,2],["D3-1",50.15,1],["D3-2",50.17,2],["F3-1",53.26,1],["F3-2",53.2,2],["Gs3-1",56.0,1],["Gs3-2",56.23,2],["B3-1",59.0,1],["B3-2",59.0,2],["D4-1",62.31,1],["D4-2",62.23,2],["F4-1",65.11,1],["F4-2",65.13,2],["Gs4-1",68.24,1],["Gs4-2",68.2,2],["Cs2-3",37.0,3],["E2-3",40.0,3],["G2-3",43.0,3],["As2-3",46.0,3],["Cs3-3",49.0,3]],
  tenorsax: [["Gs2-1",44.14,1,0.782993,1.882993],["Gs2-2",44.13,2,0.783311,1.883311],["B2-1",47.14,1,0.780771,1.880771],["B2-2",47.11,2,0.774921,1.874898],["D3-1",50.05,1,0.778526,1.878549],["D3-2",50.07,2,0.772041,1.872041],["F3-1",53.16,1,0.766508,1.8722],["F3-2",53.18,2,0.776644,1.876644],["Gs3-1",56.09,1,0.780317,1.875533],["Gs3-2",56.14,2,0.779342,1.87458],["B3-1",59.15,1,0.775918,1.883946],["B3-2",59.18,2,0.775465,1.883469],["D4-1",62.18,1,0.78059,1.883946],["D4-2",62.2,2,0.767574,1.867596],["F4-1",65.2,1,0.790862,1.882358],["F4-2",65.2,2,0.789864,1.881406],["Gs4-1",68.16,1,0.782358,1.882358],["Gs4-2",68.13,2,0.779977,1.879977],["B4-1",71.18,1,0.772971,1.882993],["B4-2",71.18,2,0.777302,1.883311],["D5-1",74.22,1,0.772608,1.879342],["D5-2",74.35,2,0.775533,1.8722]],
};
// Om ett set inte går att hämta laddas reservsetet i stället (den äldre FluidR3-orgeln bakom setBfree-orgeln)
const SET_FALLBACK = { b3: 'orgel' };
// vilket instrument (och vilka set) ett kompval behöver
const INST_NEED = { harmonium: ['harmonium'], strak: ['violin', 'cello'], piano: ['flygel'], upright: ['upright'], rhodes: ['rhodes'], wurli: ['wurli'], orgel: ['b3'], clav: ['clav'], blas: ['trumpet', 'trombon', 'sax', 'barisax'], sax: ['tenorsax', 'sax', 'barisax'], ren: ['elgitarr'] };
/* Instrumentregistret för ackordkomp (Beatstudion, Jamma, beat:-kompband). Ett klaviaturinstrument = ett set i INST_SETS + en rad här:
   set (vilket set tonerna tas ur), gain, rel (släpp-tid, setTargetAtTime-konstant i s), pan, send (rumsklang), spread (s mellan ackordtonerna, som en hand),
   short (kort anslag: tonen klipps efter ett par sextondelar, clavinet), bus ('rhodes' eller 'wurli' = egen förstärkarkedja med tremolo).
   Krok för lokala instrument: lägg till INST_SETS['local:<id>'] = [[fil, midi, lager], ...] och KEY_VOICES['local:<id>'] = { set: 'local:<id>', ... },
   registrera id:t i COMP_INST/KEYS_INST (beats.js), och låt Engine.fetchSample('local:<id>', fil) läsa ur IndexedDB. Resten (lager, tonhöjd, release) sköter setNote. */
const KEY_VOICES = {
  piano: { set: 'flygel', gain: 0.5, rel: 0.14, pan: 0.16, send: 0.35, spread: 0.009 },
  upright: { set: 'upright', gain: 0.38, rel: 0.12, pan: 0.14, send: 0.3, spread: 0.01 },
  rhodes: { set: 'rhodes', gain: 0.32, rel: 0.22, pan: 0.16, send: 0, spread: 0.006, bus: 'rhodes' },
  wurli: { set: 'wurli', gain: 0.34, rel: 0.16, pan: 0.12, send: 0, spread: 0.006, bus: 'wurli' },
  clav: { set: 'clav', gain: 0.3, rel: 0.03, pan: -0.18, send: 0.2, spread: 0.003, short: true },
  // låtarnas band: harmonium (Knockin', gospel) och en liten stråksektion (fiol över, cello under) ur de äldre tonejs-samplingarna
  harmonium: { set: 'harmonium', gain: 0.15, rel: 0.25, pan: 0.24, send: 0.55, spread: 0, atk: 0.07, lp: 3200 },
  strak: { set: 'violin', gain: 0.1, rel: 0.12, pan: 0.3, send: 0.6, spread: 0.004, atk: 0.025, low: 'cello' },
};
const BASS_NEED = { rund: 'elbas', mjuk: 'elbas', dub: 'elbas', snartig: 'funkbas', akustisk: 'kontrabas', cello: 'cello' };
// Trummor och slagverk med velocity-lager och round robin (audio/trummor: Karoryfer Big Rusty Drums + Virtuosity Drums-ride, CC0;
// audio/slagverk: Virtuosity Drums aux percussion, CC0, och Dim Cabasa av kinwie, CC BY 4.0). set: [mapp, antal lager, antal rr].
// Fil: <set>-<lager 1..n><rr a..d>.mp3. Lager k täcker anslag 0,1 + 0,9·k/n … 0,1 + 0,9·(k+1)/n och är normaliserat till den gamla samplingens nivå × lagrets mittvelocity.
const DRUM_SETS = {
  kick: ['trummor', 4, 2], kickdeep: ['trummor', 3, 2], snare: ['trummor', 4, 2], brush: ['trummor', 3, 2], stick: ['trummor', 3, 2], stir: ['trummor', 2, 1],
  hat: ['trummor', 3, 2], hatloose: ['trummor', 2, 2], hatbrush: ['trummor', 2, 2], hatfoot: ['trummor', 2, 2], ohat: ['trummor', 2, 2], ohatq: ['trummor', 2, 2],
  ohathalf: ['trummor', 2, 2], ohatbrush: ['trummor', 2, 2], ride: ['trummor', 3, 2], bell: ['trummor', 2, 2], ridebrush: ['trummor', 2, 2], crash: ['trummor', 2, 2],
  crashbrush: ['trummor', 1, 1], tomhi: ['trummor', 2, 2], tomlo: ['trummor', 2, 2], jazzride: ['trummor', 3, 2], congaopen: ['slagverk', 2, 2], congamute: ['slagverk', 2, 2],
  tumba: ['slagverk', 2, 2], bongohi: ['slagverk', 2, 2], bongolo: ['slagverk', 2, 2], cowbell: ['slagverk', 2, 2], agogohi: ['slagverk', 2, 2], agogolo: ['slagverk', 2, 2],
  cabasa: ['slagverk', 2, 2], shaker: ['slagverk', 1, 4], claves: ['slagverk', 2, 2], guiro: ['slagverk', 1, 2], tamb: ['slagverk', 1, 3], timbhi: ['slagverk', 2, 2],
  timblo: ['slagverk', 2, 2], shekere: ['slagverk', 2, 4],
};
// vilket set varje trumma och karaktär använder (saknas en karaktär gäller _). null = den gamla samplingen/syntesen
const DRUM_MAP = {
  kick: { _: 'kick', djup: 'kickdeep', lofi: null }, snare: { _: 'snare', kant: 'stick', borste: 'brush' }, rim: { _: 'stick' },
  hat: { _: 'hat', luftig: 'hatloose', borste: 'hatbrush', fot: 'hatfoot' }, ohat: { _: 'ohat', tight: 'ohatq', luftig: 'ohathalf', borste: 'ohatbrush' },
  ride: { _: 'ride', klocka: 'bell', borste: 'ridebrush', jazz: 'jazzride' }, crash: { _: 'crash', borste: 'crashbrush' }, tom: { _: 'tomlo', hog: 'tomhi' },
  sweep: { _: 'stir' }, cowbell: { _: 'cowbell' }, tamb: { _: 'tamb' }, shaker: { _: 'shaker' }, clave: { _: 'claves' }, guiro: { _: 'guiro' },
  conga: { _: 'tumba', hog: 'congamute', oppen: 'congaopen', tumbao: 'tumbao' }, bongo: { _: 'bongolo', hog: 'bongohi' }, agogo: { _: 'agogolo', hog: 'agogohi' },
  cabasa: { _: 'cabasa' }, shekere: { _: 'shekere' }, timbal: { _: 'timblo', hog: 'timbhi' },
};
// conga i tumbao: anslaget väljer slag – ghost = dämpat (häl/tå), svagt = tumba, normalt = slap (dämpat hårt), accent = öppen ton
const DRUM_TUMBAO = [[0.33, 'congamute'], [0.6, 'tumba'], [0.9, 'congamute'], [9, 'congaopen']];
// sidoplacering för slagverket (trumsetet ligger i mitten som förut)
const DRUM_PAN = { conga: -0.32, bongo: 0.3, agogo: -0.22, cabasa: 0.36, shekere: 0.36, shaker: 0.3, tamb: 0.26, cowbell: 0.18, clave: -0.2, guiro: -0.3, timbal: 0.24 };
// nivåjustering per set (uppmätt mot de gamla samplingarna i samma komp): bastrumman var tunnare, kvartsöppen hi-hat och congan för starka
const DRUM_TRIM = { kick: 1.75, kickdeep: 1.6, ohatq: 0.6, ohathalf: 0.8, jazzride: 0.7, brush: 0.6, congaopen: 0.6, congamute: 0.6, tumba: 0.6, bongohi: 0.7, bongolo: 0.7 };
// cymbaler och skrapor är inspelade med närmikrofon och blir ljusare än resten av ljudbilden: lite mjukare diskant, som på en gammal skiva
const DRUM_SHELF = { hat: -5, ohat: -4, ride: -2.5, crash: -2, cabasa: -5, shekere: -4, shaker: -3, tamb: -3 };
// trumsetet som laddas direkt med trummorna (resten när ett komp behöver dem)
const DRUM_CORE = ['kick', 'kickdeep', 'snare', 'stick', 'hat', 'ohatq', 'ohat', 'tomhi', 'tomlo', 'crash'];
// några trumljud har lite tystnad före anslaget (sekunder), den hoppas över så att slaget hamnar på rätt ställe
const DRUM_SKIP = { 'wood-lo': 0.042, shaker: 0.006, 'snare-tight': 0.004 };
let SAMPLE_GAIN = 0.37;
// nivåer för de inspelade instrumenten, avvägda mot trummorna (samplingarna är normaliserade till samma ljudstyrka)
const BASS_GAIN = { rund: 0.95, mjuk: 1.05, dub: 0.92, snartig: 1.1, akustisk: 1.0 };
const KEYS_GAIN = { flygel: 0.5, rhodes: 0.32, clav: 0.3, wurli: 0.34, upright: 0.38 };
// klangen per instrument (EQ efter samplingen): [typ, frekvens, Q, dB]. Basarna får lite mer övertoner runt 700–900 Hz,
// så att de hörs även i en telefonhögtalare, och kontrabasen lite mer knäpp
const SET_EQ = {
  elbas: [['peaking', 750, 1, 2.5]], funkbas: [['peaking', 85, 0.9, 4], ['lowpass', 5500, 0.6, 0]],
  kontrabas: [['highpass', 38, 0.7, 0], ['peaking', 110, 1, 2], ['peaking', 900, 0.8, 6], ['peaking', 2200, 1, 4]],
};
const ORGAN_GAIN = 0.24, HORN_GAIN = 0.3;
let MINE_GAIN = 0.62; // nivå för dina inspelade slag
class Engine {
  constructor() {
    this.ctx = null; this.cache = new Map(); this.queue = []; this.onVisual = null;
    this.timer = null; this.prog = null; this.mix = { g: 0.85, b: 0.8, d: 0.7 }; this.muted = false; this.log = [];
    this.useSamples = true; try { this.useSamples = localStorage.getItem('ng-snd') !== 'synth'; } catch (e) {}
    // Fler instrument (piano, harmonium, stråkar) är av som standard: ett litet band med trummor, bas och gitarr låter mest äkta
    this.extras = false; try { this.extras = localStorage.getItem('ng-extras') === '1'; } catch (e) {}
    this.mine = true; try { this.mine = localStorage.getItem('ng-mine') !== '0'; } catch (e) {}
    this.smp = null;
    this.userLat = 0; try { this.userLat = (+localStorage.getItem('ng-lat') || 0) / 1000; } catch (e) {}
  }
  // total fördröjning från att ljudet schemaläggs tills det hörs: det webbläsaren rapporterar + egen kalibrering (Bluetooth m.m.)
  lat() { return ((this.ctx && this.ctx.outputLatency) || 0) + this.userLat; }
  setLat(ms) { this.userLat = ms / 1000; try { localStorage.setItem('ng-lat', String(Math.round(ms))); } catch (e) {} }
  // varje laddning sparas som ett löfte, så att ready() kan vänta tills allt som efterfrågats har laddats (behövs när kompet renderas till en fil)
  track(p) { (this.pend = this.pend || []).push(p); return p; }
  ready(sets = []) { sets.forEach((n) => this.want(n)); const n0 = (this.pend || []).length; return Promise.allSettled(this.pend || []).then(() => ((this.pend || []).length > n0 ? this.ready() : undefined)); }
  // Inspelade toner från en riktig nylongitarr (tonejs-instruments, CC-BY 3.0). Tills de laddats används den syntetiska strängen.
  loadSamples() {
    if (this.smp || !this.ctx) return;
    this.smp = [];
    NYLON_SAMPLES.forEach(([n, m]) => this.track(fetch('audio/nylon/' + n + '.mp3').then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); })
      .then((b) => new Promise((res, rej) => this.ctx.decodeAudioData(b, res, rej)))
      .then((buf) => { this.smp.push({ m, buf }); this.smp.sort((a, b) => a.m - b.m); }).catch(() => {})));
  }
  samplesReady() { return this.useSamples && this.smp && this.smp.length === NYLON_SAMPLES.length; }
  // Inspelade basar för kompbandet. Elbasen laddas direkt (alla låtkomp har bas), resten först när de behövs.
  // Tills ett set laddats (eller om det saknas) spelas den syntetiska motsvarigheten.
  loadSets() { if (this.sets || !this.ctx) return; this.sets = {}; this.want('elbas'); }
  want(name) {
    if (!this.ctx) return; if (Array.isArray(name)) { name.forEach((n) => this.want(n)); return; }
    const list = INST_SETS[name] || BASS_SAMPLES[name]; if (!list) return;
    this.sets = this.sets || {}; if (this.sets[name]) return;
    const arr = (this.sets[name] = []);
    list.forEach(([n, m, L, ls, le]) => this.track(this.fetchSample(name, n)
      .then((b) => new Promise((res, rej) => this.ctx.decodeAudioData(b, res, rej)))
      .then((buf) => { arr.push({ m, buf, L: L || 1, ls, le }); arr.sort((a, b) => a.m - b.m); })
      .catch(() => { arr.failed = true; if (SET_FALLBACK[name]) this.want(SET_FALLBACK[name]); })));
  }
  // Hämta en tons ljudfil (ArrayBuffer). Krok: lokala instrument ('local:<id>') kan läsas ur IndexedDB i stället för audio/<set>/<fil>.mp3.
  fetchSample(set, file) {
    if (typeof LOCAL_INST_FETCH === 'function' && String(set).startsWith('local:')) return Promise.resolve(LOCAL_INST_FETCH(set, file));
    return fetch('audio/' + set + '/' + file + '.mp3').then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); });
  }
  // är ett set helt laddat? (laddar inte, till skillnad från setReady)
  hasSet(name) { const a = this.sets && this.sets[name], l = INST_SETS[name] || BASS_SAMPLES[name]; return !!(a && l && a.length === l.length); }
  // ladda det ett kompinstrument (piano, rhodes, orgel, clav, blas, ren) eller en baskaraktär behöver
  wantInst(id) { this.init(); if (INST_NEED[id]) this.want(INST_NEED[id]); if (BASS_NEED[id]) this.want(BASS_NEED[id]); }
  instReady(id) { const n = INST_NEED[id]; return !n || n.every((k) => this.setReady(k)); }
  loadMine() {
    if (this.myStrums || !this.ctx) return; this.myStrums = {};
    this.mineBus = this.ctx.createGain(); this.mineBus.gain.value = 1; this.mineBus.connect(this.bus.g);
    for (const ch of MY_STRUM_CHORDS) for (const ty of MY_STRUM_TYPES)
      this.track(fetch('audio/strums/' + ch + '-' + ty + '.mp3').then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); })
        .then((b) => new Promise((res, rej) => this.ctx.decodeAudioData(b, res, rej)))
        .then((buf) => { this.myStrums[ch + ':' + ty] = buf; }).catch(() => {}));
  }
  mineReady() { return !!this.myStrums && Object.keys(this.myStrums).length === MY_STRUM_CHORDS.length * MY_STRUM_TYPES.length; }
  // vilket ackord är det här greppet? (byggs en gång från ackordtabellen)
  shapeKey(frets) {
    if (!this.shapes) { this.shapes = {}; for (const k of Object.keys(CHORD_DB)) for (const easy of [false, true]) { try { const v = voicing(k, easy); const id = v.frets.join(','); if (!this.shapes[id]) this.shapes[id] = k; } catch (e) {} } }
    return this.shapes[frets.join(',')] || null;
  }
  // hitta en inspelning: samma ackord, annars samma sorts ackord (dur/moll) högst 4 halvtoner bort, tonhöjdsjusterat
  mineFor(key, ty) {
    if (!this.mine || !this.myStrums || !key) return null;
    const has = (k) => this.myStrums[k + ':' + ty];
    const base = key.split('_')[0].split('/')[0];
    if (has(base)) return { buf: has(base), shift: 0 };
    const m = base.match(/^([A-G][#b]?)(.*)$/); if (!m) return null;
    const PC = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
    const root = PC[m[1]], minor = /^m(?!aj)/.test(m[2]);
    let best = null;
    for (const k of MY_STRUM_CHORDS) {
      const km = k.match(/^([A-G][#b]?)(.*)$/), kMinor = /^m(?!aj)/.test(km[2]);
      if (kMinor !== minor || /add9|maj7/.test(km[2]) || !has(k)) continue;
      let d = ((root - PC[km[1]]) % 12 + 12) % 12; if (d > 6) d -= 12;
      if (Math.abs(d) <= 4 && (!best || Math.abs(d) < Math.abs(best.shift))) best = { buf: has(k), shift: d };
    }
    return best;
  }
  playMine(frets, t, ty, vel) {
    const hit = this.mineFor(this.shapeKey(frets), ty); if (!hit) return false;
    const c = this.ctx, src = c.createBufferSource(), g = c.createGain();
    const semis = hit.shift + (this.transpose || 0) + (Math.random() - 0.5) * 0.05;
    src.buffer = hit.buf; src.playbackRate.value = Math.pow(2, semis / 12);
    const start = Math.max(c.currentTime, t - 0.012);
    g.gain.setValueAtTime(MINE_GAIN * vel * (0.92 + Math.random() * 0.16), start);
    // förra slaget tystnar när handen slår igen
    if (this.mineLast && this.mineLast.t < t) { try { this.mineLast.g.gain.cancelScheduledValues(t - 0.015); this.mineLast.g.gain.setTargetAtTime(0, t - 0.015, ty === 'dampat' ? 0.01 : 0.03); } catch (e) {} }
    src.connect(g); g.connect(this.mineBus); src.start(start); src.stop(start + hit.buf.duration / src.playbackRate.value + 0.05);
    this.mineLast = { g, t };
    this.queue.push({ t, type: 'pluck', strings: frets.map((f, i) => (f >= 0 ? i : -1)).filter((i) => i >= 0) });
    return true;
  }
  setReady(name) { if (!this.sets || !this.sets[name]) { this.want(name); return false; } return this.sets[name].length === (INST_SETS[name] || BASS_SAMPLES[name]).length; }
  // ladda instrumenten en bandstil behöver innan låten startar
  prep(style) {
    this.init();
    // ett eget komp från Beatstudion: ladda dess trummor, slagverk och instrument innan låten startar
    if (style && style.startsWith('beat:')) { const b = typeof MY_BEATS !== 'undefined' && MY_BEATS.find((x) => x.id === style.slice(5)); if (b && typeof grPrep === 'function') grPrep(b, this); }
    const need = this.extras ? ({ piano: ['flygel'], strings: ['violin', 'cello'], gospel: ['harmonium'] }[style] || []) : [];
    if (style === 'reggae' || style === 'steppers') need.push('elgitarr', 'b3');
    if (['acoustic', 'country', 'solo'].includes(style)) need.push('kontrabas');
    need.forEach((n) => this.want(n));
    // låtkompens trummor utöver grundsetet (luftig hi-hat, ride-klocka, borste, shaker)
    if (!this.drumReq) this.loadDrums(); ['hatloose', 'bell', 'brush', 'shaker'].forEach((n) => this.loadDrumSet(n));
  }
  extraReady() { return Object.keys(this.sets || {}).every((k) => this.setReady(k)); }
  // spela en inspelad ton ur ett set, tonhöjdsjusterad från närmaste inspelning.
  // Set med två styrkelager: ett hårt anslag tar det hårda lagret (ljusare, med mer attack), ett mjukt det mjuka. layer tvingar ett lager.
  setNote(name, freq, t, len, vel, { lp = 0, gain = 0.5, rel = 0.05, pan = 0, atk = 0, send = 0, dest = null, layer = 0, split = 0.66 } = {}) {
    if (this.transpose) freq *= Math.pow(2, this.transpose / 12);
    const c = this.ctx, all = this.sets && this.sets[name], midi = 69 + 12 * Math.log2(freq / 440);
    if (!all || !all.length) return null;
    // nära gränsen mellan lagren väljs ibland det andra, så att samma styrka inte alltid låter exakt likadant
    const want = layer || (vel + (Math.random() - 0.5) * 0.08 >= split ? 2 : 1), arr = all.some((x) => x.L === want) ? all.filter((x) => x.L === want) : all;
    let s = arr[0]; for (const x of arr) if (Math.abs(x.m - midi) < Math.abs(s.m - midi)) s = x;
    const rate = Math.pow(2, (midi - s.m + (Math.random() - 0.5) * 0.04) / 12), src = c.createBufferSource(), g = c.createGain();
    src.buffer = s.buf; src.playbackRate.value = rate;
    if (s.ls != null) { src.loop = true; src.loopStart = s.ls; src.loopEnd = Math.min(s.le, s.buf.duration); }
    if (atk) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain * vel, t + atk); } else g.gain.setValueAtTime(gain * vel, t);
    g.gain.setTargetAtTime(0, t + len, rel);
    if (send) { const sg = c.createGain(); sg.gain.value = send; g.connect(sg); sg.connect(this.dSend); }
    let head = src;
    if (lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; f.Q.value = 0.5; src.connect(f); head = f; }
    head.connect(g);
    const out = dest || this.setBus(name);
    if (pan && c.createStereoPanner) { const pn = c.createStereoPanner(); pn.pan.value = pan; g.connect(pn); pn.connect(out); } else g.connect(out);
    src.start(t); src.stop(s.ls != null ? t + len + rel * 8 : Math.min(t + s.buf.duration / rate, t + len + rel * 8));
    return { g, t };
  }
  // instrumentets egen ingång med klang-EQ (SET_EQ), annars bandets buss
  setBus(name) {
    const eq = SET_EQ[name]; if (!eq) return this.bus.b;
    this.eqIn = this.eqIn || {}; if (this.eqIn[name]) return this.eqIn[name];
    const c = this.ctx, inp = c.createGain(); let head = inp;
    for (const [type, f, q, g] of eq) { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.gain.value = g; head.connect(b); head = b; }
    head.connect(this.bus.b); return (this.eqIn[name] = inp);
  }
  // harmonium: håller ackordet, släpps när ackordet byts
  harmonium(key, root, t, len) {
    if (!this.extras) return;
    const tri = this.triad(key, root); if (!tri || !this.setReady('harmonium')) return;
    if (this.harm && this.harm.t < t) for (const v of this.harm.v) { try { v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, 0.08); } catch (e) {} }
    let low = root; while (low < 110) low *= 2;
    const v = [low, ...tri].map((f, i) => this.setNote('harmonium', f, t, len, i ? 0.8 : 0.6, { gain: 0.13, atk: 0.09, rel: 0.25, pan: 0.28, lp: 3200, send: 0.6 }));
    this.harm = { key, t, v };
  }
  setSound(real) { this.useSamples = real; try { localStorage.setItem('ng-snd', real ? 'real' : 'synth'); } catch (e) {} if (real) this.loadSamples(); }
  // init(ctx): med en egen kontext (t.ex. OfflineAudioContext) byggs samma ljudkedja där, för att rendera ett komp till en fil
  init(ctx) {
    if (this.ctx) { if (this.ctx.state === 'suspended' && !this.offline) this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    this.offline = !!ctx;
    // 'balanced': lite större ljudbuffert, så att ljudet inte knastrar på telefonen när låtens band spelar.
    // Fördröjningen räknas in i lat() (outputLatency), så bollen, handen och mikrofonen följer fortfarande ljudet.
    const c = (this.ctx = ctx || new AC({ latencyHint: 'balanced' }));
    this.master = c.createGain(); this.master.gain.value = this.muted ? 0 : 0.9;
    // bort med muller under 35 Hz: det hörs inte i en telefon men får kompressorn att pumpa
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 35; hp.Q.value = 0.7;
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 2.5; comp.attack.value = 0.008; comp.release.value = 0.25;
    // lite mer volym efter kompressorn, och en snabb begränsare som tar topparna så att inget spricker
    const make = c.createGain(); make.gain.value = 1.12;
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -4; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.0005; lim.release.value = 0.08;
    // udda längd på kurvorna: tystnad blir exakt 0, ingen likström
    // "inspelningsklang": lite bandmättnad och en lugn gemensam kompressor som limmar ihop instrumenten, och mjukare diskant som på en gammal skiva
    const tape = c.createWaveShaper(), tc = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = i / 1024 - 1; tc[i] = Math.tanh(1.25 * x) / Math.tanh(1.25); } tape.curve = tc; tape.oversample = '4x';
    const glue = c.createDynamicsCompressor(); glue.threshold.value = -20; glue.knee.value = 8; glue.ratio.value = 2; glue.attack.value = 0.03; glue.release.value = 0.3;
    const soft = c.createBiquadFilter(); soft.type = 'highshelf'; soft.frequency.value = 9000; soft.gain.value = -2.5;
    this.master.connect(hp); hp.connect(tape); tape.connect(glue); glue.connect(soft); soft.connect(comp); comp.connect(make); make.connect(lim); const outG = c.createGain(); outG.gain.value = 0.92; lim.connect(outG); outG.connect(c.destination);
    // rumsklang: kort och mjuk, i stereo
    this.verb = c.createConvolver(); this.verb.buffer = this.makeIR(1.7);
    const ret = c.createGain(); ret.gain.value = 0.34; this.verb.connect(ret); ret.connect(this.master);
    this.bus = {};
    for (const k of ['g', 'b', 'd']) { const g = c.createGain(); g.gain.value = this.mix[k]; g.connect(this.master); this.bus[k] = g; }
    const gs = c.createGain(); gs.gain.value = 0.24; this.bus.g.connect(gs); gs.connect(this.verb);
    this.dSend = c.createGain(); this.dSend.gain.value = 0.16; this.dSend.connect(this.verb);
    // trummor: mindre sub i bastrumman, så att gitarren och basen hörs
    const dLow = c.createBiquadFilter(); dLow.type = 'lowshelf'; dLow.frequency.value = 90; dLow.gain.value = -6;
    this.dIn = dLow; dLow.connect(this.bus.d);
    // gitarrkropp: varm resonans + mjuk diskant
    this.body = c.createBiquadFilter(); this.body.type = 'peaking'; this.body.frequency.value = 200; this.body.Q.value = 1.2; this.body.gain.value = 4.5;
    const mid = c.createBiquadFilter(); mid.type = 'peaking'; mid.frequency.value = 2400; mid.Q.value = 0.9; mid.gain.value = -2;
    const air = c.createBiquadFilter(); air.type = 'lowpass'; air.frequency.value = 3800; air.Q.value = 0.4;
    this.body.connect(mid); mid.connect(air); air.connect(this.bus.g);
    this.noise = this.makeNoise(2);
    this.shaper = c.createWaveShaper();
    const curve = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(2.4 * x); }
    this.shaper.curve = curve; this.shaper.connect(this.bus.b);
    // inspelade toner går förbi den syntetiska kroppen, med lite värme i botten
    this.sbus = c.createBiquadFilter(); this.sbus.type = 'highpass'; this.sbus.frequency.value = 75; this.sbus.Q.value = 0.6;
    const pres = c.createBiquadFilter(); pres.type = 'peaking'; pres.frequency.value = 3000; pres.Q.value = 0.8; pres.gain.value = 3;
    const warm = c.createBiquadFilter(); warm.type = 'peaking'; warm.frequency.value = 105; warm.Q.value = 1.6; warm.gain.value = 3;
    this.sbus.connect(warm); warm.connect(pres); pres.connect(this.bus.g);
    if (this.useSamples) this.loadSamples();
    this.loadSets();
    if (this.mine) this.loadMine();
    setTimeout(() => { for (const s of STRINGS) for (let f = 0; f <= 5; f++) this.ks(fq(s.freq, f), s.wound); }, 20);
    const loop = () => { this.flush(); requestAnimationFrame(loop); };
    if (!this.offline) requestAnimationFrame(loop);
  }
  // Rumsklang: några tidiga reflexer och en mjuk svans där diskanten dör ut först, olika i vänster och höger (stereo)
  makeIR(sec) {
    const c = this.ctx, sr = c.sampleRate, len = Math.floor(sec * sr), b = c.createBuffer(2, len, sr), pre = Math.floor(0.012 * sr);
    const early = [[0.011, 0.5], [0.017, 0.36], [0.023, 0.3], [0.031, 0.22], [0.041, 0.16], [0.053, 0.12]];
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch); let lp = 0;
      for (let i = pre; i < len; i++) {
        const t = (i - pre) / (len - pre), k = 0.62 - 0.52 * t; // allt mörkare ju längre in i svansen
        lp += ((Math.random() * 2 - 1) - lp) * k;
        d[i] = lp * Math.exp(-6.2 * t) * Math.min(1, (i - pre) / (0.02 * sr)) * 0.55;
      }
      for (const [dt, a] of early) { const i = Math.floor((dt + (ch ? 0.0037 : 0)) * sr); if (i < len) d[i] += (ch ? -a : a) * 0.9; }
    }
    return b;
  }
  makeNoise(sec) {
    const c = this.ctx, len = Math.floor(sec * c.sampleRate), b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  // Karplus–Strong: en riktig fysikalisk modell av en knäppt sträng
  ks(freq, wound) {
    const key = Math.round(freq * 10) + (wound ? 'w' : 'n');
    if (this.cache.has(key)) return this.cache.get(key);
    const LK = 0.72, sr = this.ctx.sampleRate, N = Math.max(4, Math.floor(sr / freq - 0.5 - (1 - LK) / LK)), f0 = sr / (N + 0.5 + (1 - LK) / LK);
    const secs = 2.6, len = Math.floor(secs * sr), out = new Float32Array(len), buf = new Float32Array(N);
    const soft = wound ? 0.8 : 0.86; // nylon: fingertoppen ger ett mjukt, mörkt anslag
    let prev = 0, mean = 0;
    for (let i = 0; i < N; i++) { prev += (Math.random() * 2 - 1 - prev) * (1 - soft); buf[i] = prev; mean += prev; }
    mean /= N;
    const tmp = Float32Array.from(buf, (v) => v - mean), p = Math.max(1, Math.floor(N * 0.2));
    for (let i = 0; i < N; i++) buf[i] = tmp[i] - 0.7 * tmp[(i - p + N) % N];
    const t60 = wound ? 1.8 : 1.4, decay = Math.pow(0.001, 1 / (t60 * sr));
    let idx = 0, peak = 0, lp = 0;
    for (let i = 0; i < len; i++) {
      const a = buf[idx], n = idx + 1 === N ? 0 : idx + 1;
      out[i] = a; if (Math.abs(a) > peak) peak = Math.abs(a);
      lp += LK * (0.5 * (a + buf[n]) - lp); buf[idx] = decay * lp; idx = n; // extra dämpning av diskanten, som nylon
    }
    const fade = Math.floor(0.05 * sr);
    for (let i = 0; i < len; i++) { out[i] = (out[i] / (peak || 1)) * 0.5; if (i > len - fade) out[i] *= (len - i) / fade; }
    const ab = this.ctx.createBuffer(1, len, sr); ab.copyToChannel(out, 0);
    const res = { buf: ab, rate: freq / f0 };
    this.cache.set(key, res); return res;
  }
  // en sträng kan bara låta med en ton: när en ny ton slås på samma sträng tystnar den förra
  choke(str, t, g, end) {
    if (str == null) return; this.ring = this.ring || [];
    const prev = this.ring[str];
    if (prev && prev.end > t && prev.t < t) { try { prev.g.gain.cancelScheduledValues(t); prev.g.gain.setTargetAtTime(0, t, 0.012); } catch (e) {} }
    this.ring[str] = { g, t, end };
  }
  note(freq, t, { vel = 1, dur = null, wound = false, pan = 0, str = null } = {}) {
    if (this.transpose) freq *= Math.pow(2, this.transpose / 12);
    if (this.samplesReady()) {
      const c = this.ctx, midi = 69 + 12 * Math.log2(freq / 440);
      // två närmaste inspelningarna; ibland tas den andra, så att samma ton inte låter exakt likadant varje gång
      const near = this.smp.slice().sort((a, b) => Math.abs(a.m - midi) - Math.abs(b.m - midi));
      const s = near[1] && Math.abs(near[1].m - midi) <= 2 && Math.random() < 0.4 ? near[1] : near[0];
      const cents = (Math.random() - 0.5) * 7; // en riktig gitarr är aldrig helt perfekt stämd
      const rate = Math.pow(2, (midi - s.m + cents / 100) / 12), src = c.createBufferSource();
      src.buffer = s.buf; src.playbackRate.value = rate;
      const g = c.createGain(); g.gain.setValueAtTime(SAMPLE_GAIN * vel, t);
      const end = dur ? t + dur + 0.25 : t + s.buf.duration / rate;
      if (dur) g.gain.setTargetAtTime(0, t + dur, 0.016);
      // mjukare anslag gör tonen mörkare, som när fingret tar strängen lätt
      const tone = c.createBiquadFilter(); tone.type = 'lowpass'; tone.Q.value = 0.5;
      tone.frequency.setValueAtTime(6000 + 10000 * Math.min(1, vel), t); tone.frequency.setTargetAtTime(4500 + 6000 * Math.min(1, vel), t + 0.03, 0.5);
      src.connect(tone); tone.connect(g); this.choke(str, t, g, end);
      if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(this.sbus); } else g.connect(this.sbus);
      src.start(t); src.stop(end); return;
    }
    const c = this.ctx, k = this.ks(freq, wound), src = c.createBufferSource();
    src.buffer = k.buf; src.playbackRate.value = k.rate;
    const g = c.createGain(); g.gain.setValueAtTime(0.45 * vel, t);
    const end = dur ? t + dur + 0.25 : t + k.buf.duration / k.rate;
    if (dur) g.gain.setTargetAtTime(0, t + dur, 0.016);
    src.connect(g); this.choke(str, t, g, end);
    if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(this.body); } else g.connect(this.body);
    src.start(t); src.stop(end);
  }
  strum(frets, t, dir = 'D', { vel = 1, stagger = 0.016, strings = null, dur = null } = {}) {
    // hela slag spelas med dina inspelningar om de finns (mjukt eller kraftigt nedslag, uppslag)
    if (!strings && !dur && this.mine && this.myStrums) {
      const v = vel * (this.energy || 1), ty = dir === 'U' ? 'upp' : v >= 0.78 ? 'hard' : 'mjuk';
      const lvl = ty === 'hard' ? Math.min(1.25, v) * 0.85 : ty === 'mjuk' ? 0.55 + v * 0.9 : 0.6 + v * 0.6;
      const tt = t + (Math.random() - 0.5) * 0.008;
      if (this.playMine(frets, tt, ty, lvl)) { this.lastShape = frets.join(','); this.lastStrumT = tt; return; }
    }
    let order = [0, 1, 2, 3, 4, 5]; if (dir === 'U') order.reverse();
    if (strings) order = order.filter((i) => strings.includes(i));
    t += (Math.random() - 0.5) * 0.008; // ingen människa slår exakt på klickspåret
    vel *= this.energy || 1;
    // ackordbyte: fingrarna lyfter (strängarna tystnar en kort stund) och ibland hörs ett skrap från de lindade strängarna
    const shape = frets.join(',');
    if (!strings && this.lastShape && this.lastShape !== shape && t - (this.lastStrumT || 0) > 0.12) this.lift(t);
    if (!strings) { this.lastShape = shape; this.lastStrumT = t; }
    const spread = stagger * (0.8 + Math.random() * 0.45); // vissa slag är snabbare, andra lite lojare
    let k = 0; const hit = [];
    for (const i of order) {
      const f = frets[i]; if (f < 0) continue;
      if (dir === 'U' && i < 2 && !strings) continue; // uppslag träffar mest de ljusa strängarna
      // nedslag: basen tyngst och diskanten lättare. Uppslag: tvärtom, och svagare
      const slope = dir === 'U' ? 0.72 + (i - 2) * 0.07 : 1.08 - i * 0.06;
      const s = STRINGS[i], v = vel * slope * (0.82 + Math.random() * 0.2);
      this.note(fq(s.freq, f), t + k * spread * (0.8 + Math.random() * 0.4), { vel: v, dur, wound: s.wound, pan: -0.12 + (i - 2.5) * 0.1, str: i });
      hit.push(i); k++;
    }
    // fingrarnas och naglarnas drag över strängarna
    if (k > 2 && this.samplesReady()) this.brush(t, k * spread, vel, dir);
    this.queue.push({ t, type: 'pluck', strings: hit });
  }
  // Plock med fingrarna (nylon): p = tummen på basen (lägsta tonen i greppet), q = tummen på nästa bassträng,
  // i/m/a = G-, B- och e-strängen, n = tummen och a samtidigt, f = i, m och a samtidigt (nyp)
  pick(frets, t, sym, { vel = 0.8 } = {}) {
    let lo = frets.findIndex((f) => f >= 0); if (lo < 0 || lo > 3) lo = 3;
    const alt = lo < 3 && frets[lo + 1] >= 0 ? lo + 1 : lo;
    const map = { p: [lo], q: [alt], i: [3], m: [4], a: [5], n: [lo, 5], f: [3, 4, 5] }, hit = [];
    (map[sym] || []).forEach((i, k) => {
      const f = frets[i]; if (f == null || f < 0) return; const s = STRINGS[i];
      this.note(fq(s.freq, f), t + k * 0.005, { vel: vel * (i < 3 ? 0.95 : 0.78) * (0.9 + Math.random() * 0.15), wound: s.wound, pan: -0.12 + (i - 2.5) * 0.1, str: i }); hit.push(i);
    });
    if (hit.length) this.queue.push({ t, type: 'pluck', strings: hit });
  }
  lift(t) {
    const at = t - 0.03;
    for (const r of this.ring || []) if (r && r.end > at && r.t < at) { try { r.g.gain.cancelScheduledValues(at); r.g.gain.setTargetAtTime(0, at, 0.014); } catch (e) {} }
    if (!this.samplesReady() || Math.random() > 0.55) return;
    const c = this.ctx, src = c.createBufferSource(); src.buffer = this.noise;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 6;
    const s0 = t - 0.07; bp.frequency.setValueAtTime(900 + Math.random() * 400, s0); bp.frequency.linearRampToValueAtTime(2200 + Math.random() * 900, s0 + 0.05);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, s0); g.gain.linearRampToValueAtTime(0.035, s0 + 0.015); g.gain.linearRampToValueAtTime(0.0001, s0 + 0.055);
    src.connect(bp); bp.connect(g); g.connect(this.sbus); src.start(s0, Math.random() * 1.5); src.stop(s0 + 0.08);
  }
  brush(t, len, vel, dir) {
    const c = this.ctx, src = c.createBufferSource(); src.buffer = this.noise;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.9;
    bp.frequency.setValueAtTime(dir === 'U' ? 4200 : 2200, t); bp.frequency.linearRampToValueAtTime(dir === 'U' ? 2400 : 4200, t + len);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.045 * vel, t + 0.004);
    g.gain.setTargetAtTime(0.0001, t + len, 0.012);
    src.connect(bp); bp.connect(g); g.connect(this.sbus);
    src.start(t, Math.random() * 1.5); src.stop(t + len + 0.1);
  }
  noiseHit(t, { type = 'bandpass', freq = 2000, q = 1, vel = 0.2, decay = 0.03, dest, send = false, hp = 0 }) {
    const c = this.ctx, src = c.createBufferSource(); src.buffer = this.noise;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain(); g.gain.setValueAtTime(vel, t); g.gain.setTargetAtTime(0.0001, t + 0.002, decay);
    let head = f; src.connect(f);
    if (hp) { const h = c.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = hp; f.connect(h); head = h; }
    head.connect(g); g.connect(dest || this.bus.d); if (send) g.connect(this.dSend);
    src.start(t, Math.random() * 1.5); src.stop(t + decay * 8 + 0.05);
  }
  chop(frets, t, { vel = 1 } = {}) {
    // reggaeskank som på skivorna: kort, dämpat ackord på en ren elgitarr (inspelade toner) i stället för nylon
    if (this.setReady('elgitarr')) {
      const amp = this.ampIn('ren'); let k = 0;
      for (const i of [2, 3, 4, 5]) { const f = frets[i]; if (f < 0) continue;
        this.setNote('elgitarr', fq(STRINGS[i].freq, f), t + k * 0.006, 0.075, vel * (0.85 + Math.random() * 0.2), { gain: 0.42, rel: 0.012, dest: amp }); k++; }
      this.noiseHit(t, { freq: 2600, q: 1.4, vel: 0.06 * vel, decay: 0.01, dest: this.bus.g });
      this.queue.push({ t, type: 'pluck', strings: [3, 4, 5] }); return;
    }
    this.strum(frets, t, 'D', { vel: vel * 1.15, stagger: 0.007, strings: [3, 4, 5], dur: 0.095 });
    this.noiseHit(t, { freq: 2600, q: 1.4, vel: 0.1 * vel, decay: 0.012, dest: this.bus.g });
  }
  scratch(t) {
    this.noiseHit(t, { freq: 1700, q: 1.1, vel: 0.32, decay: 0.018, dest: this.bus.g });
    this.noiseHit(t + 0.008, { freq: 3400, q: 1.5, vel: 0.12, decay: 0.012, dest: this.bus.g });
    this.queue.push({ t, type: 'pluck', strings: [3, 4, 5] });
  }
  chuck(frets, t) { // dämpat slag: handkanten landar direkt på strängarna
    if (this.mine && this.myStrums && this.playMine(frets, t, 'dampat', 0.85)) return;
    this.strum(frets, t, 'D', { vel: 0.5, stagger: 0.005, dur: 0.035 });
    this.noiseHit(t, { freq: 900, q: 0.8, vel: 0.38, decay: 0.026, dest: this.bus.g });
    this.noiseHit(t + 0.004, { freq: 2800, q: 1.2, vel: 0.13, decay: 0.015, dest: this.bus.g });
    this.queue.push({ t, type: 'pluck', strings: [0, 1, 2, 3, 4, 5] });
  }
  thumb(frets, t) {
    for (let i = 0; i < 3; i++) if (frets[i] >= 0) {
      const s = STRINGS[i]; this.note(fq(s.freq, frets[i]), t, { vel: 0.9, dur: 0.4, wound: true, pan: -0.15 });
      this.queue.push({ t, type: 'pluck', strings: [i] }); return;
    }
  }
  // elbas (inspelad, flatwound): rund ton med naturlig utklingning; hårda anslag tar det hårda lagret
  bass(freq, t, len, vel = 1) {
    if (this.setReady('elbas')) return this.setNote('elbas', freq, t, len, vel, { lp: 3400, gain: BASS_GAIN.rund, rel: 0.06 });
    if (this.transpose) freq *= Math.pow(2, this.transpose / 12);
    const c = this.ctx, o = c.createOscillator(), o2 = c.createOscillator(), g2 = c.createGain(), lp = c.createBiquadFilter(), g = c.createGain();
    o.type = 'sine'; o2.type = 'triangle'; o.frequency.value = freq; o2.frequency.value = freq; g2.gain.value = 0.45;
    lp.type = 'lowpass'; lp.Q.value = 0.9; lp.frequency.setValueAtTime(1100, t); lp.frequency.setTargetAtTime(230, t + 0.01, 0.06);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.62 * vel, t + 0.01);
    g.gain.setTargetAtTime(0.42 * vel, t + 0.02, 0.12); g.gain.setTargetAtTime(0.0001, t + len, 0.025);
    o.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(g); g.connect(this.shaper);
    o.start(t); o2.start(t); o.stop(t + len + 0.25); o2.stop(t + len + 0.25);
  }
  kick(t, vel = 1) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(155, t); o.frequency.exponentialRampToValueAtTime(46, t + 0.11);
    g.gain.setValueAtTime(0.95 * vel, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    o.connect(g); g.connect(this.bus.d); o.start(t); o.stop(t + 0.5);
    this.noiseHit(t, { type: 'lowpass', freq: 2500, q: 0.5, vel: 0.22 * vel, decay: 0.006 });
  }
  rim(t, vel = 1) {
    const c = this.ctx;
    for (const [f, a, d] of [[1720, 0.3, 0.012], [560, 0.32, 0.022]]) {
      const o = c.createOscillator(), g = c.createGain(); o.type = f > 1000 ? 'triangle' : 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(a * vel, t); g.gain.setTargetAtTime(0.0001, t + 0.001, d);
      o.connect(g); g.connect(this.bus.d); g.connect(this.dSend); o.start(t); o.stop(t + 0.2);
    }
    this.noiseHit(t, { freq: 3300, q: 2, vel: 0.22 * vel, decay: 0.018, send: true });
  }
  hat(t, vel = 1, open = false) {
    this.noiseHit(t, { freq: 10500, q: 0.8, vel: 0.28 * vel, decay: open ? 0.09 : 0.016, hp: 7200 });
  }
  shaker(t, vel = 1) {
    this.noiseHit(t, { freq: 6200, q: 1.3, vel: 0.13 * vel, decay: 0.028, hp: 3500 });
  }
  click(t, accent) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.frequency.value = accent ? 1680 : 1120;
    g.gain.setValueAtTime(accent ? 0.32 : 0.18, t); g.gain.setTargetAtTime(0.0001, t + 0.001, 0.012);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + 0.1);
  }
  // riktiga inspelade trummor (Pearl Master Studio, AVL Drumkits, Berklee), laddas första gången de behövs
  loadDrums() {
    if (this.drumReq || !this.ctx) return; this.drumReq = true; this.drumBufs = this.drumBufs || {};
    const names = new Set(); Object.values(DRUM_FILES).forEach((m) => Object.values(m).forEach((n) => n && names.add(n)));
    names.forEach((n) => this.track(fetch('audio/drums/' + n + '.mp3').then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); })
      .then((b) => new Promise((res, rej) => this.ctx.decodeAudioData(b, res, rej))).then((buf) => { this.drumBufs[n] = buf; }).catch(() => {})));
    DRUM_CORE.forEach((n) => this.loadDrumSet(n));
  }
  // Trummor med velocity-lager och round robin (DRUM_SETS). Laddas per set; tills ett set finns spelas den gamla samplingen.
  loadDrumSet(name) {
    if (!this.ctx || !DRUM_SETS[name]) return; this.dset = this.dset || {}; if (this.dset[name]) return;
    const [dir, nl, nr] = DRUM_SETS[name], L = (this.dset[name] = { n: 0, need: nl * nr, layers: [...Array(nl)].map(() => []), last: -1 });
    for (let l = 0; l < nl; l++) for (let r = 0; r < nr; r++) {
      this.track(fetch('audio/' + dir + '/' + name + '-' + (l + 1) + 'abcd'[r] + '.mp3').then((res) => { if (!res.ok) throw 0; return res.arrayBuffer(); })
        .then((b) => new Promise((ok, no) => this.ctx.decodeAudioData(b, ok, no))).then((buf) => { L.layers[l][r] = buf; L.n++; }).catch(() => {}));
    }
  }
  drumSetFor(kind, ch) { const m = DRUM_MAP[kind]; if (!m) return null; return ch in m ? m[ch] : m._; }
  // ladda det en trumma med en viss karaktär behöver (Beatstudion/groovemotorn anropar detta innan kompet startar)
  wantDrum(kind, ch = '') {
    this.init(); if (!this.drumReq) this.loadDrums();
    const n = this.drumSetFor(kind, ch); if (n === 'tumbao') DRUM_TUMBAO.forEach(([, x]) => this.loadDrumSet(x)); else if (n) this.loadDrumSet(n);
  }
  // spela ett slag ur ett lagrat set: lagret väljs efter anslaget (hit), round robin så att två slag i rad aldrig är samma inspelning.
  // Nivån = vel × DRUM_GAIN, som med de gamla samplingarna (lagren är normaliserade mot dem), men klangen följer anslaget.
  drumHit(kind, set, t, vel, hit, ch) {
    const L = this.dset && this.dset[set]; if (!L || L.n < L.need) { this.loadDrumSet(set); return null; }
    const c = this.ctx, nl = L.layers.length, j = (Math.random() - 0.5) * 0.12;
    const li = Math.max(0, Math.min(nl - 1, Math.floor(((hit + j) - 0.1) / 0.9 * nl))), lay = L.layers[li];
    let ri = Math.floor(Math.random() * lay.length); if (lay.length > 1 && li * 8 + ri === L.last) ri = (ri + 1) % lay.length; L.last = li * 8 + ri;
    const buf = lay[ri], center = 0.1 + 0.9 * (li + 0.5) / nl;
    const src = c.createBufferSource(), g = c.createGain(); src.buffer = buf; src.playbackRate.value = 1 + (Math.random() - 0.5) * 0.012;
    g.gain.setValueAtTime(vel * (DRUM_GAIN[kind] || 0.7) * (DRUM_TRIM[set] || 1) / center, t);
    // tight virvel/bastrumma: samma trumma men kortare klang, som med dämpning
    if (ch === 'tight' && (kind === 'snare' || kind === 'kick')) g.gain.setTargetAtTime(0, t + (kind === 'kick' ? 0.16 : 0.12), 0.05);
    src.connect(g); return { src, g, buf };
  }
  // gemensam diskantsänkning (och sidoplacering) per trumsort, en kedja per sort i stället för en per slag
  drumShelf(kind) {
    this.dShelf = this.dShelf || {}; if (this.dShelf[kind]) return this.dShelf[kind];
    const c = this.ctx, f = c.createBiquadFilter(); f.type = 'highshelf'; f.frequency.value = 6500; f.gain.value = DRUM_SHELF[kind];
    if (DRUM_PAN[kind] && c.createStereoPanner) { const pn = c.createStereoPanner(); pn.pan.value = DRUM_PAN[kind]; f.connect(pn); pn.connect(this.dIn || this.bus.d); } else f.connect(this.dIn || this.bus.d);
    return (this.dShelf[kind] = f);
  }
  // borstsvep med inspelad borste (Big Rusty: borsten i cirkel på virveln), en bit ur inspelningen med mjuk in- och uttoning
  sweepRec(t, len, vel) {
    const L = this.dset && this.dset.stir; if (!L || L.n < L.need) { this.loadDrumSet('stir'); return false; }
    const c = this.ctx, li = vel > 0.6 ? 1 : 0, buf = L.layers[li][0], src = c.createBufferSource(), g = c.createGain(), k = (DRUM_GAIN.snare || 0.9) * vel / (0.1 + 0.9 * (li + 0.5) / 2) * 0.285; // −9 dB: svepet ska mest kännas under ride och bas
    src.buffer = buf; const off = Math.random() * Math.max(0, buf.duration - len - 0.1);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(k, t + len * 0.3); g.gain.linearRampToValueAtTime(k * 0.7, t + len * 0.8); g.gain.linearRampToValueAtTime(0.0001, t + len);
    src.connect(g); g.connect(this.dIn || this.bus.d); const sd = c.createGain(); sd.gain.value = 0.5; g.connect(sd); sd.connect(this.dSend);
    src.start(t, off); src.stop(t + len + 0.05); return true;
  }
  // Elgitarr: en ljusare sträng (Karplus–Strong med mindre dämpning) genom en liten förstärkare, ren eller med crunch
  ksEl(freq) {
    const key = 'e' + Math.round(freq * 10); if (this.cache.has(key)) return this.cache.get(key);
    const LK = 0.94, sr = this.ctx.sampleRate, N = Math.max(4, Math.floor(sr / freq - 0.5 - (1 - LK) / LK)), f0 = sr / (N + 0.5 + (1 - LK) / LK);
    const len = Math.floor(2.8 * sr), out = new Float32Array(len), buf = new Float32Array(N);
    let prev = 0, mean = 0; for (let i = 0; i < N; i++) { prev += (Math.random() * 2 - 1 - prev) * 0.65; buf[i] = prev; mean += prev; } mean /= N;
    const tmp = Float32Array.from(buf, (v) => v - mean), pp = Math.max(1, Math.floor(N * 0.13)); for (let i = 0; i < N; i++) buf[i] = tmp[i] - 0.8 * tmp[(i - pp + N) % N];
    const decay = Math.pow(0.001, 1 / (2.6 * sr)); let idx = 0, peak = 0, lp = 0;
    for (let i = 0; i < len; i++) { const a = buf[idx], n = idx + 1 === N ? 0 : idx + 1; out[i] = a; if (Math.abs(a) > peak) peak = Math.abs(a); lp += LK * (0.5 * (a + buf[n]) - lp); buf[idx] = decay * lp; idx = n; }
    const fade = Math.floor(0.05 * sr); for (let i = 0; i < len; i++) { out[i] = (out[i] / (peak || 1)) * 0.5; if (i > len - fade) out[i] *= (len - i) / fade; }
    const ab = this.ctx.createBuffer(1, len, sr); ab.copyToChannel(out, 0);
    const res = { buf: ab, rate: freq / f0 }; this.cache.set(key, res); return res;
  }
  ampIn(tone) {
    this.amps = this.amps || {}; if (this.amps[tone]) return this.amps[tone];
    const c = this.ctx, crunch = tone === 'crunch', inp = c.createGain(), hp = c.createBiquadFilter(), ws = c.createWaveShaper(), mid = c.createBiquadFilter(), lp = c.createBiquadFilter(), out = c.createGain(), send = c.createGain();
    inp.gain.value = crunch ? 3.2 : 1.1; hp.type = 'highpass'; hp.frequency.value = 95;
    const k = crunch ? 6 : 1.4, curve = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(k * x) / Math.tanh(k); } ws.curve = curve; ws.oversample = '2x';
    mid.type = 'peaking'; mid.frequency.value = crunch ? 850 : 1200; mid.Q.value = 0.8; mid.gain.value = crunch ? 4 : 2;
    lp.type = 'lowpass'; lp.frequency.value = crunch ? 3600 : 5600; lp.Q.value = 0.6; out.gain.value = crunch ? 0.3 : 0.62; send.gain.value = 0.28;
    inp.connect(hp); hp.connect(ws); ws.connect(mid); mid.connect(lp); lp.connect(out); out.connect(this.bus.g); out.connect(send); send.connect(this.verb);
    return (this.amps[tone] = inp);
  }
  elNote(freq, t, { vel = 1, dur = null, pan = 0 } = {}, tone = 'ren') {
    if (this.transpose) freq *= Math.pow(2, this.transpose / 12);
    const c = this.ctx, k = this.ksEl(freq), src = c.createBufferSource(), g = c.createGain();
    src.buffer = k.buf; src.playbackRate.value = k.rate; g.gain.setValueAtTime(0.42 * vel, t);
    const end = dur ? t + dur + 0.2 : t + k.buf.duration / k.rate; if (dur) g.gain.setTargetAtTime(0, t + dur, 0.014);
    src.connect(g);
    if (c.createStereoPanner) { const pn = c.createStereoPanner(); pn.pan.value = pan; g.connect(pn); pn.connect(this.ampIn(tone)); } else g.connect(this.ampIn(tone));
    src.start(t); src.stop(end);
  }
  strumEl(frets, t, dir = 'D', { vel = 1, stagger = 0.011, strings = null, dur = null, tone = 'ren' } = {}) {
    let order = [0, 1, 2, 3, 4, 5]; if (dir === 'U') order.reverse(); if (strings) order = order.filter((i) => strings.includes(i));
    let k = 0; const hit = [];
    for (const i of order) {
      const f = frets[i]; if (f < 0) continue; if (dir === 'U' && i < 2 && !strings) continue;
      const st = STRINGS[i]; this.elNote(fq(st.freq, f), t + k * stagger * (0.85 + Math.random() * 0.3), { vel: vel * (dir === 'U' ? 0.7 : 1) * (0.86 + Math.random() * 0.14), dur, pan: (i - 2.5) * 0.08 }, tone);
      hit.push(i); k++;
    }
    this.queue.push({ t, type: 'pluck', strings: hit });
  }
  // borstsvep (jazz, ballad): borsten dras i en cirkel över virvelns skinn, ett mjukt brus som sveper upp och ner i diskanten
  sweep(t, len, vel = 1) {
    const c = this.ctx, src = c.createBufferSource(); src.buffer = this.noise;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.7;
    bp.frequency.setValueAtTime(2600, t); bp.frequency.linearRampToValueAtTime(4800, t + len * 0.5); bp.frequency.linearRampToValueAtTime(3000, t + len);
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1200;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.1 * vel, t + len * 0.35); g.gain.linearRampToValueAtTime(0.06 * vel, t + len * 0.8); g.gain.linearRampToValueAtTime(0.0001, t + len);
    src.connect(bp); bp.connect(hp); hp.connect(g); g.connect(this.dIn || this.bus.d); g.connect(this.dSend);
    src.start(t, Math.random() * 1.2); src.stop(t + len + 0.05);
  }
  // Beatstudion: trummor med valbar karaktär (djup, snärtig, tight …). Riktiga ljud om de finns, annars elektroniska.
  // hit = hur hårt slaget är (0–1, utan spårets volym); väljer velocity-lagret. Utan hit används vel.
  drum(kind, t, vel = 1, ch = '', kit = this.kit || 'riktig', hit = null) {
    const c = this.ctx, d = this.dIn || this.bus.d;
    if (kit !== 'elektronisk') {
      if (!this.drumReq) this.loadDrums();
      if (kind === 'sweep' && this.sweepRec(t, 0.42, vel)) return;
      let set = this.drumSetFor(kind, ch); const h = Math.max(0, Math.min(1.1, hit == null ? vel : hit));
      if (set === 'tumbao') set = DRUM_TUMBAO.find(([mx]) => h < mx)[1];
      const v2 = set && kind !== 'sweep' && this.drumHit(kind, set, t, vel, h, ch);
      if (v2) {
        let out = d;
        if (DRUM_SHELF[kind]) out = this.drumShelf(kind);
        else if (DRUM_PAN[kind] && c.createStereoPanner) { const pn = c.createStereoPanner(); pn.pan.value = DRUM_PAN[kind]; pn.connect(d); out = pn; }
        v2.g.connect(out);
        if (['snare', 'rim', 'tom', 'crash', 'ride', 'conga', 'bongo', 'timbal'].includes(kind)) v2.g.connect(this.dSend);
        if (kind === 'ohat') this.ohatG = { g: v2.g, t };
        else if (kind === 'hat' && this.ohatG && this.ohatG.t < t - 0.01) { try { this.ohatG.g.gain.setTargetAtTime(0, t, 0.012); } catch (e) {} this.ohatG = null; }
        v2.src.start(t); v2.src.stop(t + v2.buf.duration + 0.05); return;
      }
      const m = DRUM_FILES[kind], f = m && (ch in m ? m[ch] : m._), buf = f && this.drumBufs && this.drumBufs[f];
      if (buf) {
        // ett slag i taget blir aldrig exakt likadant: lite olika tonhöjd, och hårdare slag är lite högre i tonen
        const src = c.createBufferSource(), g = c.createGain(); src.buffer = buf; src.playbackRate.value = 1 + (Math.random() - 0.5) * 0.02 + (kind === 'kick' || kind === 'tom' ? (Math.min(1, vel) - 0.6) * 0.03 : 0);
        g.gain.setValueAtTime(vel * (DRUM_GAIN[kind] || 1), t); let head = src;
        // velocity-lager: ett mjukt slag på en riktig trumma låter mörkare, inte bara tystare (ghost notes, borstar, fjäderlätt bastrumma)
        if (vel < 0.85 && kind !== 'shaker' && kind !== 'cowbell' && kind !== 'wood') {
          const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.5;
          lp.frequency.value = (kind === 'kick' ? 900 : 1800) + (kind === 'kick' ? 5000 : 17000) * Math.max(0.05, vel) * Math.max(0.05, vel);
          src.connect(lp); head = lp;
        }
        head.connect(g); g.connect(d);
        if (['snare', 'rim', 'clap', 'tom', 'crash', 'ride'].includes(kind)) g.connect(this.dSend);
        // hi-hatten: en stängd hi-hat tystar den öppna, som när foten trampar ner pedalen
        if (kind === 'ohat') this.ohatG = { g, t };
        else if (kind === 'hat' && this.ohatG && this.ohatG.t < t - 0.01) { try { this.ohatG.g.gain.setTargetAtTime(0, t, 0.012); } catch (e) {} this.ohatG = null; }
        src.start(t, DRUM_SKIP[f] || 0); return;
      }
    }
    if (kind === 'sweep') { this.sweep(t, 0.42, vel); return; }
    const tone = (f0, f1, dec, a, type = 'sine') => {
      const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t);
      if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dec * 0.4);
      g.gain.setValueAtTime(a * vel, t); g.gain.exponentialRampToValueAtTime(0.001, t + dec);
      o.connect(g); g.connect(d); o.start(t); o.stop(t + dec + 0.05);
    };
    if (kind === 'kick') {
      if (ch === 'snartig') { tone(210, 52, 0.22, 1); this.noiseHit(t, { type: 'highpass', freq: 3000, q: 0.7, vel: 0.3 * vel, decay: 0.004 }); }
      else if (ch === 'lofi') { tone(100, 45, 0.32, 1); this.noiseHit(t, { type: 'lowpass', freq: 700, q: 0.8, vel: 0.25 * vel, decay: 0.02 }); }
      else if (ch === 'tight') { tone(135, 55, 0.14, 0.95); this.noiseHit(t, { type: 'lowpass', freq: 3000, q: 0.5, vel: 0.16 * vel, decay: 0.004 }); }
      else { tone(120, 38, 0.65, 1.05); tone(58, 0, 0.5, 0.25); }
    } else if (kind === 'snare') {
      if (ch === 'kant') this.rim(t, vel);
      else if (ch === 'borste') this.noiseHit(t, { freq: 3200, q: 0.6, vel: 0.32 * vel, decay: 0.13, send: true, hp: 700 });
      else if (ch === 'tight') { tone(240, 180, 0.08, 0.35, 'triangle'); this.noiseHit(t, { freq: 4200, q: 1, vel: 0.5 * vel, decay: 0.03, send: true, hp: 1500 }); }
      else { tone(200, 160, 0.14, 0.4, 'triangle'); this.noiseHit(t, { freq: 2600, q: 0.8, vel: 0.55 * vel, decay: 0.07, send: true, hp: 900 }); }
    } else if (kind === 'rim') this.rim(t, vel);
    else if (kind === 'clap') { for (const dt of [0, 0.011, 0.023]) this.noiseHit(t + dt, { freq: 1400, q: 1.1, vel: 0.45 * vel, decay: dt === 0.023 ? 0.06 : 0.008, send: true, hp: 600 }); }
    else if (kind === 'hat') this.noiseHit(t, { freq: 10500, q: 0.8, vel: 0.3 * vel, decay: ch === 'luftig' ? 0.03 : 0.012, hp: ch === 'luftig' ? 5500 : 7800 });
    else if (kind === 'ohat') this.noiseHit(t, { freq: 9000, q: 0.7, vel: 0.28 * vel, decay: ch === 'luftig' ? 0.2 : 0.09, hp: 6000 });
    else if (kind === 'shaker') this.shaker(t, vel * 1.2);
    else if (kind === 'cowbell') { tone(587, 0, 0.25, 0.16, 'square'); tone(845, 0, 0.25, 0.12, 'square'); }
    else if (kind === 'tom') tone(ch === 'hog' ? 230 : 130, ch === 'hog' ? 165 : 88, 0.35, 0.8);
    else if (kind === 'b808') { tone(150, 46, ch === 'lang' ? 1.5 : 0.65, 1.1); this.noiseHit(t, { type: 'lowpass', freq: 1800, q: 0.5, vel: 0.12 * vel, decay: 0.004 }); }
    else if (kind === 'conga') { const f = ch === 'hog' ? 340 : ch === 'oppen' ? 260 : 210; tone(f * 1.08, f, ch === 'oppen' ? 0.4 : 0.22, 0.7); this.noiseHit(t, { freq: 2000, q: 1, vel: 0.08 * vel, decay: 0.006 }); }
    else if (kind === 'bongo') tone(ch === 'hog' ? 560 : 410, ch === 'hog' ? 520 : 380, 0.13, 0.6);
    else if (kind === 'tamb') { for (const dt of [0, 0.007, 0.015]) this.noiseHit(t + dt, { freq: 9000, q: 1.2, vel: 0.16 * vel, decay: 0.03, hp: 6000 }); }
    else if (kind === 'ride') { if (ch === 'klocka') { tone(880, 0, 0.6, 0.1, 'square'); tone(1320, 0, 0.5, 0.07, 'square'); } this.noiseHit(t, { freq: 7600, q: 0.5, vel: 0.17 * vel, decay: 0.32, hp: 4500, send: true }); }
    else if (kind === 'crash') this.noiseHit(t, { freq: 6000, q: 0.4, vel: 0.36 * vel, decay: 0.85, hp: 3500, send: true });
    else if (kind === 'snap') this.noiseHit(t, { freq: 2900, q: 3, vel: 0.5 * vel, decay: 0.014, send: true });
    else if (kind === 'wood') tone(ch === 'hog' ? 1250 : 880, 0, 0.06, 0.45, 'triangle');
    else if (kind === 'clave') tone(2500, 0, 0.05, 0.4);
    else if (kind === 'agogo') tone(ch === 'hog' ? 1100 : 820, 0, 0.25, 0.22, 'triangle');
    else if (kind === 'timbal') { tone(ch === 'hog' ? 520 : 380, 0, 0.3, 0.45, 'triangle'); this.noiseHit(t, { freq: 4000, q: 0.8, vel: 0.2 * vel, decay: 0.05 }); }
    else if (kind === 'cabasa' || kind === 'shekere' || kind === 'guiro') this.shaker(t, vel);
  }
  // bas med karaktär: dub (djup och mjuk), rund (som kompbandet) eller snärtig (funk)
  bassAs(freq, t, len, vel = 1, ch = 'rund') {
    if (!['dub', 'snartig', 'sub', 'synt', 'akustisk', 'mjuk', 'cello'].includes(ch)) return this.bass(freq, t, len, vel);
    // cello som bas (stråkkvartett, Eleanor Rigby): en oktav upp, kort stråk
    if (ch === 'cello') { if (!this.setReady('cello')) return this.bass(freq, t, len, vel); let f = freq; while (f < 65) f *= 2; return this.setNote('cello', f, t, Math.min(len, 1.5), vel, { gain: 0.3, rel: 0.08, atk: 0.015, pan: -0.2, send: 0.4 }); }
    // inspelade basar: dub = elbasens mjuka lager, mörkt och runt; mjuk = elbas med fingrarna; snärtig = roundwound-bas (funk); akustisk = kontrabas pizzicato
    if (ch === 'akustisk' && this.setReady('kontrabas')) return this.setNote('kontrabas', freq, t, len, vel, { lp: 4200, gain: BASS_GAIN.akustisk, rel: 0.09, split: 0.72 });
    if (ch === 'snartig' && this.setReady('funkbas')) return this.setNote('funkbas', freq, t, len, vel, { gain: BASS_GAIN.snartig, rel: 0.035, split: 0.6 });
    if ((ch === 'dub' || ch === 'mjuk') && this.setReady('elbas')) return this.setNote('elbas', freq, t, len, vel, ch === 'dub' ? { lp: 560, gain: BASS_GAIN.dub, rel: 0.09, layer: 1 } : { lp: 1900, gain: BASS_GAIN.mjuk, rel: 0.06 });
    if (this.transpose) freq *= Math.pow(2, this.transpose / 12);
    const c = this.ctx, o = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain();
    lp.type = 'lowpass';
    if (ch === 'dub') {
      o.type = 'sine'; lp.frequency.value = 260; lp.Q.value = 0.7;
      const sub = c.createOscillator(), sg = c.createGain(); sub.type = 'sine'; sub.frequency.value = freq / 2; sg.gain.value = 0.35;
      sub.connect(sg); sg.connect(lp); sub.start(t); sub.stop(t + len + 0.4);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.75 * vel, t + 0.02); g.gain.setTargetAtTime(0.0001, t + len, 0.06);
    } else if (ch === 'akustisk' || ch === 'mjuk') {
      // akustisk: en knäppt kontrabas med kort klang; mjuk: en elbas spelad med fingrarna
      const ak = ch === 'akustisk', o2 = c.createOscillator(), g2 = c.createGain();
      o.type = 'sine'; o2.type = 'triangle'; o2.frequency.value = freq * 2; g2.gain.value = ak ? 0.18 : 0.1;
      o2.connect(g2); g2.connect(lp); o2.start(t); o2.stop(t + len + 0.6);
      lp.Q.value = 0.7; lp.frequency.setValueAtTime(ak ? 1400 : 700, t); lp.frequency.setTargetAtTime(ak ? 350 : 420, t + 0.01, ak ? 0.06 : 0.15);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime((ak ? 0.85 : 0.7) * vel, t + (ak ? 0.006 : 0.012));
      g.gain.setTargetAtTime(0.0001, t + 0.02, ak ? 0.22 : 0.4); g.gain.setTargetAtTime(0.0001, t + len, 0.04);
      o.frequency.value = freq; o.connect(lp); lp.connect(g); g.connect(this.bus.b); o.start(t); o.stop(t + len + 0.6); return;
    } else if (ch === 'sub') {
      o.type = 'sine'; lp.frequency.value = 400; o.frequency.setValueAtTime(freq * 1.06, t); o.frequency.exponentialRampToValueAtTime(freq, t + 0.05);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9 * vel, t + 0.012); g.gain.setTargetAtTime(0.0001, t + len, 0.09);
      o.connect(lp); lp.connect(g); g.connect(this.shaper); o.start(t); o.stop(t + len + 0.6); return;
    } else if (ch === 'synt') {
      o.type = 'square'; lp.Q.value = 2; lp.frequency.setValueAtTime(1500, t); lp.frequency.setTargetAtTime(600, t + 0.01, 0.1);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.32 * vel, t + 0.008); g.gain.setTargetAtTime(0.0001, t + len, 0.03);
    } else {
      o.type = 'sawtooth'; lp.Q.value = 5; lp.frequency.setValueAtTime(2400, t); lp.frequency.setTargetAtTime(360, t + 0.004, 0.045);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5 * vel, t + 0.005); g.gain.setTargetAtTime(0.25 * vel, t + 0.03, 0.08); g.gain.setTargetAtTime(0.0001, t + len, 0.02);
    }
    o.frequency.value = freq; o.connect(lp); lp.connect(g); g.connect(this.shaper);
    o.start(t); o.stop(t + len + 0.4);
  }
  // egna inspelade ljud i samplern
  sampleHit(buf, t, vel = 1, { semi = 0, len = 0 } = {}) {
    const c = this.ctx, src = c.createBufferSource(), g = c.createGain(), rate = Math.pow(2, semi / 12);
    src.buffer = buf; src.playbackRate.value = rate; g.gain.setValueAtTime(vel, t);
    const full = buf.duration / rate, end = len ? Math.min(full, len) : full;
    if (end < full) g.gain.setTargetAtTime(0.0001, t + Math.max(0.01, end - 0.03), 0.01);
    src.connect(g); g.connect(this.bus.d); src.start(t); src.stop(t + end + 0.12);
  }
  // ackordets tre toner i orgelns läge (mellan A3 och A4)
  triad(key, root) {
    const ch = key && CHORD_DB[key]; if (!ch || !root) return null;
    let f = root; while (f < 220) f *= 2; while (f >= 440) f /= 2;
    const minor = /^[A-G][#b]?m(?!aj)/.test(key) || /moll/i.test(ch.name || '');
    return [f, f * Math.pow(2, (minor ? 3 : 4) / 12), f * Math.pow(2, 7 / 12)];
  }
  // Roterande högtalare (Leslie) i långsamt läge (chorale): basrotorn och diskanthornet snurrar olika fort,
  // diskanten svävar i tonhöjd (doppler), styrka och sida. Lite rördrivning före, som i förstärkaren.
  leslieIn() {
    if (this.leslie) return this.leslie;
    const c = this.ctx, inp = c.createGain(), drive = c.createWaveShaper(), cv = new Float32Array(513);
    for (let i = 0; i < 513; i++) { const x = i / 256 - 1; cv[i] = Math.tanh(1.5 * x) / Math.tanh(1.5); } drive.curve = cv;
    const lo = c.createBiquadFilter(), hi = c.createBiquadFilter(); lo.type = 'lowpass'; hi.type = 'highpass'; lo.frequency.value = hi.frequency.value = 800;
    const out = c.createGain(), drum = c.createGain(), horn = c.createGain(), dl = c.createDelay(0.02); dl.delayTime.value = 0.003;
    const lfoD = c.createOscillator(), lfoH = c.createOscillator(), dD = c.createGain(), dH = c.createGain(), dP = c.createGain(), dA = c.createGain();
    lfoD.frequency.value = 0.68; lfoH.frequency.value = 0.83; drum.gain.value = 0.9; dD.gain.value = 0.1; horn.gain.value = 0.8; dA.gain.value = 0.2; dH.gain.value = 0.0007;
    lfoD.connect(dD); dD.connect(drum.gain); lfoH.connect(dA); dA.connect(horn.gain); lfoH.connect(dH); dH.connect(dl.delayTime);
    // 16'-dragstången ger mycket botten: den skärs bort så att orgeln inte grumlar basen
    const cut = c.createBiquadFilter(); cut.type = 'highpass'; cut.frequency.value = 160; cut.Q.value = 0.6;
    const shelf = c.createBiquadFilter(); shelf.type = 'lowshelf'; shelf.frequency.value = 320; shelf.gain.value = -4;
    inp.connect(cut); cut.connect(shelf); shelf.connect(drive); drive.connect(lo); drive.connect(hi); lo.connect(drum); drum.connect(out); hi.connect(dl); dl.connect(horn);
    if (c.createStereoPanner) { const pn = c.createStereoPanner(); pn.pan.value = 0.15; dP.gain.value = 0.55; lfoH.connect(dP); dP.connect(pn.pan); horn.connect(pn); pn.connect(out); } else horn.connect(out);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200; lp.Q.value = 0.5; out.connect(lp); lp.connect(this.bus.b);
    const sd = c.createGain(); sd.gain.value = 0.8; lp.connect(sd); sd.connect(this.dSend);
    lfoD.start(); lfoH.start(); return (this.leslie = inp);
  }
  // Hammondorgel: inspelade toner (dragstänger, loopade så att ackordet kan hållas) genom Leslien.
  // Tills de laddats spelas den syntetiska orgeln: dragstänger 16', 8', 5 1/3' och 4' med klick när tangenten går ner.
  organ(freqs, t, dur, vel = 1, layer = 0) {
    const c = this.ctx, les = this.leslieIn();
    // setBfree-orgeln (b3) i första hand, annars FluidR3-orgeln om den laddats som reserv, annars syntes. Tonewheelorgeln har inget anslag:
    // hårda slag tar lagret med slagverk (tredje övertonen, snabb), mjuka det mjukare dragstångsläget
    const set = this.setReady('b3') ? 'b3' : this.hasSet('orgel') ? 'orgel' : null;
    if (set) {
      freqs.forEach((f, i) => this.setNote(set, f, t + i * 0.002, dur, vel * (i ? 0.9 : 1), { gain: ORGAN_GAIN * (set === 'b3' ? 0.6 : 1), rel: 0.03, atk: 0.003, dest: les, split: 0.8, layer }));
    } else {
      const tr = this.transpose ? Math.pow(2, this.transpose / 12) : 1, g = c.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05 * vel, t + 0.004); g.gain.setTargetAtTime(0.0001, t + dur, 0.012);
      g.connect(les);
      for (const f of freqs) [[0.5, 0.55], [1, 1], [1.5, 0.5], [2, 0.42]].forEach(([h, a]) => {
        const o = c.createOscillator(), og = c.createGain(); o.type = 'sine'; o.frequency.value = f * h * tr * (1 + (Math.random() - 0.5) * 0.002); og.gain.value = a;
        o.connect(og); og.connect(g); o.start(t); o.stop(t + dur + 0.1);
      });
    }
    // klick när tangenten slår i kontakterna
    const src = c.createBufferSource(); src.buffer = this.noise; const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 3000; bp.Q.value = 1.2;
    const kg = c.createGain(); kg.gain.setValueAtTime(0.008 * vel, t); kg.gain.setTargetAtTime(0.0001, t + 0.001, 0.003);
    src.connect(bp); bp.connect(kg); kg.connect(les); src.start(t, Math.random()); src.stop(t + 0.03);
  }
  // Rhodes i Suitcase-förstärkare: stereotremolo som vandrar mellan vänster och höger (summan i mono är jämn, så det pumpar inte i en telefon)
  rhodesIn() {
    if (this.rhodesBus) return this.rhodesBus;
    const c = this.ctx, inp = c.createGain(), warm = c.createBiquadFilter(); warm.type = 'highshelf'; warm.frequency.value = 3800; warm.gain.value = -3;
    inp.connect(warm); const lfo = c.createOscillator(); lfo.frequency.value = 4.2;
    const out = c.createGain(); out.connect(this.bus.b); const sd = c.createGain(); sd.gain.value = 0.55; out.connect(sd); sd.connect(this.dSend);
    [-1, 1].forEach((side) => {
      const g = c.createGain(), d = c.createGain(); g.gain.value = 0.62; d.gain.value = 0.3 * side; lfo.connect(d); d.connect(g.gain); warm.connect(g);
      if (c.createStereoPanner) { const pn = c.createStereoPanner(); pn.pan.value = 0.65 * side; g.connect(pn); pn.connect(out); } else g.connect(out);
    });
    lfo.start(); return (this.rhodesBus = inp);
  }
  // Wurlitzer EP200 genom sin egen lilla förstärkare: tremolo (amplitud, ca 5,5 Hz) och lite värme
  wurliIn() {
    if (this.wurliBus) return this.wurliBus;
    const c = this.ctx, inp = c.createGain(), body = c.createBiquadFilter(), trem = c.createGain(), lfo = c.createOscillator(), dep = c.createGain();
    body.type = 'peaking'; body.frequency.value = 900; body.Q.value = 0.8; body.gain.value = 2;
    trem.gain.value = 0.85; dep.gain.value = 0.12; lfo.frequency.value = 5.5; lfo.connect(dep); dep.connect(trem.gain);
    inp.connect(body); body.connect(trem); trem.connect(this.bus.b); const sd = c.createGain(); sd.gain.value = 0.5; trem.connect(sd); sd.connect(this.dSend);
    lfo.start(); return (this.wurliBus = inp);
  }
  // blåssektion (soul, funk, afrobeat): trumpet överst, tenorsax i mitten och trombon en oktav under trumpeten, korta stötar.
  // Barytonsaxen (Bear Sax) lägger grundtonen i botten när den laddats; hårda slag får ibland growl.
  horns(freqs, t, dur, vel = 1, hit = 0.8) {
    if (!['trumpet', 'trombon', 'sax'].every((k) => this.setReady(k))) return false;
    const ms = freqs.map((f) => 69 + 12 * Math.log2(f / 440)).sort((a, b) => a - b), hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
    let top = ms[ms.length - 1]; while (top < 66) top += 12; while (top > 81) top -= 12;
    let mid = ms[Math.max(0, ms.length - 2)]; while (mid >= top - 1) mid -= 12; while (mid < 50) mid += 12;
    let low = top - 12; while (low > 64) low -= 12; while (low < 41) low += 12;
    const d = Math.min(dur, 0.6), o = { rel: 0.05, send: 0.55, dest: this.bus.b };
    this.setNote('trumpet', hz(top), t, d, vel, { ...o, gain: HORN_GAIN, pan: 0.22 });
    this.setNote('sax', hz(mid), t + 0.006, d, vel, { ...o, gain: HORN_GAIN * 0.9, pan: -0.24 });
    this.setNote('trombon', hz(low), t + 0.01, d, vel, { ...o, gain: HORN_GAIN * 0.85, pan: 0.04 });
    if (this.setReady('barisax')) this.bari(hz(this.bariMidi(ms[0])), t + 0.004, d, vel, hit, -0.08, 0.8);
    return true;
  }
  // grundtonen i barytonsaxens bästa läge (D2–C#3)
  bariMidi(m) { while (m > 49) m -= 12; while (m < 38) m += 12; return m; }
  bari(f, t, d, vel, hit, pan = -0.1, g = 1) {
    const growl = hit >= 0.84 && Math.random() < 0.35 && this.sets.barisax.some((x) => x.L === 3);
    return this.setNote('barisax', f, t, Math.min(d, 0.55), vel, { gain: HORN_GAIN * 0.95 * g, rel: 0.06, send: 0.45, pan, dest: this.bus.b, layer: growl ? 3 : hit >= 0.66 ? 2 : 1 });
  }
  // Sax: tenorsax (MTG Solo Sax, långa loopade toner, eller VCSL-staccato för korta stötar) med barytonsax (Bear Sax) i botten
  saxes(freqs, t, dur, vel = 1, hit = 0.8, held = false) {
    if (!this.setReady('barisax') || !(held ? this.setReady('tenorsax') : this.setReady('sax'))) return false;
    const ms = freqs.map((f) => 69 + 12 * Math.log2(f / 440)).sort((a, b) => a - b), hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
    let top = ms[ms.length - 1]; while (top < 58) top += 12; while (top > 70) top -= 12;
    const L = hit >= 0.66 ? 2 : 1;
    if (held) this.setNote('tenorsax', hz(top), t, Math.max(0.12, dur), vel, { gain: HORN_GAIN * 0.9, rel: 0.12, atk: 0.012, send: 0.5, pan: 0.18, dest: this.bus.b, layer: L });
    else this.setNote('sax', hz(top), t, Math.min(dur, 0.6), vel, { gain: HORN_GAIN, rel: 0.05, send: 0.5, pan: 0.18, dest: this.bus.b });
    this.bari(hz(this.bariMidi(ms[0])), t + 0.005, held ? Math.min(dur, 0.5) : dur, vel, hit, -0.16);
    return true;
  }
  band(style, step, t, sd, root, key, bar = 0) {
    this.activeAt = performance.now();
    // 'song' = låtens eget band (Originalet); där groovemotorn inte används spelas låtens gamla stilkomp
    if (style === 'song') style = this.songFallback || 'folk';
    // ett eget komp från Beatstudion: groovemotorn sköter swing, mikrotiming och fills, med låtens ackord
    if (style && style.startsWith('beat:')) { const b = MY_BEATS.find((x) => x.id === style.slice(5)); if (b) { this.kit = b.kit || 'riktig'; this.grSt = this.grSt || {}; for (const k of [0, 1]) grooveStep(b, step * 2 + k, t + k * (sd / 2), sd / 2, { root, key, bar, E: this, st: this.grSt }); } return; }
    const r = root, fifth = r * 1.4983, oct = r * 2;
    // Låtkompen spelas med riktiga inspelade trummor, en varm bas och lite mänsklig ojämnhet, så att det känns som ett band
    const hum = (dt = 0.007) => t + Math.random() * dt, vv = (a, j = 0.16) => a * (1 - j / 2 + Math.random() * j);
    // energi: versen lite lugnare, refrängen lite starkare. Första takten: bara bastrumma, sedan kommer bandet in
    const E = this.energy || 1, intro = this.sinceStart === 0;
    const D = (kind, vel, ch = '', dt = 0) => { if (intro && kind !== 'kick') return; this.drum(kind, hum() + dt, vv(vel * E * (intro ? 0.7 : 1)), ch, 'riktig'); };
    const fill = bar % 4 === 3 && !intro, tri = this.triad(key, r);
    if (this.meter === 3) { // valstakt: BOM-tjack-tjack, basen på ettan och en kvint på trean
      D('hat', step % 2 ? 0.32 : 0.5, 'luftig');
      if (step === 0) { D('kick', 0.85, 'djup'); this.bassAs(r, t, sd * 1.8, 0.85, 'mjuk'); }
      if (step === 2 || step === 4) D(E >= 1.1 ? 'snare' : 'rim', 0.42);
      if (step === 4) this.bassAs(fifth, t, sd * 1.4, 0.6, 'mjuk');
      if (fill && step === 5) D('tom', 0.4);
      return;
    }
    if (style === 'reggae') { // One Drop: allt landar på 3, orgeln studsar på &
      D('hat', step % 2 ? 0.7 : 0.38, 'luftig');
      if (step === 4) { D('kick', 1.05, 'djup'); D('rim', 0.95); }
      if (step === 7 && bar % 2 === 1) D('ohat', 0.3, 'tight');
      if (fill && step === 7) { D('snare', 0.45); D('snare', 0.6, '', sd / 2); }
      if (step === 0) this.bassAs(r, t, sd * 1.7, 0.8, 'dub');
      if (step === 3) this.bassAs(fifth, t, sd * 0.7, 0.68, 'dub');
      if (step === 4) this.bassAs(r, t, sd * 1.5, 0.8, 'dub');
      if (step === 6) this.bassAs(oct, t, sd * 0.75, 0.64, 'dub');
      if (tri && step % 2) { this.organ(tri, hum(), sd * 0.42, 0.9); this.organ(tri, hum() + sd / 2, sd * 0.3, 0.45); }
    } else if (style === 'steppers') { // Steppers: bastrumma på varje slag
      D('hat', step % 2 ? 0.75 : 0.4, step === 7 ? 'luftig' : '');
      if (step === 7) D('ohat', 0.28, 'tight');
      if (step % 2 === 0) D('kick', 0.95, 'tight');
      if (step === 4) D('rim', 0.95);
      if (fill && step === 6) { D('snare', 0.5); D('snare', 0.65, '', sd / 2); }
      if (step === 0 || step === 2 || step === 4) this.bassAs(r, t, sd * 0.85, 0.9, 'dub');
      if (step === 6) this.bassAs(oct, t, sd * 0.85, 0.8, 'dub');
      if (step === 7) this.bassAs(fifth, t, sd * 0.6, 0.7, 'dub');
      if (tri && step % 2) this.organ(tri, hum(), sd * 0.4, 0.8);
    } else if (style === 'acoustic') { // akustiskt: shaker, borste och kontrabas (väljs bara om du vill ha shakern)
      D('shaker', step % 2 ? 0.4 : 0.7);
      if (step === 0) D('kick', 0.9, 'djup');
      if (step === 5) D('kick', 0.55, 'djup');
      if (step === 2 || step === 6) D('snare', 0.8, 'borste');
      if (fill && step === 7) { D('tom', 0.55, 'hog'); D('tom', 0.65, '', sd / 2); }
      if (step === 0 && bar % 4 === 0) D('ride', 0.22, 'klocka');
      if (step === 0) this.bassAs(r, t, sd * 2, 0.9, 'akustisk');
      if (step === 3) this.bassAs(oct, t, sd * 0.8, 0.7, 'akustisk');
      if (step === 4) this.bassAs(r, t, sd * 1.7, 0.85, 'akustisk');
      if (step === 7) this.bassAs(fifth, t, sd * 0.8, 0.7, 'akustisk');
    } else if (style === 'folk') { // lägereld/visa: mjuk bastrumma och kantslag på 2 och 4. Inga borstar eller hi-hat som skallrar
      if (step === 0) D('kick', 0.8, 'djup');
      if (step === 4) D('kick', 0.55, 'djup');
      if (step === 2 || step === 6) D('rim', 0.42);
      if (fill && step === 7) D('tom', 0.4);
      if (step === 0) this.bassAs(r, t, sd * 3.5, 0.85, 'mjuk');
      if (step === 4) this.bassAs(bar % 2 ? fifth : r, t, sd * 3.5, 0.75, 'mjuk');
    } else if (style === 'piano') { // pianoballad (Let It Be, Imagine): pianot bär låten, trummorna kommer först i refrängen
      const lowR = (() => { let f = r; while (f < 98) f *= 2; return f; })();
      if (this.extras && tri && step % 2 === 0) tri.forEach((f, i) => this.setNote('flygel', f, hum(0.012), sd * 2.1, (step === 0 ? 0.95 : 0.7) * (i ? 0.85 : 1) * E, { gain: 0.16, rel: 0.12, pan: 0.18, send: 0.5 }));
      if (this.extras && (step === 0 || step === 4)) { this.setNote('flygel', lowR, t, sd * 4.1, 0.85 * E, { gain: 0.2, rel: 0.15, pan: 0.1 }); this.setNote('flygel', lowR / 2, t, sd * 4.1, 0.6 * E, { gain: 0.2, rel: 0.15, pan: 0.1 }); }
      if (step === 0) this.bassAs(r, t, sd * 3.8, 0.75, 'mjuk');
      if (E >= 1 || !this.extras) { if (step === 0) D('kick', 0.7, 'djup'); if (step === 4) D(this.extras ? 'snare' : 'rim', 0.5); if (fill && step === 7) D('tom', 0.45); }
    } else if (style === 'country') { // country och visa: boom-chick med kontrabas på 1 och 3, kantslag på 2 och 4, inga skallror
      if (step === 0) D('kick', 0.7, 'tight');
      if (step === 4) D('kick', 0.45, 'tight');
      if (step === 2 || step === 6) D('rim', 0.5);
      if (fill && step === 7) D('snare', 0.4);
      // kontrabasen en oktav upp: tydligare i en telefon och mindre mull
      if (step === 0) this.bassAs(oct, t, sd * 1.8, 0.75, 'akustisk');
      if (step === 4) this.bassAs(bar % 2 ? fifth * 2 : r * 1.498, t, sd * 1.8, 0.65, 'akustisk');
      if (step === 6 && bar % 2) this.bassAs(fifth * 2.245, t, sd * 0.9, 0.55, 'akustisk');
    } else if (style === 'solo') { // bara gitarren, som originalet. I refrängen en mjuk kontrabas under
      if (E > 1 && step === 0) this.bassAs(r, t, sd * 6, 0.6, 'akustisk');
    } else if (style === 'strings') { // Viva la Vida: korta stråkackord och trumslag på varje taktslag
      if (step % 2 === 0) {
        D('kick', step === 0 ? 0.95 : 0.75, 'djup');
        if (this.extras && tri) tri.forEach((f) => this.setNote('violin', f * 2, hum(0.01), sd * 0.8, (step === 0 ? 1 : 0.8) * E, { gain: 0.11, rel: 0.05, pan: 0.3, send: 0.6 }));
        if (this.extras) this.setNote('cello', r * 2, t, sd * 0.85, 0.9 * E, { gain: 0.22, rel: 0.05, pan: -0.25, send: 0.4 });
      }
      if (step === 4 && E >= 1) D('snare', 0.55);
      if (step === 0 || step === 4) this.bassAs(r, t, sd * 1.8, 0.8, 'mjuk');
    } else if (style === 'gospel') { // som Dylans Knockin': lugn trummis, bas, harmonium som håller ackorden, inga skallror
      if (step === 0) D('kick', 0.85, 'djup');
      if (step === 5 && bar % 2) D('kick', 0.35, 'djup');
      if (step === 2 || step === 6) D('snare', 0.62);
      if (fill && step === 6) D('tom', 0.5, 'hog');
      if (fill && step === 7) D('tom', 0.6);
      if (step === 0) this.bassAs(r, t, sd * 3.6, 0.85, 'mjuk');
      if (step === 4) this.bassAs(bar % 2 ? fifth : r, t, sd * 3.6, 0.75, 'mjuk');
      if (step === 0) this.harmonium(key, r, t, sd * 8.2);
      else if (step === 4 && this.harm && this.harm.key !== key) this.harmonium(key, r, t, sd * 4.2);
    } else if (style === 'ballad') { // ballad: luftigt, kantslag på 3, långa bastoner
      if (step === 0) D('kick', 0.7, 'djup');
      if (step === 4) D('rim', 0.55);
      if (step === 6 && bar % 2) D('kick', 0.4, 'djup');
      if (step === 0 && bar % 4 === 0) D('ride', 0.18, 'klocka');
      if (step % 2 === 1) D('hat', 0.18, 'tight');
      if (step === 0) this.bassAs(r, t, sd * 7.5, 0.75, 'mjuk');
    } else if (style === 'rock') { // rock: hi-hat på åttondelar, virvel på 2 och 4, åttondelsbas
      D('hat', step % 2 ? 0.26 : 0.46);
      if (step === 0 || step === 4 || (step === 5 && bar % 2)) D('kick', 1, 'snartig');
      if (step === 2 || step === 6) D('snare', 0.95);
      if (step === 0 && bar % 4 === 0) D('crash', 0.5);
      if (fill && step >= 6) { D('tom', 0.7, 'hog'); D('tom', 0.75, 'lag', sd / 2); }
      this.bassAs(step === 7 ? fifth : r, t, sd * 0.85, step % 2 ? 0.65 : 0.85, 'mjuk');
    } else if (style === 'pop') { // pop: tight trumma, handklapp på 2 och 4, studsig bas
      D('hat', step % 2 ? 0.36 : 0.22, 'tight');
      if (step === 0 || step === 3 || step === 4) D('kick', step === 3 ? 0.7 : 0.95, 'tight');
      if (step === 2 || step === 6) { D('snare', 0.8, 'tight'); D('clap', 0.45); }
      if (step === 7 && bar % 2) D('ohat', 0.35, 'tight');
      if (step === 0) this.bassAs(r, t, sd * 1.6, 0.85, 'mjuk');
      if (step === 3) this.bassAs(r, t, sd * 0.8, 0.7, 'mjuk');
      if (step === 4) this.bassAs(r, t, sd * 1.6, 0.8, 'mjuk');
      if (step === 6) this.bassAs(oct, t, sd * 0.8, 0.65, 'mjuk');
    } else if (style === 'soul') { // soul (Stand By Me): basgång som går uppåt i varje takt, kantslag som en klav på 2 och 4
      if (step === 0) D('kick', 0.8, 'djup');
      if (step === 5) D('kick', 0.45, 'djup');
      if (step === 2 || step === 6) D('rim', 0.55);
      if (step === 0) this.bassAs(r, t, sd * 1.4, 0.9, 'mjuk');
      if (step === 3) this.bassAs(r, t, sd * 0.9, 0.7, 'mjuk');
      if (step === 4) this.bassAs(fifth, t, sd * 1.4, 0.8, 'mjuk');
      if (step === 6) this.bassAs(r * 1.6818, t, sd * 0.9, 0.75, 'mjuk');
      if (step === 7) this.bassAs(fifth, t, sd * 0.9, 0.65, 'mjuk');
    } else if (style === 'click') {
      if (step % 2 === 0) this.click(t, step === 0);
    }
  }
  // precis schemaläggning med AudioContext-klockan (ingen setInterval-glidning)
  start(prog) {
    this.energy = 1; this.sinceStart = null;
    this.init(); this.stop(); this.prog = prog; this.meter = (prog.meter && prog.meter()) || 4; this.spb = this.meter * 2;
    this.step = 0; this.bar = prog.countIn() ? -1 : 0; this.next = this.ctx.currentTime + 0.08;
    this.timer = setInterval(() => this.tick(), 25); this.tick();
    if (typeof ngBg !== 'undefined') ngBg.start();
  }
  tick() {
    const c = this.ctx, p = this.prog; if (!p) return;
    // med skärmen släckt körs timern sällan, så då läggs ljudet ut några sekunder i förväg
    const hidden = typeof document !== 'undefined' && document.hidden, ahead = hidden ? 3 : 0.25; // marginal om skärmen hackar till
    if (hidden && this.queue.length > 200) this.queue = this.queue.filter((q) => q.t > c.currentTime - 0.5);
    while (this.next < c.currentTime + ahead) {
      const sd = 60 / p.bpm() / 2; let t = this.next;
      if (this.step % 2 === 1) t += sd * p.swing();
      if (this.bar < 0) { if (this.step % 2 === 0) this.click(t, this.step === 0); }
      else p.onStep(this.step, this.bar, t, sd);
      this.queue.push({ t, type: 'step', step: this.step, bar: this.bar });
      this.log.push({ t, step: this.step, bar: this.bar, sd }); if (this.log.length > 40) this.log.shift();
      this.next += sd;
      if (++this.step >= (this.spb || 8)) { this.step = 0; this.bar++; }
    }
  }
  stop() { clearInterval(this.timer); this.timer = null; this.prog = null; this.meter = 4; this.spb = 8; this.queue = []; this.log = []; if (typeof ngBg !== 'undefined') ngBg.stop(); }
  flush() {
    if (!this.ctx || !this.queue.length) return;
    const now = this.ctx.currentTime - this.lat(), due = [], keep = [];
    for (const q of this.queue) (q.t <= now ? due : keep).push(q);
    this.queue = keep;
    for (const q of due) this.onVisual && this.onVisual(q);
  }
  setMine(on) { this.mine = on; try { localStorage.setItem('ng-mine', on ? '1' : '0'); } catch (e) {} if (on) this.loadMine(); }
  setExtras(on) { this.extras = on; try { localStorage.setItem('ng-extras', on ? '1' : '0'); } catch (e) {} }
  setMix(k, v) { this.mix[k] = v; if (this.bus) this.bus[k].gain.setTargetAtTime(v, this.ctx.currentTime, 0.03); }
  setMuted(m) { this.muted = m; if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.02); }
  now() { this.init(); return this.ctx.currentTime + 0.01; }
  playChord(frets, dir = 'D') { this.strum(frets, this.now(), dir); }
}
const engine = new Engine();

