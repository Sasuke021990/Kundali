import { StyleSheet, View } from 'react-native';

import { copy, grahaName } from '../copy';
import { space } from '../theme/tokens';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Text } from '../ui/Text';
import { signName, type ChartHouse } from './model';

export interface HouseSheetProps {
  house: ChartHouse;
  /**
   * Which chart the house was read from. Both diagrams are on one screen and
   * both number their houses from one, so a sheet that did not say would leave
   * a reader checking the navamsha against the birth chart's ninth house.
   */
  from: string;
  onClose(): void;
}

/** What one house holds, spelled out, after the reader taps it. */
export function HouseSheet({ house, from, onClose }: HouseSheetProps) {
  return (
    <Card testID="house-sheet">
      <Text variant="title" accessibilityRole="header">{`House ${house.house}`}</Text>
      <Text variant="label" tone="muted">
        {from}
      </Text>
      <Text tone="muted">{signName(house.sign)}</Text>
      {house.grahas.length === 0 ? (
        <Text tone="muted">{copy.chartHouseEmpty}</Text>
      ) : (
        house.grahas.map((graha) => (
          <View key={graha.name} style={styles.line}>
            <Text>{grahaName(graha.name)}</Text>
            {graha.retrograde ? (
              <Text variant="label" tone="muted">
                {copy.chartRetrograde}
              </Text>
            ) : null}
          </View>
        ))
      )}
      <Button title={copy.chartClose} variant="quiet" onPress={onClose} />
    </Card>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center', gap: space.md },
});
