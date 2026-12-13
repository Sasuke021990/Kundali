import { screen } from '@testing-library/react-native';
import React from 'react';

import { copy } from '../../copy';
import type { Store } from '../../store/store';
import { PrivacyNotice } from '../../ui/PrivacyNotice';
import { freshStore, renderScreen, screenApi } from './harness';

let store: Store & { close(): void };

beforeEach(async () => {
  store = await freshStore();
});

afterEach(() => store.close());

it('says what the readings are before the reader asks for one', async () => {
  // Design line 241: store review of astrology apps is mitigated by a
  // disclaimer, privacy labels and a beta. The notice at first save is the one
  // screen every reader meets before anything is worked out for them.
  await renderScreen(<PrivacyNotice onAccept={() => undefined} />, screenApi(), store);
  expect(screen.getByText(copy.disclaimer)).toBeTruthy();
  expect(screen.getByText(copy.privacyNotice)).toBeTruthy();
});

it('keeps the disclaimer clear of the subjects the app must not advise on', () => {
  // Anti-goal 4 governs every sentence in the app, this one included: it says
  // what the readings are, and names no decision a reader might take on them.
  expect(copy.disclaimer).not.toMatch(
    /\b(ill|illness|death|die|lifespan|divorce|infertil\w*|medical|legal|diagnos\w*)\b/i,
  );
});
