import { StyleSheet, View } from 'react-native';

import type { GlossaryKey } from '../copy/glossary';
import { space } from '../theme/tokens';
import { Term } from './Term';
import { Text } from './Text';

export type PlainHeadingProps = {
  /** The traditional word for it, quiet beneath. Tappable against the glossary. */
  term?: GlossaryKey;
  /**
   * The word to show for `term`. `GlossaryEntry` holds only `what` and `why`,
   * so the word a reader sees is the caller's to choose; left out, it is read
   * out of the key itself.
   */
  termWord?: string;
  /** For a card whose own tests name its heading. */
  testID?: string;
  /** Sets the claim large, for a header card's one big statement. */
  large?: boolean;
} & (
  | {
      /** The whole claim, in plain words. This is what the card leads with. */
      line: string;
      /** Which section this is, above the claim. */
      name?: string;
    }
  | {
      /** A card whose rows are the claim has a name and no line. */
      line?: undefined;
      name: string;
    }
);

/**
 * A plain sentence, with the word for it quiet underneath.
 *
 * The sentence is the heading and the term is a sibling button, never the
 * other way round and never nested: a node cannot be both a heading and a
 * button, and it was that collision which left two cards unnavigable by
 * heading after the accessibility pass. This way a reader who knows the
 * vocabulary still sees their word, and a reader who does not never has to
 * learn it to understand the card.
 *
 * A card may also name its section above the sentence. The name is then the
 * heading and the sentence is text: two headings on one card would make a
 * reader moving by heading stop twice for the same thing.
 */
export function PlainHeading({ line, name, term, termWord, testID, large = false }: PlainHeadingProps) {
  return (
    <View style={styles.group}>
      {name ? (
        <Text variant="title" accessibilityRole="header">
          {name}
        </Text>
      ) : null}
      {line ? (
        <Text
          variant={large ? 'heading' : 'title'}
          accessibilityRole={name ? undefined : 'header'}
          testID={testID}
        >
          {line}
        </Text>
      ) : null}
      {term ? <Term name={term}>{termWord ?? wordFor(term)}</Term> : null}
    </View>
  );
}

/** `taraBala` reads as "Tara Bala", `mahadasha` as "Mahadasha". */
function wordFor(key: string): string {
  return key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/\b[a-z]/g, (c) => c.toUpperCase());
}

const styles = StyleSheet.create({
  group: { gap: space.xs },
});
