import { Image, type ImageStyle, type StyleProp } from 'react-native';

import { ILLUSTRATIONS, type IllustrationName } from './illustrations';

export interface IllustrationProps {
  name: IllustrationName;
  /** A square's side; for a wide scene, its width. */
  size?: number;
  /** Width over height. Squares are 1, the three scenes about 1.45. */
  aspect?: number;
  style?: StyleProp<ImageStyle>;
}

/**
 * One of the restyle's pictures. Pictures are decoration: the words beside
 * each say what it shows, so screen readers skip it.
 */
export function Illustration({ name, size, aspect = 1, style }: IllustrationProps) {
  return (
    <Image
      source={ILLUSTRATIONS[name]}
      resizeMode="contain"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID={`illustration-${name}`}
      style={[size ? { width: size, height: size / aspect } : { width: '100%', aspectRatio: aspect }, style]}
    />
  );
}
