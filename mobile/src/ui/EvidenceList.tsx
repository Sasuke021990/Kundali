import { StyleSheet, View } from 'react-native';

import { space } from '../theme/tokens';
import type { Reason } from './reason';
import { Term } from './Term';
import { Text } from './Text';

export interface EvidenceListProps {
  reasons: Reason[];
  testID: string;
}

/**
 * The reasons behind a verdict, each as the whole sentence it owns.
 *
 * Every sentence is here whole, and each carries the word it turns on as a
 * tappable term - the reason a reader can trace a verdict to one rule rather
 * than to a mood. Rendered only by `WhyPanel`, which owns the disclosure.
 */
export function EvidenceList({ reasons, testID }: EvidenceListProps) {
  return (
    <View testID={testID} style={styles.list}>
      {reasons.map((reason) => (
        <View key={reason.id} style={styles.item}>
          <Text>{reason.claim}</Text>
          {reason.term ? <Term name={reason.term}>{reason.term}</Term> : null}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.sm },
  item: { gap: space.xs },
});
