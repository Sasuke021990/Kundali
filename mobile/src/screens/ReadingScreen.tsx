import { AreasScreen } from './AreasScreen';
import { ChartGate } from './ChartGate';
import { copy } from '../copy';

export interface ReadingScreenProps {
  onAdd: () => void;
}

/**
 * What the chart says about the person, as its own tab.
 *
 * These five cards were the plain-language layer the readings were written
 * for, and they sat two levels deep behind a sub-tab of a diagram. A reader
 * looking for what their chart said about them had to go through a chart to
 * find it.
 */
export function ReadingScreen({ onAdd }: ReadingScreenProps) {
  return (
    <ChartGate title={copy.readingTitle} onAdd={onAdd}>
      {({ profile, chart, timing }) => (
        <AreasScreen profile={profile} chart={chart} timing={timing} />
      )}
    </ChartGate>
  );
}
