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
  'Shukla Pratipada': 'The first day of the bright half, when Chandra begins to fill again. Good for starting something small and setting a direction. Not the day to wind things up.',
  'Shukla Dwitiya': 'Chandra is growing, and the day is steady. Good for laying foundations and making first approaches. Not the day to tear up what is already settled.',
  'Shukla Tritiya': 'A day with momentum, traditionally favoured for anything meant to last. Good for long arrangements, music and making up. Not the day to hold back something that’s ready.',
  'Shukla Chaturthi': 'One of the tithis traditionally avoided for beginnings. Good for clearing obstacles and finishing old business. Not the day to launch something new.',
  'Shukla Panchami': 'Bright and productive. Good for learning, money matters and agreements. Not the day to leave things half-finished.',
  'Shukla Shashthi': 'Traditionally a day of high energy, and of arguments. Good for contests, training and hard effort. Not the day for delicate negotiation.',
  'Shukla Saptami': 'Balanced and moving forward. Good for travel and ordinary work. Not the day to put off a journey you’ve already planned.',
  'Shukla Ashtami': 'Chandra is half full, and the day is traditionally read as divided. Good for discipline and standing by what you’ve started. Not the day to commit to something you can’t revisit.',
  'Shukla Navami': 'Forceful and impatient, and traditionally avoided for beginnings. Good for pushing on with work already under way. Not the day to open something new.',
  'Shukla Dashami': 'Settled and favourable. Good for signing, buying and formal steps. Not the day for loose arrangements.',
  'Shukla Ekadashi': 'A traditional day of restraint, often kept for prayer. Good for planning and quiet work. Not the day for excess or a crowded diary.',
  'Shukla Dwadashi': 'Generous and outward-facing. Good for giving, hosting and mending relations. Not the day to keep to yourself.',
  'Shukla Trayodashi': 'Quick and persuasive. Good for company, celebration, and conversations that need to move. Not the day for slow, solitary work.',
  'Shukla Chaturdashi': 'Restless, with Chandra almost full, and traditionally avoided for beginnings. Good for small, finishing steps. Not the day for a large decision.',
  Purnima: 'Chandra is full, and the day is traditionally an expressive one. Good for completing things, gathering and giving thanks. Not the day for a first judgement.',
  'Krishna Pratipada': 'The first day of the dark half, as Chandra starts to empty. Good for taking stock and carrying on. Not the day to look for a fast start.',
  'Krishna Dwitiya': 'Quiet and workable. Good for continuing what’s under way. Not the day to launch something.',
  'Krishna Tritiya': 'Steady and unremarkable, in a useful way. Good for routine work and keeping promises. Not the day for a grand gesture.',
  'Krishna Chaturthi': 'Slow and full of friction, and traditionally avoided for beginnings. Good for finishing, clearing and sorting out. Not the day to start something you care about.',
  'Krishna Panchami': 'Practical and clear-headed. Good for accounts, repairs and tidying up. Not the day to chase something showy.',
  'Krishna Shashthi': 'Traditionally a day of short tempers. Good for physical work and anything that uses up energy. Not the day for a difficult conversation.',
  'Krishna Saptami': 'Even and undemanding. Good for travel and ordinary errands. Not the day to make a small matter bigger.',
  'Krishna Ashtami': 'Chandra is half empty, and the day is traditionally read as testing. Good for facing something you’ve put off. Not the day for a decision you want to stand.',
  'Krishna Navami': 'Harsh and impatient, and traditionally avoided for beginnings. Good for cutting back and clearing out. Not the day to act on irritation.',
  'Krishna Dashami': 'Fair and workable. Good for formal matters and work that other people will check. Not the day to cut corners.',
  'Krishna Ekadashi': 'A day of restraint and reflection, often kept for prayer. Good for study and clearing the decks. Not the day to take on more.',
  'Krishna Dwadashi': 'Letting go comes more readily than taking on. Good for giving things away and settling up. Not the day to gather more in.',
  'Krishna Trayodashi': 'Nervy and talkative. Good for loose ends and quick messages. Not the day to make a commitment.',
  'Krishna Chaturdashi': 'Chandra is down to its last sliver, the day before it disappears. Good for rest, finishing and clearing away. Not the day to start something new.',
  Amavasya: 'Chandra has gone dark. Traditionally kept for rest and for remembering ancestors. Not the day for a launch or a big decision.',
};

/** The same thirty, as the phrase that follows "the tithi is Purnima,". */
export const TITHI_SHORT: Record<TithiName, string> = {
  'Shukla Pratipada': 'a day for starting',
  'Shukla Dwitiya': 'steady and growing',
  'Shukla Tritiya': 'traditionally good for lasting things',
  'Shukla Chaturthi': 'better for finishing than starting',
  'Shukla Panchami': 'bright and productive',
  'Shukla Shashthi': 'energetic and competitive',
  'Shukla Saptami': 'balanced and forward-moving',
  'Shukla Ashtami': 'traditionally read as divided',
  'Shukla Navami': 'forceful and impatient',
  'Shukla Dashami': 'settled and favourable',
  'Shukla Ekadashi': 'a day of restraint',
  'Shukla Dwadashi': 'generous and outward-facing',
  'Shukla Trayodashi': 'quick and persuasive',
  'Shukla Chaturdashi': 'restless and almost full',
  Purnima: 'full and expressive',
  'Krishna Pratipada': 'a day for taking stock',
  'Krishna Dwitiya': 'quiet and workable',
  'Krishna Tritiya': 'steady and unremarkable',
  'Krishna Chaturthi': 'slow and full of friction',
  'Krishna Panchami': 'practical and clear-headed',
  'Krishna Shashthi': 'short-tempered and energetic',
  'Krishna Saptami': 'even and undemanding',
  'Krishna Ashtami': 'traditionally read as testing',
  'Krishna Navami': 'harsh and impatient',
  'Krishna Dashami': 'fair and workable',
  'Krishna Ekadashi': 'restrained and reflective',
  'Krishna Dwadashi': 'good for letting go',
  'Krishna Trayodashi': 'nervy and talkative',
  'Krishna Chaturdashi': 'a day for winding down',
  Amavasya: 'a day for rest',
};

export const NAKSHATRA: Record<NakshatraName, string> = {
  Ashwini: 'Quick, restless and restoring. Good for journeys, fresh starts and anything that needs speed. Not the day to wait until every detail is settled.',
  Bharani: 'Bearing and enduring. Good for seeing a hard thing through to its end. Not the day to take on a second load as well.',
  Krittika: 'Sharp, and made for cutting through. Good for honest criticism, cooking, and trimming a plan down to what matters. Not the day for vague answers.',
  Rohini: 'Growing and generous. Good for planting, building, and buying things meant to last. Not the day to cut something back.',
  Mrigashira: 'Searching and curious. Good for looking for something: a place, a fact, a person. Not the day to settle for the first answer.',
  Ardra: 'Stormy, and known for stirring things up. Good for clearing the air and thinking hard. Not the day to settle something for good.',
  Punarvasu: 'Returning and restoring. Good for second attempts, repairs and coming home. Not the day to give up on something after one try.',
  Pushya: 'Nourishing and steady, and widely held to be the most reliable star for ordinary good work. Good for looking after people and building something useful. Not the day for anything harsh.',
  Ashlesha: 'Coiled and watchful. Good for strategy, research and quiet influence. Not the day for open moves.',
  Magha: 'Ancestral and full of authority. Good for formal occasions, family tradition and matters of standing. Not the day to break with custom.',
  'Purva Phalguni': 'Relaxed and pleasure-seeking. Good for celebration, courtship, music and rest. Not the day for strict routine.',
  'Uttara Phalguni': 'Companionable and dependable. Good for marriage, partnership and agreements. Not the day to go it alone.',
  Hasta: 'Skilled with the hands. Good for craft, detail and anything that must be made well. Not the day for rough or hurried work.',
  Chitra: 'Bright, and made for design. Good for building, decoration and work that people will look at. Not the day to settle for plain.',
  Swati: 'Independent, and quick to move, like the wind. Good for trade, travel and going your own way. Not the day to be tied down.',
  Vishakha: 'Determined and competitive. Good for a push towards a goal you’ve already chosen. Not the day to change direction.',
  Anuradha: 'Friendly and organised. Good for working with others towards something shared. Not the day to keep people at a distance.',
  Jyeshtha: 'Senior and protective. Good for taking charge and looking after those who depend on you. Not the day to wait for instructions.',
  Mula: 'Digging to the root. Good for investigating, uprooting and undoing. Not the day to plant something new.',
  'Purva Ashadha': 'Confident and hard to beat. Good for argument, persuasion and declaring what you stand for. Not the day to back down quietly.',
  'Uttara Ashadha': 'Steady, and traditionally the star of lasting victory. Good for long campaigns and permanent arrangements. Not the day for a quick win.',
  Shravana: 'The star of listening. Good for study, instruction, advice, and hearing people out properly. Not the day to talk over someone or decide before you have listened.',
  Dhanishta: 'Rhythmic and prosperous. Good for music, measurement, money and working in a group. Not the day to be out of step with others.',
  Shatabhisha: 'Private, and known for solving what others could not. Good for research, technology and patient problem-solving. Not the day for crowds or small talk.',
  'Purva Bhadrapada': 'Severe and penetrating. Good for plain speaking and giving something up. Not the day for half measures.',
  'Uttara Bhadrapada': 'Deep and settling. Good for quiet thought, charity and finishing well. Not the day for haste.',
  Revati: 'Kind and well provided for, the last star of the circle. Good for safe arrivals, looking after others, and bringing something gently to a close. Not the day to pick a fight.',
};

/** The same twenty-seven, as the phrase that follows "Chandra sits in Revati, which". */
export const NAKSHATRA_SHORT: Record<NakshatraName, string> = {
  Ashwini: 'favours speed and fresh starts',
  Bharani: 'favours seeing things through',
  Krittika: 'favours sharp, honest work',
  Rohini: 'favours growing and building',
  Mrigashira: 'favours searching and asking',
  Ardra: 'favours clearing the air',
  Punarvasu: 'favours returns and second attempts',
  Pushya: 'favours steady, caring work',
  Ashlesha: 'favours strategy over open moves',
  Magha: 'favours ceremony and standing',
  'Purva Phalguni': 'favours pleasure and rest',
  'Uttara Phalguni': 'favours partnership and agreements',
  Hasta: 'favours craft and detail',
  Chitra: 'favours design and building',
  Swati: 'favours trade and independence',
  Vishakha: 'favours a determined push',
  Anuradha: 'favours friendship and teamwork',
  Jyeshtha: 'favours taking charge',
  Mula: 'favours getting to the root',
  'Purva Ashadha': 'favours persuasion and declarations',
  'Uttara Ashadha': 'favours lasting arrangements',
  Shravana: 'favours study and listening',
  Dhanishta: 'favours music and money',
  Shatabhisha: 'favours research and problem-solving',
  'Purva Bhadrapada': 'favours plain speaking',
  'Uttara Bhadrapada': 'favours quiet thought',
  Revati: 'favours kindness and safe arrivals',
};

export const YOGA: Record<YogaName, string> = {
  Vishkambha: 'Supported, though blocked in places. Good for patient progress against resistance. Not the day to count on a clear run.',
  Priti: 'Affectionate and agreeable. Good for meeting people halfway and mending a friendship. Not the day to keep score.',
  Ayushman: 'Long-lasting, as the name says. Good for arrangements meant to endure. Not the day for anything throwaway.',
  Saubhagya: 'Fortunate and well timed. Good for anything you want to go smoothly. Not the day to hold back.',
  Sobhana: 'Attractive and well received. Good for being seen, presenting, and making things look their best. Not the day to hide your work.',
  Atiganda: 'Obstructed, and traditionally one to be patient with. Good for working through a problem one step at a time. Not the day for a tight schedule.',
  Sukarma: 'The combination of good work. Good for effort that other people will judge. Not the day to do something by halves.',
  Dhriti: 'Steady and patient. Good for holding a course and keeping a promise. Not the day to change your mind on impulse.',
  Shoola: 'Sharp and quarrelsome. Good for precise, pointed work done alone. Not the day for a dispute.',
  Ganda: 'Knotted, and known for small complications. Good for untangling one thing at a time. Not the day to add another.',
  Vriddhi: 'Increasing: what begins now is said to grow. Good for saving, planting and first steps. Not the day to begin something you’d rather not see grow.',
  Dhruva: 'Fixed and firm. Good for permanent decisions and laying foundations. Not the day for a temporary fix.',
  Vyaghata: 'A striking, disruptive combination. Good for cutting through something that has been stuck too long. Not the day for delicate work, haste, or anything where a slip is costly.',
  Harshana: 'Cheerful and energising. Good for gatherings, good news and lifting the mood. Not the day for a gloomy task.',
  Vajra: 'Hard and forceful, like the thunderbolt it is named for. Good for a strong push. Not the day for anything delicate.',
  Siddhi: 'The combination of accomplishment. Good for finishing what matters most. Not the day to leave a thing nearly done.',
  Vyatipata: 'Traditionally among the least favoured of the twenty-seven. Good for prayer, giving and quiet reflection. Not the day for anything important you can move.',
  Variyan: 'Comfortable and generous. Good for hospitality, good food and giving someone a treat. Not the day for strict economy.',
  Parigha: 'Barred, like a gate across the road. Good for guarding what you already have. Not the day to force a way through.',
  Shiva: 'Auspicious and calming. Good for prayer, study and making peace. Not the day to stir up an argument.',
  Siddha: 'Already accomplished, as the name says. Good for bringing something to a clean finish. Not the day to reopen what is settled.',
  Sadhya: 'Attainable, as the name says. Good for a goal that ordinary effort can reach. Not the day to overcomplicate things.',
  Shubha: 'Favourable in a general way. Good for most things, and for beginnings in particular. Not the day to wait for a better one.',
  Shukla: 'Bright and clear. Good for plain dealing and saying what you mean. Not the day for keeping secrets.',
  Brahma: 'Creative and expansive. Good for founding, teaching and sacred study. Not the day for petty matters.',
  Indra: 'Commanding and prosperous. Good for leadership and public steps. Not the day to stay in the background.',
  Vaidhriti: 'Pulling apart, and traditionally avoided alongside Vyatipata. Good for finishing something on your own. Not the day for anything that needs agreement to hold.',
};

/** The same twenty-seven, as the phrase that follows "the yoga is Indra, which is". */
export const YOGA_SHORT: Record<YogaName, string> = {
  Vishkambha: 'supported, with blocks in places',
  Priti: 'affectionate and agreeable',
  Ayushman: 'good for lasting arrangements',
  Saubhagya: 'fortunate and well timed',
  Sobhana: 'attractive and well received',
  Atiganda: 'obstructed',
  Sukarma: 'the combination of good work',
  Dhriti: 'steady and patient',
  Shoola: 'sharp and quarrelsome',
  Ganda: 'knotted and complicated',
  Vriddhi: 'said to bring growth',
  Dhruva: 'fixed and firm',
  Vyaghata: 'disruptive',
  Harshana: 'cheerful and energising',
  Vajra: 'hard and forceful',
  Siddhi: 'good for finishing things',
  Vyatipata: 'traditionally among the least favoured',
  Variyan: 'comfortable and generous',
  Parigha: 'barred and protective',
  Shiva: 'auspicious and calming',
  Siddha: 'good for clean finishes',
  Sadhya: 'good for reachable goals',
  Shubha: 'favourable for most things',
  Shukla: 'bright and clear',
  Brahma: 'creative and expansive',
  Indra: 'commanding and prosperous',
  Vaidhriti: 'traditionally seen as pulling apart',
};

export const KARANA: Record<KaranaName, string> = {
  Kimstughna: 'Met once a month, as Chandra begins again. Good for small beginnings. Not the time for anything large.',
  Bava: 'Favourable and lively. Good for starting most kinds of work. Not the time to put off something you’re ready for.',
  Balava: 'Favourable and energetic. Good for effort that needs strength behind it. Not the time for fine detail or anything that needs a light touch.',
  Kaulava: 'Favourable and sociable. Good for friendship, partnership and making new contacts. Not the time to keep people at arm’s length.',
  Taitila: 'Favourable and gentle. Good for comfort, home, and making something beautiful. Not the time for harsh words.',
  Gara: 'Favourable and slow. Good for farming, building and anything patient. Not the time to look for quick results.',
  Vanija: 'Favourable for trade. Good for buying, selling and bargaining. Not the time to let something go for less than it’s worth.',
  Vishti: 'Also called Bhadra, and traditionally avoided for anything auspicious. Good for hard, unglamorous work and for clearing an obstacle. Not the time for a ceremony, a launch or a first step.',
  Shakuni: 'Met once a month, and a little awkward. Good for strategy and for undoing something. Not the time for a first step.',
  Chatushpada: 'Met once a month, and settled. Good for animals, land and formal rites. Not the time for sudden changes.',
  Naga: 'Met once a month, and watchful. Good for caution and for protecting what you have. Not the time for a new venture.',
};

/** The same eleven, as the phrase that follows "the karana is Naga,". */
export const KARANA_SHORT: Record<KaranaName, string> = {
  Kimstughna: 'good for small beginnings',
  Bava: 'favourable for most beginnings',
  Balava: 'favourable and energetic',
  Kaulava: 'favourable and sociable',
  Taitila: 'favourable and gentle',
  Gara: 'favourable and slow',
  Vanija: 'favourable for trade',
  Vishti: 'traditionally avoided for auspicious work',
  Shakuni: 'awkward and rarely met',
  Chatushpada: 'settled and rarely met',
  Naga: 'watchful and rarely met',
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

/** The same seven, as the phrase that follows "Monday belongs to Chandra,". */
export const DAY_LORD_SHORT: Record<DayLord, string> = {
  SUN: 'good for taking the lead',
  MOON: 'good for home and family',
  MARS: 'good for hard effort',
  MERCURY: 'good for talking and writing',
  JUPITER: 'good for advice and teaching',
  VENUS: 'good for partnership and comfort',
  SATURN: 'good for finishing old work',
};

export const WEEKDAY: Record<DayLord, string> = {
  SUN: 'Sunday',
  MOON: 'Monday',
  MARS: 'Tuesday',
  MERCURY: 'Wednesday',
  JUPITER: 'Thursday',
  VENUS: 'Friday',
  SATURN: 'Saturday',
};

/** Each names the planet it is about, filled at the point of use. */
export const DIGNITY: Record<Dignity, string> = {
  Exalted: '{planet} sits in its strongest sign, so it gives its best here.',
  Debilitated: '{planet} sits in its weakest sign, so it works against the grain.',
  Own: '{planet} sits in a sign it rules, so it works comfortably and effectively.',
  Neutral: '{planet} sits in a sign that neither helps it nor hinders it.',
};

export const TARA: Record<TaraBala, string> = {
  JANMA: 'A day on the birth star itself, when a person is said to be more exposed than usual. Better for simple plans than a crowded schedule.',
  SAMPAT: 'A day that tends to bring in rather than take away. Good for money and material steps.',
  VIPAT: 'Traditionally a day of small setbacks. Good for plans with room in them. Not the day for a risk.',
  KSHEMA: 'A comfortable, protected day. Routine things go smoothly.',
  PRATYAK: 'Traditionally a day that pushes back. Good for patience, and for saying a thing twice. Not the day to force a point.',
  SADHANA: 'A day for getting things done. The best of the nine for execution.',
  NAIDHANA: 'Traditionally the hardest of the nine. Good for rest and routine. Not the day for a confrontation, or for anything important you can move.',
  MITRA: 'A friendly day. Good for working together and for asking a favour.',
  PARAMA_MITRA: 'The most favourable of the nine. Good for asking, launching and meeting people.',
};

export const POTENCY: Record<Potency, string> = {
  VERY_HIGH: 'This sign is very strongly supported in your chart. A planet crossing it has little to work against.',
  HIGH: 'This sign is well supported in your chart. A planet crossing it is held up rather than held back.',
  AVERAGE: 'This sign sits at the usual level of support. Nothing is amplified either way.',
  BELOW_AVERAGE: 'This sign has less support than usual in your chart. A planet crossing it is said to feel heavier.',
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
  Gemini: 'An air sign ruled by Budha. Talkative, adaptable, quick to change the subject.',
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
 * The twelve signs by their Sanskrit names, as GRAHA does for the planets.
 * The contract keeps the English names; a component that shows a sign to a
 * reader reads it through here.
 */
export const RASHI: Record<SignName, string> = {
  Aries: 'Mesha',
  Taurus: 'Vrishabha',
  Gemini: 'Mithuna',
  Cancer: 'Karka',
  Leo: 'Simha',
  Virgo: 'Kanya',
  Libra: 'Tula',
  Scorpio: 'Vrishchika',
  Sagittarius: 'Dhanu',
  Capricorn: 'Makara',
  Aquarius: 'Kumbha',
  Pisces: 'Meena',
};

/**
 * The same lookup for a field typed as a plain string. A body this build has
 * never heard of keeps the server's word for it: unlike a code, that is a name.
 */
export function grahaName(name: string): string {
  return (GRAHA as Record<string, string | undefined>)[name] ?? name;
}

/** The same for a sign typed as a plain string. An unknown name shows as sent. */
export function rashiName(name: string): string {
  return (RASHI as Record<string, string | undefined>)[name] ?? name;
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
  CHANDRASHTAMA: 'Chandra is passing the eighth sign from your birth Chandra. Judgement is traditionally held to be less reliable now. Not the day to decide something you can’t revisit.',
  NAIDHANA_TARA: 'Today falls on the hardest of the nine stars counted from your birth star. Not the day for anything important you can move.',
  VIPAT_TARA: 'Today falls on the setback star counted from your birth star. Traditionally a day of delays, and better for plans with room in them.',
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
