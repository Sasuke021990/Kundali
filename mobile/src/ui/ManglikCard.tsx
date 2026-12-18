import { StyleSheet, View } from 'react-native';

import type { CompatibilityResult } from '../api/client';
import { copy, fill } from '../copy';
import { space } from '../theme/tokens';
import { PlainHeading } from './PlainHeading';
import { Text } from './Text';
import { Tile } from './Tile';

type Analysis = CompatibilityResult['manglik_analysis'];
type Person = Analysis['male'];

export interface ManglikCardProps {
  analysis: Analysis;
  groomName: string;
  brideName: string;
}

/**
 * One whole sentence for one person's reading.
 *
 * `is_manglik` is already `raw_manglik and not cancelled`
 * (`compatibility.py:303`), so a cancelled reading has to be told apart from
 * one that was never raised: the first is a judgement another placement undid,
 * the second is nothing found at all, and a reader told "no" in both cases
 * cannot check either against another source.
 */
function sentenceFor(person: Person, name: string): string {
  if (person.is_manglik) return fill(copy.matchManglikIs, { name });
  if (person.raw_manglik) return fill(copy.matchManglikCancelled, { name });
  return fill(copy.matchManglikNot, { name });
}

/**
 * What the two readings came to, in one line.
 *
 * `is_manglik` is already `raw_manglik and not cancelled`
 * (`compatibility.py:303`), so counting only what stands would head a
 * cancelled reading "Neither reading came out Manglik." - the very conflation
 * `sentenceFor` exists to prevent, printed in the largest type on the card and
 * read by someone the plain line is meant to satisfy on its own. A reading
 * that was raised and undone is a judgement another placement cancelled, not
 * nothing found, and a reader told "no" for both cannot check either against
 * another source.
 */
function leading(analysis: Analysis): string {
  const both = [analysis.male, analysis.female];
  const standing = both.filter((person) => person.is_manglik).length;
  if (standing === 0) {
    return both.some((person) => person.raw_manglik)
      ? copy.matchManglikCancelledHead
      : copy.matchManglikNeither;
  }
  if (standing === 1) return copy.matchManglikOneOfTwo;
  return copy.matchManglikBothRead;
}

/**
 * The Mars reading for both people, kept apart from the thirty-six points.
 *
 * It is shown separately because the tradition treats it as its own question -
 * the engine's own docstring says a high total does not erase an uncancelled
 * mismatch. Nothing here says what a reading means for anyone's life: it says
 * which houses Mars fell in and whether the reading stood.
 *
 * It gets no panel. Its sentences already carry their own reasoning - each
 * names the houses the reading counts and where they are counted from - so a
 * panel would restate what the card says.
 */
export function ManglikCard({ analysis, groomName, brideName }: ManglikCardProps) {
  return (
    <Tile tone="peach" testID="manglik">
      <PlainHeading line={leading(analysis)} term="manglik" />
      <Text variant="label" tone="muted">
        {copy.matchManglikTitle}
      </Text>
      <View style={styles.readings}>
        <Text>{sentenceFor(analysis.male, groomName)}</Text>
        <Text>{sentenceFor(analysis.female, brideName)}</Text>
      </View>
      {analysis.is_mutually_cancelled ? <Text tone="muted">{copy.matchManglikBoth}</Text> : null}
      {analysis.is_compatible ? null : (
        <Text tone="muted">{copy.matchManglikOneSided}</Text>
      )}
    </Tile>
  );
}

const styles = StyleSheet.create({
  readings: { gap: space.xs },
});
