import config from '../../jest.config';

/**
 * The suite's own timeout, pinned because the default is not enough here.
 *
 * jest-expo charges the one-time cost of starting React, the React Native
 * module graph and the theme to whichever test runs first in each file. Measured
 * on a warm cache, that first test costs 300-650 ms where its neighbours cost 3
 * to 14, and it is the slowest test in every file in this project.
 *
 * Against Jest's 5000 ms default that is 8 to 16 times headroom, which a slow or
 * loaded machine eats: a full run that takes 3 s here took 14 s elsewhere, and
 * the first test of one file - not the most expensive one - timed out. Squeezing
 * the budget to 400 ms reproduces it exactly: 14 failures across 10 files, every
 * one of them the first or second test in its file and none of them later.
 *
 * So the timeout is a deliberate number rather than a default, and a change to
 * it is a change someone reviews.
 */
it('gives every first-in-file test room for the one-time start-up cost', () => {
  expect(config.testTimeout).toBeGreaterThanOrEqual(15000);
});
