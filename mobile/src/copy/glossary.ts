/**
 * Every term the app shows, explained twice: what it is, and why it is on the
 * screen you are looking at.
 *
 * Two halves because one without the other leaves the reader stuck. "A tithi
 * is a lunar day" tells them what the word means and not why the app brought
 * it up; "it decides whether today suits a new start" is useless if they do
 * not know what it is.
 *
 * Bounded by what the app renders — a word on screen with no entry here is a
 * word the reader cannot look up. Phase 2's rules point at these same keys, so
 * each term is written once and reached from wherever it appears.
 */

export interface GlossaryEntry {
  /** What the word means, in one sentence. */
  what: string;
  /** Why the app is showing it to you. */
  why: string;
}

export const GLOSSARY = {
  tithi: {
    what: 'A lunar day: one of thirty steps Chandra takes as it moves away from Surya and back again.',
    why: 'Each step has its own character, so the tithi is the first thing traditional timing looks at when judging a day.',
  },
  nakshatra: {
    what: 'One of twenty-seven segments of the sky, each about thirteen degrees wide, that Chandra passes through in a month.',
    why: 'The nakshatra Chandra is in colours the day, and the one it was in at your birth anchors most of your timing.',
  },
  yoga: {
    what: 'One of twenty-seven combinations of where Surya and Chandra are, counted together.',
    why: 'A few of the twenty-seven are traditionally avoided outright, so it is worth a glance before fixing a date.',
  },
  karana: {
    what: 'A half-tithi: one of eleven names. Seven repeat through the lunar month, and four come once in it.',
    why: 'One of the eleven, Vishti, is widely avoided for anything auspicious, which is the main reason it is shown.',
  },
  dasha: {
    what: 'A period of years governed by one planet, from a cycle of nine that runs for 120 years in all.',
    why: 'It is the clock of the chart: the same birth chart reads differently depending on whose period you are in.',
  },
  mahadasha: {
    what: 'A chapter of life run by one planet, lasting from six to twenty years depending on the planet. Shorter sub-periods, the antardashas, run inside it.',
    why: 'It sets the theme of a long stretch of life, so it is the backdrop everything else is read against.',
  },
  antardasha: {
    what: 'The antardasha is a period inside a mahadasha, usually some months to a few years long.',
    why: 'It narrows the mahadasha down to something you can plan around.',
  },
  pratyantardasha: {
    what: 'The pratyantardasha is a shorter stretch inside an antardasha, usually weeks to a few months long.',
    why: 'It is the finest of the three levels, and the one that lines up with what a given month feels like.',
  },
  ashtakavarga: {
    what: 'A traditional scoring of the chart. Each sign gets points from the seven planets, 337 in all, about 28 a sign.',
    why: 'A sign with more points is read as more helpful to whatever passes through it. The Strengths card uses the scores to name the parts of life with most and least support.',
  },
  bindu: {
    what: 'A point of support a planet gives to a sign, counted on a scale from zero to eight.',
    why: 'Added up across the chart, bindus say which signs are well supported for you, and so how a planet crossing them is likely to behave.',
  },
  benchmark: {
    what: 'The average total: twenty-eight points across the whole chart.',
    why: 'A sign at twenty-eight is ordinary. Comparing against it is what makes a count mean anything.',
  },
  exalted: {
    what: 'A planet in the sign where it is traditionally strongest.',
    why: 'It tells you the planet is giving its best, which matters when its period arrives.',
  },
  ownSign: {
    what: 'A planet in a sign it rules.',
    why: 'It is at home, so what it governs tends to run comfortably.',
  },
  debilitated: {
    what: 'A planet in the sign opposite its strongest, where it is traditionally weakest.',
    why: 'The planet still acts, but against the grain — useful to know before relying on it.',
  },
  combust: {
    what: 'A planet so close to Surya from our view that it is lost in the glare.',
    why: 'What that planet governs is muffled while it lasts, which is often a reason to wait.',
  },
  retrograde: {
    what: 'A planet that appears to move backwards against the stars for a while.',
    why: 'Matters it governs tend to revisit old ground rather than break new, so it affects timing.',
  },
  vargottama: {
    what: 'A planet in the same sign in both the birth chart and the ninth-part chart.',
    why: 'Agreement between the two charts is rare and strengthens whatever that planet stands for.',
  },
  lagna: {
    what: 'The sign rising on the eastern horizon at the moment of birth, also called the ascendant.',
    why: 'Houses are counted from it, so the whole chart is laid out relative to the lagna.',
  },
  house: {
    what: 'One of twelve divisions of the chart, counted from the lagna, each covering a part of life.',
    why: 'A planet is read by the house it sits in, which is how a position becomes a statement about something.',
  },
  aspect: {
    what: 'The influence a planet casts on another sign or planet at a particular distance from it.',
    why: 'It is how planets reach across the chart, so two things far apart can still bear on each other.',
  },
  rahuKaalam: {
    what: 'An inauspicious stretch of about ninety minutes, at a different time each day of the week.',
    why: 'It is traditionally avoided for starting anything new, which is why the app marks it out.',
  },
  gulikaKaalam: {
    what: 'Another daily stretch counted the same way as Rahu Kaalam, from a different part of the day.',
    why: 'Also avoided for beginnings, though it is treated as the mildest of the three.',
  },
  yamaganda: {
    what: 'A third inauspicious daily stretch, again an eighth of the time between sunrise and sunset.',
    why: 'It is traditionally avoided for journeys, and for anything that has to be carried through to a finish.',
  },
  chandrashtama: {
    what: 'A day when Chandra is passing the eighth sign counted from the sign your Chandra was in at birth.',
    why: 'Judgement is traditionally held to be least reliable on these days, so the app says so plainly.',
  },
  taraBala: {
    what: 'The strength of today counted as one of nine stars from your birth nakshatra.',
    why: 'It is the quickest read on whether a particular day is working with you or against you.',
  },
  sadeSati: {
    what: 'Sade Sati means “seven and a half”. It is the roughly seven and a half years Shani takes to pass the sign before the birth Chandra sign, the Chandra sign itself and the sign after it, about two and a half years in each.',
    why: 'Tradition reads it as a time of hard work, slower results and more responsibility, which builds patience. The middle stretch, over the Chandra sign, is held to be the most demanding. It comes round about every 30 years.',
  },
  ashtamaShani: {
    what: 'Ashtama means “eighth”. It is the roughly two and a half years Shani spends in the eighth sign from the birth Chandra sign.',
    why: 'Tradition reads it as a time when plans meet hidden obstacles and progress is slow, so steady routine tends to serve better than big changes. It comes round about every 30 years.',
  },
  kantakaShani: {
    what: 'Kantaka means “thorn”. It is the roughly two and a half years Shani spends in the fourth sign from the birth Chandra sign, or from the rising sign.',
    why: 'Tradition reads it as a time of small, nagging troubles, like a thorn underfoot, felt most at home and in family matters.',
  },
  navamsha: {
    what: 'A chart built by dividing each sign into nine parts, also called D9.',
    why: 'It is the standard second opinion: a planet strong in the birth chart but weak here is not as strong as it looks.',
  },
  d1: {
    what: 'The birth chart itself, with each planet in the sign it actually occupies.',
    why: 'It is the main chart, and the one every other division is compared against.',
  },
  d9: {
    what: 'The ninth-part chart, the same thing as navamsha.',
    why: 'Named this way because it is the ninth division; it is shown next to D1 so the two can be read together.',
  },
  ayanamsa: {
    what: 'The gap between the zodiac measured from the stars and the zodiac measured from the equinox, currently about twenty-four degrees.',
    why: 'Indian astrology uses the star-based zodiac, so this correction is what makes the positions here Indian rather than Western.',
  },
  rashi: {
    what: 'A sign of the zodiac. Said of a person, it usually means their Chandra sign: the sign Chandra was in at birth.',
    why: 'Indian astrology reads much of its timing from the Chandra sign, including the day’s tara and Shani’s long transits.',
  },
  grahaYuddha: {
    what: 'Two of Mangala, Budha, Guru, Shukra and Shani within one degree of each other.',
    why: 'Tradition reads the two as contesting each other, so neither acts as freely as it would alone.',
  },
  pushkara: {
    what: 'Two of the nine parts of each sign that tradition counts as especially good: twenty-four of the 108 in all.',
    why: 'A planet in one is traditionally read as giving better results than its sign alone suggests.',
  },
  maleficYoga: {
    what: 'A yoga that tradition counts as difficult, such as Vyaghata, Vajra or Vyatipata.',
    why: 'Traditional timing avoids these for new beginnings, so the app marks the day when one is running.',
  },
  pada: {
    what: 'A quarter of a nakshatra, about three and a quarter degrees wide.',
    why: 'It is the finest subdivision the app reports, and it is what decides some of the finer judgements.',
  },
  solarDay: {
    what: 'The day as traditional reckoning counts it: from one sunrise to the next, not from midnight.',
    why: 'It is why the app can show you yesterday’s date before dawn, and it is the correct reading.',
  },
  dayLord: {
    what: 'The planet that rules the weekday — Chandra on Monday, Mangala on Tuesday, and so on.',
    why: 'It tilts the day towards what that planet governs, and it is the simplest piece of timing there is.',
  },
  rikta: {
    what: 'The fourth, ninth and fourteenth tithis of each half-month, named for being empty.',
    why: 'They are traditionally avoided for beginnings, so the app flags them rather than leaving you to count.',
  },
  bhadra: {
    what: 'The other name for the karana called Vishti.',
    why: 'Both names are in common use, so the app notes it to save confusion.',
  },
  sunrise: {
    what: 'The moment Surya’s upper edge clears the horizon where you are, adjusted for height above sea level.',
    why: 'The traditional day begins here, and every daily window is measured from it.',
  },
  sunset: {
    what: 'The moment Surya’s upper edge drops below the horizon where you are.',
    why: 'Together with sunrise it fixes the length of the day the inauspicious windows are cut from.',
  },
  ashtakoota: {
    what: 'The set of eight measures compared between two birth charts, worth thirty-six points between them.',
    why: 'It is where the Match score comes from, and each of the eight is shown with its own figure, so the total never stands alone.',
  },
  gunMilan: {
    what: 'The adding up of those eight measures into one total out of thirty-six.',
    why: 'The total is the usual summary of a match, so the app shows it — along with the eight figures behind it, because two pairs on the same total can differ entirely.',
  },
  varna: {
    what: 'A grouping of Chandra’s sign into one of four classes, from the element the sign belongs to.',
    why: 'It is the first of the eight measures, and the only one worth a single point.',
  },
  vashya: {
    what: 'A grouping of Chandra’s sign by the kind of creature the sign stands for — four-footed, human, water-dwelling, wild or insect.',
    why: 'It is the second of the eight measures and asks how readily each of the two accommodates the other.',
  },
  taraKoota: {
    what: 'The count from one person’s birth star to the other’s, read in both directions.',
    why: 'It is the third of the eight measures, and it is scored from both directions because the count from each to the other is not the same.',
  },
  yoni: {
    what: 'The animal assigned to a birth star, one of fourteen.',
    why: 'It is the fourth of the eight measures, and some of the fourteen are traditionally held to sit badly together.',
  },
  grahaMaitri: {
    what: 'The friendship between the two planets that rule the two Chandra signs.',
    why: 'It is the fifth of the eight measures and the one most about temperament, which is why it carries five points.',
  },
  gana: {
    what: 'A grouping of the birth star into one of three temperaments: Deva, Manushya or Rakshasa.',
    why: 'It is the sixth of the eight measures and worth six points, so it moves the total more than most.',
  },
  bhakoot: {
    what: 'The distance between the two Chandra signs, counted each way.',
    why: 'It is the seventh of the eight measures, worth seven points, and certain distances are traditionally read as a dosha that other measures can cancel.',
  },
  nadiKoota: {
    what: 'A grouping of the birth star into one of three channels: Aadi, Madhya or Antya.',
    why: 'It is the eighth measure and the largest at eight points, so it alone can swing almost a quarter of the total.',
  },
  manglik: {
    what: 'The state of having Mangala in certain houses, counted from the rising sign and from Chandra.',
    why: 'It is read separately from the thirty-six points, because a high total does not settle it and the tradition treats it as its own question.',
  },
  dosha: {
    what: 'A flaw a particular measure reports, which another measure can sometimes cancel.',
    why: 'Three of the eight measures can report one, so the app says both whether a dosha was found and whether anything cancelled it.',
  },
} as const satisfies Record<string, GlossaryEntry>;

export type GlossaryKey = keyof typeof GLOSSARY;

/**
 * Each term as a reader would write it, for where the word itself is shown.
 *
 * The keys are the code's names, and `ownSign` printed as it stands is a
 * variable name on the screen. Typed against every key, so a term added to the
 * glossary without its word fails to compile rather than showing the code.
 */
export const TERM_WORD: Readonly<Record<GlossaryKey, string>> = {
  tithi: 'Tithi',
  nakshatra: 'Nakshatra',
  yoga: 'Yoga',
  karana: 'Karana',
  dasha: 'Dasha',
  mahadasha: 'Mahadasha',
  antardasha: 'Antardasha',
  pratyantardasha: 'Pratyantardasha',
  ashtakavarga: 'Ashtakavarga',
  bindu: 'Bindu',
  benchmark: 'Benchmark',
  exalted: 'Exalted',
  ownSign: 'Own sign',
  debilitated: 'Debilitated',
  combust: 'Combust',
  retrograde: 'Retrograde',
  vargottama: 'Vargottama',
  lagna: 'Lagna',
  house: 'House',
  aspect: 'Aspect',
  rahuKaalam: 'Rahu Kaalam',
  gulikaKaalam: 'Gulika Kaalam',
  yamaganda: 'Yamaganda',
  chandrashtama: 'Chandrashtama',
  taraBala: 'Tara Bala',
  sadeSati: 'Sade Sati',
  ashtamaShani: 'Ashtama Shani',
  kantakaShani: 'Kantaka Shani',
  navamsha: 'Navamsha',
  d1: 'D1',
  d9: 'D9',
  ayanamsa: 'Ayanamsa',
  rashi: 'Rashi',
  grahaYuddha: 'Planetary war',
  pushkara: 'Pushkara',
  maleficYoga: 'Difficult yoga',
  pada: 'Pada',
  solarDay: 'Solar day',
  dayLord: 'Day lord',
  rikta: 'Rikta',
  bhadra: 'Bhadra',
  sunrise: 'Sunrise',
  sunset: 'Sunset',
  ashtakoota: 'Ashtakoota',
  gunMilan: 'Gun Milan',
  varna: 'Varna',
  vashya: 'Vashya',
  taraKoota: 'Tara',
  yoni: 'Yoni',
  grahaMaitri: 'Graha Maitri',
  gana: 'Gana',
  bhakoot: 'Bhakoot',
  nadiKoota: 'Nadi',
  manglik: 'Manglik',
  dosha: 'Dosha',
};

/**
 * The words that read as plain English, asked about as a reader would ask.
 * A Sanskrit name is asked about by its own name, "What is Tara Bala?", and
 * needs no entry here.
 */
const TERM_ASK: Readonly<Partial<Record<GlossaryKey, string>>> = {
  house: 'What is a house?',
  aspect: 'What is an aspect?',
  exalted: 'What does exalted mean?',
  ownSign: 'What is an own sign?',
  debilitated: 'What does debilitated mean?',
  combust: 'What does combust mean?',
  retrograde: 'What does retrograde mean?',
  benchmark: 'What is the benchmark?',
  grahaYuddha: 'What is a planetary war?',
  maleficYoga: 'What is a difficult yoga?',
  solarDay: 'What is a solar day?',
  dayLord: 'What is the day lord?',
  sunrise: 'What is sunrise here?',
  sunset: 'What is sunset here?',
  lagna: 'What is the Lagna?',
  rashi: 'What is a rashi?',
  pada: 'What is a pada?',
};

/**
 * The link under a reason, as a question: a word such as "House" alone on its
 * own line read as a stray word, not as something to tap.
 */
export function termQuestion(term: GlossaryKey): string {
  return TERM_ASK[term] ?? `What is ${TERM_WORD[term]}?`;
}
