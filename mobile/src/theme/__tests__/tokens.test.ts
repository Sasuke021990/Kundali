import { palette, tiles, type Palette, type TileTone } from '../tokens';

// The WCAG 2.1 contrast ratio, written out here so this test does not lean on
// the code it is checking.
function channel(value: number): number {
  return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  const digits = hex.replace('#', '');
  const [red, green, blue] = [0, 2, 4].map((at) =>
    channel(parseInt(digits.slice(at, at + 2), 16) / 255),
  );
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(first: string, second: string): number {
  const [lighter, darker] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

const FOREGROUNDS = ['text', 'textMuted', 'accent', 'danger'] as const;
const BACKGROUNDS = ['background', 'surface'] as const;
const TONES: TileTone[] = ['lavender', 'mint', 'butter', 'peach', 'pink', 'sky', 'green'];

describe('palette contrast', () => {
  it('measures contrast the way WCAG does', () => {
    expect(contrast('#FFFFFF', '#000000')).toBeCloseTo(21, 1);
    expect(contrast('#FFFFFF', '#FFFFFF')).toBeCloseTo(1, 5);
  });

  it('reaches 4.5:1 on every text pair of the page', () => {
    const tooFaint: string[] = [];
    const check = (foreground: keyof Palette, background: keyof Palette) => {
      const ratio = contrast(palette[foreground], palette[background]);
      if (ratio < 4.5) tooFaint.push(`${foreground} on ${background} is ${ratio.toFixed(2)}:1`);
    };
    for (const foreground of FOREGROUNDS) {
      for (const background of BACKGROUNDS) check(foreground, background);
    }
    check('onAccent', 'accentFill');
    expect(tooFaint).toEqual([]);
  });

  it('draws chart lines a reader can see, at 3:1 on the page', () => {
    // House lines are graphics a reader needs to read the chart, so they meet
    // the non-text contrast floor rather than fading into the white page.
    expect(contrast(palette.line, palette.background)).toBeGreaterThanOrEqual(3);
  });

  it('has a white page, as the restyle asks', () => {
    expect(palette.background).toBe('#FFFFFF');
  });

  it.each(TONES)('reaches 4.5:1 on the %s tile for every colour text may take there', (tone) => {
    const { fill, title, body } = tiles[tone];
    const tooFaint = Object.entries({
      title,
      body,
      text: palette.text,
      textMuted: palette.textMuted,
      accent: palette.accent,
      danger: palette.danger,
    })
      .map(([name, colour]) => [name, contrast(colour, fill)] as const)
      .filter(([, ratio]) => ratio < 4.5)
      .map(([name, ratio]) => `${name} on ${tone} is ${ratio.toFixed(2)}:1`);
    expect(tooFaint).toEqual([]);
  });
});
