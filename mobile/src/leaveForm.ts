/** The two navigation calls a form needs to leave by. */
export interface Leaving {
  canGoBack(): boolean;
  back(): void;
  replace(href: '/'): void;
}

/**
 * Leaves the profile form for wherever the reader should end up.
 *
 * Reached from the Profiles tab, the form was pushed, so going back is right.
 * On first run it is not pushed: the tabs layout redirects into it, and a
 * redirect is a replace, so the form becomes the only route in the root stack
 * and there is nothing to go back to - `back()` is dropped by the navigator
 * and the Done button does nothing at all. Replacing with the tabs is the way
 * out of that one, and by then a profile is saved, so the redirect does not
 * fire again.
 */
export function leaveForm(router: Leaving): void {
  if (router.canGoBack()) {
    router.back();
    return;
  }
  router.replace('/');
}
