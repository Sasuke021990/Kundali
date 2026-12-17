import { StyleSheet, View } from 'react-native';

import { AREA_LINE } from '../copy/areas';
import { copy, fill, GRAHA } from '../copy';
import { AREAS, type AreaId } from '../domain/rules/areas';
import type { DashaLevel } from '../domain/rules/facts';
import type { Coming, LiveLord } from '../domain/rules/markers';
import { describeDate } from '../domain/time';
import type { AreaBand, AreaVerdict } from '../domain/rules/verdict';
import { space } from '../theme/tokens';
import { Card } from './Card';
import { PlainHeading } from './PlainHeading';
import { reasonsFromRules } from './reason';
import { Text } from './Text';
import { WhyPanel } from './WhyPanel';

const AREA_TITLE: Record<AreaId, string> = {
  self: copy.areaSelf,
  money: copy.areaMoney,
  home: copy.areaHome,
  career: copy.areaCareer,
  partnership: copy.areaPartnership,
};

const BAND_WORD: Record<AreaBand, string> = {
  strong: copy.areaStrong,
  favourable: copy.areaFavourable,
  divided: copy.areaDivided,
  strain: copy.areaStrain,
  quiet: copy.areaQuiet,
};

const LIVE_SENTENCE: Record<LiveLord['level'], string> = {
  now: copy.areaLiveNow,
  'this-sub-period': copy.areaLiveSubPeriod,
};

/** Each level of period gets its own sentence, so two dates read apart. */
const PERIOD_SENTENCE: Record<DashaLevel, string> = {
  mahadasha: copy.areaComingPeriodMain,
  antardasha: copy.areaComingPeriodSub,
  pratyantardasha: copy.areaComingPeriodShort,
};

function sentenceFor(marker: Coming): string {
  if (marker.kind === 'planet-arriving') return copy.areaComingTransit;
  return PERIOD_SENTENCE[marker.level ?? 'mahadasha'];
}

export interface AreaCardProps {
  verdict: AreaVerdict;
  rank: number;
  of: number;
  /** The period lord tied to this area now, if one is. */
  live: LiveLord | null;
  coming: Coming[];
}

/**
 * One life area: what its band means for it, what is coming, and the rules
 * that said so.
 *
 * The card leads with a sentence about this area rather than a label and a
 * sentence about the tally. The band word it replaces said the same thing on
 * all five cards - a reader learned how the band was computed instead of what
 * it meant for them - so the word drops to the quiet line beside the rank,
 * where it still makes the ranking scannable.
 *
 * The strain band keeps a hedge the per-area line does not carry: the line
 * says where the effort goes, and the hedge says what the reading does not
 * claim. That is a statement about the method, so it is one sentence for the
 * band and not five for the areas.
 *
 * Both sides of a divided area live in the panel like every other band's. They
 * used to print in the body as well, which meant opening a divided card showed
 * every rule twice. A near-tie still gets no confident paragraph: the panel
 * shows the two sides and names neither a winner.
 *
 * The area's name sits centred above the line, as every section on Today does,
 * and is the card's heading. The note that rules are counted and not weighed is
 * the Reading screen's to say once; on each card it was the same sentence five
 * times.
 */
export function AreaCard({ verdict, rank, of, live, coming }: AreaCardProps) {
  const id = `area-${verdict.area}`;
  const count = verdict.supporting.length + verdict.opposing.length;
  const houses = [...AREAS[verdict.area].primary, ...AREAS[verdict.area].folded];
  return (
    <Card testID={id}>
      <PlainHeading name={AREA_TITLE[verdict.area]} line={AREA_LINE[verdict.area][verdict.band]} />

      <View style={styles.head}>
        <Text variant="label" style={styles.band}>
          {BAND_WORD[verdict.band]}
        </Text>
        <Text variant="label" tone="muted">
          {fill(copy.areaRank, { n: rank, of })}
        </Text>
      </View>

      {verdict.band === 'strain' ? <Text tone="muted">{copy.areaStrainHedge}</Text> : null}

      {live ? (
        <Text testID={`${id}-live`} tone="muted">
          {fill(LIVE_SENTENCE[live.level], { planet: GRAHA[live.planet] })}
        </Text>
      ) : null}

      {coming.length > 0 ? (
        <View testID={`${id}-coming`} style={styles.coming}>
          {coming.map((marker) => (
            <Text
              key={`${marker.kind}-${marker.date}-${marker.planet}-${marker.house}`}
              tone="muted"
            >
              {fill(sentenceFor(marker), {
                date: describeDate(marker.date),
                planet: GRAHA[marker.planet],
              })}
            </Text>
          ))}
        </View>
      ) : null}

      {count > 0 ? (
        <Text variant="label" tone="muted">
          {count === 1 ? copy.areaBasedOnOne : fill(copy.areaBasedOn, { n: count })}
        </Text>
      ) : null}

      <WhyPanel
        reasons={reasonsFromRules(verdict.supporting, houses)}
        against={reasonsFromRules(verdict.opposing, houses)}
        testID={`${id}-why`}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  head: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: space.md,
  },
  // Without this the band word cannot give way, so at the largest system text
  // size it overflows the row instead of wrapping.
  band: { flexShrink: 1 },
  coming: { gap: space.xs },
});
