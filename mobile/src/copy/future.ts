/**
 * The words of the Future tab's calendar: what a day is for, why, and where
 * its attention leans, plus one line of tradition for each life period.
 *
 * The voice rules forbid commands, so a day's plan is phrased as what it
 * suits and what suits another day, never "do" or "avoid". Nothing says
 * "your": the same words read on every saved profile.
 *
 * Not yet read by an astrologer.
 */
import type { AreaBand } from '../domain/rules/verdict';
import type { PlanetName, TaraBala } from './values';

/** The star's own name, as a reader would see it written. */
export const TARA_NAME: Readonly<Record<TaraBala, string>> = {
  JANMA: 'Janma',
  SAMPAT: 'Sampat',
  VIPAT: 'Vipat',
  KSHEMA: 'Kshema',
  PRATYAK: 'Pratyak',
  SADHANA: 'Sadhana',
  NAIDHANA: 'Naidhana',
  MITRA: 'Mitra',
  PARAMA_MITRA: 'Parama Mitra',
};

/** What the name means, as one word or two, for "the {gloss} star". */
export const TARA_GLOSS: Readonly<Record<TaraBala, string>> = {
  JANMA: 'birth',
  SAMPAT: 'gain',
  VIPAT: 'setback',
  KSHEMA: 'comfort',
  PRATYAK: 'obstacle',
  SADHANA: 'achievement',
  NAIDHANA: 'hardest',
  MITRA: 'friendly',
  PARAMA_MITRA: 'best friend',
};

/** The two planets whose closeness to Surya the day's verdict reads. */
export type WatchedPlanet = 'Mercury' | 'Moon';

/** What each stands for, inside "What it stands for, {x}, works less clearly". */
export const OUTSHONE: Readonly<Record<WatchedPlanet, string>> = {
  Mercury: 'thinking and speech',
  Moon: 'mood and the mind',
};

export interface PlanItems {
  good: readonly string[];
  later: readonly string[];
  helps: readonly string[];
}

/** Every day gets these from its verdict, so no list is ever empty for a good day. */
export const BAND_PLAN: Readonly<Record<'good' | 'mixed' | 'avoid-deciding' | 'ordinary', PlanItems>> = {
  good: {
    good: ['Starting things, asking for help and meeting people'],
    later: [],
    helps: [],
  },
  mixed: {
    good: ['Routine work, and finishing what is already started', 'Tidying, sorting and quiet study'],
    later: ['Starting something new, or making a big commitment'],
    helps: [],
  },
  'avoid-deciding': {
    good: ['Routine and familiar work'],
    later: ['Starting something new'],
    helps: [],
  },
  ordinary: {
    good: ['Whatever is already planned'],
    later: [],
    helps: [],
  },
};

/** What the day's star adds, after the verdict's own items. */
export const TARA_PLAN: Readonly<Record<TaraBala, PlanItems>> = {
  JANMA: {
    good: ['Simple plans and familiar routines'],
    later: ['A crowded schedule'],
    helps: ['Fewer things in the day, with room between them'],
  },
  SAMPAT: {
    good: ['Money matters and practical steps'],
    later: [],
    helps: [],
  },
  VIPAT: {
    good: ['Plans with room to move'],
    later: [],
    helps: ['Extra time between plans, for the small delays'],
  },
  KSHEMA: {
    good: ['Routine things, which tend to go smoothly'],
    later: [],
    helps: [],
  },
  PRATYAK: {
    good: ['Patient work that can wait for an answer'],
    later: ['Forcing a point'],
    helps: ['Saying a thing twice'],
  },
  SADHANA: {
    good: ['Getting things done, and delivering work'],
    later: [],
    helps: [],
  },
  NAIDHANA: {
    good: ['Rest and routine'],
    later: ['A confrontation', 'Anything important that can be moved'],
    helps: ['A light schedule'],
  },
  MITRA: {
    good: ['Working with others, and asking a favour'],
    later: [],
    helps: [],
  },
  PARAMA_MITRA: {
    good: ['Asking, launching and meeting people'],
    later: [],
    helps: [],
  },
};

export const OUTSHONE_PLAN: Readonly<Record<WatchedPlanet, PlanItems>> = {
  Mercury: {
    good: [],
    later: ['Important talks, pitches or negotiations'],
    helps: ['A second read of anything written, before it goes out', 'Saying the important things twice'],
  },
  Moon: {
    good: [],
    later: ['Choices that depend on mood'],
    helps: ['Time to settle before reacting'],
  },
};

export const CHANDRASHTAMA_PLAN: PlanItems = {
  good: [],
  later: ['Decisions that can’t be undone'],
  helps: ['A night’s sleep before any big choice'],
};

/** Inside "an area this chart {x}", from Reading's verdict for that area. */
export const LEAN_AREA: Readonly<Record<AreaBand, string>> = {
  strong: 'supports strongly',
  favourable: 'mostly supports',
  divided: 'is split on',
  strain: 'asks effort in',
  quiet: 'says little about',
};

/** Inside "the Reading tab finds this chart {x} {area}", in More details. */
export const LEAN_READING: Readonly<Record<AreaBand, string>> = {
  strong: 'clearest about',
  favourable: 'mostly good for',
  divided: 'split on',
  strain: 'asking effort in',
  quiet: 'saying little about',
};

/** One line of tradition for each planet's life period. Positive or neutral. */
export const PERIOD_NOTE: Readonly<Record<PlanetName, string>> = {
  Sun: 'Tradition links Surya’s period with authority, confidence and public life.',
  Moon: 'Tradition links Chandra’s period with home, feelings and care for others.',
  Mars: 'Tradition links Mangala’s period with energy, courage, land and property.',
  Mercury: 'Tradition links Budha’s period with learning, trade and communication.',
  Jupiter: 'Tradition links Guru’s period with growth, teachers, wisdom and family.',
  Venus: 'Tradition links Shukra’s period with comfort, art, relationships and pleasures.',
  Saturn: 'Tradition links Shani’s period with hard work, patience and responsibility.',
  Rahu: 'Tradition links Rahu’s period with ambition, change and the unfamiliar.',
  Ketu: 'Tradition links Ketu’s period with letting go, inner study and detachment.',
};
