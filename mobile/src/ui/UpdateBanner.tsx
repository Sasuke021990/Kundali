import { copy } from '../copy';
import { useAppState } from '../services';
import { Notice } from './Notice';

/** Shown once the server has refused this build; saved charts still work. */
export function UpdateBanner() {
  const { updateRequired } = useAppState();
  if (!updateRequired) return null;
  return <Notice kind="warning" message={copy.updateRequired} />;
}
