import { copy } from '../../copy';
import { Screen } from '../../ui/Screen';
import { Text } from '../../ui/Text';

export default function TodayTab() {
  return (
    <Screen title="Today">
      <Text tone="muted">{copy.tagline}</Text>
    </Screen>
  );
}
