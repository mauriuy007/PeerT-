import React, { useContext } from 'react';
import { KeyboardAvoidingView, StyleSheet } from 'react-native';
import { HeaderHeightContext } from '@react-navigation/elements';
import { color } from '../../theme/tokens';

/**
 * Keeps its content above the keyboard. Android needs it as much as iOS: apps
 * draw edge to edge there, so the window no longer shrinks for the keyboard.
 */
export default function KeyboardView({ children }: { children: React.ReactNode }) {
  // Undefined outside the navigator (log in and sign up have no header).
  const headerHeight = useContext(HeaderHeightContext) ?? 0;
  return (
    <KeyboardAvoidingView style={styles.root} behavior="padding" keyboardVerticalOffset={headerHeight}>
      {children}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1, backgroundColor: color.surface } });
