import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { useTileColours } from './Tile';
import { Text } from './Text';

export interface ScoreRingProps {
  /** How far round the ring is filled, 0 to 1. */
  share: number;
  /** The figure in the centre, such as "24 of 36". */
  value: string;
  /** What a screen reader hears for the whole ring. */
  label: string;
  size?: number;
  testID?: string;
}

/**
 * A score as a ring, filled the share of the way round, with its figure in
 * the centre. Drawn in the tile's own shades so it sits on any pastel.
 */
export function ScoreRing({ share, value, label, size = 148, testID }: ScoreRingProps) {
  const colours = useTileColours();
  const stroke = 12;
  const r = (size - stroke) / 2;
  const round = 2 * Math.PI * r;
  const filled = Math.min(1, Math.max(0, share)) * round;
  return (
    <View
      testID={testID}
      accessible
      accessibilityLabel={label}
      style={[styles.ring, { width: size, height: size }]}
    >
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke="#FFFFFF" strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={colours?.body ?? '#534AB7'}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${filled} ${round}`}
          fill="none"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <Text variant="heading">{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  ring: { alignItems: 'center', justifyContent: 'center', alignSelf: 'center' },
});
