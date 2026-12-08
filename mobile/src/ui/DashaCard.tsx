import { copy, fill } from '../copy';
import { describeDob } from '../domain/time';
import { Card } from './Card';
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
}

/** The dasha running for the profile on screen. */
export function DashaCard({ name, period, timezone, savedOn = null }: DashaCardProps) {
  return (
    <Card testID="dasha">
      <Text variant="label" tone="muted">
        {copy.todayDasha}
      </Text>
      <Text variant="title">{name}</Text>
      <Text>{period}</Text>
      <Text tone="muted">{fill(copy.todayCalculatedIn, { zone: timezone })}</Text>
      {savedOn ? (
        <Text tone="muted">{fill(copy.chartCalculatedOn, { date: describeDob(savedOn) })}</Text>
      ) : null}
    </Card>
  );
}
