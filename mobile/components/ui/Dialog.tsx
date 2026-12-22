import React, { useEffect, useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Button from './Button';
import { color, elevation, layout, radius, space, type } from '../../theme/tokens';

type Request = {
  title: string;
  message: string;
  /** Given for a question; without it the dialog only informs. */
  confirmLabel?: string;
  resolve: (confirmed: boolean) => void;
};

let show: ((request: Request) => void) | null = null;

function open(request: Omit<Request, 'resolve'>): Promise<boolean> {
  return new Promise((resolve) => {
    if (show) show({ ...request, resolve });
    else resolve(false);
  });
}

/** Asks before a destructive action. Resolves true only if the person confirms. */
export function confirm(title: string, message: string, confirmLabel: string): Promise<boolean> {
  return open({ title, message, confirmLabel });
}

/** Tells the person something, e.g. that an action failed. */
export async function notify(title: string, message: string): Promise<void> {
  await open({ title, message });
}

/**
 * Mounted once in App. Same dialog on iOS, Android and web: `Alert` looks
 * different on each one and does nothing in a browser.
 */
export default function DialogHost() {
  const { t } = useTranslation();
  const [queue, setQueue] = useState<Request[]>([]);
  const current = queue[0];

  useEffect(() => {
    show = (request) => setQueue((prev) => [...prev, request]);
    return () => { show = null; };
  }, []);

  const close = (confirmed: boolean) => {
    if (!current) return;
    current.resolve(confirmed);
    setQueue((prev) => prev.slice(1));
  };

  return (
    <Modal visible={!!current} transparent animationType="fade" onRequestClose={() => close(false)} statusBarTranslucent>
      <View style={styles.backdrop}>
        {current ? (
          <View style={styles.panel} accessibilityViewIsModal>
            <ScrollView contentContainerStyle={styles.text}>
              <Text style={styles.title} accessibilityRole="header">{current.title}</Text>
              <Text style={styles.message}>{current.message}</Text>
            </ScrollView>
            {current.confirmLabel ? (
              <View style={styles.actions}>
                <Button label={current.confirmLabel} onPress={() => close(true)} />
                <Button label={t('common.cancel')} onPress={() => close(false)} variant="ghost" />
              </View>
            ) : (
              <Button label={t('common.close')} onPress={() => close(false)} />
            )}
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.lg,
    backgroundColor: color.scrim,
  },
  panel: {
    width: '100%',
    maxWidth: layout.dialogWidth,
    maxHeight: '100%',
    gap: space.lg,
    padding: space.lg,
    borderRadius: radius.md,
    backgroundColor: color.card,
    ...elevation.raised,
  },
  text: { gap: space.xs },
  title: { ...type.h2, color: color.ink },
  message: { ...type.body, color: color.ink2 },
  actions: { gap: space.xs },
});
