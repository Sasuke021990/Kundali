// Run the tests east of UTC, so a date built from local parts is not the same
// as the one `toISOString` would give.
process.env.TZ = 'Asia/Kolkata';

module.exports = {
  preset: 'jest-expo',
  // Only *.test.* files are suites; other files under __tests__ are helpers.
  testMatch: ['**/__tests__/**/*.test.[jt]s?(x)'],
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  // jest-expo charges the one-time cost of starting React, the React Native
  // module graph and the theme to whichever test runs first in each file: that
  // test costs 300-650 ms where its neighbours cost 3 to 14, and it is the
  // slowest in every file here. Jest's 5000 ms default leaves 8 to 16 times
  // headroom, which a loaded machine eats - a run that takes 3 s here has taken
  // 14 s elsewhere, timing out one file's first test. src/__tests__/jestConfig
  // pins this number so a change to it is reviewed.
  testTimeout: 15000,
};
