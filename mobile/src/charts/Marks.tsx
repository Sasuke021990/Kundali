import { StyleSheet, View } from 'react-native';

import { TERM_WORD, type GlossaryKey } from '../copy/glossary';
import { space } from '../theme/tokens';
import { Term } from '../ui/Term';

/**
 * The traditional words that apply to one row, each tappable. A row with none
 * draws nothing, rather than an empty strip the height of a tap target.
 */
export function Marks({ terms }: { terms: (GlossaryKey | null | undefined | false)[] }) {
  const shown = terms.filter((term): term is GlossaryKey => Boolean(term));
  if (shown.length === 0) return null;
  return (
    <View style={styles.marks}>
      {shown.map((term) => (
        <Term key={term} name={term}>
          {TERM_WORD[term]}
        </Term>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  marks: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.md },
});
