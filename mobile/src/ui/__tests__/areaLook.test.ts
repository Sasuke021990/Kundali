import { areaPicture } from '../areaLook';

it('gives Self, Career and Health the picture for the profile’s sex', () => {
  expect(areaPicture('self', 'male')).toBe('area-self-male');
  expect(areaPicture('self', 'female')).toBe('area-self-female');
  expect(areaPicture('career', 'male')).toBe('area-career-male');
  expect(areaPicture('career', 'female')).toBe('area-career-female');
  expect(areaPicture('health', 'male')).toBe('area-health-male');
  expect(areaPicture('health', 'female')).toBe('area-health-female');
});

it('gives no picture of one person while the sex is not known', () => {
  expect(areaPicture('self', null)).toBeNull();
  expect(areaPicture('career', null)).toBeNull();
  expect(areaPicture('health', null)).toBeNull();
});

it('gives the other areas their one picture, whatever the sex', () => {
  for (const sex of ['male', 'female', null] as const) {
    expect(areaPicture('money', sex)).toBe('area-money');
    expect(areaPicture('home', sex)).toBe('area-home');
    expect(areaPicture('partnership', sex)).toBe('area-partnership');
  }
});
