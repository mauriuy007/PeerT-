import { useWindowDimensions, type ViewStyle } from 'react-native';
import { layout } from '../../theme/tokens';

/**
 * Side padding for blocks whose background runs edge to edge (trip band, rows).
 * On tablets and desktop it lines their content up with the centred column the
 * forms and buttons use; on phones it is the normal screen padding.
 */
export function useGutter(): Pick<ViewStyle, 'paddingHorizontal'> {
  const { width } = useWindowDimensions();
  return { paddingHorizontal: Math.max(0, (width - layout.maxContentWidth) / 2) + layout.screenPaddingH };
}
