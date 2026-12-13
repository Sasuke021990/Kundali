/**
 * A sentence for every value the server can send back.
 *
 * The server names the case; the app owns the words. Each table is keyed by a
 * union taken from the contract, so a value the server adds is a compile error
 * here rather than a blank on screen — and `describe` covers the one case the
 * types cannot, a newer server sending a code this build has never seen.
 *
 * One plain sentence each. No Sanskrit beyond the term itself, and nothing here
 * states a consequence for illness, death, lifespan, divorce or fertility.
 */
import type { components } from '../api/generated/contract';

type Schemas = components['schemas'];

export type TithiName = Schemas['Tithi']['name'];
export type NakshatraName = Schemas['NakshatraLimb']['name'];
export type YogaName = Schemas['Yoga']['name'];
export type KaranaName = Schemas['Karana']['name'];
export type DayLord = Schemas['SolarDay']['day_lord'];
export type Dignity = Schemas['PlanetPlacement']['dignity'];
export type TaraBala = Schemas['LunarTrigger']['tara_bala'];
export type Potency = Schemas['TransitPotencyRecord']['transit_potency'];
export type SadeSatiPhase = NonNullable<Schemas['SadeSati']['current_phase']>;
export type SignName = Schemas['Transit']['sign'];
export type PlanetName = Schemas['ActiveDasha']['mahadasha'];
export type RiskCode = Schemas['RiskFlag']['code'];

/** Shown in place of a sentence this build does not have. */
export const VALUE_UNKNOWN = 'We don’t have a description for this yet.';

export const TITHI: Record<TithiName, string> = {
  'Shukla Pratipada': 'The first day of the bright half, when Chandra begins to fill again. A day for starting things rather than finishing them.',
  'Shukla Dwitiya': 'Chandra is growing and steady. Good for laying foundations and making first approaches.',
  'Shukla Tritiya': 'A day of easy momentum, traditionally favoured for anything you want to last.',
  'Shukla Chaturthi': 'A day that resists new beginnings. Clear obstacles and finish old business instead.',
  'Shukla Panchami': 'Bright and productive. Learning, money matters and agreements go well.',
  'Shukla Shashthi': 'Energy runs high and arguments come easily. Good for contests, less good for negotiations.',
  'Shukla Saptami': 'Balanced and forward-moving. A reliable day for travel and ordinary work.',
  'Shukla Ashtami': 'Chandra is half full and the day feels divided. Avoid committing to anything you cannot revisit.',
  'Shukla Navami': 'Forceful and impatient. Push on work already under way rather than opening something new.',
  'Shukla Dashami': 'Settled and favourable. One of the better days for signing, buying and formal steps.',
  'Shukla Ekadashi': 'A traditional day of restraint and clear thinking. Suited to planning and quiet work.',
  'Shukla Dwadashi': 'Generous and outward-facing. Good for giving, hosting and repairing relations.',
  'Shukla Trayodashi': 'Quick and persuasive. Useful for conversations that need to move.',
  'Shukla Chaturdashi': 'Restless just before Chandra is full. Keep decisions small.',
  Purnima: 'Chandra is full. Feelings run loud and clear; good for completing things, poor for first judgements.',
  'Krishna Pratipada': 'The first day of the dark half. Chandra starts to empty, and so does momentum.',
  'Krishna Dwitiya': 'A quiet, workable day. Continue rather than launch.',
  'Krishna Tritiya': 'Steady and unremarkable. Routine work goes through.',
  'Krishna Chaturthi': 'Friction and delay. Finish and clear instead of beginning.',
  'Krishna Panchami': 'Practical and clear-headed. Good for accounts and tidying up.',
  'Krishna Shashthi': 'Tempers are short. Keep difficult conversations for another day.',
  'Krishna Saptami': 'Even and undemanding. Travel and ordinary errands are fine.',
  'Krishna Ashtami': 'A testing day with a divided feel. Decisions made now tend to be revisited.',
  'Krishna Navami': 'Harsh and impatient. Guard against acting on irritation.',
  'Krishna Dashami': 'Workable and fair. Formal matters can proceed.',
  'Krishna Ekadashi': 'A day for restraint, reflection and clearing the decks.',
  'Krishna Dwadashi': 'Letting go comes more easily than taking on.',
  'Krishna Trayodashi': 'Nervy and talkative. Good for loose ends, not for commitments.',
  'Krishna Chaturdashi': 'The darkest stretch, just before Chandra begins again. Rest and finish; start nothing.',
  Amavasya: 'Chandra has gone dark. Traditionally a day for remembrance and rest, not for launches or decisions.',
};

export const NAKSHATRA: Record<NakshatraName, string> = {
  Ashwini: 'Quick, restless and healing. Favours journeys, fresh starts and anything that needs speed.',
  Bharani: 'Bearing and enduring. Favours seeing a hard thing through to its end.',
  Krittika: 'Sharp and cutting through. Favours criticism, cooking, surgery of the plan rather than the body.',
  Rohini: 'Growing and fertile. One of the best for planting, building and buying things meant to last.',
  Mrigashira: 'Searching and curious. Favours looking for something — a place, a fact, a person.',
  Ardra: 'Stormy and unsettling. Change arrives whether or not it was asked for.',
  Punarvasu: 'Returning and restoring. Favours second attempts and coming home.',
  Pushya: 'Nourishing and steady. Widely held to be the most reliable of all for ordinary good work.',
  Ashlesha: 'Coiling and holding on. Favours strategy and quiet influence over open moves.',
  Magha: 'Ancestral and authoritative. Favours formal occasions and matters of standing.',
  'Purva Phalguni': 'Easy and pleasure-seeking. Favours celebration, courtship and rest.',
  'Uttara Phalguni': 'Companionable and dependable. Favours marriage, partnership and contracts.',
  Hasta: 'Skilled with the hands. Favours craft, detail and anything that must be made well.',
  Chitra: 'Bright and designing. Favours building, decoration and work that will be looked at.',
  Swati: 'Independent and moving. Favours trade, travel and going it alone.',
  Vishakha: 'Determined and competitive. Favours a push towards a goal already chosen.',
  Anuradha: 'Friendly and organising. Favours working with others towards something shared.',
  Jyeshtha: 'Senior and protective. Favours taking charge, and resists being managed.',
  Mula: 'Digging to the root. Favours investigation and undoing; hard on anything newly planted.',
  'Purva Ashadha': 'Unbeaten and persuasive. Favours argument, water and declarations.',
  'Uttara Ashadha': 'Steady and victorious. Favours long campaigns and permanent arrangements.',
  Shravana: 'Listening and learning. Favours study, instruction and hearing people out.',
  Dhanishta: 'Rhythmic and prosperous. Favours music, measurement and money.',
  Shatabhisha: 'Many remedies. Favours medicine, research and fixing what others could not.',
  'Purva Bhadrapada': 'Severe and penetrating. Favours plain speaking and giving things up.',
  'Uttara Bhadrapada': 'Deep and settling. Favours quiet depth, charity and water.',
  Revati: 'Wealthy and kind. Favours endings that are also safe arrivals.',
};

export const YOGA: Record<YogaName, string> = {
  Vishkambha: 'Supported but obstructed. Progress comes against resistance.',
  Priti: 'Affectionate and agreeable. People meet you halfway.',
  Ayushman: 'Long-lasting. Favours arrangements meant to endure.',
  Saubhagya: 'Fortunate and well-timed. Favours anything you want to go smoothly.',
  Sobhana: 'Attractive and well-received. Favours being seen.',
  Atiganda: 'Obstructed. Expect delay and plan for it.',
  Sukarma: 'Good work done well. Favours effort that will be judged.',
  Dhriti: 'Steady and patient. Favours holding a course.',
  Shoola: 'Sharp and quarrelsome. Keep away from disputes.',
  Ganda: 'Knotted. Small complications multiply.',
  Vriddhi: 'Increasing. Whatever starts now tends to grow.',
  Dhruva: 'Fixed and firm. Favours permanent decisions.',
  Vyaghata: 'Striking and disruptive. Guard against accidents and abrupt reversals.',
  Harshana: 'Cheerful and energising. Favours gatherings and good news.',
  Vajra: 'Hard and forceful. Strong for a push, poor for delicacy.',
  Siddhi: 'Accomplishing. One of the best for finishing what matters.',
  Vyatipata: 'Calamitous. The least favoured; postpone anything important.',
  Variyan: 'Comfortable and generous. Favours ease and hospitality.',
  Parigha: 'Barred. Obstacles sit directly in the way.',
  Shiva: 'Auspicious and calming. Favours worship, study and peace-making.',
  Siddha: 'Already achieved. Favours a clean completion.',
  Sadhya: 'Attainable. The goal is in reach with ordinary effort.',
  Shubha: 'Simply favourable. A good day for most things.',
  Shukla: 'Bright and clear. Favours plain dealing.',
  Brahma: 'Creative and expansive. Favours founding and teaching.',
  Indra: 'Commanding and prosperous. Favours leadership and public steps.',
  Vaidhriti: 'Pulling apart. Avoid anything that needs agreement to hold.',
};

export const KARANA: Record<KaranaName, string> = {
  Kimstughna: 'The first and fixed one. Favours small beginnings and nothing large.',
  Bava: 'Favourable. Good for starting work of most kinds.',
  Balava: 'Favourable and energetic. Good for effort that needs strength.',
  Kaulava: 'Favourable and sociable. Good for friendship and partnership.',
  Taitila: 'Favourable and gentle. Good for comfort, trade and ornament.',
  Gara: 'Favourable and slow. Good for farming, building and anything patient.',
  Vanija: 'Favourable for trade. Good for buying, selling and bargaining.',
  Vishti: 'Also called Bhadra, and traditionally avoided. Postpone anything auspicious.',
  Shakuni: 'Fixed and awkward. Suited to medicine and to undoing, not to starting.',
  Chatushpada: 'Fixed and settled. Suited to animals, land and formal rites.',
  Naga: 'Fixed and watchful. Suited to caution, not to new ventures.',
};

/**
 * The weekday, what it favours, and what is better left for another.
 *
 * The third sentence names something to postpone and stops there. It never says
 * what would happen if the reader went ahead.
 */
export const DAY_LORD: Record<DayLord, string> = {
  SUN: 'Sunday is Surya’s day. Good for taking the lead, dealing with people in charge, and anything that needs you seen. Not the day to stay quiet or let someone else speak for you.',
  MOON: 'Monday is Chandra’s day. Good for home, family, rest, and talking things over. Not the day to force a decision or win an argument.',
  MARS: 'Tuesday is Mangala’s day. Good for hard effort, repairs, sport, and standing your ground. Not the day for delicate talks or anything that needs patience.',
  MERCURY: 'Wednesday is Budha’s day. Good for talking, writing, study, trade, and sorting out paperwork. Not the day for heavy physical work or slow, quiet tasks.',
  JUPITER: 'Thursday is Guru’s day. Good for advice, teaching, ceremony, and anything you want to grow. Not the day for cutting back or breaking things off.',
  VENUS: 'Friday is Shukra’s day. Good for partnership, money, comfort, art, and enjoying yourself. Not the day for harsh work or rough company.',
  SATURN: 'Saturday is Shani’s day. Good for repairs, clearing debts, finishing old work, and anything slow and careful. Not the day to start something new or hurry it.',
};

/** Each names the planet it is about, filled at the point of use. */
export const DIGNITY: Record<Dignity, string> = {
  Exalted: '{planet} sits in its strongest sign, so it gives its best here.',
  Debilitated: '{planet} sits in its weakest sign, so it works against the grain.',
  Own: '{planet} sits in a sign it rules, so it works comfortably and effectively.',
  Neutral: '{planet} sits in a sign that neither helps it nor hinders it.',
};

export const TARA: Record<TaraBala, string> = {
  JANMA: 'The birth star itself. You are more exposed than usual, so keep the day simple.',
  SAMPAT: 'A day that tends to bring in rather than take away. Good for money and material steps.',
  VIPAT: 'A day of unplanned setbacks. Leave room in the schedule and avoid risk.',
  KSHEMA: 'A comfortable, protected day. Routine things go smoothly.',
  PRATYAK: 'A day that pushes back. Expect to repeat yourself and meet resistance.',
  SADHANA: 'A day for getting things done. The best of the nine for execution.',
  NAIDHANA: 'The hardest of the nine. Postpone anything that matters and avoid confrontation.',
  MITRA: 'A friendly day. Co-operation and help come easily.',
  PARAMA_MITRA: 'The most favourable of the nine. Good for asking, launching and meeting people.',
};

export const POTENCY: Record<Potency, string> = {
  VERY_HIGH: 'This sign is very strongly supported in your chart. A planet crossing it has little to work against.',
  HIGH: 'This sign is well supported in your chart. A planet crossing it is held up rather than held back.',
  AVERAGE: 'This sign sits at the usual level of support. Nothing is amplified either way.',
  BELOW_AVERAGE: 'This sign has less support than usual in your chart. Expect a planet crossing it to feel heavier.',
  WEAK: 'This sign has little support in your chart. A planet crossing it is at its least cushioned.',
};

export const SADE_SATI_PHASE: Record<SadeSatiPhase, string> = {
  RISING: 'The first of the three phases, as Shani enters the sign before your Chandra. Pressure builds and obligations gather.',
  PEAK: 'The middle phase, with Shani on your Chandra itself. The most demanding stretch, and the one that asks for patience.',
  SETTING: 'The last phase, with Shani in the sign after your Chandra. The weight eases and what was learned stays.',
};

export const SIGN: Record<SignName, string> = {
  Aries: 'A fire sign ruled by Mangala. Direct, quick to start, impatient with detail.',
  Taurus: 'An earth sign ruled by Shukra. Steady, comfort-loving, slow to change.',
  Gemini: 'An air sign ruled by Budha. Talkative, adaptable, easily diverted.',
  Cancer: 'A water sign ruled by Chandra. Protective, attached to home, guided by feeling.',
  Leo: 'A fire sign ruled by Surya. Proud, generous, needs to be seen.',
  Virgo: 'An earth sign ruled by Budha. Precise, useful, hard on itself.',
  Libra: 'An air sign ruled by Shukra. Fair-minded, sociable, slow to decide alone.',
  Scorpio: 'A water sign ruled by Mangala. Intense, private, holds on.',
  Sagittarius: 'A fire sign ruled by Guru. Broad-minded, blunt, dislikes being fenced in.',
  Capricorn: 'An earth sign ruled by Shani. Disciplined, ambitious, patient with the long way round.',
  Aquarius: 'An air sign ruled by Shani. Independent, systematic, keeps its distance.',
  Pisces: 'A water sign ruled by Guru. Imaginative, obliging, dislikes hard edges.',
};

/**
 * The nine, by the names the tradition uses.
 *
 * Display only. The server, the saved charts and every testID keep the English
 * name, so this is the one place the two meet: a component that shows a planet
 * reads it through here, or through `grahaName` where the type is a plain string.
 */
export const GRAHA: Record<PlanetName, string> = {
  Sun: 'Surya',
  Moon: 'Chandra',
  Mars: 'Mangala',
  Mercury: 'Budha',
  Jupiter: 'Guru',
  Venus: 'Shukra',
  Saturn: 'Shani',
  Rahu: 'Rahu',
  Ketu: 'Ketu',
};

/**
 * The same lookup for a field typed as a plain string. A body this build has
 * never heard of keeps the server's word for it: unlike a code, that is a name.
 */
export function grahaName(name: string): string {
  return (GRAHA as Record<string, string | undefined>)[name] ?? name;
}

/** What each graha stands for, in a sentence that names it. */
export const PLANET: Record<PlanetName, string> = {
  Sun: 'Surya stands for authority, reputation, the father, and how you are recognised.',
  Moon: 'Chandra stands for the mind, mood, the mother, and what makes you feel safe.',
  Mars: 'Mangala stands for energy, courage, siblings, tools, and how you fight.',
  Mercury: 'Budha stands for speech, writing, trade, calculation, and how you learn.',
  Jupiter: 'Guru stands for teaching, advice, growth, children, and what you believe.',
  Venus: 'Shukra stands for comfort, art, partnership, money, and what you enjoy.',
  Saturn: 'Shani stands for work, delay, discipline, repair, and what you must earn slowly.',
  Rahu: 'Rahu stands for appetite and ambition, the pull towards what you don’t yet have.',
  Ketu: 'Ketu stands for detachment and old skill, the push away from what you’ve already finished.',
};

export const RISK: Record<RiskCode, string> = {
  CHANDRASHTAMA: 'Chandra is passing the eighth sign from your birth Chandra. Judgement is less reliable today, so avoid deciding anything you cannot revisit.',
  NAIDHANA_TARA: 'Today falls on the hardest of the nine stars counted from your birth star. Postpone anything that matters.',
  VIPAT_TARA: 'Today falls on the setback star counted from your birth star. Expect delays and leave room in the schedule.',
  COMBUSTION: 'A planet is too close to Surya to act clearly. What it governs is muffled until it separates.',
};

/**
 * The sentence for `value`, or the fallback when this build has no entry.
 *
 * The `Record` types make a missing value a compile error, so this only fires
 * for a code a newer server sent that this build has never seen. It never
 * shows the code itself: a reader learns nothing from `FUTURE_CODE`.
 */
export function describe<K extends string>(table: Record<K, string>, value: string): string {
  return meaningOf(table, value) ?? VALUE_UNKNOWN;
}

/**
 * The same lookup for a caller with somewhere better to go than the fallback:
 * null where this build has no entry, so a card can show less instead of an
 * apology in the place of a reading.
 */
export function meaningOf<K extends string>(table: Record<K, string>, value: string): string | null {
  return (table as Record<string, string | undefined>)[value] ?? null;
}

/*
 * Short names for the sets the server sends as codes.
 *
 * A row value needs a word, not a sentence: "Day lord: Moon", with the
 * sentence a tap away. The sets that arrive readable already — signs,
 * nakshatras, tithis — need no table here.
 */

export const DAY_LORD_LABEL: Record<DayLord, string> = {
  SUN: 'Surya',
  MOON: 'Chandra',
  MARS: 'Mangala',
  MERCURY: 'Budha',
  JUPITER: 'Guru',
  VENUS: 'Shukra',
  SATURN: 'Shani',
};

export const TARA_LABEL: Record<TaraBala, string> = {
  JANMA: 'Birth star',
  SAMPAT: 'Gain',
  VIPAT: 'Setback',
  KSHEMA: 'Ease',
  PRATYAK: 'Resistance',
  SADHANA: 'Getting things done',
  NAIDHANA: 'Hardest',
  MITRA: 'Friendly',
  PARAMA_MITRA: 'Most favourable',
};

export const POTENCY_LABEL: Record<Potency, string> = {
  VERY_HIGH: 'Very strong',
  HIGH: 'Strong',
  AVERAGE: 'Average',
  BELOW_AVERAGE: 'Below average',
  WEAK: 'Weak',
};

export const SADE_SATI_PHASE_LABEL: Record<SadeSatiPhase, string> = {
  RISING: 'Rising',
  PEAK: 'Peak',
  SETTING: 'Setting',
};

export const RISK_LABEL: Record<RiskCode, string> = {
  CHANDRASHTAMA: 'Chandra on the eighth',
  NAIDHANA_TARA: 'Hardest star',
  VIPAT_TARA: 'Setback star',
  COMBUSTION: 'Lost in Surya’s glare',
};
