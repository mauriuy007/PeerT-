import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { AlertCircle, RotateCw, type LucideIcon } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import Button from './Button';
import { color, layout, radius, space, type } from '../../theme/tokens';

export function LoadingState() {
  return (
    <View style={styles.centered} accessibilityRole="progressbar">
      <ActivityIndicator color={color.primary} size="large" />
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  const { t } = useTranslation();
  return (
    <View style={styles.centered}>
      <AlertCircle color={color.error} size={32} strokeWidth={layout.iconStroke} />
      <Text style={styles.errorText}>{message}</Text>
      <Button label={t('common.retry')} onPress={onRetry} variant="ghost" icon={RotateCw} fullWidth={false} />
    </View>
  );
}

type EmptyProps = {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  action?: React.ReactNode;
};

export function EmptyState({ icon: Icon, title, subtitle, action }: EmptyProps) {
  return (
    <View style={styles.centered}>
      <View style={styles.iconChip}>
        <Icon color={color.primary} size={32} strokeWidth={layout.iconStroke} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptySubtitle}>{subtitle}</Text>
      {action ? <View style={styles.action}>{action}</View> : null}
    </View>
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
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.xxl,
    gap: space.sm,
  },
  errorText: { ...type.body, color: color.ink, textAlign: 'center' },
  iconChip: {
    width: 64,
    height: 64,
    borderRadius: radius.pill,
    backgroundColor: color.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.xs,
  },
  emptyTitle: { ...type.h3, color: color.ink, textAlign: 'center' },
  emptySubtitle: { ...type.body, color: color.ink2, textAlign: 'center' },
  action: { marginTop: space.sm, alignSelf: 'stretch' },
  formError: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.xs,
    backgroundColor: color.errorTint,
    borderRadius: radius.sm,
    padding: space.sm,
    marginBottom: space.md,
  },
  formErrorText: { ...type.caption, color: color.ink, flex: 1 },
});
