import { Pressable, StyleSheet, Text, View } from 'react-native';

import { copy } from '../copy';
import { MIN_TAP } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';
import { cellLabels, SOUTH_CELLS } from './geometry';
import { signName } from './model';
import { houseLabel, type ChartProps } from './shared';

/** The fixed grid: every sign always in the same place, lagna marked "As". */
export function SouthIndianChart({ model, size, onPressHouse, testID = 'south-chart' }: ChartProps) {
  const { palette } = useTheme();
  const cell = Math.max(MIN_TAP, size / 4);
  return (
    <View testID={testID} style={{ width: cell * 4, height: cell * 4 }}>
      {model.houses.map((house) => {
        const { col, row } = SOUTH_CELLS[house.sign];
        const isLagna = house.sign === model.lagnaSign;
        return (
          <Pressable
            key={house.house}
            accessibilityRole="button"
            accessibilityLabel={houseLabel(house)}
            onPress={() => onPressHouse(house.house)}
            style={[
              styles.cell,
              {
                left: col * cell,
                top: row * cell,
                width: cell,
                height: cell,
                borderColor: palette.border,
                backgroundColor: isLagna ? palette.surface : 'transparent',
              },
            ]}
          >
            <Text style={[styles.corner, { color: isLagna ? palette.accent : palette.textMuted }]}>
              {isLagna ? copy.chartAscendant : signName(house.sign).slice(0, 3)}
            </Text>
            {cellLabels(house.grahas).map((label) => (
              <Text key={label} style={[styles.graha, { color: palette.text }]}>
                {label}
              </Text>
            ))}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  cell: {
    position: 'absolute',
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  corner: { fontSize: 10 },
  graha: { fontSize: 12 },
});
