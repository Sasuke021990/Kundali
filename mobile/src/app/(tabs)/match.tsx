import { copy } from '../../copy';
import { Notice } from '../../ui/Notice';
import { Screen } from '../../ui/Screen';

export default function MatchTab() {
  return (
    <Screen title="Match">
      <Notice message={copy.laterBuild} />
    </Screen>
  );
}
