import { StyleSheet, View } from 'react-native';

import type { CompatibilityResult } from '../api/client';
import { copy, fill, grahaName } from '../copy';
import {
  GANA,
  KOOTA_LABEL,
  KOOTA_ORDER,
  KOOTA_SENTENCE,
  KOOTA_TERM,
  NADI,
  TARA_DIRECTIONS,
  VARNA,
  VASHYA,
  YONI,
  type KootaName,
} from '../copy/match';
import { describe } from '../copy/values';
import { radius, space } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';
import { Term } from './Term';
import { Text } from './Text';

type Breakdown = CompatibilityResult['ashtakoota_breakdown'];

export interface KootaListProps {
  breakdown: Breakdown;
}

/** What a measure reports about a dosha. Only three of the eight can. */
function doshaOf(breakdown: Breakdown, koota: KootaName): 'stands' | 'cancelled' | null {
  switch (koota) {
    case 'gana':
      // The only one of the three with no cancellation field of its own.
      return breakdown.gana.gana_dosha ? 'stands' : null;
    case 'bhakoot':
      if (breakdown.bhakoot.is_cancelled) return 'cancelled';
      return breakdown.bhakoot.bhakoot_dosha ? 'stands' : null;
    case 'nadi':
      if (breakdown.nadi.is_cancelled) return 'cancelled';
      return breakdown.nadi.nadi_dosha ? 'stands' : null;
    default:
      return null;
  }
}

/**
 * The sentence for one measure, with its own values in it.
 *
 * Six of the eight name a value for each person. Tara is scored from two
 * booleans instead, and Bhakoot from a count the server sends as `"3/11"` -
 * two numbers joined by a slash rather than a case, so it is read apart and
 * the sentence is dropped if it does not parse.
 */
function sentenceFor(breakdown: Breakdown, koota: KootaName): string | null {
  switch (koota) {
    case 'varna':
      return fill(KOOTA_SENTENCE.varna, {
        male: describe(VARNA, breakdown.varna.male_varna),
        female: describe(VARNA, breakdown.varna.female_varna),
      });
    case 'vashya':
      return fill(KOOTA_SENTENCE.vashya, {
        male: describe(VASHYA, breakdown.vashya.male_vashya),
        female: describe(VASHYA, breakdown.vashya.female_vashya),
      });
    case 'tara': {
      const { m_to_f_favorable: his, f_to_m_favorable: hers } = breakdown.tara;
      const which = his && hers ? 'both' : his ? 'his' : hers ? 'hers' : 'neither';
      return fill(KOOTA_SENTENCE.tara, { direction: TARA_DIRECTIONS[which] });
    }
    case 'yoni':
      return fill(KOOTA_SENTENCE.yoni, {
        male: describe(YONI, breakdown.yoni.male_yoni),
        female: describe(YONI, breakdown.yoni.female_yoni),
      });
    case 'graha_maitri':
      return fill(KOOTA_SENTENCE.graha_maitri, {
        male: grahaName(breakdown.graha_maitri.male_moon_lord),
        female: grahaName(breakdown.graha_maitri.female_moon_lord),
      });
    case 'gana':
      return fill(KOOTA_SENTENCE.gana, {
        male: describe(GANA, breakdown.gana.male_gana),
        female: describe(GANA, breakdown.gana.female_gana),
      });
    case 'bhakoot': {
      const [forward, back] = breakdown.bhakoot.relative_position.split('/');
      if (!forward || !back) return copy.matchBhakootUnknown;
      return fill(KOOTA_SENTENCE.bhakoot, { forward, back });
    }
    case 'nadi':
      return fill(KOOTA_SENTENCE.nadi, {
        male: describe(NADI, breakdown.nadi.male_nadi),
        female: describe(NADI, breakdown.nadi.female_nadi),
      });
    default:
      return null;
  }
}

/**
 * The eight measures, each with its figure, its values and its own term.
 *
 * The label and the sentence are siblings rather than one `Text`: a `Term`
 * inside a sentence puts a `Pressable` inside a `Text`, where its minimum tap
 * size does not lay out, and the sentence would be two fragments joined at
 * runtime.
 */
export function KootaList({ breakdown }: KootaListProps) {
  const { palette } = useTheme();
  return (
    <View testID="koota-list" style={[styles.list, styles.plain, { backgroundColor: palette.background }]}>
      <Text variant="label" tone="muted">
        {copy.matchKootaTitle}
      </Text>
      <Text>
        <Term name="dosha">{copy.matchTermDosha}</Term>
      </Text>
      {KOOTA_ORDER.map((koota) => {
        const measure = breakdown[koota];
        const sentence = sentenceFor(breakdown, koota);
        const dosha = doshaOf(breakdown, koota);
        return (
          <View key={koota} testID={`koota-${koota}`} style={styles.row}>
            <Text>
              <Term name={KOOTA_TERM[koota]}>{KOOTA_LABEL[koota]}</Term>
            </Text>
            <Text>{fill(copy.matchMeasure, { score: measure.score, max: measure.max })}</Text>
            {sentence ? <Text tone="muted">{sentence}</Text> : null}
            {dosha ? (
              <Text tone="muted">
                {dosha === 'stands' ? copy.matchDoshaStands : copy.matchDoshaCancelled}
              </Text>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.sm },
  plain: { borderRadius: radius.sm, padding: space.md },
  row: { gap: space.xs },
});
