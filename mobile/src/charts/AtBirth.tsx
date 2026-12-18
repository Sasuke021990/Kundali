import { StyleSheet, View } from 'react-native';

import type { NatalChartResult } from '../api/client';
import { copy, rashiName } from '../copy';
import { CHANDRA_NOTE, RISING_NOTE, STAR_NOTE } from '../copy/birth';
import { TERM_WORD, type GlossaryKey } from '../copy/glossary';
import { space } from '../theme/tokens';
import { PlainHeading } from '../ui/PlainHeading';
import { Term } from '../ui/Term';
import { Text } from '../ui/Text';
import { Tile } from '../ui/Tile';
import { TileIcon, type IconName } from '../ui/TileIcon';

/**
 * The three facts people ask about first - the rising sign, the Chandra sign
 * and the birth star - each with one line of what tradition says about it.
 *
 * Degree, pada and ruler are left out on purpose: a reader new to astrology
 * has no use for them, and the traditional word under each row still opens
 * its explanation.
 */
export function AtBirth({ chart }: { chart: NatalChartResult }) {
  const rising = chart.lagna.sign;
  const moon = chart.planets.Moon;
  return (
    <View testID="chart-birth" style={styles.group}>
      <PlainHeading name={copy.chartBirthName} />
      <Fact
        testID="birth-rising"
        icon="sunny-outline"
        label={copy.chartRisingSign}
        value={rashiName(rising)}
        note={noteFor(RISING_NOTE, rising)}
        term="lagna"
      />
      <Fact
        testID="birth-chandra"
        icon="moon-outline"
        label={copy.chartMoonSign}
        value={rashiName(moon.sign)}
        note={noteFor(CHANDRA_NOTE, moon.sign)}
        term="rashi"
      />
      <Fact
        testID="birth-star"
        icon="star-outline"
        label={copy.chartBirthStar}
        value={moon.nakshatra}
        note={noteFor(STAR_NOTE, moon.nakshatra)}
        term="nakshatra"
      />
    </View>
  );
}

/** A name the table has never met gets no sentence rather than a wrong one. */
function noteFor(table: Readonly<Record<string, string>>, name: string): string | null {
  return Object.prototype.hasOwnProperty.call(table, name) ? (table[name] ?? null) : null;
}

function Fact({
  label,
  value,
  note,
  term,
  icon,
  testID,
}: {
  label: string;
  value: string;
  note: string | null;
  term: GlossaryKey;
  icon: IconName;
  testID: string;
}) {
  return (
    <Tile tone="lavender" testID={testID} style={styles.fact}>
      <TileIcon name={icon} testID={`${testID}-icon`} />
      <View style={styles.words}>
        <Text variant="label" tone="muted">
          {label}
        </Text>
        <Text variant="title">{value}</Text>
        {note ? <Text>{note}</Text> : null}
        <View style={styles.term}>
          <Term name={term}>{TERM_WORD[term]}</Term>
        </View>
      </View>
    </Tile>
  );
}

const styles = StyleSheet.create({
  group: { gap: space.xs },
  fact: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md, marginTop: space.sm },
  words: { flex: 1, gap: 2 },
  term: { flexDirection: 'row' },
});
