import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { copy, fill } from '../copy';
import type { AreaId } from '../domain/rules/areas';
import type { Coming, Live } from '../domain/rules/markers';
import type { AreaBand, AreaVerdict } from '../domain/rules/verdict';
import { MIN_TAP, space } from '../theme/tokens';
import { Card } from './Card';
import { EvidenceList } from './EvidenceList';
import { Text } from './Text';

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

const LIVE_WORD: Record<'now' | 'this-sub-period', string> = {
  now: copy.areaLiveNow,
  'this-sub-period': copy.areaLiveSubPeriod,
};

export interface AreaCardProps {
  verdict: AreaVerdict;
  rank: number;
  of: number;
  live: Live;
  coming: Coming[];
}

/**
 * One life area: where it stands, what is coming, and the rules that said so.
 *
 * The band decides the layout rather than the writer. A divided area prints
 * both sides and no single verdict, because a near-tie that read as a
 * confident paragraph would be the design's second anti-goal exactly.
 */
export function AreaCard({ verdict, rank, of, live, coming }: AreaCardProps) {
  const [open, setOpen] = useState(false);
  const id = `area-${verdict.area}`;
  const count = verdict.supporting.length + verdict.opposing.length;
  return (
    <Card testID={id}>
      <View style={styles.head}>
        <Text variant="title">{AREA_TITLE[verdict.area]}</Text>
        <Text variant="label" tone="muted">
          {fill(copy.areaRank, { n: rank, of })}
        </Text>
      </View>
      <Text variant="label">{BAND_WORD[verdict.band]}</Text>

      {live ? (
        <Text testID={`${id}-live`} variant="label" tone="muted">
          {LIVE_WORD[live]}
        </Text>
      ) : null}

      {coming.length > 0 ? (
        <View testID={`${id}-coming`} style={styles.coming}>
          {coming.map((marker) => (
            <Text key={`${marker.kind}-${marker.date}-${marker.planet}`} tone="muted">
              {fill(
                marker.kind === 'planet-arriving'
                  ? copy.areaComingTransit
                  : copy.areaComingPeriod,
                { date: marker.date, planet: marker.planet },
              )}
            </Text>
          ))}
        </View>
      ) : null}

      {verdict.band === 'quiet' ? <Text tone="muted">{copy.areaQuietNote}</Text> : null}

      {verdict.printBothSides ? (
        <View style={styles.sides}>
          <Text tone="muted">{copy.areaDividedNote}</Text>
          <Text variant="label">{copy.areaSupporting}</Text>
          <EvidenceList rules={verdict.supporting} testID={`${id}-supporting`} />
          <Text variant="label">{copy.areaOpposing}</Text>
          <EvidenceList rules={verdict.opposing} testID={`${id}-opposing`} />
        </View>
      ) : null}

      {count > 0 ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => setOpen((was) => !was)}
          style={styles.tap}
        >
          <Text variant="label">{fill(copy.areaBasedOn, { n: count })}</Text>
        </Pressable>
      ) : null}

      {open && count > 0 ? (
        <EvidenceList
          rules={[...verdict.supporting, ...verdict.opposing]}
          testID={`${id}-evidence`}
        />
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  coming: { gap: space.xs },
  sides: { gap: space.sm },
  tap: { minHeight: MIN_TAP, justifyContent: 'center' },
});
