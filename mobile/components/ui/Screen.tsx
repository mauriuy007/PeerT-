import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { color, layout, space } from '../../theme/tokens';

type Props = {
  children: React.ReactNode;
  /** Screens under the stack header don't need the top inset. */
  edges?: Edge[];
  /** Wrap content in a keyboard-aware ScrollView (forms). */
  form?: boolean;
};

export default function Screen({ children, edges = ['bottom', 'left', 'right'], form = false }: Props) {
  return (
    <SafeAreaView style={styles.root} edges={edges}>
      {form ? (
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={styles.formContent} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        </KeyboardAvoidingView>
      ) : (
        children
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.surface },
  flex: { flex: 1 },
  formContent: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: layout.screenPaddingH,
    paddingTop: space.lg,
    paddingBottom: space.xxxl,
  },
});
