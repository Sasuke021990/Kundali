import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { copy, fill, GRAHA, RASHI } from '../copy';
import { HOUSE_ORDINAL, HOUSE_TOPIC } from '../copy/birth';
import { LEAN_READING, OUTSHONE, TARA_GLOSS, TARA_NAME } from '../copy/future';
import { AREA_NOUN } from '../copy/areas';
import { TARA } from '../copy/values';
import type { DayLean } from '../domain/dayPlan';
import { planDay } from '../domain/dayPlan';
import type { FutureDay } from '../domain/futureDay';
import { describeDate, describeWeekday } from '../domain/time';
import { TERM_WORD, type GlossaryKey } from '../copy/glossary';
import { MIN_TAP, radius, space, type TileTone } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';
import { PlainHeading } from './PlainHeading';
import { Term } from './Term';
import { Text } from './Text';
import { Tile } from './Tile';

const BAND_WORD: Record<FutureDay['band'], string> = {
  good: copy.bandGood,
  mixed: copy.bandMixed,
  'avoid-deciding': copy.bandAvoidDeciding,
  ordinary: copy.bandOrdinary,
};

export interface DayCardProps {
  day: FutureDay;
  lean: DayLean | null;
  /** The next good day after this one, or null when none falls in the forecast. */
  nextGood: FutureDay | null;
  /** The forecast's last day, for "no good day falls before". */
  lastDate: string;
}

/**
 * The day chosen on the calendar, as something to plan around. It opens over
 * the tab in a DaySheet.
 *
 * The plan comes first: why the day reads as it does, then what it suits,
 * what suits another day, and what helps. The reasons in full - the day's
 * star, where the day leans, a planet close to Surya - wait behind More
 * details, so a reader who only wants the plan reads no astrology.
 */
export function DayCard({ day, lean, nextGood, lastDate }: DayCardProps) {
  const [open, setOpen] = useState(false);
  const plan = planDay(day, lean);
  const opening = [plan.why, plan.weight, plan.lean].filter(Boolean).join(' ');

  return (
    <View testID="day-card" style={styles.card}>
      <Tile tone="lavender" large testID="day-card-head">
        <PlainHeading name={copy.futureDayName} />
        <Text variant="label" tone="muted">
          {describeWeekday(day.date)}
        </Text>
        <Text variant="heading">{BAND_WORD[day.band]}</Text>
        <Text>{opening}</Text>
      </Tile>

      <List title={copy.futurePlanGood} items={plan.good} tone="mint" testID="day-plan-good" />
      <List title={copy.futurePlanLater} items={plan.later} tone="peach" testID="day-plan-later" />
      <List title={copy.futurePlanHelps} items={plan.helps} tone="sky" testID="day-plan-helps" />

      {day.periodChange ? (
        <Text>
          {fill(day.periodChange.level === 'main' ? copy.futureMainChange : copy.futureSubChange, {
            from: GRAHA[day.periodChange.from],
            to: GRAHA[day.periodChange.to],
          })}
        </Text>
      ) : null}
      {day.signChanges.map((change) => (
        <Text key={change.planet}>
          {fill(copy.futureSignChange, { planet: GRAHA[change.planet], sign: RASHI[change.sign] })}
        </Text>
      ))}

      {day.band === 'good' ? null : nextGood ? (
        <NextGood date={nextGood.date} />
      ) : (
        <Text>{fill(copy.futureNextGoodNone, { date: describeDate(lastDate) })}</Text>
      )}

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={styles.toggle}
      >
        <Text tone="accent">{open ? copy.futureFewerDetails : copy.futureMoreDetails}</Text>
      </Pressable>
      {open ? <Details day={day} lean={lean} /> : null}
    </View>
  );
}

/** The next good day, as a pill under the plan. */
function NextGood({ date }: { date: string }) {
  const { palette } = useTheme();
  return (
    <View testID="day-next-good" style={[styles.pill, { backgroundColor: palette.surface }]}>
      <Text variant="label">{copy.futureNextGood}</Text>
      <Text>{fill(copy.futureNextGoodDate, { date: describeWeekday(date) })}</Text>
    </View>
  );
}

function List({
  title,
  items,
  tone,
  testID,
}: {
  title: string;
  items: readonly string[];
  tone: TileTone;
  testID: string;
}) {
  if (items.length === 0) return null;
  return (
    <Tile tone={tone} testID={testID}>
      <Text variant="label">{title}</Text>
      {items.map((item) => (
        <View key={item} style={styles.item}>
          <Text accessibilityElementsHidden importantForAccessibility="no">
            {'•'}
          </Text>
          <Text style={styles.itemText}>{item}</Text>
        </View>
      ))}
    </Tile>
  );
}

function Details({ day, lean }: { day: FutureDay; lean: DayLean | null }) {
  const house = lean?.house ?? day.moonHouse;
  const reading =
    lean?.band && lean.area
      ? fill(copy.futureDetailLeanReading, { phrase: LEAN_READING[lean.band], area: AREA_NOUN[lean.area] })
      : null;
  return (
    <View testID="day-details" style={styles.details}>
      {day.marks.some((mark) => mark.kind === 'chandrashtama') ? (
        <Section title={copy.futureDetailChandrashtama} term="chandrashtama">
          {copy.futureDetailChandrashtamaText}
        </Section>
      ) : null}
      <Section title={copy.futureDetailTara} term="taraBala">
        {`${fill(copy.futureDetailTaraText, { name: TARA_NAME[day.tara], gloss: TARA_GLOSS[day.tara] })} ${TARA[day.tara]}`}
      </Section>
      {HOUSE_TOPIC[house] ? (
        <Section title={copy.futureDetailLean}>
          {[
            fill(copy.futureDetailLeanText, { house: HOUSE_ORDINAL[house] ?? '', topic: HOUSE_TOPIC[house] }),
            reading,
          ]
            .filter(Boolean)
            .join(' ')}
        </Section>
      ) : null}
      {day.marks.map((mark) =>
        mark.kind === 'outshone' ? (
          <Section key={mark.planet} title={copy.futureDetailOutshone} term="combust">
            {fill(copy.futureDetailOutshoneText, {
              planet: GRAHA[mark.planet],
              stands: OUTSHONE[mark.planet],
            })}
          </Section>
        ) : null,
      )}
    </View>
  );
}

function Section({ title, term, children }: { title: string; term?: GlossaryKey; children: string }) {
  return (
    <View style={styles.block}>
      <Text variant="label">{title}</Text>
      <Text>{children}</Text>
      {term ? (
        <View style={styles.term}>
          <Term name={term}>{TERM_WORD[term]}</Term>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.md },
  pill: { borderRadius: radius.md, padding: space.md, gap: space.xs },
  block: { gap: space.xs },
  item: { flexDirection: 'row', gap: space.sm },
  itemText: { flexShrink: 1 },
  toggle: { minHeight: MIN_TAP, justifyContent: 'center' },
  details: { gap: space.md },
  term: { flexDirection: 'row' },
});
