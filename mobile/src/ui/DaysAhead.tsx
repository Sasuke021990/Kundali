import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { copy, fill } from '../copy';
import type { DayLean } from '../domain/dayPlan';
import { nextGoodDay, type FutureDay } from '../domain/futureDay';
import { describeDate, describeMonth } from '../domain/time';
import { MIN_TAP, space, tiles, type TileTone } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';
import { Card } from './Card';
import { DaySheet } from './DaySheet';
import { PlainHeading } from './PlainHeading';
import { Text } from './Text';

export interface DaysAheadProps {
  /** Every forecast day, read with Today's ladder. */
  days: readonly FutureDay[];
  /** `YYYY-MM-DD` in the birth place. Days before it are past. */
  today: string;
  /** Where a day leans, from the house Chandra passes. */
  leanOf: (house: number) => DayLean | null;
}

const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const BAND_WORD: Record<FutureDay['band'], string> = {
  good: copy.bandGood,
  mixed: copy.bandMixed,
  'avoid-deciding': copy.bandAvoidDeciding,
  ordinary: copy.bandOrdinary,
};

/**
 * The days ahead as a month calendar. Tapping a date opens its plan over the
 * tab (DaySheet); Back returns to the calendar.
 *
 * Only the forecast's own days can be chosen: the rest of the month is drawn
 * greyed, so the grid still reads as a calendar. A tapped date never fetches
 * anything - every day's answer came with the forecast - so the calendar works
 * offline.
 *
 * Each day carries a shape, not only a colour: a dot for good, a ring for
 * mixed, a square for not a day for deciding, nothing for ordinary. A word
 * would not fit a 44-point cell; the shape keeps the meaning for a reader who
 * cannot tell the colours apart, and each cell's spoken label says the word.
 *
 * The card keeps less side padding than the others, so seven 44-point cells
 * still fit a 360-point phone.
 */
export function DaysAhead({ days, today, leanOf }: DaysAheadProps) {
  const ahead = useMemo(() => {
    const upcoming = days.filter((day) => day.date >= today);
    return upcoming.length > 0 ? upcoming : [...days];
  }, [days, today]);
  const byDate = useMemo(() => new Map(ahead.map((day) => [day.date, day])), [ahead]);
  const months = useMemo(() => monthsBetween(ahead[0]?.date, ahead[ahead.length - 1]?.date), [ahead]);

  const [monthIndex, setMonthIndex] = useState(0);
  // The last date tapped stays chosen after Back, so the sheet can slide away
  // with its day still in it; `open` is what shows it.
  const [chosen, setChosen] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  const month = months[monthIndex];
  const day = chosen ? byDate.get(chosen) : undefined;
  const last = ahead[ahead.length - 1];
  if (!month || !last) return null;

  return (
    <>
    <Card testID="days-ahead" style={styles.card}>
      <PlainHeading name={copy.futureDaysName} />
      <View style={styles.monthRow}>
        <Arrow
          label={copy.futurePrevMonth}
          glyph="‹"
          disabled={monthIndex === 0}
          onPress={() => setMonthIndex(monthIndex - 1)}
        />
        <Text variant="title">{describeMonth(`${month}-01`)}</Text>
        <Arrow
          label={copy.futureNextMonth}
          glyph="›"
          disabled={monthIndex === months.length - 1}
          onPress={() => setMonthIndex(monthIndex + 1)}
        />
      </View>
      <View style={styles.week}>
        {WEEK.map((name) => (
          <Text key={name} tone="muted" style={styles.weekday} accessibilityElementsHidden>
            {name}
          </Text>
        ))}
      </View>
      <View style={styles.grid}>
        {cellsOf(month).map((date, index) =>
          date ? (
            <Cell
              key={date}
              date={date}
              day={byDate.get(date) ?? null}
              isToday={date === today}
              isChosen={open && date === chosen}
              onPress={() => {
                setChosen(date);
                setOpen(true);
              }}
            />
          ) : (
            <View key={`blank-${index}`} style={styles.cell} />
          ),
        )}
      </View>
      <Legend />
      <Text tone="muted">{copy.futureTapHint}</Text>
    </Card>
    {day ? (
      <DaySheet
        visible={open}
        onClose={() => setOpen(false)}
        day={day}
        lean={leanOf(day.moonHouse)}
        nextGood={nextGoodDay(ahead, day.date)}
        lastDate={last.date}
      />
    ) : null}
    </>
  );
}

function Arrow({
  label,
  glyph,
  disabled,
  onPress,
}: {
  label: string;
  glyph: string;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={styles.arrow}
    >
      <Text variant="title" tone={disabled ? 'muted' : 'accent'}>
        {glyph}
      </Text>
    </Pressable>
  );
}

function Cell({
  date,
  day,
  isToday,
  isChosen,
  onPress,
}: {
  date: string;
  day: FutureDay | null;
  isToday: boolean;
  isChosen: boolean;
  onPress: () => void;
}) {
  const { palette } = useTheme();
  const tint = day && day.band !== 'ordinary' ? tiles[BAND_TONE[day.band]] : null;
  const label = day
    ? fill(copy.futureDayLabel, { date: describeDate(date), band: lower(BAND_WORD[day.band]) })
    : fill(copy.futureDayOutside, { date: describeDate(date) });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={isToday ? `${label}, ${copy.futureDayToday}` : label}
      accessibilityState={{ disabled: !day, selected: isChosen }}
      disabled={!day}
      onPress={onPress}
      style={styles.cell}
    >
      <View
        testID={`day-number-${date}`}
        style={[
          styles.number,
          tint ? { backgroundColor: tint.fill } : null,
          isToday ? { backgroundColor: palette.accentFill } : null,
          isChosen ? { borderColor: palette.accent, borderWidth: 2 } : null,
        ]}
      >
        <Text
          tone={day ? undefined : 'muted'}
          // Seven columns share the width: the date grows with large text up
          // to a point, and its circle grows with it.
          maxFontSizeMultiplier={1.4}
          style={isToday ? { color: palette.onAccent } : tint ? { color: tint.title } : null}
        >
          {String(Number(date.slice(8)))}
        </Text>
      </View>
      {day ? <Mark band={day.band} /> : <View style={styles.markSpace} />}
    </Pressable>
  );
}

/** Each verdict's tint on the calendar; an ordinary day stays plain. */
const BAND_TONE: Record<Exclude<FutureDay['band'], 'ordinary'>, TileTone> = {
  good: 'mint',
  mixed: 'butter',
  'avoid-deciding': 'peach',
};

function Mark({ band }: { band: FutureDay['band'] }) {
  const { palette } = useTheme();
  if (band === 'good') return <View style={[styles.mark, styles.dot, { backgroundColor: palette.accent }]} />;
  if (band === 'mixed') return <View style={[styles.mark, styles.dot, styles.ring, { borderColor: palette.accent }]} />;
  if (band === 'avoid-deciding') return <View style={[styles.mark, { backgroundColor: palette.textMuted }]} />;
  return <View style={styles.markSpace} />;
}

function Legend() {
  return (
    <View testID="days-legend" style={styles.legend} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {(['good', 'mixed', 'avoid-deciding'] as const).map((band) => (
        <View key={band} style={styles.legendRow}>
          <Mark band={band} />
          <Text tone="muted">{BAND_WORD[band]}</Text>
        </View>
      ))}
      <Text tone="muted">{copy.futureLegendOrdinary}</Text>
    </View>
  );
}

function lower(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1);
}

/** `YYYY-MM` for every month from the first date's to the last's. */
function monthsBetween(first: string | undefined, last: string | undefined): string[] {
  if (!first || !last) return [];
  const out: string[] = [];
  let [year, month] = first.split('-').map(Number) as [number, number];
  const end = last.slice(0, 7);
  for (;;) {
    const key = `${year}-${String(month).padStart(2, '0')}`;
    out.push(key);
    if (key >= end) return out;
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
}

/** The month's dates in Monday-first weeks, with null for the blank cells. */
function cellsOf(month: string): (string | null)[] {
  const [year, number] = month.split('-').map(Number) as [number, number];
  const first = new Date(Date.UTC(year, number - 1, 1, 12));
  const lead = (first.getUTCDay() + 6) % 7;
  const length = new Date(Date.UTC(year, number, 0, 12)).getUTCDate();
  const cells: (string | null)[] = Array.from({ length: lead }, () => null);
  for (let day = 1; day <= length; day += 1) cells.push(`${month}-${String(day).padStart(2, '0')}`);
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

const styles = StyleSheet.create({
  card: { paddingHorizontal: space.sm },
  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  arrow: { minWidth: MIN_TAP, minHeight: MIN_TAP, alignItems: 'center', justifyContent: 'center' },
  week: { flexDirection: 'row' },
  weekday: { width: `${100 / 7}%`, textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: {
    width: `${100 / 7}%`,
    minHeight: MIN_TAP + 4,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  number: {
    minWidth: 32,
    minHeight: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mark: { width: 7, height: 7 },
  dot: { borderRadius: 4 },
  ring: { borderWidth: 1.5 },
  markSpace: { width: 7, height: 7 },
  legend: { gap: space.xs, marginTop: space.sm },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
});
