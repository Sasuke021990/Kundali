import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, View } from 'react-native';

import { AREA_COVERS, AREA_DAY, AREA_LINE, AREA_LINE_UNOPPOSED } from '../copy/areas';
import { copy, fill, GRAHA } from '../copy';
import { AREAS } from '../domain/rules/areas';
import type { DashaLevel } from '../domain/rules/facts';
import type { Coming, LiveLord } from '../domain/rules/markers';
import { describeDate } from '../domain/time';
import type { AreaBand, AreaVerdict } from '../domain/rules/verdict';
import { MIN_TAP, space, tiles } from '../theme/tokens';
import { AREA_LOOK } from './areaLook';
import { highlightsFor, type Highlight } from './areaMeaning';
import { AreaPicture } from './AreaPicture';
import type { Sex } from '../store/store';
import { PlainHeading } from './PlainHeading';
import { reasonsFromRules } from './reason';
import { Text } from './Text';
import { Tile } from './Tile';
import { WhyPanel } from './WhyPanel';

/** The plain word for where an area stands, as its card and tile say it. */
export const AREA_BAND_WORD: Record<AreaBand, string> = {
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
  /** The shown profile's sex, which picks the picture of a person. */
  sex: Sex | null;
  /** The period lord tied to this area now, if one is. */
  live: LiveLord | null;
  /** `YYYY-MM-DD`, the day that period ends, when the saved timing has it. */
  liveUntil: string | null;
  /** What is coming for the area, soonest first. */
  coming: Coming[];
  /** Folds the area back into its tile: a tap on the top row. */
  onCollapse(): void;
}

/**
 * One life area, open in place where its tile was, in two statements: a plain word for where it stands with one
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
export function AreaCard({ verdict, sex, live, liveUntil, coming, onCollapse }: AreaCardProps) {
  const id = `area-${verdict.area}`;
  const houses = [...AREAS[verdict.area].primary, ...AREAS[verdict.area].folded];
  const next = coming[0];
  const look = AREA_LOOK[verdict.area];
  const helps = highlightsFor(verdict.supporting, houses);
  const against = highlightsFor(verdict.opposing, houses);
  return (
    <Tile tone={look.tone} testID={id}>
      <Pressable
        testID={`${id}-top`}
        accessibilityRole="button"
        accessibilityState={{ expanded: true }}
        accessibilityLabel={`${look.title}, ${AREA_BAND_WORD[verdict.band]}`}
        onPress={onCollapse}
        style={({ pressed }) => [styles.top, { opacity: pressed ? 0.8 : 1 }]}
      >
        <AreaPicture area={verdict.area} sex={sex} id={id} />
        <View style={styles.words}>
          <PlainHeading name={look.title} />
          <Text tone="muted" style={styles.band}>
            {AREA_BAND_WORD[verdict.band]}
          </Text>
        </View>
        <Ionicons
          name="chevron-up"
          size={24}
          color={tiles[look.tone].title}
          accessible={false}
          importantForAccessibility="no"
        />
      </Pressable>
      <Text tone="muted">{AREA_COVERS[verdict.area]}</Text>
      <Text>
        {verdict.band === 'favourable' && verdict.opposing.length === 0
          ? AREA_LINE_UNOPPOSED[verdict.area]
          : AREA_LINE[verdict.area][verdict.band]}
      </Text>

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

      <Leads label={copy.areaHelpsLabel} leads={helps} testID={`${id}-helps`} />
      <Leads label={copy.areaAgainstLabel} leads={against} testID={`${id}-against`} />

      <View testID={`${id}-day`} style={styles.section}>
        <Text variant="label">{copy.areaDayLabel}</Text>
        <Text>{AREA_DAY[verdict.area][verdict.band]}</Text>
      </View>

      <WhyPanel
        reasons={reasonsFromRules(verdict.supporting, houses)}
        against={reasonsFromRules(verdict.opposing, houses)}
        note={copy.areaWeighting}
        testID={`${id}-why`}
      />
    </Tile>
  );
}

/**
 * The reasons one side of an open area leads with: each rule's own sentence,
 * then what it means, under the house it is about. Nothing when that side has
 * none, rather than an empty heading.
 */
function Leads({ label, leads, testID }: { label: string; leads: Highlight[]; testID: string }) {
  if (leads.length === 0) return null;
  return (
    <View testID={testID} style={styles.section}>
      <Text variant="label">{label}</Text>
      {leads.map((lead, index) => (
        <View key={lead.id} style={styles.lead}>
          {lead.group && lead.group !== leads[index - 1]?.group ? (
            <Text variant="label" tone="muted">
              {lead.group}
            </Text>
          ) : null}
          <Text>{lead.claim}</Text>
          <Text tone="muted">{lead.meaning}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.sm },
  lead: { gap: space.xs },
  band: { fontWeight: '700' },
  top: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: MIN_TAP },
  words: { flex: 1, gap: space.xs },
});
