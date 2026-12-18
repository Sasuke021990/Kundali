import { StyleSheet } from 'react-native';
import { fireEvent, render, screen, within } from '@testing-library/react-native';

import dayFixture from '../../api/__fixtures__/panchanga-day.json';
import nowFixture from '../../api/__fixtures__/panchanga-now.json';
import type { PanchangaResult } from '../../api/client';
import { copy, DAY_LORD, KARANA, NAKSHATRA, TITHI, YOGA } from '../../copy';
import { GLOSSARY } from '../../copy/glossary';
import { ThemeProvider } from '../../theme/ThemeProvider';
import { PanchangaCard, type PanchangaCardProps } from '../PanchangaCard';

// Krishna Chaturdashi, Vishakha, Atiganda and Vishti, on a Monday.
const DAY = (dayFixture.body.result as unknown as PanchangaResult).daily_panchanga!;
const INSTANT = (nowFixture.body.result as unknown as PanchangaResult).daily_panchanga!.instant!;

const LIMBS = ['dayLord', 'tithi', 'nakshatra', 'yoga', 'karana'] as const;

const show = async (props: Partial<PanchangaCardProps> = {}) => {
  await render(
    <ThemeProvider>
      <PanchangaCard day={DAY} heading={copy.todayComingDay} testID="day-coming" {...props} />
    </ThemeProvider>,
  );
  return (limb: (typeof LIMBS)[number]) => within(screen.getByTestId(`day-coming-${limb}`));
};

it.each([
  ['dayLord', 'Chandra', copy.todayDayLord, DAY_LORD.MOON],
  ['tithi', 'Krishna Chaturdashi', copy.todayTithi, TITHI['Krishna Chaturdashi']],
  ['nakshatra', 'Vishakha', copy.todayNakshatra, NAKSHATRA.Vishakha],
  ['yoga', 'Atiganda', copy.todayYoga, YOGA.Atiganda],
  ['karana', 'Vishti', copy.todayKarana, KARANA.Vishti],
] as const)('gives the %s a point: its value, its kind, its reading', async (limb, value, kind, means) => {
  const point = (await show())(limb);
  expect(point.getByText(value)).toBeTruthy();
  expect(point.getByText(`(${kind})`)).toBeTruthy();
  expect(point.getByText(means)).toBeTruthy();
});

it('keeps the traditional order, the day lord first', async () => {
  await show();
  expect(
    screen
      .getAllByTestId(/^day-coming-(dayLord|tithi|nakshatra|yoga|karana)$/)
      .map((point) => point.props.testID),
  ).toEqual(LIMBS.map((limb) => `day-coming-${limb}`));
});

it('makes the bracketed kind the word to look up, and drops the brackets there', async () => {
  const point = (await show())('tithi');
  await fireEvent.press(point.getByRole('button', { name: copy.todayTithi }));
  expect(screen.getByText(GLOSSARY.tithi.what)).toBeTruthy();
  expect(screen.getByRole('header', { name: copy.todayTithi })).toBeTruthy();
});

it('never joins the value and its kind into one piece of text', async () => {
  const point = (await show())('tithi');
  expect(point.queryByText('Krishna Chaturdashi (Tithi)')).toBeNull();
});

it('leaves sunrise and sunset as rows, having no reading to give them', async () => {
  await show();
  expect(screen.queryByTestId('day-coming-sunrise')).toBeNull();
  expect(screen.getByText(copy.todaySunrise)).toBeTruthy();
  expect(screen.getByText(copy.todaySunset)).toBeTruthy();
});

it('names a value no table holds, and does not pretend to have a reading for it', async () => {
  const day = {
    ...DAY,
    attributes: {
      ...DAY.attributes,
      tithi: { ...DAY.attributes.tithi, name: 'Not A Tithi' },
    },
  } as unknown as typeof DAY;
  const point = (await show({ day }))('tithi');
  expect(point.getByText('Not A Tithi')).toBeTruthy();
  expect(point.getByText('(Tithi)')).toBeTruthy();
  expect(point.queryByText(copy.valueUnknown)).toBeNull();
});

const CHANGED = {
  ...INSTANT,
  tithi: { ...INSTANT.tithi, name: 'Amavasya' as const },
  karana: { ...INSTANT.karana, name: 'Chatushpada' as const },
};

it('keeps what holds now to the names, the readings being above already', async () => {
  await show({ instant: CHANGED });
  const now = within(screen.getByTestId('day-coming-now'));
  expect(now.getByText('Amavasya')).toBeTruthy();
  expect(now.getByText('Chatushpada')).toBeTruthy();
  expect(now.queryByText(/Not the day/)).toBeNull();
});

it('says nothing under Now while the tithi and karana are still the sunrise ones', async () => {
  expect(INSTANT.tithi.name).toBe(DAY.attributes.tithi.name);
  expect(INSTANT.karana.name).toBe(DAY.attributes.karana.name);
  await show({ instant: INSTANT });
  expect(screen.queryByTestId('day-coming-now')).toBeNull();
});

it('names under Now only what has changed since sunrise', async () => {
  await show({ instant: { ...INSTANT, karana: { ...INSTANT.karana, name: 'Chatushpada' as const } } });
  const now = within(screen.getByTestId('day-coming-now'));
  expect(now.getByText('Chatushpada')).toBeTruthy();
  expect(now.queryByText(INSTANT.tithi.name)).toBeNull();
});

it('stacks the four limbs of the day one under another, each the full width', async () => {
  await show();
  expect(StyleSheet.flatten(screen.getByTestId('day-coming-limbs').props.style).flexDirection).not.toBe('row');
  for (const limb of ['tithi', 'nakshatra', 'yoga', 'karana']) {
    expect(StyleSheet.flatten(screen.getByTestId(`day-coming-${limb}`).props.style).flexBasis).toBeUndefined();
  }
});

it('puts no bullet beside the day lord', async () => {
  const limb = await show();
  expect(limb('dayLord').queryByText('•')).toBeNull();
  expect('todayPointMark' in copy).toBe(false);
});

const FLAGS = [
  ['tithi', 'is_rikta', 'Rikta'],
  ['karana', 'is_bhadra', 'Bhadra'],
  ['yoga', 'is_malefic', 'Difficult yoga'],
] as const;

function dayWith(set: boolean) {
  const attributes = { ...DAY.attributes } as Record<string, object>;
  for (const [limb, flag] of FLAGS) {
    attributes[limb] = { ...(attributes[limb] as object), [flag]: set };
  }
  return { ...DAY, attributes } as unknown as typeof DAY;
}

it.each(FLAGS)(
  'marks the %s the almanac flags, with the word beside its kind',
  async (limb, _flag, word) => {
    // The glossary has long said the app flags these; until now it never read
    // the flags the server sends.
    const point = (await show({ day: dayWith(true) }))(limb);
    expect(point.getByRole('button', { name: word })).toBeTruthy();
    expect(point.getByText(`(${word})`)).toBeTruthy();
  },
);

it.each(FLAGS)('marks nothing on the %s when its flag is not set', async (limb, _flag, word) => {
  const point = (await show({ day: dayWith(false) }))(limb);
  expect(point.queryByRole('button', { name: word })).toBeNull();
});
