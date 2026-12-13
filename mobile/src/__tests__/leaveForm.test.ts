import { leaveForm, type Leaving } from '../leaveForm';

function router(canGoBack: boolean) {
  const calls: string[] = [];
  const fake: Leaving = {
    canGoBack: () => canGoBack,
    back: () => calls.push('back'),
    replace: (href) => calls.push(`replace ${href}`),
  };
  return { fake, calls };
}

it('goes back when the form was pushed onto something', () => {
  const { fake, calls } = router(true);

  leaveForm(fake);

  expect(calls).toEqual(['back']);
});

it('replaces with the tabs when the form is the only route', () => {
  // The first-run redirect replaces the root stack's single entry, so there is
  // nothing behind the form and back() would be dropped by the navigator.
  const { fake, calls } = router(false);

  leaveForm(fake);

  expect(calls).toEqual(['replace /']);
});
