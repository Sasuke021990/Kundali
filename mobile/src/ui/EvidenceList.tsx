import { StyleSheet, View } from 'react-native';

import { fill } from '../copy';
import { RULE_COPY } from '../copy/rules';
import type { Rule } from '../domain/rules/rule';
import { space } from '../theme/tokens';
import { Term } from './Term';
import { Text } from './Text';

export interface EvidenceListProps {
  rules: Rule[];
  testID: string;
}

/**
 * The rules behind a verdict, each as the whole sentence it owns.
 *
 * Every sentence on the card is here, and every one carries the word it turns
 * on as a tappable term - the third tap of the design, and the reason a reader
 * can trace a verdict to one rule rather than to a mood.
 */
export function EvidenceList({ rules, testID }: EvidenceListProps) {
  return (
    <View testID={testID} style={styles.list}>
      {rules.map((rule) => (
        <View key={rule.id} style={styles.item}>
          <Text>{fill(RULE_COPY[rule.sentence], rule.values)}</Text>
          <Term name={rule.explain}>{rule.explain}</Term>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.sm },
  item: { gap: space.xs },
});
