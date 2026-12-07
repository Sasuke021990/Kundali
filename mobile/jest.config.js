module.exports = {
  preset: 'jest-expo',
  // Only *.test.* files are suites; other files under __tests__ are helpers.
  testMatch: ['**/__tests__/**/*.test.[jt]s?(x)'],
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
};
