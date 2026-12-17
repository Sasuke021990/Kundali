/**
 * One sentence of tradition for each rising sign, Chandra sign and birth star,
 * for the Chart tab's "At birth" card.
 *
 * Every sentence says whose claim it is - "Tradition links", "Tradition
 * reads" - and never states a trait as a fact about the person. The rising
 * sign describes manner, how a person comes across; the Chandra sign
 * describes the mind and feelings; the birth star describes its traditional
 * image.
 *
 * Each is positive or neutral. Several stars carry dark images in the texts
 * (Bharani's Yama, Ashlesha's serpent, Mula's Nirriti, Purva Bhadrapada's
 * funeral cot); their sentences take the neutral side of the same image and
 * never warn. The two stars named for physicians are described without any
 * word for treatment, which the app's harm rules forbid.
 *
 * The tables are typed against the server's own names, so the build fails if
 * a sign or star is missing. A name the server adds later shows on the card
 * without a sentence.
 *
 * Not yet read by an astrologer.
 */
import type { NakshatraName, SignName } from './values';

export const RISING_NOTE: Readonly<Record<SignName, string>> = {
  Aries: 'Tradition links Aries rising with a direct, energetic manner that likes to go first.',
  Taurus: 'Tradition links Taurus rising with a calm, steady manner and a liking for comfort.',
  Gemini: 'Tradition links Gemini rising with a lively, talkative manner and a curious eye.',
  Cancer: 'Tradition links Cancer rising with a caring, protective manner that notices how others feel.',
  Leo: 'Tradition links Leo rising with a warm, confident manner that people notice.',
  Virgo: 'Tradition links Virgo rising with a careful, modest manner and an eye for detail.',
  Libra: 'Tradition links Libra rising with a gracious, fair-minded manner that looks for balance.',
  Scorpio: 'Tradition links Scorpio rising with an intense, private manner and strong focus.',
  Sagittarius: 'Tradition links Sagittarius rising with an open, cheerful manner and a love of learning.',
  Capricorn: 'Tradition links Capricorn rising with a serious, patient manner that works steadily.',
  Aquarius: 'Tradition links Aquarius rising with an independent, thoughtful manner and fresh ideas.',
  Pisces: 'Tradition links Pisces rising with a gentle, imaginative manner.',
};

export const CHANDRA_NOTE: Readonly<Record<SignName, string>> = {
  Aries: 'Tradition reads Chandra in Aries as a quick, bold mind that acts on its first feeling.',
  Taurus: 'Tradition reads Chandra in Taurus as a calm, steady mind, and counts Taurus as Chandra’s strongest sign.',
  Gemini: 'Tradition reads Chandra in Gemini as a quick, curious mind.',
  Cancer: 'Tradition reads Chandra in Cancer as a tender, caring mind, at home in Chandra’s own sign.',
  Leo: 'Tradition reads Chandra in Leo as a proud, generous mind that likes to shine.',
  Virgo: 'Tradition reads Chandra in Virgo as a thoughtful, practical mind that puts things in order.',
  Libra: 'Tradition reads Chandra in Libra as a friendly mind that looks for peace and fairness.',
  Scorpio: 'Tradition reads Chandra in Scorpio as a deep mind that feels things strongly.',
  Sagittarius: 'Tradition reads Chandra in Sagittarius as a hopeful mind drawn to big ideas.',
  Capricorn: 'Tradition reads Chandra in Capricorn as a sensible, hard-working mind.',
  Aquarius: 'Tradition reads Chandra in Aquarius as an independent mind that cares about people at large.',
  Pisces: 'Tradition reads Chandra in Pisces as a dreamy, kind-hearted mind.',
};

export const STAR_NOTE: Readonly<Record<NakshatraName, string>> = {
  Ashwini: 'Tradition links Ashwini with the horse’s head: speed, fresh starts and help that arrives quickly.',
  Bharani: 'Tradition links Bharani with carrying a load to its end: endurance and a strong will.',
  Krittika: 'Tradition links Krittika with the flame: sharpness, courage and honest speech.',
  Rohini: 'Tradition links Rohini with growth and beauty, and calls it Chandra’s favourite star.',
  Mrigashira: 'Tradition links Mrigashira with the deer’s head: a gentle, searching curiosity.',
  Ardra: 'Tradition links Ardra with storms that clear the air: effort, change and renewal.',
  Punarvasu: 'Tradition links Punarvasu with the return of light: renewal, kindness and coming home.',
  Pushya: 'Tradition links Pushya with nourishment: care, support and good counsel.',
  Ashlesha: 'Tradition links Ashlesha with the coiled serpent: deep insight and a perceptive mind.',
  Magha: 'Tradition links Magha with the royal throne: dignity, leadership and respect for one’s roots.',
  'Purva Phalguni': 'Tradition links Purva Phalguni with rest and pleasure: warmth, creativity and good company.',
  'Uttara Phalguni': 'Tradition links Uttara Phalguni with friendship and promises kept: loyalty and generosity.',
  Hasta: 'Tradition links Hasta with the hand: skill, craft and clever work.',
  Chitra: 'Tradition links Chitra with the bright jewel: beauty, design and making things.',
  Swati: 'Tradition links Swati with a young shoot in the wind: independence, and bending without breaking.',
  Vishakha: 'Tradition links Vishakha with the arch of victory: purpose and the steady pursuit of a goal.',
  Anuradha: 'Tradition links Anuradha with the lotus and with friendship: devotion and working together.',
  Jyeshtha: 'Tradition links Jyeshtha with the eldest: responsibility, protection and seniority.',
  Mula: 'Tradition links Mula with the root: getting to the bottom of things and a search for what is real.',
  'Purva Ashadha': 'Tradition links Purva Ashadha with the strength of water: conviction and a spirit that does not give up.',
  'Uttara Ashadha': 'Tradition links Uttara Ashadha with lasting victory: principle, patience and integrity.',
  Shravana: 'Tradition links Shravana with the ear: listening, learning and wisdom passed on.',
  Dhanishta: 'Tradition links Dhanishta with the drum: rhythm, music and prosperity.',
  Shatabhisha: 'Tradition links Shatabhisha with the empty circle: independence, mystery and an enquiring mind.',
  'Purva Bhadrapada': 'Tradition links Purva Bhadrapada with fire and intensity: idealism and strong conviction.',
  'Uttara Bhadrapada': 'Tradition links Uttara Bhadrapada with the calm of deep water: wisdom and self-control.',
  Revati: 'Tradition links Revati with safe journeys and nourishment: kindness and gentle guidance.',
};

/**
 * What each of the twelve houses is about, for a reader who has never met
 * the word "house". Houses 1 to 4, 6 to 8 and 10 to 12 are Reading's own
 * names (`HOUSE_HEADING`), and a test holds the two together.
 *
 * Reading never names houses 5 and 9. The fifth is "learning and creativity"
 * and not "children and creativity": the Strengths card can put it under
 * "Least support", and a line reading "Least support: children" would be a
 * statement about having children, which anti-goal 4 forbids.
 */
export const HOUSE_TOPIC: Readonly<Record<number, string>> = {
  1: 'the self',
  2: 'earnings and what you keep',
  3: 'skill and effort',
  4: 'home and family',
  5: 'learning and creativity',
  6: 'daily work and obstacles',
  7: 'partnership',
  8: 'what you hold jointly',
  9: 'fortune and teachers',
  10: 'work and standing',
  11: 'gains and allies',
  12: 'outgoings',
};

export const HOUSE_ORDINAL: Readonly<Record<number, string>> = {
  1: 'first house',
  2: 'second house',
  3: 'third house',
  4: 'fourth house',
  5: 'fifth house',
  6: 'sixth house',
  7: 'seventh house',
  8: 'eighth house',
  9: 'ninth house',
  10: 'tenth house',
  11: 'eleventh house',
  12: 'twelfth house',
};
