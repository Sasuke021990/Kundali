import { StyleSheet, View } from 'react-native';

import type { TimingResult } from '../api/client';
import { copy, fill, GRAHA } from '../copy';
import { HOUSE_ORDINAL, HOUSE_TOPIC } from '../copy/birth';
import { describeDate } from '../domain/time';
import { space } from '../theme/tokens';
import { Card } from '../ui/Card';
import { PlainHeading } from '../ui/PlainHeading';
import { planetPicture } from '../ui/DashaCard';
import { Illustration } from '../ui/Illustration';
import { Text } from '../ui/Text';

/**
 * The four slow planets stay in a sign for months or years, so a line about
 * them stays true long after it is read. Surya, Chandra and the rest move on
 * in days or weeks and are left to Today.
 */
const SLOW = ['Jupiter', 'Saturn', 'Rahu', 'Ketu'] as const;

/**
 * Which part of life each slow planet is passing through now, counting houses
 * from the rising sign so the numbers match the birth chart picture.
 *
 * It reads Today's saved timing answer and makes no call of its own. Before
 * Today has run there is nothing to read, and the card says when there will
 * be. The date is the one Today worked out, so an old answer shows its age.
 */
export function RightNow({ timing }: { timing: TimingResult | null }) {
  return (
    <Card testID="chart-right-now">
      <PlainHeading name={copy.chartRightNowName} />
      {timing ? <Lines timing={timing} /> : <Text tone="muted">{copy.chartNowNone}</Text>}
    </Card>
  );
}

function Lines({ timing }: { timing: TimingResult }) {
  return (
    <View style={styles.list}>
      <Text tone="muted">
        {fill(copy.chartRightNowAsOf, { date: describeDate(timing.target_timestamp.local.slice(0, 10)) })}
      </Text>
      {SLOW.map((name) => {
        const house = timing.transits[name]?.house_from_lagna;
        if (!house || !HOUSE_TOPIC[house]) return null;
        return (
          <View key={name} testID={`now-${name}`} style={styles.row}>
            <Illustration name={planetPicture(name)} size={40} />
            <Text style={styles.line}>
              {fill(copy.chartRightNowLine, {
                planet: GRAHA[name],
                house: HOUSE_ORDINAL[house] ?? '',
                topic: HOUSE_TOPIC[house] ?? '',
              })}
            </Text>
          </View>
        );
      })}
      <Text tone="muted">{copy.chartRightNowFuture}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  line: { flex: 1 },
});
