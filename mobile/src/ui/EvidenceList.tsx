import { StyleSheet, View } from 'react-native';

import { TERM_WORD, termQuestion } from '../copy/glossary';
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
 *
 * Reasons that carry a group are shown under it, and the group is named once,
 * where it starts: the sentences say "this house", and the name above them
 * says which.
 */
export function EvidenceList({ reasons, testID }: EvidenceListProps) {
  return (
    <View testID={testID} style={styles.list}>
      {reasons.map((reason, index) => (
        <View key={reason.id} style={styles.item}>
          {reason.group && reason.group !== reasons[index - 1]?.group ? (
            <Text variant="label" tone="muted" style={index > 0 ? styles.group : undefined}>
              {reason.group}
            </Text>
          ) : null}
          <Text>{reason.claim}</Text>
          {reason.term ? (
            // A term from a newer server has no word here yet; its own name is
            // still better than a blank where the word should be.
            <Term
              name={reason.term}
              shown={reason.term in TERM_WORD ? termQuestion(reason.term) : undefined}
            >
              {TERM_WORD[reason.term] ?? reason.term}
            </Term>
          ) : null}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.sm },
  item: { gap: space.xs },
  group: { marginTop: space.sm },
});
