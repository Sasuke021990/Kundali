import type { ConfirmedPlace } from '../../store/store';
import { birthDateProblem, previewChart, type BirthDraft } from '../birth';
import { CHART, chartAnswer, fakeApi, refused } from './fakeApi';

const GADAG: ConfirmedPlace = {
  name: 'Gadag, Karnataka, India',
  latitude: 15.4298,
  longitude: 75.6297,
  elevationM: null,
  timezone: 'Asia/Kolkata',
};

function draft(changes: Partial<BirthDraft> = {}): BirthDraft {
  return {
    name: 'Asha',
    dob: '1990-04-02',
    tob: '06:30',
    place: GADAG,
    utcOffsetMinutes: null,
    ...changes,
  };
}

it('refuses a birth date before records and one in the future', () => {
  expect(birthDateProblem('1899-12-31', '2026-12-07')).toBe('too-early');
  expect(birthDateProblem('2026-12-08', '2026-12-07')).toBe('future');
  expect(birthDateProblem('2026-12-07', '2026-12-07')).toBeNull();
  expect(birthDateProblem('1900-01-01', '2026-12-07')).toBeNull();
});

it('asks for the chart with exactly what the reader entered', async () => {
  const api = fakeApi([chartAnswer(CHART)]);

  await previewChart(api, draft());

  expect(api.chartCalls[0]).toEqual({
    dob: '1990-04-02',
    tob: '06:30',
    latitude: 15.4298,
    longitude: 75.6297,
    elevation_m: null,
    timezone: 'Asia/Kolkata',
    place_name: 'Gadag, Karnataka, India',
  });
});

it('sends the chosen offset when the reader picked one', async () => {
  const api = fakeApi([chartAnswer(CHART)]);

  await previewChart(api, draft({ utcOffsetMinutes: -300 }));

  expect(api.chartCalls[0].utc_offset_minutes).toBe(-300);
});

it('cuts an over-long place name to what the server accepts', async () => {
  const api = fakeApi([chartAnswer(CHART)]);

  await previewChart(api, draft({ place: { ...GADAG, name: 'ಗ'.repeat(250) } }));

  expect(api.chartCalls[0].place_name).toHaveLength(200);
});

it('reports the offset the server used', async () => {
  const api = fakeApi([chartAnswer(CHART)]);

  const preview = await previewChart(api, draft());

  expect(preview).toMatchObject({ kind: 'ready', offsetMinutes: CHART.metadata.utc_offset_minutes });
});

it('offers both clocks when the birth time happened twice', async () => {
  const api = fakeApi([refused('AMBIGUOUS_TIME', { offsets_minutes: [-300, -240] })]);

  const preview = await previewChart(api, draft());

  expect(preview).toEqual({ kind: 'ambiguous', beforeMinutes: -240, afterMinutes: -300 });
});

it('says so when the birth time never happened', async () => {
  const api = fakeApi([refused('NONEXISTENT_TIME')]);

  expect(await previewChart(api, draft())).toEqual({ kind: 'nonexistent' });
});

it('hands any other failure back untouched', async () => {
  const api = fakeApi([refused('DATE_OUT_OF_RANGE')]);

  const preview = await previewChart(api, draft());

  expect(preview).toMatchObject({ kind: 'failed', failure: { code: 'DATE_OUT_OF_RANGE' } });
});
