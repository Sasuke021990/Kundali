import { copy } from '../../copy';
import { Notice } from '../../ui/Notice';
import { Screen } from '../../ui/Screen';

export default function FutureTab() {
  return (
    <Screen title="Future">
      <Notice message={copy.laterBuild} />
    </Screen>
  );
}
