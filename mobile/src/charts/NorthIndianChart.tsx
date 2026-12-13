import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Polygon, Text as SvgText } from 'react-native-svg';

import { MIN_TAP } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';
import { cellLabels, centreOf, NORTH_HOUSES } from './geometry';
import { houseLabel, type ChartProps } from './shared';

/** The diamond: house 1 at top centre, the rest anticlockwise. */
export function NorthIndianChart({ model, size, onPressHouse, testID = 'north-chart' }: ChartProps) {
  const { palette } = useTheme();
  const tap = Math.max(MIN_TAP, size / 8);
  return (
    <View testID={testID} style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        {model.houses.map((house) => (
          <Polygon
            key={`shape-${house.house}`}
            points={NORTH_HOUSES[house.house]
              .map(([x, y]) => `${x * size},${y * size}`)
              .join(' ')}
            fill="none"
            stroke={palette.border}
            strokeWidth={1}
          />
        ))}
        {model.houses.map((house) => {
          const [cx, cy] = centreOf(NORTH_HOUSES[house.house]);
          const labels = cellLabels(house.grahas);
          const top = cy * size - (labels.length * 13) / 2;
          return (
            <SvgText
              key={`sign-${house.house}`}
              x={cx * size}
              y={top - 4}
              fontSize={11}
              fill={palette.textMuted}
              textAnchor="middle"
            >
              {String(house.sign)}
            </SvgText>
          );
        })}
        {model.houses.flatMap((house) => {
          const [cx, cy] = centreOf(NORTH_HOUSES[house.house]);
          const labels = cellLabels(house.grahas);
          const top = cy * size - (labels.length * 13) / 2;
          return labels.map((label, index) => (
            <SvgText
              key={`graha-${house.house}-${label}`}
              x={cx * size}
              y={top + 13 * (index + 1)}
              fontSize={12}
              fill={palette.text}
              textAnchor="middle"
            >
              {label}
            </SvgText>
          ));
        })}
      </Svg>
      {model.houses.map((house) => {
        const [cx, cy] = centreOf(NORTH_HOUSES[house.house]);
        return (
          <Pressable
            key={`tap-${house.house}`}
            accessibilityRole="button"
            accessibilityLabel={houseLabel(house)}
            onPress={() => onPressHouse(house.house)}
            style={[
              styles.tap,
              { left: cx * size - tap / 2, top: cy * size - tap / 2, width: tap, height: tap },
            ]}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  tap: { position: 'absolute' },
});
