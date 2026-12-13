import { StyleSheet, View } from 'react-native';

import { copy, GRAHA } from '../copy';
import { space } from '../theme/tokens';
import { Text } from '../ui/Text';
import { ABBREVIATIONS, GRAHA_ORDER } from './model';

/** What the two-letter names in the chart stand for. */
export function AbbreviationKey() {
  return (
    <View testID="abbreviation-key" style={styles.key}>
      <Text variant="label" tone="muted">
        {copy.chartKey}
      </Text>
      <View style={styles.row}>
        {GRAHA_ORDER.map((name) => (
          <Text key={name} variant="label" tone="muted">
            {`${ABBREVIATIONS[name]} ${GRAHA[name]}`}
          </Text>
        ))}
      </View>
      <Text variant="label" tone="muted">
        {copy.chartKeyRetrograde}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  key: { gap: space.sm },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
});
