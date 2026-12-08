import { act, render, screen } from '@testing-library/react-native';
import React from 'react';

import type { Versions } from '../api/failures';
import { ServicesProvider, useAppState, type VersionsSink } from '../services';
import type { Store } from '../store/store';
import { freshStore, screenApi, VERSIONS } from '../screens/__tests__/harness';
import { Text } from '../ui/Text';

let store: Store & { close(): void };

const MOVED: Versions = { ...VERSIONS, engine: '2.0.0' };

function Probe() {
  const { versions } = useAppState();
  return <Text>{versions ? versions.engine : 'none'}</Text>;
}

beforeEach(async () => {
  store = await freshStore();
});

afterEach(() => {
  store.close();
});

it('learns the versions the server reports during this session', async () => {
  const sink: VersionsSink = {};
  await render(
    <ServicesProvider api={screenApi()} store={store} sink={sink}>
      <Probe />
    </ServicesProvider>,
  );

  expect(await screen.findByText('none')).toBeTruthy();

  // What the client does on any successful answer.
  await act(async () => {
    sink.notify?.(MOVED);
  });

  expect(screen.getByText('2.0.0')).toBeTruthy();
  // And the next launch starts from the same knowledge.
  expect(JSON.parse((await store.getMeta('versions')) ?? 'null')).toEqual(MOVED);
});
