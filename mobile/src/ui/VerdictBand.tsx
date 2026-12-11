import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { copy } from '../copy';
import { GLOSSARY } from '../copy/glossary';
import type { DayBand, DayReason, DayVerdict } from '../domain/dayVerdict';
import { glossaryFor } from '../domain/dayVerdict';
import { space } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';
import { Button } from './Button';
import { Card } from './Card';
import { Term } from './Term';
import { Text } from './Text';

const BAND_WORD: Record<DayBand, string> = {
  'avoid-deciding': copy.bandAvoidDeciding,
  mixed: copy.bandMixed,
  good: copy.bandGood,
  ordinary: copy.bandOrdinary,
};

const REASON_WORD: Record<DayReason, string> = {
  chandrashtama: copy.reasonChandrashtama,
  tara: copy.reasonTara,
  window: copy.reasonWindow,
  combust: copy.reasonCombust,
  ordinary: copy.reasonOrdinary,
};

export interface VerdictBandProps {
  verdict: DayVerdict;
  /** True when no profile is saved, so the chart rows could not be checked. */
  partial: boolean;
  testID?: string;
}

/**
 * What today is for, and the ladder that decided it.
 *
 * The whole ladder is shown on request, in the order the app judges in, with
 * each row's own outcome. A verdict the reader cannot take apart is the hidden
 * priority table the design rules out.
 */
export function VerdictBand({ verdict, partial, testID = 'day-band' }: VerdictBandProps) {
  const [why, setWhy] = useState(false);
  const { palette } = useTheme();
  const key = glossaryFor[verdict.reason];
  return (
    <Card testID={testID}>
      <Text variant="title" testID={`${testID}-word`}>
        {BAND_WORD[verdict.band]}
      </Text>
      <Text tone="muted">{key ? GLOSSARY[key].why : copy.bandOrdinaryNote}</Text>
      {partial ? <Text tone="muted">{copy.todayAddDetails}</Text> : null}
      <Button
        title={why ? copy.todayWhyHide : copy.todayWhy}
        variant="quiet"
        onPress={() => setWhy((open) => !open)}
      />
      {why ? (
        <View testID={`${testID}-ladder`} style={styles.ladder}>
          <Text tone="muted">{copy.todayLadder}</Text>
          {verdict.seen.map((row, index) => (
            <View
              key={`${row.reason}-${index}`}
              style={[styles.row, { borderBottomColor: palette.border }]}
            >
              <Text tone={row.matched ? 'accent' : 'muted'}>
                {row.matched ? copy.ladderYes : copy.ladderNo}
              </Text>
              {glossaryFor[row.reason] ? (
                <Term name={glossaryFor[row.reason]!}>{REASON_WORD[row.reason]}</Term>
              ) : (
                <Text>{REASON_WORD[row.reason]}</Text>
              )}
            </View>
          ))}
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  ladder: { gap: space.xs, paddingTop: space.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
