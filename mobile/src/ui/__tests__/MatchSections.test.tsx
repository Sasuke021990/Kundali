import { fireEvent, render, screen, within } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import compatibilityFixture from '../../api/__fixtures__/compatibility.json';
import type { CompatibilityResult } from '../../api/client';
import { copy, fill } from '../../copy';
import { describe as describeValue } from '../../copy/values';
import { GLOSSARY } from '../../copy/glossary';
import { KOOTA_LABEL, KOOTA_ORDER, MATCH_VERDICT } from '../../copy/match';
import { ThemeProvider } from '../../theme/ThemeProvider';
import { palette, tiles } from '../../theme/tokens';
import { KootaList } from '../KootaList';
import { ManglikCard } from '../ManglikCard';
import { MatchScore } from '../MatchScore';

const ANSWER = compatibilityFixture.body.result as unknown as CompatibilityResult;

async function show(node: React.ReactElement) {
  await render(<ThemeProvider>{node}</ThemeProvider>);
}

/** The recorded answer with one branch changed. */
function withManglik(male: boolean, female: boolean): CompatibilityResult {
  return {
    ...ANSWER,
    manglik_analysis: {
      ...ANSWER.manglik_analysis,
      male: {
        ...ANSWER.manglik_analysis.male,
        is_manglik: male,
        raw_manglik: male,
        is_cancelled: false,
      },
      female: {
        ...ANSWER.manglik_analysis.female,
        is_manglik: female,
        raw_manglik: female,
        is_cancelled: false,
      },
      is_mutually_cancelled: male && female,
      is_compatible: male === female,
    },
  };
}

function quiet(): CompatibilityResult {
  return {
    ...withManglik(false, false),
    synastry_flags: {
      active_bhakoot_dosha: false,
      active_gana_dosha: false,
      active_nadi_dosha: false,
    },
  };
}

it('prints the total out of the maximum the server gave, not a 36 of its own', async () => {
  await show(<MatchScore result={ANSWER} groomName="Bharat" brideName="Asha" />);
  const card = within(screen.getByTestId('match-score'));
  expect(
    card.getByLabelText(
      fill(copy.matchTotal, {
        total: ANSWER.gun_milan_summary.total_score,
        maximum: ANSWER.gun_milan_summary.maximum_score,
      }),
    ),
  ).toBeTruthy();
});

it('names which profile stood in which role, because the score depends on it', async () => {
  await show(<MatchScore result={ANSWER} groomName="Bharat" brideName="Asha" />);
  const card = within(screen.getByTestId('match-score'));
  expect(card.getByText(fill(copy.matchRoles, { groom: 'Bharat', bride: 'Asha' }))).toBeTruthy();
});

it('words the lowest band without advising anything', async () => {
  const lowest = {
    ...quiet(),
    gun_milan_summary: { ...ANSWER.gun_milan_summary, verdict: 'NOT_RECOMMENDED' as const },
  };
  await show(<MatchScore result={lowest} groomName="B" brideName="A" />);
  const card = within(screen.getByTestId('match-score'));
  expect(
    card.getByText(
      fill(MATCH_VERDICT.NOT_RECOMMENDED, {
        total: lowest.gun_milan_summary.total_score,
        maximum: lowest.gun_milan_summary.maximum_score,
      }),
    ),
  ).toBeTruthy();
  expect(card.queryByText(/recommend|advise|avoid|should|incompatible/i)).toBeNull();
});

it('shows all eight measures, each with its own score out of its own maximum', async () => {
  await show(<KootaList breakdown={ANSWER.ashtakoota_breakdown} />);
  for (const koota of KOOTA_ORDER) {
    const row = within(screen.getByTestId(`koota-${koota}`));
    const measure = ANSWER.ashtakoota_breakdown[koota];
    expect(row.getByText(KOOTA_LABEL[koota])).toBeTruthy();
    expect(
      row.getByText(fill(copy.matchMeasure, { score: measure.score, max: measure.max })),
    ).toBeTruthy();
  }
});

it('names the two lords as the rest of the app does, not as the server sends them', async () => {
  await show(<KootaList breakdown={ANSWER.ashtakoota_breakdown} />);
  const row = within(screen.getByTestId('koota-graha_maitri'));
  expect(row.getByText(/is ruled by Surya, hers by Budha/)).toBeTruthy();
});

it('opens the measure’s own term when its name is tapped', async () => {
  await show(<KootaList breakdown={ANSWER.ashtakoota_breakdown} />);
  await fireEvent.press(screen.getByText(KOOTA_LABEL.nadi));
  expect(screen.getByText(GLOSSARY.nadiKoota.what)).toBeTruthy();
});

it('says a dosha stands, and says when it is cancelled', async () => {
  const standing = {
    ...ANSWER,
    ashtakoota_breakdown: {
      ...ANSWER.ashtakoota_breakdown,
      nadi: { ...ANSWER.ashtakoota_breakdown.nadi, nadi_dosha: true, is_cancelled: false },
    },
  };
  await show(<KootaList breakdown={standing.ashtakoota_breakdown} />);
  expect(within(screen.getByTestId('koota-nadi')).getByText(copy.matchDoshaStands)).toBeTruthy();

  const cancelled = {
    ...ANSWER.ashtakoota_breakdown,
    nadi: { ...ANSWER.ashtakoota_breakdown.nadi, nadi_dosha: true, is_cancelled: true },
  };
  await show(<KootaList breakdown={cancelled} />);
  expect(within(screen.getByTestId('koota-nadi')).getByText(copy.matchDoshaCancelled)).toBeTruthy();
});

it('says nothing about a dosha on a measure that reports none', async () => {
  await show(<KootaList breakdown={quiet().ashtakoota_breakdown} />);
  const row = within(screen.getByTestId('koota-varna'));
  expect(row.queryByText(copy.matchDoshaStands)).toBeNull();
  expect(row.queryByText(copy.matchDoshaCancelled)).toBeNull();
});

it('reads the Manglik state for both people by name', async () => {
  await show(<ManglikCard analysis={withManglik(true, false).manglik_analysis} groomName="Bharat" brideName="Asha" />);
  const card = within(screen.getByTestId('manglik'));
  expect(card.getByText(fill(copy.matchManglikIs, { name: 'Bharat' }))).toBeTruthy();
  expect(card.getByText(fill(copy.matchManglikNot, { name: 'Asha' }))).toBeTruthy();
});

it('says when a Manglik reading was cancelled rather than absent', async () => {
  const analysis = {
    ...ANSWER.manglik_analysis,
    male: { ...ANSWER.manglik_analysis.male, is_manglik: false, raw_manglik: true, is_cancelled: true },
  };
  await show(<ManglikCard analysis={analysis} groomName="Bharat" brideName="Asha" />);
  expect(
    within(screen.getByTestId('manglik')).getByText(
      fill(copy.matchManglikCancelled, { name: 'Bharat' }),
    ),
  ).toBeTruthy();
});

it('does not let a high total read as settling a standing dosha', async () => {
  // compatibility.py:374 - a high guna total does not erase an uncancelled
  // Manglik mismatch or an active Nadi dosha.
  const high = {
    ...ANSWER,
    gun_milan_summary: { ...ANSWER.gun_milan_summary, total_score: 32, verdict: 'EXCELLENT' as const },
  };
  await show(<MatchScore result={high} groomName="B" brideName="A" />);
  expect(within(screen.getByTestId('match-score')).getByText(copy.matchStandingNote)).toBeTruthy();
});

it('says nothing stands when no dosha is active and the Manglik readings agree', async () => {
  await show(<MatchScore result={quiet()} groomName="B" brideName="A" />);
  expect(screen.queryByText(copy.matchStandingNote)).toBeNull();
});

it('treats two Manglik people as the tradition does, not as a mismatch', async () => {
  // is_mutually_cancelled is literally both_manglik (compatibility.py:541), and
  // is_compatible is male == female - so two Manglik people are not a mismatch.
  await show(<MatchScore result={{ ...quiet(), manglik_analysis: withManglik(true, true).manglik_analysis }} groomName="B" brideName="A" />);
  expect(screen.queryByText(copy.matchStandingNote)).toBeNull();
});

it('lets the reader look up a dosha, which four of its sentences name', async () => {
  await show(<KootaList breakdown={ANSWER.ashtakoota_breakdown} />);
  await fireEvent.press(within(screen.getByTestId('koota-list')).getByText(copy.matchTermDosha));
  expect(screen.getByText(GLOSSARY.dosha.what)).toBeTruthy();
});

it('lets the reader look up the eight measures as a set', async () => {
  await show(<MatchScore result={ANSWER} groomName="B" brideName="A" />);
  // The term sits beneath the verdict now, as its own control, rather than
  // inside a sentence of its own.
  await fireEvent.press(within(screen.getByTestId('match-score')).getByText('Ashtakoota'));
  expect(screen.getByText(GLOSSARY.ashtakoota.what)).toBeTruthy();
});

it('names a one-sided Mars reading on its own card, not only beside the total', async () => {
  // compatibility.py:517 - is_compatible is male.is_manglik == female.is_manglik,
  // so exactly one of the two being Manglik is the mismatch the engine warns of.
  await show(
    <ManglikCard analysis={withManglik(true, false).manglik_analysis} groomName="Bharat" brideName="Asha" />,
  );
  expect(within(screen.getByTestId('manglik')).getByText(copy.matchManglikOneSided)).toBeTruthy();
});

it('says nothing one-sided when the two Mars readings agree', async () => {
  for (const [male, female] of [[true, true], [false, false]] as const) {
    await show(
      <ManglikCard analysis={withManglik(male, female).manglik_analysis} groomName="B" brideName="A" />,
    );
    expect(screen.queryByText(copy.matchManglikOneSided)).toBeNull();
  }
});

it('words the standing note without counting what stands', async () => {
  // standingConcerns is true if any of four things holds, and in the recorded
  // answer two do: an active gana dosha and a one-sided Mars reading.
  expect(copy.matchStandingNote).not.toMatch(/\bOne of those\b/);
  await show(<MatchScore result={ANSWER} groomName="B" brideName="A" />);
  expect(within(screen.getByTestId('match-score')).getByText(copy.matchStandingNote)).toBeTruthy();
});

it('says nothing anti-goal 4 forbids', async () => {
  await show(
    <>
      <MatchScore result={ANSWER} groomName="Bharat" brideName="Asha" />
      <KootaList breakdown={ANSWER.ashtakoota_breakdown} />
      <ManglikCard analysis={ANSWER.manglik_analysis} groomName="Bharat" brideName="Asha" />
    </>,
  );
  const rendered = JSON.stringify(screen.toJSON());
  // Anchored, so the sweep cannot pass against a tree that rendered nothing.
  expect(rendered).toContain(KOOTA_LABEL.nadi);
  expect(rendered).not.toMatch(
    /\b(divorce|infertil|childless|illness|disease|death|lifespan|legal|medical|widow)\b/i,
  );
});

it('heads each of its three cards, so the reader can move between them', async () => {
  // A screen reader navigates by heading. Without one per card the whole tab
  // is a single run of text below the screen title.
  await show(
    <>
      <MatchScore result={ANSWER} groomName="Asha" brideName="Bharat" />
      <ManglikCard analysis={ANSWER.manglik_analysis} groomName="Asha" brideName="Bharat" />
    </>,
  );
  // Two cards now, not three: the eight measures are the score's working.
  // Each heads itself with its claim rather than with a label.
  const summary = ANSWER.gun_milan_summary;
  expect(
    screen.getByRole('header', {
      name: fill(describeValue(MATCH_VERDICT, summary.verdict), {
        total: summary.total_score,
        maximum: summary.maximum_score,
      }),
    }),
  ).toBeTruthy();
  // The recorded answer has the groom's reading standing and the bride's
  // raised then cancelled. Stated as a literal rather than derived: a helper
  // repeating the component's own rule would assert it twice and pin nothing.
  expect(screen.getByRole('header', { name: copy.matchManglikOneOfTwo })).toBeTruthy();
});

describe('the score states itself, the measures explain it', () => {
  it('heads the score with the verdict, and the term beneath', async () => {
    await show(<MatchScore result={ANSWER} groomName="Ravi" brideName="Asha" />);

    const summary = ANSWER.gun_milan_summary;
    const line = screen.getByText(
      fill(describeValue(MATCH_VERDICT, summary.verdict), {
        total: summary.total_score,
        maximum: summary.maximum_score,
      }),
    );
    expect(line.props.accessibilityRole).toBe('header');
    expect(screen.getByText('Ashtakoota')).toBeTruthy();
  });

  it('keeps the eight measures behind the tap', async () => {
    await show(<MatchScore result={ANSWER} groomName="Ravi" brideName="Asha" />);

    expect(screen.queryByTestId('koota-list')).toBeNull();
    await fireEvent.press(screen.getByTestId('match-score-why-control'));

    const list = within(screen.getByTestId('koota-list'));
    expect(list.getAllByTestId(/^koota-/)).toHaveLength(8);
  });

  it('heads the Mars card with what the two readings came to', async () => {
    const neither = {
      ...ANSWER.manglik_analysis,
      male: { ...ANSWER.manglik_analysis.male, is_manglik: false, raw_manglik: false },
      female: { ...ANSWER.manglik_analysis.female, is_manglik: false, raw_manglik: false },
    };

    await show(<ManglikCard analysis={neither} groomName="Ravi" brideName="Asha" />);

    expect(screen.getByText(copy.matchManglikNeither).props.accessibilityRole).toBe('header');
    expect(screen.getByText('Manglik')).toBeTruthy();
  });

  it('gives the Mars card no panel, its sentences being their own reasons', async () => {
    await show(
      <ManglikCard analysis={ANSWER.manglik_analysis} groomName="Ravi" brideName="Asha" />,
    );

    expect(screen.queryByTestId('manglik-why-control')).toBeNull();
    expect(screen.queryByText(copy.whyThis)).toBeNull();
  });
});

describe('the Mars heading tells a cancelled reading from one never raised', () => {
  /** One person's reading, as the engine reports it. */
  function reading(raw: boolean, stands: boolean) {
    return { ...ANSWER.manglik_analysis.male, raw_manglik: raw, is_manglik: stands };
  }

  function withReadings(male: [boolean, boolean], female: [boolean, boolean]) {
    return {
      ...ANSWER.manglik_analysis,
      male: reading(...male),
      female: { ...ANSWER.manglik_analysis.female, raw_manglik: female[0], is_manglik: female[1] },
    };
  }

  it('says neither only when neither was ever raised', async () => {
    await show(
      <ManglikCard
        analysis={withReadings([false, false], [false, false])}
        groomName="Ravi"
        brideName="Asha"
      />,
    );

    expect(screen.getByRole('header', { name: copy.matchManglikNeither })).toBeTruthy();
  });

  it('does not say neither when a reading was raised and cancelled', async () => {
    // compatibility.py:303 - is_manglik is `raw_manglik and not cancelled`, so
    // a cancelled reading counts as nothing standing. The card's own sentences
    // exist to tell those two apart; its heading must not flatten them again.
    const cancelled = withReadings([true, false], [false, false]);

    await show(<ManglikCard analysis={cancelled} groomName="Ravi" brideName="Asha" />);

    expect(screen.queryByText(copy.matchManglikNeither)).toBeNull();
    expect(screen.getByRole('header', { name: copy.matchManglikCancelledHead })).toBeTruthy();
  });

  it('says one of the two when exactly one stands', async () => {
    await show(
      <ManglikCard
        analysis={withReadings([true, true], [false, false])}
        groomName="Ravi"
        brideName="Asha"
      />,
    );

    expect(screen.getByRole('header', { name: copy.matchManglikOneOfTwo })).toBeTruthy();
  });

  it('says both when both stand', async () => {
    await show(
      <ManglikCard
        analysis={withReadings([true, true], [true, true])}
        groomName="Ravi"
        brideName="Asha"
      />,
    );

    expect(screen.getByRole('header', { name: copy.matchManglikBothRead })).toBeTruthy();
  });
});

describe('the pastel match cards', () => {
  const tone = (id: string) => StyleSheet.flatten(screen.getByTestId(id).props.style).backgroundColor;
  const summary = ANSWER.gun_milan_summary;

  it('sets the score on pink, as a ring with the total in its centre', async () => {
    await show(<MatchScore result={ANSWER} groomName="Bharat" brideName="Asha" />);
    expect(tone('match-score')).toBe(tiles.pink.fill);
    const ring = within(screen.getByTestId('match-ring'));
    expect(
      ring.getByText(fill(copy.matchRingValue, { total: summary.total_score, maximum: summary.maximum_score })),
    ).toBeTruthy();
    // A screen reader hears the whole sentence, points and all.
    expect(
      screen.getByLabelText(fill(copy.matchTotal, { total: summary.total_score, maximum: summary.maximum_score })),
    ).toBeTruthy();
  });

  it('keeps the eight measures in a plain white card', async () => {
    await show(<MatchScore result={ANSWER} groomName="Bharat" brideName="Asha" />);
    await fireEvent.press(screen.getByTestId('match-score-why-control'));
    expect(tone('koota-list')).toBe(palette.background);
  });

  it('sets Mangal dosha on peach', async () => {
    await show(<ManglikCard analysis={ANSWER.manglik_analysis} groomName="Bharat" brideName="Asha" />);
    expect(tone('manglik')).toBe(tiles.peach.fill);
  });
});
