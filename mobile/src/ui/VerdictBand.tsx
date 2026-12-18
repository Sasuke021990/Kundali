import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { copy } from '../copy';
import { GLOSSARY } from '../copy/glossary';
import type { DayBand, DayVerdict, RungName } from '../domain/dayVerdict';
import { space } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';
import { Illustration } from './Illustration';
import type { IllustrationName } from './illustrations';
import { PlainHeading } from './PlainHeading';
import { Term } from './Term';
import { Text } from './Text';
import { Tile } from './Tile';
import { WhyPanel } from './WhyPanel';

/** The day in a few words. The summary above the card opens on the same ones. */
export const BAND_WORD: Record<DayBand, string> = {
  'avoid-deciding': copy.bandAvoidDeciding,
  mixed: copy.bandMixed,
  good: copy.bandGood,
  ordinary: copy.bandOrdinary,
};

const RUNG_WORD: Record<RungName, string> = {
  chandrashtama: copy.reasonChandrashtama,
  taraHard: copy.reasonTaraHard,
  window: copy.reasonWindow,
  combust: copy.reasonCombust,
  taraKind: copy.reasonTaraKind,
  ordinary: copy.reasonOrdinary,
};

export interface VerdictBandProps {
  verdict: DayVerdict;
  /** True when no profile is saved, so the chart rows could not be checked. */
  partial: boolean;
  /**
   * What the deciding row's own value means, where the server sent a value
   * with a sentence behind it. The glossary says what a tara bala is; this
   * says what today's is.
   */
  means?: string | null;
  /** True over a saved day that has ended, which is no longer today. */
  past?: boolean;
  /** A scene across the top of the card. */
  picture?: IllustrationName;
  /** More about the day, under what decided it: on Today, the summary. */
  children?: ReactNode;
  testID?: string;
}

/**
 * What today is for, and the ladder that decided it.
 *
 * The whole ladder is shown on request, in the order the app judges in, with
 * each row's own outcome. A verdict the reader cannot take apart is the hidden
 * priority table the design rules out.
 *
 * The band word leads and the technique behind it sits quiet beneath, so a
 * reader who has never met a tara bala still learns what the day is for. The
 * ladder keeps its own shape - a yes or a no and a deciding marker per row is
 * not a list of claims - and only the way in is shared with every other card.
 */
export function VerdictBand({
  verdict,
  partial,
  means = null,
  past = false,
  picture,
  children,
  testID = 'day-band',
}: VerdictBandProps) {
  const { palette } = useTheme();
  // The first row that matched is the one that decided it; -1 when none did.
  const decidedAt = verdict.seen.findIndex((rung) => rung.matched);
  return (
    <Tile tone="lavender" large testID={testID}>
      {picture ? <Illustration name={picture} aspect={1344 / 928} style={styles.picture} /> : null}
      <PlainHeading
        name={past ? copy.todayVerdictNamePast : copy.todayVerdictName}
        line={BAND_WORD[verdict.band]}
        term={verdict.term ?? undefined}
        testID={`${testID}-word`}
        large
      />
      {means ? <Text>{means}</Text> : null}
      <Text tone="muted">
        {verdict.term ? GLOSSARY[verdict.term].why : copy.bandOrdinaryNote}
      </Text>
      {partial ? <Text tone="muted">{copy.todayAddDetails}</Text> : null}
      {children}
      <WhyPanel reasons={[]} testID={`${testID}-why`}>
        <View testID={`${testID}-ladder`} style={styles.ladder}>
          <Text tone="muted">{copy.todayLadder}</Text>
          {verdict.seen.map((row, index) => (
            <View
              key={row.name}
              testID={`${testID}-rung-${row.name}`}
              style={[styles.row, { borderBottomColor: palette.border }]}
            >
              <View style={styles.answer}>
                <Text tone={row.matched ? 'accent' : 'muted'}>
                  {row.matched ? copy.ladderYes : copy.ladderNo}
                </Text>
                {index === decidedAt ? (
                  <Text variant="label" tone="accent">
                    {copy.ladderDecided}
                  </Text>
                ) : null}
              </View>
              {row.term ? (
                <Term name={row.term}>{RUNG_WORD[row.name]}</Term>
              ) : (
                <Text>{RUNG_WORD[row.name]}</Text>
              )}
            </View>
          ))}
        </View>
      </WhyPanel>
    </Tile>
  );
}

const styles = StyleSheet.create({
  picture: { borderRadius: 20, marginBottom: space.xs },
  ladder: { gap: space.xs, paddingTop: space.sm },
  answer: { gap: 2 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
