import { Image, type ImageStyle, StyleSheet, type StyleProp, View, type ViewStyle } from 'react-native';

import { ILLUSTRATIONS, type IllustrationName } from './illustrations';

export interface IllustrationProps {
  name: IllustrationName;
  /** A square's side; for a wide scene, its width. */
  size?: number;
  /** Width over height. Squares are 1, the three scenes about 1.45. */
  aspect?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * One of the restyle's pictures. Pictures are decoration: the words beside
 * each say what it shows, so screen readers skip it.
 */
export function Illustration({ name, size, aspect = 1, style }: IllustrationProps) {
  const picture = (fill: boolean) => (
    <Image
      source={ILLUSTRATIONS[name]}
      resizeMode="contain"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID={`illustration-${name}`}
      style={fill ? styles.fill : [{ width: size, height: (size ?? 0) / aspect }, style as StyleProp<ImageStyle>]}
    />
  );
  if (size) return picture(false);
  // A scene with no fixed size takes the width it is given. The frame carries
  // the shape, and the picture fills it. Android first sets an Image to its
  // file's own width and height; a width alone leaves the file's height in
  // place, which outranks an aspect ratio, so both are replaced here.
  return (
    <View
      testID={`illustration-${name}-frame`}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ width: '100%', aspectRatio: aspect, overflow: 'hidden' }, style]}
    >
      {picture(true)}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { width: '100%', height: '100%' },
});
