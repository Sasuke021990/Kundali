// The test timezone is set in jest.config.js, before Jest starts, because a
// setup file runs too late for Date to pick it up.

// The OS date and time pickers are native views with no JavaScript behaviour to
// run here. This stands in for one: the tests read its props and call onChange,
// which is exactly what the real picker does when the reader chooses.
jest.mock('@react-native-community/datetimepicker', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    __esModule: true,
    default: (props) => React.createElement(View, props),
  };
});
