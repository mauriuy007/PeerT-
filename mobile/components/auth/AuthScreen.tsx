import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, Easing } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import LoginForm from './LoginForm';
import RegisterForm from './RegisterForm';
import Pilot from '../pilot/Pilot';
import { AuthResponse } from '../../services/api';
import KeyboardView from '../ui/KeyboardView';
import { color, layout, motion, space, type } from '../../theme/tokens';

const PILOT_SIZE = 132;

type AuthView = 'login' | 'register';

type Props = {
  onAuthenticated: (
    token: string,
    user: AuthResponse['user'],
    opts?: { justRegistered?: boolean },
  ) => void | Promise<void>;
};

export default function AuthScreen({ onAuthenticated }: Props) {
  const { t } = useTranslation();
  const [view, setView] = useState<AuthView>('login');
  const cardOpacity = useSharedValue(1);
  const cardTranslateY = useSharedValue(0);

  const cardStyle = useAnimatedStyle(() => ({
    opacity: cardOpacity.value,
    transform: [{ translateY: cardTranslateY.value }],
  }));

  const switchView = (next: AuthView) => {
    const direction = next === 'register' ? 1 : -1;
    const easing = Easing.out(Easing.cubic);
    cardOpacity.value = withTiming(0, { duration: motion.fast, easing });
    cardTranslateY.value = withTiming(direction * space.sm, { duration: motion.fast });
    setTimeout(() => {
      setView(next);
      cardTranslateY.value = -direction * space.sm;
      cardOpacity.value = withTiming(1, { duration: motion.base, easing });
      cardTranslateY.value = withTiming(0, { duration: motion.base, easing });
    }, motion.fast + 10);
  };

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.flex} edges={['top', 'left', 'right']}>
        <KeyboardView>
          <View style={styles.band}>
            <View style={styles.brand}>
              <View style={styles.brandText}>
                <Text style={styles.appName} accessibilityRole="header">{t('common.appName')}</Text>
                <Text style={styles.tagline}>{t('common.tagline')}</Text>
              </View>
              <Pilot mood="greeting" size={PILOT_SIZE} />
            </View>
          </View>

          <View style={styles.card}>
            <ScrollView
              contentContainerStyle={styles.cardContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <Animated.View style={cardStyle}>
                {view === 'login'
                  ? <LoginForm onSuccess={onAuthenticated} onGoRegister={() => switchView('register')} />
                  : <RegisterForm onSuccess={onAuthenticated} onGoLogin={() => switchView('login')} />}
              </Animated.View>
            </ScrollView>
          </View>
        </KeyboardView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.signal },
  flex: { flex: 1 },
  // The pilot stands on the edge of the form.
  band: { backgroundColor: color.signal },
  brand: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: layout.screenPaddingH,
    paddingTop: space.xs,
  },
  brandText: { flex: 1, paddingBottom: space.lg },
  appName: { ...type.wordmark, color: color.onSignal },
  tagline: { ...type.body, color: color.onSignal },
  card: { flex: 1, backgroundColor: color.surface },
  cardContent: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: layout.screenPaddingH,
    paddingTop: space.xl,
    paddingBottom: space.xxxl,
  },
});
