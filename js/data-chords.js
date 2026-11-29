/* ---------------------------------------------------------------- data */
const STRINGS = [
  { n: 6, note: 'E', freq: 82.41, wound: true, th: 4.4 },
  { n: 5, note: 'A', freq: 110.0, wound: true, th: 3.7 },
  { n: 4, note: 'D', freq: 146.83, wound: true, th: 3.0 },
  { n: 3, note: 'G', freq: 196.0, wound: false, th: 2.7 },
  { n: 2, note: 'B', freq: 246.94, wound: false, th: 2.2 },
  { n: 1, note: 'e', freq: 329.63, wound: false, th: 1.8 },
];
const fq = (base, fret) => base * Math.pow(2, fret / 12);
const STRING_LIST = STRINGS;

const FINGERS = {
  1: { name: 'Pekfinger', c: 'var(--f1)' },
  2: { name: 'Långfinger', c: 'var(--f2)' },
  3: { name: 'Ringfinger', c: 'var(--f3)' },
  4: { name: 'Lillfinger', c: 'var(--f4)' },
};

const CHORD_DB = {
  C: { name: 'C', fullName: 'C-dur', description: 'Runda fingrarna så att de öppna strängarna kan klinga fritt.',
    standard: { frets: [-1, 3, 2, 0, 1, 0], fingers: [0, 3, 2, 0, 1, 0] },
    easy: { frets: [-1, -1, 2, 0, 1, 0], fingers: [0, 0, 2, 0, 1, 0], note: 'Utan ringfinger, 4 strängar' } },
  D: { name: 'D', fullName: 'D-dur', description: 'En liten triangel på de tre tunnaste strängarna. Slå inte an de två tjockaste.',
    standard: { frets: [-1, -1, 0, 2, 3, 2], fingers: [0, 0, 0, 1, 3, 2] },
    easy: { frets: [-1, -1, 0, 2, 3, 0], fingers: [0, 0, 0, 1, 3, 0], note: 'Öppen 1:a sträng (Dsus2)' } },
  E: { name: 'E', fullName: 'E-dur', description: 'Samma form som Am, flyttad en sträng uppåt. Slå an alla sex strängar.',
    standard: { frets: [0, 2, 2, 1, 0, 0], fingers: [0, 2, 3, 1, 0, 0] },
    easy: { frets: [0, 2, 2, 1, 0, 0], fingers: [0, 2, 3, 1, 0, 0], note: 'Redan ett enkelt grepp' } },
  F: { name: 'F', fullName: 'F-dur (litet barré)', description: 'Pekfingret trycker ner både 1:a och 2:a strängen på första bandet.',
    standard: { frets: [-1, -1, 3, 2, 1, 1], fingers: [0, 0, 3, 2, 1, 1], barre: { fret: 1, from: 4, to: 5, finger: 1 } },
    easy: { frets: [-1, -1, 3, 2, 1, 0], fingers: [0, 0, 3, 2, 1, 0], note: 'Fmaj7 utan barré' } },
  G: { name: 'G', fullName: 'G-dur', description: 'Stort, öppet ackord där alla sex strängar klingar.',
    standard: { frets: [3, 2, 0, 0, 0, 3], fingers: [2, 1, 0, 0, 0, 3] },
    easy: { frets: [-1, -1, 0, 0, 0, 3], fingers: [0, 0, 0, 0, 0, 3], note: 'Enfingers-G, 4 strängar' } },
  A: { name: 'A', fullName: 'A-dur', description: 'Tre fingrar bredvid varandra på andra bandet. Den breda nylonhalsen ger gott om plats.',
    standard: { frets: [-1, 0, 2, 2, 2, 0], fingers: [0, 0, 1, 2, 3, 0] },
    easy: { frets: [-1, 0, 2, 2, 0, 0], fingers: [0, 0, 1, 2, 0, 0], note: 'Två fingrar (Asus2)' } },
  Dm: { name: 'Dm', fullName: 'D-moll', description: 'Mörkt mollackord på de fyra tunnaste strängarna. Passar tung roots-reggae.',
    standard: { frets: [-1, -1, 0, 2, 3, 1], fingers: [0, 0, 0, 2, 3, 1] },
    easy: { frets: [-1, -1, 0, 2, 0, 1], fingers: [0, 0, 0, 2, 0, 1], note: 'Två fingrar (Dm7)' } },
  Em: { name: 'Em', fullName: 'E-moll', description: 'Det enklaste ackordet på gitarr. Två fingrar och alla sex strängar.',
    standard: { frets: [0, 2, 2, 0, 0, 0], fingers: [0, 1, 2, 0, 0, 0] },
    easy: { frets: [0, 2, 0, 0, 0, 0], fingers: [0, 2, 0, 0, 0, 0], note: 'Ett finger (Em7)' } },
  Am: { name: 'Am', fullName: 'A-moll', description: 'Samma form som E-dur, flyttad en sträng nedåt. Varm och lite vemodig.',
    standard: { frets: [-1, 0, 2, 2, 1, 0], fingers: [0, 0, 2, 3, 1, 0] },
    easy: { frets: [-1, -1, 2, 2, 1, 0], fingers: [0, 0, 2, 3, 1, 0], note: 'Bara de 4 tunnaste strängarna' } },
  Cmaj7: { name: 'Cmaj7', fullName: 'C-maj7', description: 'Ett vanligt C där du lyfter bort pekfingret. Mjuk och drömsk klang.',
    standard: { frets: [-1, 3, 2, 0, 0, 0], fingers: [0, 2, 1, 0, 0, 0] },
    easy: { frets: [-1, 3, 2, 0, 0, 0], fingers: [0, 2, 1, 0, 0, 0], note: 'Redan två fingrar' } },
  Dmaj7: { name: 'Dmaj7', fullName: 'D-maj7', description: 'Tre fingrar i rad på andra bandet över de tre tunnaste strängarna.',
    standard: { frets: [-1, -1, 0, 2, 2, 2], fingers: [0, 0, 0, 1, 2, 3] },
    easy: { frets: [-1, -1, 0, 2, 2, 2], fingers: [0, 0, 0, 1, 1, 1], note: 'Lägg pekfingret platt' } },
  Fmaj7: { name: 'Fmaj7', fullName: 'F-maj7', description: 'Trappan 3-2-1-0. Låter fint på nylon och ersätter det svåra F-ackordet.',
    standard: { frets: [-1, -1, 3, 2, 1, 0], fingers: [0, 0, 3, 2, 1, 0] },
    easy: { frets: [-1, -1, 0, 2, 1, 0], fingers: [0, 0, 0, 2, 1, 0], note: 'Två fingrar (Fmaj7/D)' } },
  C7: { name: 'C7', fullName: 'C7', description: 'Ett C-dur där lillfingret läggs till på 3:e strängen. Bluesigt gung.',
    standard: { frets: [-1, 3, 2, 3, 1, 0], fingers: [0, 3, 2, 4, 1, 0] },
    easy: { frets: [-1, -1, 2, 3, 1, 0], fingers: [0, 0, 2, 3, 1, 0], note: 'Utan basstrången' } },
  D7: { name: 'D7', fullName: 'D7', description: 'En omvänd triangel jämfört med D-dur. Pekfingret på band 1 ger spänning.',
    standard: { frets: [-1, -1, 0, 2, 1, 2], fingers: [0, 0, 0, 2, 1, 3] },
    easy: { frets: [-1, -1, 0, 2, 1, 0], fingers: [0, 0, 0, 2, 1, 0], note: 'Två fingrar' } },
  E7: { name: 'E7', fullName: 'E7', description: 'E-dur utan ringfingret. Två fingrar och alla sex strängar.',
    standard: { frets: [0, 2, 0, 1, 0, 0], fingers: [0, 2, 0, 1, 0, 0] },
    easy: { frets: [0, 2, 0, 1, 0, 0], fingers: [0, 2, 0, 1, 0, 0], note: 'Redan två fingrar' } },
  G7: { name: 'G7', fullName: 'G7', description: 'Som G-dur men med pekfingret på första bandet på tunnaste strängen.',
    standard: { frets: [3, 2, 0, 0, 0, 1], fingers: [3, 2, 0, 0, 0, 1] },
    easy: { frets: [-1, -1, 0, 0, 0, 1], fingers: [0, 0, 0, 0, 0, 1], note: 'Enfingers-G7' } },
  A7: { name: 'A7', fullName: 'A7', description: 'Som A-dur men med öppen G-sträng i mitten. Två fingrar.',
    standard: { frets: [-1, 0, 2, 0, 2, 0], fingers: [0, 0, 1, 0, 2, 0] },
    easy: { frets: [-1, 0, 2, 0, 2, 0], fingers: [0, 0, 1, 0, 2, 0], note: 'Två fingrar' } },
  B7: { name: 'B7', fullName: 'B7', description: 'Klassiskt blues- och lägereldsackord utan barré. Leder snyggt till Em.',
    standard: { frets: [-1, 2, 1, 2, 0, 2], fingers: [0, 2, 1, 3, 0, 4] },
    easy: { frets: [-1, 2, 1, 2, 0, -1], fingers: [0, 2, 1, 3, 0, 0], note: 'Utan lillfinger' } },
  F_barre: { name: 'F', fullName: 'F-dur (helt barré)', description: 'Pekfingret som en klämma över alla sex strängar på band 1, med en E-form framför.',
    standard: { frets: [1, 3, 3, 2, 1, 1], fingers: [1, 3, 4, 2, 1, 1], barre: { fret: 1, from: 0, to: 5, finger: 1 } },
    easy: { frets: [-1, -1, 3, 2, 1, 1], fingers: [0, 0, 3, 2, 1, 1], barre: { fret: 1, from: 4, to: 5, finger: 1 }, note: 'Litet barré' } },
  Fm: { name: 'Fm', fullName: 'F-moll (barré)', description: 'F-barré där långfingret lyfts bort. Pekfingret gör jobbet på band 1.',
    standard: { frets: [1, 3, 3, 1, 1, 1], fingers: [1, 3, 4, 1, 1, 1], barre: { fret: 1, from: 0, to: 5, finger: 1 } },
    easy: { frets: [-1, -1, 3, 1, 1, 1], fingers: [0, 0, 3, 1, 1, 1], barre: { fret: 1, from: 3, to: 5, finger: 1 }, note: 'Minibarré, 3 strängar' } },
  Bm: { name: 'Bm', fullName: 'B-moll (barré)', description: 'Viktigt i både pop och reggae. Barré över fem strängar på band 2 med en Am-form framför.',
    standard: { frets: [-1, 2, 4, 4, 3, 2], fingers: [0, 1, 3, 4, 2, 1], barre: { fret: 2, from: 1, to: 5, finger: 1 } },
    easy: { frets: [-1, -1, 4, 4, 3, 2], fingers: [0, 0, 3, 4, 2, 1], note: 'Utan barré, 4 strängar' } },
  B_barre: { name: 'B', fullName: 'B-dur (barré)', description: 'A-formen flyttad två band upp, med pekfingret som barré på band 2.',
    standard: { frets: [-1, 2, 4, 4, 4, 2], fingers: [0, 1, 2, 3, 4, 1], barre: { fret: 2, from: 1, to: 5, finger: 1 } },
    easy: { frets: [-1, -1, 4, 4, 4, 2], fingers: [0, 0, 2, 3, 4, 1], note: '4 strängar' } },
  Gm: { name: 'Gm', fullName: 'G-moll (barré, band 3)', description: 'Ett klassiskt skank-ackord. Samma grepp som Fm, flyttat till band 3.',
    standard: { frets: [3, 5, 5, 3, 3, 3], fingers: [1, 3, 4, 1, 1, 1], barre: { fret: 3, from: 0, to: 5, finger: 1 } },
    easy: { frets: [-1, -1, 5, 3, 3, 3], fingers: [0, 0, 3, 1, 1, 1], barre: { fret: 3, from: 3, to: 5, finger: 1 }, note: 'Reggaetriad på band 3' } },
  Cm: { name: 'Cm', fullName: 'C-moll (barré, band 3)', description: 'Samma form som Bm, flyttad ett band upp.',
    standard: { frets: [-1, 3, 5, 5, 4, 3], fingers: [0, 1, 3, 4, 2, 1], barre: { fret: 3, from: 1, to: 5, finger: 1 } },
    easy: { frets: [-1, -1, 5, 5, 4, 3], fingers: [0, 0, 3, 4, 2, 1], note: 'Utan barré' } },
};
// Rockgrepp: ring- och lillfinger ligger som ankare på band 3 (2:a och 1:a strängen)
Object.assign(CHORD_DB, {
  Em7: { name: 'Em7', fullName: 'Em7 (Wonderwall-grepp)', description: 'Em med ring- och lillfingret på band 3. De två fingrarna är ankaret i alla rockgreppen.',
    standard: { frets: [0, 2, 2, 0, 3, 3], fingers: [0, 1, 2, 0, 3, 4] },
    easy: { frets: [0, 2, 2, 0, 0, 0], fingers: [0, 1, 2, 0, 0, 0], note: 'Vanligt Em, utan ankare' } },
  G_rock: { name: 'G', fullName: 'G-dur (rockgrepp)', description: 'G med fyra fingrar. Ankaret på band 3 gör bytet till Em7, Cadd9 och Dsus4 nästan gratis.',
    standard: { frets: [3, 2, 0, 0, 3, 3], fingers: [2, 1, 0, 0, 3, 4] },
    easy: { frets: [3, 2, 0, 0, 0, 3], fingers: [2, 1, 0, 0, 0, 3], note: 'Vanligt G' } },
  Dsus4: { name: 'Dsus4', fullName: 'Dsus4', description: 'Pekfingret på 3:e strängen band 2, ankaret på band 3. Slå inte an de två tjockaste.',
    standard: { frets: [-1, -1, 0, 2, 3, 3], fingers: [0, 0, 0, 1, 3, 4] },
    easy: { frets: [-1, -1, 0, 2, 3, 3], fingers: [0, 0, 0, 1, 3, 4], note: 'Redan enkelt: 3 fingrar' } },
  A7sus4: { name: 'A7sus4', fullName: 'A7sus4', description: 'Långfingret på 4:e strängen band 2, ankaret på band 3. Öppen A-sträng i basen.',
    standard: { frets: [-1, 0, 2, 0, 3, 3], fingers: [0, 0, 2, 0, 3, 4] },
    easy: { frets: [-1, 0, 2, 0, 3, 3], fingers: [0, 0, 2, 0, 3, 4], note: 'Redan enkelt: 3 fingrar' } },
  Cadd9: { name: 'Cadd9', fullName: 'Cadd9', description: 'Som G-greppet men pek- och långfingret flyttar ner en sträng var.',
    standard: { frets: [-1, 3, 2, 0, 3, 3], fingers: [0, 2, 1, 0, 3, 4] },
    easy: { frets: [-1, 3, 2, 0, 3, 3], fingers: [0, 2, 1, 0, 3, 4], note: 'Inget lättare grepp, men ankaret hjälper' } },
});
// Fler grepp som ofta finns i riktiga låtar
Object.assign(CHORD_DB, {
  Am7: { name: 'Am7', fullName: 'A-moll 7', description: 'Am utan ringfingret. Mjukt och lite jazzigt.',
    standard: { frets: [-1, 0, 2, 0, 1, 0], fingers: [0, 0, 2, 0, 1, 0] }, easy: { frets: [-1, 0, 2, 0, 1, 0], fingers: [0, 0, 2, 0, 1, 0], note: 'Redan två fingrar' } },
  Dm7: { name: 'Dm7', fullName: 'D-moll 7', description: 'Pekfingret ligger platt över de två tunnaste strängarna på band 1.',
    standard: { frets: [-1, -1, 0, 2, 1, 1], fingers: [0, 0, 0, 2, 1, 1], barre: { fret: 1, from: 4, to: 5, finger: 1 } }, easy: { frets: [-1, -1, 0, 2, 1, 1], fingers: [0, 0, 0, 2, 1, 1], barre: { fret: 1, from: 4, to: 5, finger: 1 }, note: 'Litet barré, två strängar' } },
  Gmaj7: { name: 'Gmaj7', fullName: 'G-maj7', description: 'Som G men med pekfingret på band 2 på tunnaste strängen. Drömsk klang.',
    standard: { frets: [3, 2, 0, 0, 0, 2], fingers: [3, 2, 0, 0, 0, 1] }, easy: { frets: [-1, -1, 0, 0, 0, 2], fingers: [0, 0, 0, 0, 0, 1], note: 'Ett finger' } },
  Asus2: { name: 'Asus2', fullName: 'A-sus2', description: 'A-dur utan tersen: två fingrar på band 2 och öppen B-sträng.',
    standard: { frets: [-1, 0, 2, 2, 0, 0], fingers: [0, 0, 1, 2, 0, 0] }, easy: { frets: [-1, 0, 2, 2, 0, 0], fingers: [0, 0, 1, 2, 0, 0], note: 'Redan två fingrar' } },
  Asus4: { name: 'Asus4', fullName: 'A-sus4', description: 'A-dur med ringfingret på band 3 på B-strängen. Löses ofta upp till A.',
    standard: { frets: [-1, 0, 2, 2, 3, 0], fingers: [0, 0, 1, 2, 3, 0] }, easy: { frets: [-1, 0, 2, 2, 3, 0], fingers: [0, 0, 1, 2, 3, 0], note: 'Tre fingrar' } },
  Dsus2: { name: 'Dsus2', fullName: 'D-sus2', description: 'D-dur med öppen tunnaste sträng. Luftigt och lätt.',
    standard: { frets: [-1, -1, 0, 2, 3, 0], fingers: [0, 0, 0, 1, 3, 0] }, easy: { frets: [-1, -1, 0, 2, 3, 0], fingers: [0, 0, 0, 1, 3, 0], note: 'Två fingrar' } },
  Esus4: { name: 'Esus4', fullName: 'E-sus4', description: 'E-dur där lillfingret läggs till på G-strängen band 2.',
    standard: { frets: [0, 2, 2, 2, 0, 0], fingers: [0, 2, 3, 4, 0, 0] }, easy: { frets: [0, 2, 2, 0, 0, 0], fingers: [0, 2, 3, 0, 0, 0], note: 'Som Em, två fingrar' } },
  Bm7: { name: 'Bm7', fullName: 'B-moll 7', description: 'Ett Bm utan barré. Bra ersättning när Bm känns svårt.',
    standard: { frets: [-1, 2, 0, 2, 0, 2], fingers: [0, 1, 0, 2, 0, 3] }, easy: { frets: [-1, 2, 0, 2, 0, 2], fingers: [0, 1, 0, 2, 0, 3], note: 'Utan barré' } },
  'F#m': { name: 'F#m', fullName: 'F#-moll (barré, band 2)', description: 'Samma grepp som Fm, flyttat ett band upp.',
    standard: { frets: [2, 4, 4, 2, 2, 2], fingers: [1, 3, 4, 1, 1, 1], barre: { fret: 2, from: 0, to: 5, finger: 1 } }, easy: { frets: [-1, -1, 4, 2, 2, 2], fingers: [0, 0, 3, 1, 1, 1], barre: { fret: 2, from: 3, to: 5, finger: 1 }, note: 'Minibarré, 3 strängar' } },
  'C#m': { name: 'C#m', fullName: 'C#-moll (barré, band 4)', description: 'Am-formen flyttad till band 4 med pekfingret som barré.',
    standard: { frets: [-1, 4, 6, 6, 5, 4], fingers: [0, 1, 3, 4, 2, 1], barre: { fret: 4, from: 1, to: 5, finger: 1 } }, easy: { frets: [-1, -1, 6, 6, 5, 4], fingers: [0, 0, 3, 4, 2, 1], note: 'Utan barré, 4 strängar' } },
  'D/F#': { name: 'D/F#', fullName: 'D-dur med F# i basen', description: 'Vanligt D-grepp, och tummen (eller långfingret) tar band 2 på tjockaste strängen. Hoppa över A-strängen.',
    standard: { frets: [2, -1, 0, 2, 3, 2], fingers: [2, 0, 0, 1, 4, 3] }, easy: { frets: [-1, -1, 0, 2, 3, 2], fingers: [0, 0, 0, 1, 3, 2], note: 'Vanligt D utan basen' } },
  Bb: { name: 'Bb', fullName: 'Bb-dur (barré, band 1)', description: 'A-formen flyttad till band 1 med pekfingret som barré.',
    standard: { frets: [-1, 1, 3, 3, 3, 1], fingers: [0, 1, 2, 3, 4, 1], barre: { fret: 1, from: 1, to: 5, finger: 1 } }, easy: { frets: [-1, -1, 3, 3, 3, 1], fingers: [0, 0, 2, 3, 4, 1], note: '4 strängar' } },
});
// Ackord med annan bas (slash) och fler färger, så att låtarna kan ha originalets ackord
Object.assign(CHORD_DB, {
  F7: { name: 'F7', fullName: 'F7 (barré)', description: 'F-barré där lillfingret lyfts bort, så att pekfingret tar Eb på G-strängen.',
    standard: { frets: [1, 3, 1, 2, 1, 1], fingers: [1, 3, 1, 2, 1, 1], barre: { fret: 1, from: 0, to: 5, finger: 1 } }, easy: { frets: [-1, -1, 1, 2, 1, 1], fingers: [0, 0, 1, 2, 1, 1], barre: { fret: 1, from: 2, to: 5, finger: 1 }, note: 'Bara fyra strängar' } },
  Eb: { name: 'Eb', fullName: 'Eb-dur (barré, band 6)', description: 'A-formen flyttad till band 6.',
    standard: { frets: [-1, 6, 8, 8, 8, 6], fingers: [0, 1, 2, 3, 4, 1], barre: { fret: 6, from: 1, to: 5, finger: 1 } }, easy: { frets: [-1, -1, 1, 3, 4, 3], fingers: [0, 0, 1, 2, 4, 3], note: 'Fyra strängar nere vid band 1–4' } },
  'Bb/A': { name: 'Bb/A', fullName: 'Bb med A i basen', description: 'Bb där basen går ner ett halvt steg till öppen A-sträng.',
    standard: { frets: [-1, 0, 3, 3, 3, 1], fingers: [0, 0, 2, 3, 4, 1] }, easy: { frets: [-1, 0, 3, 3, 3, -1], fingers: [0, 0, 1, 1, 1, 0], note: 'Pekfingret över tre strängar' } },
  'Bb/F': { name: 'Bb/F', fullName: 'Bb med F i basen', description: 'Bb-barré där tjockaste strängen också tas på band 1.',
    standard: { frets: [1, 1, 3, 3, 3, 1], fingers: [1, 1, 2, 3, 4, 1], barre: { fret: 1, from: 0, to: 5, finger: 1 } }, easy: { frets: [-1, -1, 3, 3, 3, 1], fingers: [0, 0, 2, 3, 4, 1], note: 'Fyra strängar' } },
  'C/E': { name: 'C/E', fullName: 'C med E i basen', description: 'Vanligt C, men slå an från öppen E-sträng.',
    standard: { frets: [0, 3, 2, 0, 1, 0], fingers: [0, 3, 2, 0, 1, 0] }, easy: { frets: [0, 3, 2, 0, 1, 0], fingers: [0, 3, 2, 0, 1, 0], note: 'Redan enkelt' } },
  'C/G': { name: 'C/G', fullName: 'C med G i basen', description: 'C där ringfingret flyttar till band 3 på tjockaste strängen och lillfingret tar A-strängen.',
    standard: { frets: [3, 3, 2, 0, 1, 0], fingers: [3, 4, 2, 0, 1, 0] }, easy: { frets: [-1, 3, 2, 0, 1, 0], fingers: [0, 3, 2, 0, 1, 0], note: 'Vanligt C' } },
  'A/G#': { name: 'A/G#', fullName: 'A med G# i basen', description: 'A-dur med lillfingret på band 4 på tjockaste strängen. Basen kliver ner från A mot F#m.',
    standard: { frets: [4, -1, 2, 2, 2, 0], fingers: [4, 0, 1, 2, 3, 0] }, easy: { frets: [-1, 0, 2, 2, 2, 0], fingers: [0, 0, 1, 2, 3, 0], note: 'Vanligt A' } },
  Em6: { name: 'Em6', fullName: 'E-moll 6', description: 'Em där ringfingret tar band 2 på B-strängen. Ger det sorgsna, nedåtgående draget i Eleanor Rigby.',
    standard: { frets: [0, 2, 2, 0, 2, 0], fingers: [0, 1, 2, 0, 3, 0] }, easy: { frets: [0, 2, 2, 0, 0, 0], fingers: [0, 2, 3, 0, 0, 0], note: 'Vanligt Em' } },
  'C/B': { name: 'C/B', fullName: 'C med B i basen', description: 'Basen går ner från C till B, på väg till Am.',
    standard: { frets: [-1, 2, 2, 0, 1, 0], fingers: [0, 2, 3, 0, 1, 0] }, easy: { frets: [-1, 2, 2, 0, 1, 0], fingers: [0, 2, 3, 0, 1, 0], note: 'Redan enkelt' } },
  'G/B': { name: 'G/B', fullName: 'G med B i basen', description: 'G med basen på A-strängen band 2. Ett steg på väg ner till Am.',
    standard: { frets: [-1, 2, 0, 0, 0, 3], fingers: [0, 1, 0, 0, 0, 3] }, easy: { frets: [-1, 2, 0, 0, 0, 3], fingers: [0, 1, 0, 0, 0, 3], note: 'Redan enkelt' } },
  'Am/E': { name: 'Am/E', fullName: 'Am med E i basen', description: 'Vanligt Am, men slå an från öppen E-sträng.',
    standard: { frets: [0, 0, 2, 2, 1, 0], fingers: [0, 0, 2, 3, 1, 0] }, easy: { frets: [0, 0, 2, 2, 1, 0], fingers: [0, 0, 2, 3, 1, 0], note: 'Redan enkelt' } },
  'F/C': { name: 'F/C', fullName: 'F med C i basen', description: 'F utan barré, med C i basen på A-strängen band 3.',
    standard: { frets: [-1, 3, 3, 2, 1, 1], fingers: [0, 3, 4, 2, 1, 1], barre: { fret: 1, from: 4, to: 5, finger: 1 } }, easy: { frets: [-1, -1, 3, 2, 1, 1], fingers: [0, 0, 3, 2, 1, 1], barre: { fret: 1, from: 4, to: 5, finger: 1 }, note: 'Fyra strängar' } },
  Am6: { name: 'Am6', fullName: 'A-moll 6', description: 'Am där lillfingret tar band 2 på tunnaste strängen.',
    standard: { frets: [-1, 0, 2, 2, 1, 2], fingers: [0, 0, 2, 3, 1, 4] }, easy: { frets: [-1, 0, 2, 2, 1, 2], fingers: [0, 0, 2, 3, 1, 4], note: 'Redan enkelt' } },
  'Am/G': { name: 'Am/G', fullName: 'Am med G i basen', description: 'Am där ringfingret tar band 3 på tjockaste strängen. Basen går ner C, B, A, G.',
    standard: { frets: [3, 0, 2, 2, 1, 0], fingers: [4, 0, 2, 3, 1, 0] }, easy: { frets: [3, 0, 2, 2, 1, 0], fingers: [4, 0, 2, 3, 1, 0], note: 'Redan enkelt' } },
  Fsus2: { name: 'Fsus2', fullName: 'F-sus2', description: 'F utan barré där G-strängen klingar öppen. Mjukt och luftigt.',
    standard: { frets: [-1, -1, 3, 0, 1, 1], fingers: [0, 0, 3, 0, 1, 1], barre: { fret: 1, from: 4, to: 5, finger: 1 } }, easy: { frets: [-1, -1, 3, 0, 1, 1], fingers: [0, 0, 3, 0, 1, 1], barre: { fret: 1, from: 4, to: 5, finger: 1 }, note: 'Redan enkelt' } },
  'F/G': { name: 'F/G', fullName: 'F med G i basen', description: 'F utan barré, med G i basen på tjockaste strängen band 3.',
    standard: { frets: [3, -1, 3, 2, 1, 1], fingers: [3, 0, 4, 2, 1, 1], barre: { fret: 1, from: 4, to: 5, finger: 1 } }, easy: { frets: [-1, -1, 3, 2, 1, 1], fingers: [0, 0, 3, 2, 1, 1], barre: { fret: 1, from: 4, to: 5, finger: 1 }, note: 'Utan basen' } },
  'D6add9/F#': { name: 'D6add9/F#', fullName: 'D6add9 med F# i basen', description: 'Greppet i A Horse with No Name: band 2 på tjockaste strängen och på G-strängen, resten öppet.',
    standard: { frets: [2, 0, 0, 2, 0, 0], fingers: [1, 0, 0, 2, 0, 0] }, easy: { frets: [2, 0, 0, 2, 0, 0], fingers: [1, 0, 0, 2, 0, 0], note: 'Redan enkelt' } },
});
// grundton för basen tas från ackordets namn (klarar # och b)
const NOTE_SEMI = { C: 8, 'C#': 9, Db: 9, D: 10, 'D#': 11, Eb: 11, E: 0, F: 1, 'F#': 2, Gb: 2, G: 3, 'G#': 4, Ab: 4, A: 5, 'A#': 6, Bb: 6, B: 7 };
for (const k of Object.keys(CHORD_DB)) { const r = (/\/([A-G](#|b)?)$/.exec(CHORD_DB[k].name) || [])[1] || /^[A-G](#|b)?/.exec(CHORD_DB[k].name)[0]; CHORD_DB[k].root = 41.2 * Math.pow(2, NOTE_SEMI[r] / 12); }
const voicing = (k, easy) => (easy ? CHORD_DB[k].easy : CHORD_DB[k].standard);
// Förenklade ackord: låtarna har de riktiga ackorden, och med Förenklat byts svåra ackord mot närmaste lätta (och nybörjargrepp)
const SIMPLER = { Em7: 'Em', G_rock: 'G', Dsus4: 'D', A7sus4: 'A', Cadd9: 'C', Am7: 'Am', Dm7: 'Dm', Gmaj7: 'G', Asus2: 'A', Asus4: 'A', Dsus2: 'D', Esus4: 'E', Bm7: 'Bm',
  'D/F#': 'D', Cmaj7: 'C', Dmaj7: 'D', E7: 'E', A7: 'A', D7: 'D', G7: 'G', C7: 'C', B_barre: 'B7', F: 'Fmaj7', F_barre: 'Fmaj7',
  F7: 'Fmaj7', 'Bb/A': 'Bb', 'Bb/F': 'Bb', 'C/E': 'C', 'C/G': 'C', 'C/B': 'C', 'A/G#': 'A', Em6: 'Em', 'G/B': 'G', 'Am/E': 'Am', 'F/C': 'Fmaj7', Am6: 'Am', 'Am/G': 'Am', Fsus2: 'Fmaj7', 'F/G': 'Fmaj7', 'D6add9/F#': 'D' };
const simpler = (k) => (k && SIMPLER[k] && CHORD_DB[SIMPLER[k]] ? SIMPLER[k] : k);
const CHORD_KEYS = Object.keys(CHORD_DB);
const BARRE_N = CHORD_KEYS.filter((k) => CHORD_DB[k].standard.barre && CHORD_DB[k].standard.barre.to - CHORD_DB[k].standard.barre.from >= 2).length;

const TABLE = [
  { id: 'dur', title: 'Durackord', sub: 'De sex klassiska grundackorden', chords: ['C', 'D', 'E', 'F', 'G', 'A'] },
  { id: 'moll', title: 'Moll och maj7', sub: 'Varma mollackord och drömska maj7-ackord', chords: ['Dm', 'Em', 'Am', 'Cmaj7', 'Dmaj7', 'Fmaj7'] },
  { id: 'sept', title: 'Septimackord', sub: 'Bluesig spänning som leder vidare till nästa ackord', chords: ['C7', 'D7', 'E7', 'G7', 'A7', 'B7'] },
  { id: 'barre', title: 'Barréackord', sub: 'Flyttbara grepp där pekfingret trycker ner flera strängar', chords: ['F_barre', 'Fm', 'Bm', 'B_barre', 'Gm', 'Cm'] },
  { id: 'mer', title: 'Fler öppna ackord', sub: 'Vanliga i låtar: sus-, 7- och maj7-ackord utan barré', chords: ['Am7', 'Dm7', 'Gmaj7', 'Asus2', 'Asus4', 'Dsus2', 'Esus4', 'Bm7'] },
  { id: 'barre2', title: 'Fler barréackord', sub: 'Samma former som ovan, flyttade till andra band', chords: ['F#m', 'C#m', 'Bb'] },
  { id: 'bas', title: 'Ackord med annan bas', sub: 'Snedstrecksackord: ackordet före strecket, basen efter. G/B är ett G med B längst ner. Basen går ofta ett steg i taget mellan två ackord.', chords: ['G/B', 'D/F#', 'C/E', 'C/G', 'C/B', 'Am/G', 'Am/E', 'A/G#', 'F/C', 'F/G', 'Bb/A', 'Bb/F', 'D6add9/F#'] },
  { id: 'farg', title: 'Fler färger', sub: 'Ackord som dyker upp i enstaka låtar, till exempel Eleanor Rigby, Redemption Song och Hey Jude.', chords: ['Em6', 'Am6', 'F7', 'Fsus2', 'Eb'] },
  { id: 'rock', title: 'Rockgrepp', sub: 'Ring- och lillfinger ligger kvar på band 3 i alla fem. Används i Wonderwall och Wish You Were Here.', chords: ['Em7', 'G_rock', 'Dsus4', 'A7sus4', 'Cadd9'] },
];

const P_SKANK = ['-', 'D', '-', 'D', '-', 'D', '-', 'D'];
const P_SKANK_UP = ['-', 'D', '-', 'U', '-', 'D', '-', 'U'];
const P_FOLK = ['D', '-', 'D', 'U', '-', 'U', 'D', 'U'];
const P_BALLAD = ['D', '-', 'D', 'U', 'D', 'U', 'D', 'U'];
const BEATS = ['1', '&', '2', '&', '3', '&', '4', '&'];
// sextondelar: 16 rutor per takt, visas som två rader med åtta
const BEATS16 = ['1', 'e', '&', 'a', '2', 'e', '&', 'a', '3', 'e', '&', 'a', '4', 'e', '&', 'a'];

