import { copy, describe, DIGNITY, fill, PLANET } from '../copy';
import type { Dignity, PlanetName } from '../copy/values';
import { describeDob } from '../domain/time';
import { Card } from './Card';
import { Term } from './Term';
import { Text } from './Text';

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
 * Everything past the period line is optional: a response saved before the
 * server reported dates, or a profile whose chart is not on the phone, renders
 * the card as it was rather than showing a gap.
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
      <Text variant="label" tone="muted">
        <Term name="dasha">{copy.todayDasha}</Term>
      </Text>
      <Text variant="title">{name}</Text>
      <Text>{period}</Text>
      {lord ? <Text tone="muted">{describe(PLANET, lord)}</Text> : null}
      {lord && dignity ? <Text tone="muted">{describe(DIGNITY, dignity)}</Text> : null}
      {nextChange ? (
        <Text>
          {fill(copy.todayNextChange, {
            date: describeDob(nextChange.date),
            planet: nextChange.planet,
          })}
        </Text>
      ) : null}
      <Text tone="muted">{fill(copy.todayCalculatedIn, { zone: timezone })}</Text>
      {savedOn ? (
        <Text tone="muted">{fill(copy.chartCalculatedOn, { date: describeDob(savedOn) })}</Text>
      ) : null}
    </Card>
  );
}
