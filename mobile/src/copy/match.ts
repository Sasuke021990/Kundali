/**
 * The words for a match: the eight measures, their values, and the four bands.
 *
 * The server names the case; the app owns the words, exactly as `values.ts`
 * does. Each table is keyed by a union taken from the contract, so a value the
 * server adds is a compile error here rather than a blank on screen — and
 * because all six of these fields are open at runtime (`x-open-enum`), call
 * sites read them through `describe` rather than indexing directly, so a value
 * from a newer server costs one sentence instead of a crash.
 *
 * Nothing here advises for or against a marriage. The four bands are the
 * server's own (the app invents no label it does not have), but each is worded
 * as a statement about the tally and what the measures found. Nothing here
 * states a consequence for illness, death, lifespan, divorce or fertility.
 */
import type { components } from '../api/generated/contract';
import type { GlossaryKey } from './glossary';

type Schemas = components['schemas'];

export type Varna = Schemas['VarnaKoota']['male_varna'];
export type Vashya = Schemas['VashyaKoota']['male_vashya'];
export type Yoni = Schemas['YoniKoota']['male_yoni'];
export type Gana = Schemas['GanaKoota']['male_gana'];
export type Nadi = Schemas['NadiKoota']['male_nadi'];
export type MatchVerdict = Schemas['GunMilan']['verdict'];
export type KootaName = keyof Schemas['Ashtakoota'];

export const VARNA: Record<Varna, string> = {
  Brahmin: 'Brahmin, the class the tradition places highest on this measure',
  Kshatriya: 'Kshatriya, the second of the four',
  Vaishya: 'Vaishya, the third of the four',
  Shudra: 'Shudra, the fourth of the four',
};

export const VASHYA: Record<Vashya, string> = {
  Chatushpada: 'Chatushpada, the four-footed group',
  Manava: 'Manava, the human group',
  Jalachara: 'Jalachara, the water-dwelling group',
  Vanachara: 'Vanachara, the wild group',
  Keeta: 'Keeta, the insect group',
};

export const YONI: Record<Yoni, string> = {
  Buffalo: 'the buffalo',
  Cat: 'the cat',
  Cow: 'the cow',
  Deer: 'the deer',
  Dog: 'the dog',
  Elephant: 'the elephant',
  Horse: 'the horse',
  Lion: 'the lion',
  Mongoose: 'the mongoose',
  Monkey: 'the monkey',
  Rat: 'the rat',
  Serpent: 'the serpent',
  Sheep: 'the sheep',
  Tiger: 'the tiger',
};

export const GANA: Record<Gana, string> = {
  Deva: 'Deva, the mild temperament',
  Manushya: 'Manushya, the mixed temperament',
  Rakshasa: 'Rakshasa, the forceful temperament',
};

export const NADI: Record<Nadi, string> = {
  Aadi: 'Aadi, the first channel',
  Madhya: 'Madhya, the middle channel',
  Antya: 'Antya, the last channel',
};

/**
 * The four bands, each worded as the tally rather than as counsel.
 *
 * `{total}` and `{maximum}` come from the server's own figures, never from a
 * thirty-six written into the app. The band is the server's judgement, so the
 * app neither invents one nor softens the one it was given.
 *
 * What each sentence may say is bounded by what the band actually decides:
 * `total >= N and not nadi_active and manglik_compatible`
 * (`compatibility.py:518-526`), and nothing else. It does not know how many of
 * the eight agreed, nor whether any of them reports a dosha, and both are
 * falsifiable - a pair at full marks with a one-sided Mars reading lands in
 * the third band with eight full scores and no dosha anywhere. So each
 * sentence names the figure and the band's place on the scale, and leaves what
 * the measures found to the measures, which are on the same screen.
 */
export const MATCH_VERDICT: Record<MatchVerdict, string> = {
  EXCELLENT:
    'The eight measures come to {total} of {maximum}, in the highest of the four bands this reckoning uses.',
  GOOD_AND_FAVORABLE:
    'The eight measures come to {total} of {maximum}, in the second of the four bands this reckoning uses.',
  ACCEPTABLE_WITH_DOSHA_REMEDIES:
    'The eight measures come to {total} of {maximum}, in the third of the four bands this reckoning uses. Each measure has its own figure.',
  NOT_RECOMMENDED:
    'The eight measures come to {total} of {maximum}, in the lowest of the four bands this reckoning uses. Each measure has its own figure.',
};

/** The eight, in the order the tradition counts them: one point up to eight. */
export const KOOTA_ORDER = [
  'varna',
  'vashya',
  'tara',
  'yoni',
  'graha_maitri',
  'gana',
  'bhakoot',
  'nadi',
] as const satisfies readonly KootaName[];

export const KOOTA_LABEL: Record<KootaName, string> = {
  varna: 'Varna',
  vashya: 'Vashya',
  tara: 'Tara',
  yoni: 'Yoni',
  graha_maitri: 'Graha Maitri',
  gana: 'Gana',
  bhakoot: 'Bhakoot',
  nadi: 'Nadi',
};

export const KOOTA_TERM: Record<KootaName, GlossaryKey> = {
  varna: 'varna',
  vashya: 'vashya',
  tara: 'taraKoota',
  yoni: 'yoni',
  graha_maitri: 'grahaMaitri',
  gana: 'gana',
  bhakoot: 'bhakoot',
  nadi: 'nadiKoota',
};

/**
 * One sentence per measure, saying what it compared.
 *
 * Six of the eight name a value for each person, so both `{male}` and
 * `{female}` appear: a sentence that named one would read as a fact about the
 * pair rather than a comparison. Tara counts stars in both directions and
 * Bhakoot counts signs, so those two describe the count instead.
 *
 * The Bhakoot count runs from her sign to his:
 * `moon_distance = ((male_sign - female_sign) % 12) + 1` (`compatibility.py:480`),
 * so Leo against Gemini gives three, Gemini-Cancer-Leo being three. The first
 * number is therefore where his sign stands counted from hers, and naming it
 * the other way round reverses both halves of the sentence.
 */
export const KOOTA_SENTENCE: Record<KootaName, string> = {
  varna: 'His Chandra sign falls in {male}; hers falls in {female}.',
  vashya: 'His Chandra sign belongs to {male}; hers belongs to {female}.',
  tara: 'Counted from his birth star to hers and back again, {direction}.',
  yoni: 'His birth star carries {male}; hers carries {female}.',
  graha_maitri: 'His Chandra sign is ruled by {male}, hers by {female}.',
  gana: 'His birth star is {male}; hers is {female}.',
  bhakoot: 'His Chandra sign stands {forward} signs from hers, and hers {back} from his.',
  nadi: 'His birth star falls in {male}; hers falls in {female}.',
};

/** What the two directions of the Tara count found, for `{direction}`. */
export const TARA_DIRECTIONS: Record<'both' | 'his' | 'hers' | 'neither', string> = {
  both: 'both counts land favourably',
  his: 'the count from his star to hers lands favourably and the other does not',
  hers: 'the count from her star to his lands favourably and the other does not',
  neither: 'neither count lands favourably',
};
