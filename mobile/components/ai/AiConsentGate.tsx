import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { useSession } from '../../context/SessionContext';
import { hasAiConsent, saveAiConsent } from '../../services/aiConsent';
import { color, space, type } from '../../theme/tokens';
import Button from '../ui/Button';
import Screen from '../ui/Screen';
import { LoadingState } from '../ui/States';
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
    return <Screen><LoadingState /></Screen>;
  }

  const accept = () => {
    setConsent('given');
    saveAiConsent(userId);
  };

  return (
    <Screen form>
      <View style={styles.content}>
        <PilotMessage text={t('ai.consentHello')} />
        <Text style={styles.title} accessibilityRole="header">{t('ai.consentTitle')}</Text>
        <Text style={styles.body}>{t('ai.consentWhat')}</Text>
        <Text style={styles.body}>{t('ai.consentData')}</Text>
        <Text style={styles.body}>{t('ai.consentCare')}</Text>
        <Button label={t('ai.consentAccept')} onPress={accept} />
        <Button label={t('ai.consentDecline')} variant="ghost" onPress={() => navigation.goBack()} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: space.md },
  title: { ...type.h2, color: color.ink },
  body: { ...type.body, color: color.ink2 },
});
