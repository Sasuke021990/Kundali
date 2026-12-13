import { copy, describe, DIGNITY, fill, GRAHA, PLANET } from '../copy';
import type { Dignity, PlanetName } from '../copy/values';
import { describeDob } from '../domain/time';
import { Card } from './Card';
import { PlainHeading } from './PlainHeading';
import { Text } from './Text';
import { WhyPanel } from './WhyPanel';

export interface DashaCardProps {
  /** Whose period this is. */
  name: string;
  /** The running mahadasha, antardasha and pratyantardasha, as one line. */
  period: string;
  /** The birth place's zone, which the period is worked out in. */
  timezone: string;
  /** Set when this is a saved period rather than a fresh one: `YYYY-MM-DD`. */
  savedOn?: string | null;
  /** The mahadasha's lord, whose themes the chapter runs on. */
  lord?: PlanetName | null;
  /** How that lord sits in this chart, from the saved chart. Null if none is. */
  dignity?: Dignity | null;
  /** The soonest boundary ahead, and who takes over at it. */
  nextChange?: { date: string; planet: PlanetName } | null;
}

/**
 * The dasha running for the profile on screen, and what it is about.
 *
 * The chapter leads, in plain words, with the word for it quiet beneath. What
 * the app read to say so - the three running periods, the lord's themes, how
 * that lord sits in this chart - is the working, one tap away. A reader who
 * only wants to know which chapter they are in reads one line and stops.
 *
 * Everything in that working is optional: a response saved before the server
 * reported dates, or a profile whose chart is not on the phone, shows fewer
 * rows rather than a gap.
 */
export function DashaCard({
  name,
  period,
  timezone,
  savedOn = null,
  lord = null,
  dignity = null,
  nextChange = null,
}: DashaCardProps) {
  return (
    <Card testID="dasha">
      <PlainHeading
        line={lord ? fill(copy.todayChapterLine, { planet: GRAHA[lord] }) : period}
        term={lord ? 'mahadasha' : undefined}
      />
      <Text variant="label" tone="muted">
        {name}
      </Text>
      {nextChange ? (
        <Text>
          {fill(copy.todayNextChange, {
            date: describeDob(nextChange.date),
            planet: GRAHA[nextChange.planet],
          })}
        </Text>
      ) : null}
      <WhyPanel reasons={[]} testID="dasha-why">
        <Text variant="label" tone="muted">
          {copy.todayDasha}
        </Text>
        <Text>{period}</Text>
        {lord ? <Text tone="muted">{describe(PLANET, lord)}</Text> : null}
        {lord && dignity ? <Text tone="muted">{describe(DIGNITY, dignity)}</Text> : null}
        <Text tone="muted">{fill(copy.todayCalculatedIn, { zone: timezone })}</Text>
        {savedOn ? (
          <Text tone="muted">{fill(copy.chartCalculatedOn, { date: describeDob(savedOn) })}</Text>
        ) : null}
      </WhyPanel>
    </Card>
  );
}
