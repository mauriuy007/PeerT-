import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { useSession } from '../../context/SessionContext';
import { hasAiConsent, saveAiConsent } from '../../services/aiConsent';
import { color, layout, space, type } from '../../theme/tokens';
import AiButton from './AiButton';
import PilotMessage from './PilotMessage';

/**
 * Shows `children` only once this user has agreed to send data to the AI
 * provider. App Store guideline 5.1.2(i) requires explicit permission first.
 */
export default function AiConsentGate({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  const { userId } = useSession();
  const navigation = useNavigation();
  const [consent, setConsent] = useState<'loading' | 'needed' | 'given'>('loading');

  useEffect(() => {
    let cancelled = false;
    hasAiConsent(userId).then((given) => {
      if (!cancelled) setConsent(given ? 'given' : 'needed');
    });
    return () => { cancelled = true; };
  }, [userId]);

  if (consent === 'given') return <>{children}</>;
  if (consent === 'loading') {
    return <View style={styles.centered}><ActivityIndicator color={color.primary} size="large" /></View>;
  }

  const accept = () => {
    setConsent('given');
    saveAiConsent(userId);
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <PilotMessage text={t('ai.consentHello')} />
      <Text style={styles.title}>{t('ai.consentTitle')}</Text>
      <Text style={styles.body}>{t('ai.consentWhat')}</Text>
      <Text style={styles.body}>{t('ai.consentData')}</Text>
      <Text style={styles.body}>{t('ai.consentCare')}</Text>
      <AiButton label={t('ai.consentAccept')} onPress={accept} />
      <AiButton label={t('ai.consentDecline')} variant="ghost" onPress={() => navigation.goBack()} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.surface },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: color.surface },
  content: { paddingHorizontal: layout.screenPaddingH, paddingVertical: space.xl, gap: space.md },
  title: { ...type.h2, color: color.ink },
  body: { ...type.body, color: color.ink2 },
});
