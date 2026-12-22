import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { AlertCircle, RotateCw } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import Pilot from '../pilot/Pilot';
import Button from './Button';
import { color, layout, radius, space, type } from '../../theme/tokens';

export function LoadingState() {
  const { t } = useTranslation();
  return (
    <View style={styles.centered} accessible accessibilityRole="progressbar" accessibilityLabel={t('common.loading')}>
      <Pilot mood="loading" />
      <Text style={styles.message}>{t('common.loading')}</Text>
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  const { t } = useTranslation();
  return (
    <ScrollView contentContainerStyle={styles.centered}>
      <Pilot mood="error" />
      <Text style={styles.message} accessibilityRole="alert">{message}</Text>
      <Button label={t('common.retry')} onPress={onRetry} variant="ghost" icon={RotateCw} fullWidth={false} style={styles.retry} />
    </ScrollView>
  );
}

type EmptyProps = {
  title: string;
  subtitle: string;
  action?: React.ReactNode;
};

/** Scrolls, so large text never pushes the action off a short screen. */
export function EmptyState({ title, subtitle, action }: EmptyProps) {
  return (
    <ScrollView contentContainerStyle={styles.centered}>
      <Pilot mood="empty" />
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
      {action ? <View style={styles.action}>{action}</View> : null}
    </ScrollView>
  );
}

/** Form-level error (e.g. API failure). Ink text on a tint, with an icon, for contrast. */
export function FormError({ message }: { message: string }) {
  if (!message) return null;
  return (
    <View style={styles.formError} accessibilityRole="alert">
      <AlertCircle color={color.error} size={20} strokeWidth={layout.iconStroke} />
      <Text style={styles.formErrorText}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  centered: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.xxl,
    paddingVertical: space.xl,
    gap: space.xs,
  },
  message: { ...type.body, color: color.ink, textAlign: 'center' },
  retry: { alignSelf: 'center', marginTop: space.sm },
  title: { ...type.h2, color: color.ink, textAlign: 'center', marginTop: space.xs },
  subtitle: { ...type.body, color: color.ink2, textAlign: 'center' },
  action: { marginTop: space.md, alignSelf: 'stretch', maxWidth: layout.maxContentWidth },
  formError: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.xs,
    backgroundColor: color.errorTint,
    borderRadius: radius.sm,
    padding: space.sm,
    marginBottom: space.md,
  },
  formErrorText: { ...type.body, color: color.ink, flex: 1 },
});
