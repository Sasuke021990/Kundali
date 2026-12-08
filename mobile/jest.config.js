// Run the tests east of UTC, so a date built from local parts is not the same
// as the one `toISOString` would give.
process.env.TZ = 'Asia/Kolkata';

module.exports = {
  preset: 'jest-expo',
  // Only *.test.* files are suites; other files under __tests__ are helpers.
  testMatch: ['**/__tests__/**/*.test.[jt]s?(x)'],
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
};
