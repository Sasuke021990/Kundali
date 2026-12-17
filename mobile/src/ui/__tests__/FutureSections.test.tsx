import { fireEvent, render, screen, within } from '@testing-library/react-native';
import React from 'react';

import forecastFixture from '../../api/__fixtures__/forecast.json';
import dashaFixture from '../../api/__fixtures__/dasha.json';
import type { DashaResult, ForecastResult } from '../../api/client';
import { copy, fill } from '../../copy';
import { SADE_SATI_PHASE_LABEL } from '../../copy/values';
import type { DashaMahadasha } from '../../domain/dasha';
import { notableDates, type Notable, type NotableKind } from '../../domain/future';
import { ThemeProvider } from '../../theme/ThemeProvider';
import { DashaTimeline } from '../DashaTimeline';
import { NotableDates, NOTABLE_LABEL, NOTABLE_SENTENCE } from '../NotableDates';
import { SaturnCycles } from '../SaturnCycles';

const MAHADASHAS = (dashaFixture.body.result as unknown as DashaResult).mahadashas;
const FORECAST = forecastFixture.body.result as unknown as ForecastResult;
const SATURN = FORECAST.saturn_cycles;
const NOTABLES = notableDates(FORECAST, '2026-12-06');

async function show(node: React.ReactElement) {
  await render(<ThemeProvider>{node}</ThemeProvider>);
}

const timeline = (today = '2026-12-12') => (
  <DashaTimeline mahadashas={MAHADASHAS as DashaMahadasha[]} birthDate="1990-04-02" today={today} />
);

it('marks the chapter running today and opens it to its sub-periods', async () => {
  await show(timeline());
  const current = within(screen.getByTestId('mahadasha-Saturn'));
  expect(current.getByText(/^Shani, from /)).toBeTruthy();
  expect(current.getByText(copy.futureRunningNow)).toBeTruthy();
  await fireEvent.press(current.getByRole('button'));
  expect(
    within(screen.getByTestId('dasha-timeline')).getAllByTestId(/^antardasha-/).length,
  ).toBeGreaterThan(0);
});

it('keeps one chapter open at a time', async () => {
  await show(timeline());
  await fireEvent.press(within(screen.getByTestId('mahadasha-Saturn')).getByRole('button'));
  await fireEvent.press(within(screen.getByTestId('mahadasha-Mercury')).getByRole('button'));
  const open = within(screen.getByTestId('dasha-timeline')).getAllByTestId(/^antardasha-/);
  // Mercury's nine, not Saturn's as well.
  expect(open).toHaveLength(9);
});

it('closes a chapter that is pressed again', async () => {
  await show(timeline());
  const row = within(screen.getByTestId('mahadasha-Saturn'));
  await fireEvent.press(row.getByRole('button'));
  await fireEvent.press(row.getByRole('button'));
  expect(
    within(screen.getByTestId('dasha-timeline')).queryAllByTestId(/^antardasha-/),
  ).toHaveLength(0);
});

it('dates the first chapter from the birth, never before it', async () => {
  await show(timeline());
  expect(screen.queryByText(/198\d/)).toBeNull();
});

it('decides the current chapter from today, not from the saved flag', async () => {
  // The fixture's is_current says Saturn. In 2040 it is Mercury's chapter,
  // and a cycle is cached for life, so the flag must not be what decides.
  await show(timeline('2040-01-01'));
  expect(within(screen.getByTestId('mahadasha-Mercury')).getByText(copy.futureRunningNow)).toBeTruthy();
  expect(within(screen.getByTestId('mahadasha-Saturn')).queryByText(copy.futureRunningNow)).toBeNull();
});

it('marks no chapter current when today is past the whole cycle', async () => {
  await show(timeline('2199-01-01'));
  expect(screen.queryByText(copy.futureRunningNow)).toBeNull();
});

it('gives every expander a tap target of at least 44 points', async () => {
  await show(timeline());
  for (const button of screen.getAllByRole('button')) {
    const flat = [button.props.style].flat(3).filter(Boolean) as Record<string, number>[];
    expect(flat.some((entry) => entry?.minHeight >= 44)).toBe(true);
  }
});

it('says the stretch looks unremarkable when nothing is marked', async () => {
  await show(<NotableDates entries={[]} through="2027-03-06" />);
  expect(
    screen.getByText(fill(copy.futureNothingNotable, { until: '6 March 2027' })),
  ).toBeTruthy();
});

it('words a single day and a span differently', async () => {
  const entries: Notable[] = [
    { date: '2026-12-11', kind: 'peak', explain: 'taraBala' },
    { date: '2026-12-13', until: '2026-12-14', kind: 'chandrashtama', explain: 'chandrashtama' },
  ];
  await show(<NotableDates entries={entries} through="2026-12-20" />);
  const card = within(screen.getByTestId('notable-dates'));
  expect(card.getByText(/11 December 2026/)).toBeTruthy();
  expect(card.getByText(/13 December 2026.*14 December 2026/)).toBeTruthy();
});

it('shows no daytime window anywhere', async () => {
  await show(<NotableDates entries={NOTABLES} through="2026-12-20" />);
  expect(screen.queryByText(/\d{2}:\d{2}/)).toBeNull();
});

it('names a planet and the sign it arrives in', async () => {
  const entries: Notable[] = [
    { date: '2026-12-19', kind: 'sign-change', planet: 'Jupiter', sign: 'Taurus', explain: 'house' },
  ];
  await show(<NotableDates entries={entries} through="2026-12-20" />);
  const card = within(screen.getByTestId('notable-dates'));
  expect(card.getByText(/Guru/)).toBeTruthy();
  expect(card.queryByText(/Jupiter/)).toBeNull();
  expect(card.getByText(/Taurus/)).toBeTruthy();
});

it('makes every entry term tappable', async () => {
  await show(<NotableDates entries={NOTABLES} through="2026-12-20" />);
  const card = within(screen.getByTestId('notable-dates'));
  expect(card.getAllByRole('button').length).toBeGreaterThanOrEqual(NOTABLES.length);
});

it('names the three Saturn transits, each as a tappable term', async () => {
  await show(<SaturnCycles cycles={SATURN} />);
  await fireEvent.press(screen.getByTestId('saturn-cycles-why-control'));
  const card = within(screen.getByTestId('saturn-cycles'));
  for (const label of [copy.futureSadeSati, copy.futureAshtamaShani, copy.futureKantakaShani]) {
    expect(card.getByText(label)).toBeTruthy();
  }
  expect(card.getAllByRole('button').length).toBeGreaterThanOrEqual(3);
});

it('says which sign Saturn is in now', async () => {
  await show(<SaturnCycles cycles={SATURN} />);
  await fireEvent.press(screen.getByTestId('saturn-cycles-why-control'));
  // The heading names the sign too when nothing is running, so this asks for
  // the working's own line rather than for any mention of Pisces.
  expect(screen.getByText(fill(copy.futureSaturnNow, { sign: 'Pisces' }))).toBeTruthy();
});

it('dates a transit that is not running from when it next comes', async () => {
  await show(<SaturnCycles cycles={SATURN} />);
  await fireEvent.press(screen.getByTestId('saturn-cycles-why-control'));
  const card = within(screen.getByTestId('saturn-cycles'));
  // Sade Sati is not active in this chart; its next cycle opens in 2029.
  expect(card.getByText(/8 August 2029/)).toBeTruthy();
});

it('says a transit is running when it is', async () => {
  const active = {
    ...SATURN,
    sade_sati: { ...SATURN.sade_sati, is_active: true, current_phase: 'PEAK' },
  } as unknown as typeof SATURN;
  await show(<SaturnCycles cycles={active} />);
  await fireEvent.press(screen.getByTestId('saturn-cycles-why-control'));
  const card = within(screen.getByTestId('saturn-cycles'));
  expect(card.getByText(copy.futureSaturnActive)).toBeTruthy();
  expect(card.getByText(/Peak phase/)).toBeTruthy();
});

it('says nothing about illness, death or a court', async () => {
  await show(
    <>
      {timeline()}
      <NotableDates entries={NOTABLES} through="2026-12-20" />
      <SaturnCycles cycles={SATURN} />
    </>,
  );
  const forbidden =
    /\b(illness|ill|disease|death|die|dying|lifespan|divorce|infertil|court|lawsuit|legal|medical|doctor|surgery)\b/i;
  expect(JSON.stringify(screen.toJSON())).not.toMatch(forbidden);
});

it('calls a Chandrashtama day by its own name, not Sade Sati', async () => {
  const entries: Notable[] = [
    { date: '2026-12-13', until: '2026-12-14', kind: 'chandrashtama', explain: 'chandrashtama' },
  ];
  await show(<NotableDates entries={entries} through="2026-12-20" />);
  const card = within(screen.getByTestId('notable-dates'));
  expect(card.getByText(copy.futureTermChandrashtama)).toBeTruthy();
  // Sade Sati is Saturn's seven-and-a-half years, and the glossary says the
  // two are shown apart so they are not confused.
  expect(card.queryByText(copy.futureSadeSati)).toBeNull();
});

it('keeps the sentence and its term as separate nodes, never joined inline', async () => {
  const entries: Notable[] = [{ date: '2026-12-11', kind: 'peak', explain: 'taraBala' }];
  await show(<NotableDates entries={entries} through="2026-12-20" />);
  const card = within(screen.getByTestId('notable-dates'));
  // The sentence is one string. A Term joined into it would make the children
  // an array - which is the runtime fragment section 11 forbids, and which
  // also nests a Pressable inside a Text, where MIN_TAP does not lay out.
  const sentence = card.getByText(copy.futureNotablePeakDay.replace('{date}', '11 December 2026'));
  expect(typeof sentence.props.children).toBe('string');
  expect(card.getByText(copy.futureTermTaraBala)).toBeTruthy();
});

it('never labels an entry with a phrase its own sentence already carries', () => {
  // "On {date}, the day-star count reads against you." followed by the label
  // "the day-star count" said it twice in one line, four times in one card.
  for (const kind of Object.keys(NOTABLE_LABEL) as NotableKind[]) {
    const label = NOTABLE_LABEL[kind].toLowerCase();
    expect(NOTABLE_SENTENCE[kind].day.toLowerCase()).not.toContain(label);
    expect(NOTABLE_SENTENCE[kind].span.toLowerCase()).not.toContain(label);
  }
});

it('words a quiet stretch from the span it actually covers', async () => {
  await show(<NotableDates entries={[]} through="2026-12-20" />);
  const card = within(screen.getByTestId('notable-dates'));
  // On day 88 of a 90-day cached forecast the section knows about two days,
  // and must not claim three months.
  expect(card.getByText(/20 December 2026/)).toBeTruthy();
  expect(card.queryByText(/three months/)).toBeNull();
});

it('marks the sub-period running now, not only the chapter', async () => {
  await show(timeline());
  const chapter = within(screen.getByTestId('mahadasha-Saturn'));
  await fireEvent.press(chapter.getByRole('button'));
  // Saturn-Moon-Saturn is the running triple in the recorded answer, so the
  // Moon sub-period is the one a reader is in.
  expect(chapter.getByTestId('antardasha-Saturn-Moon')).toBeTruthy();
  const running = within(screen.getByTestId('dasha-timeline')).getAllByText(copy.futureRunningNow);
  expect(running).toHaveLength(2);
});

it('tells a screen reader whether a chapter is open, and what the press does', async () => {
  await show(timeline());
  const row = within(screen.getByTestId('mahadasha-Saturn')).getByRole('button');
  expect(row.props.accessibilityState?.expanded).toBe(false);
  expect(row.props.accessibilityHint).toBe(copy.futureExpandHint);
  await fireEvent.press(row);
  const open = within(screen.getByTestId('mahadasha-Saturn')).getByRole('button');
  expect(open.props.accessibilityState?.expanded).toBe(true);
  expect(open.props.accessibilityHint).toBe(copy.futureCollapseHint);
});

it('names a Sade Sati phase in the words this app owns, not the server enum', async () => {
  const active = {
    ...SATURN,
    sade_sati: { ...SATURN.sade_sati, is_active: true, current_phase: 'PEAK' },
  } as unknown as typeof SATURN;
  await show(<SaturnCycles cycles={active} />);
  await fireEvent.press(screen.getByTestId('saturn-cycles-why-control'));
  const card = within(screen.getByTestId('saturn-cycles'));
  expect(card.getByText(fill(copy.futureSaturnPhase, { phase: SADE_SATI_PHASE_LABEL.PEAK }))).toBeTruthy();
});

it('dates the next transit from a timestamp as well as a bare date', async () => {
  const stamped = {
    ...SATURN,
    ashtama_shani: { ...SATURN.ashtama_shani, next_occurrence: '2049-03-06T04:12:00+05:30' },
  } as unknown as typeof SATURN;
  await show(<SaturnCycles cycles={stamped} />);
  await fireEvent.press(screen.getByTestId('saturn-cycles-why-control'));
  const card = within(screen.getByTestId('saturn-cycles'));
  expect(card.getByText(/6 March 2049/)).toBeTruthy();
  expect(card.queryByText(/NaN/)).toBeNull();
});

it('heads its sections, so the reader can move between them', async () => {
  await show(
    <>
      <NotableDates entries={NOTABLES} through="2026-12-20" />
      <SaturnCycles cycles={SATURN} />
    </>,
  );
  // Each card heads itself with what it has to say, not with a label naming
  // its subject: a reader moving by heading hears the claims.
  expect(
    screen.getByRole('header', {
      name: fill(copy.futureNotableSummary, { n: NOTABLES.length, until: '20 December 2026' }),
    }),
  ).toBeTruthy();
  expect(
    screen.getByRole('header', { name: fill(copy.futureSaturnClear, { sign: 'Pisces' }) }),
  ).toBeTruthy();
});

describe('the plain claim each card leads with', () => {
  it('heads the timeline with what it is, and the term beside it', async () => {
    await show(timeline());

    // The title was wrapped in a Term, so it could not also be a heading: a
    // node is a button or a header, never both. Now it is both, as siblings.
    expect(screen.getByText(copy.futureTimelineTitle).props.accessibilityRole).toBe('header');
    expect(screen.getByText('Mahadasha')).toBeTruthy();
  });

  it('says Saturn is clear when none of its transits is running', async () => {
    await show(<SaturnCycles cycles={SATURN} />);

    const line = screen.getByText(fill(copy.futureSaturnClear, { sign: 'Pisces' }));
    expect(line.props.accessibilityRole).toBe('header');
  });

  it('says Saturn is crossing the Moon sign when it is', async () => {
    const crossing = {
      ...SATURN,
      sade_sati: { ...SATURN.sade_sati, is_active: true, phase: 'peak' },
    } as typeof SATURN;

    await show(<SaturnCycles cycles={crossing} />);

    expect(screen.getByText(copy.futureSaturnCrossing).props.accessibilityRole).toBe('header');
    expect(screen.getByText('Sade Sati')).toBeTruthy();
  });

  it('keeps the three transits as the working behind the tap', async () => {
    await show(<SaturnCycles cycles={SATURN} />);

    expect(screen.queryByText(fill(copy.futureSaturnNow, { sign: 'Pisces' }))).toBeNull();
    await fireEvent.press(screen.getByTestId('saturn-cycles-why-control'));
    expect(screen.getByText(fill(copy.futureSaturnNow, { sign: 'Pisces' }))).toBeTruthy();
    expect(screen.getByText('Ashtama Shani')).toBeTruthy();
  });

  it('counts the notable dates in its heading', async () => {
    await show(<NotableDates entries={NOTABLES} through="2027-03-06" />);

    const line = screen.getByText(
      fill(copy.futureNotableSummary, { n: NOTABLES.length, until: '6 March 2027' }),
    );
    expect(line.props.accessibilityRole).toBe('header');
  });

  it('says a quiet stretch is quiet, as its heading', async () => {
    await show(<NotableDates entries={[]} through="2027-03-06" />);

    expect(
      screen.getByText(fill(copy.futureNothingNotable, { until: '6 March 2027' })).props
        .accessibilityRole,
    ).toBe('header');
  });
});
