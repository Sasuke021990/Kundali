import { StyleSheet, View } from 'react-native';

import { copy } from '../copy';
import { space } from '../theme/tokens';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Text } from '../ui/Text';
import { signName, type ChartHouse } from './model';

export interface HouseSheetProps {
  house: ChartHouse;
  onClose(): void;
}

/** What one house holds, spelled out, after the reader taps it. */
export function HouseSheet({ house, onClose }: HouseSheetProps) {
  return (
    <Card testID="house-sheet">
      <Text variant="title" accessibilityRole="header">{`House ${house.house}`}</Text>
      <Text tone="muted">{signName(house.sign)}</Text>
      {house.grahas.length === 0 ? (
        <Text tone="muted">{copy.chartHouseEmpty}</Text>
      ) : (
        house.grahas.map((graha) => (
          <View key={graha.name} style={styles.line}>
            <Text>{graha.name}</Text>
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
