import fs from 'fs';
import path from 'path';
import { render, screen } from '@testing-library/react-native';

import { Illustration } from '../Illustration';
import { ILLUSTRATION_NAMES } from '../illustrations';

it('has a file in the assets folder for every picture it can show', () => {
  const folder = path.join(__dirname, '../../../assets/illustrations');
  const missing = ILLUSTRATION_NAMES.filter(
    (name) => !fs.existsSync(path.join(folder, `${name}.webp`)),
  );
  expect(missing).toEqual([]);
  expect(ILLUSTRATION_NAMES).toHaveLength(22);
});

it('keeps a male and a female picture for Self, Career and Health, and no single one', () => {
  for (const area of ['self', 'career', 'health']) {
    expect(ILLUSTRATION_NAMES).toContain(`area-${area}-male`);
    expect(ILLUSTRATION_NAMES).toContain(`area-${area}-female`);
    expect(ILLUSTRATION_NAMES).not.toContain(`area-${area}`);
  }
});

it('shows a picture by name, and keeps it from screen readers', async () => {
  await render(<Illustration name="planet-shani" size={80} />);
  const picture = screen.getByTestId('illustration-planet-shani', { includeHiddenElements: true });
  expect(picture.props.accessible).toBe(false);
  expect(picture.props.importantForAccessibility).toBe('no-hide-descendants');
  expect(picture.props.accessibilityElementsHidden).toBe(true);
  expect(screen.queryByTestId('illustration-planet-shani')).toBeNull();
});
