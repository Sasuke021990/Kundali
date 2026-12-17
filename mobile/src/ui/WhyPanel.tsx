import { type ReactNode, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { copy } from '../copy';
import { MIN_TAP, space } from '../theme/tokens';
import { EvidenceList } from './EvidenceList';
import type { Reason } from './reason';
import { Text } from './Text';

export interface WhyPanelProps {
  /** What the app read, each in plain words. */
  reasons: Reason[];
  /** Rules pointing the other way. Left out, the panel shows none. */
  against?: Reason[];
  /**
   * The card's own rows, in place of the reason list. A ladder has a yes or a
   * no and a deciding marker per row, a tally has scores: shapes a flat list
   * of claims cannot carry.
   */
  children?: ReactNode;
  /** A note on how the reasons were counted, shown first once the panel is open. */
  note?: string;
  testID: string;
}

/**
 * The working behind a verdict, one tap away.
 *
 * This owns the whole affordance - the control, its label, its open state and
 * its rows - so that the gesture is identical on every card that states a
 * verdict, while each card keeps its own body. A tally, a five-rung ladder and
 * a nine-row timeline have no business sharing a layout; they have every
 * business sharing a way to show their reasons.
 *
 * It fetches nothing. Every reason is derived from a payload the card already
 * holds, so the working is there offline too.
 */
export function WhyPanel({ reasons, against = [], children, note, testID }: WhyPanelProps) {
  const [open, setOpen] = useState(false);
  // A tap that opens nothing is worse than no tap at all: a quiet area and an
  // ordinary day have nothing to justify, and the card says so by staying flat.
  if (reasons.length === 0 && against.length === 0 && !children) {
    return null;
  }
  return (
    <View style={styles.panel}>
      <Pressable
        testID={`${testID}-control`}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((was) => !was)}
        style={styles.control}
      >
        <Text tone="accent" variant="label">
          {copy.whyThis}
        </Text>
      </Pressable>
      {open ? (
        <View testID={testID} style={styles.body}>
          {note ? <Text tone="muted">{note}</Text> : null}
          {children}
          {reasons.length > 0 ? (
            <>
              <Text variant="label">{copy.areaSupporting}</Text>
              <EvidenceList reasons={reasons} testID={`${testID}-for`} />
            </>
          ) : null}
          {against.length > 0 ? (
            <>
              <Text variant="label">{copy.areaOpposing}</Text>
              <EvidenceList reasons={against} testID={`${testID}-against`} />
            </>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { gap: space.xs },
  control: { justifyContent: 'center', minHeight: MIN_TAP },
  body: { gap: space.sm },
});
