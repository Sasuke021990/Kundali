import { AREA_LINE } from '../copy/areas';
import { copy, fill, GRAHA } from '../copy';
import { AREAS, type AreaId } from '../domain/rules/areas';
import type { DashaLevel } from '../domain/rules/facts';
import type { Coming, LiveLord } from '../domain/rules/markers';
import { describeDate } from '../domain/time';
import type { AreaBand, AreaVerdict } from '../domain/rules/verdict';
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
  health: copy.areaHealth,
};

const BAND_WORD: Record<AreaBand, string> = {
  strong: copy.areaStrong,
  favourable: copy.areaFavourable,
  divided: copy.areaDivided,
  strain: copy.areaStrain,
  quiet: copy.areaQuiet,
};

/** What is active now, with the date it ends when the timing answer has one. */
const LIVE_SENTENCE: Record<LiveLord['level'], { until: string; open: string }> = {
  now: { until: copy.areaLiveNow, open: copy.areaLiveNowOpen },
  'this-sub-period': { until: copy.areaLiveSubPeriod, open: copy.areaLiveSubPeriodOpen },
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
  /** The period lord tied to this area now, if one is. */
  live: LiveLord | null;
  /** `YYYY-MM-DD`, the day that period ends, when the saved timing has it. */
  liveUntil: string | null;
  /** What is coming for the area, soonest first. */
  coming: Coming[];
}

/**
 * One life area in two statements: a plain word for where it stands with one
 * sentence of what that means, then what is active in it now, or failing
 * that, the nearest thing coming.
 *
 * The rank, the rule count and every later date are gone from the card: the
 * cards are already in rank order, and the rules, with the note that they are
 * counted and not weighed, are behind Why this for anyone who asks.
 *
 * Both sides of a divided area live in the panel like every other band's. A
 * near-tie gets no confident paragraph: the panel shows the two sides and
 * names neither a winner.
 *
 * No line says "your", so the card reads the same on anyone's chart.
 */
export function AreaCard({ verdict, live, liveUntil, coming }: AreaCardProps) {
  const id = `area-${verdict.area}`;
  const houses = [...AREAS[verdict.area].primary, ...AREAS[verdict.area].folded];
  const next = coming[0];
  return (
    <Card testID={id}>
      <PlainHeading name={AREA_TITLE[verdict.area]} />
      <Text variant="label">{BAND_WORD[verdict.band]}</Text>
      <Text>{AREA_LINE[verdict.area][verdict.band]}</Text>

      {live ? (
        <Text testID={`${id}-live`}>
          {liveUntil
            ? fill(LIVE_SENTENCE[live.level].until, { planet: GRAHA[live.planet], end: describeDate(liveUntil) })
            : fill(LIVE_SENTENCE[live.level].open, { planet: GRAHA[live.planet] })}
        </Text>
      ) : next ? (
        <Text testID={`${id}-coming`}>
          {fill(sentenceFor(next), { date: describeDate(next.date), planet: GRAHA[next.planet] })}
        </Text>
      ) : null}

      <WhyPanel
        reasons={reasonsFromRules(verdict.supporting, houses)}
        against={reasonsFromRules(verdict.opposing, houses)}
        note={copy.areaWeighting}
        testID={`${id}-why`}
      />
    </Card>
  );
}
