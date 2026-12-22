import { useState } from 'react';
import { Platform, type FocusEvent } from 'react-native';

/** Focus state for the ring. On the web, a mouse click doesn't count as focus. */
export function useFocusRing() {
  const [focused, setFocused] = useState(false);
  return {
    focused,
    focusProps: {
      onFocus: (e: FocusEvent) => {
        const target = e.target as unknown as { matches?: (selector: string) => boolean };
        setFocused(Platform.OS !== 'web' || !target.matches || target.matches(':focus-visible'));
      },
      onBlur: () => setFocused(false),
    },
  };
}
