import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, Easing } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import LoginForm from './LoginForm';
import RegisterForm from './RegisterForm';
import PilotBadge from '../PilotBadge';
import SunsetGradient from '../ui/SunsetGradient';
import { AuthResponse } from '../../services/api';
import { color, elevation, layout, motion, radius, space, type } from '../../theme/tokens';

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
      <SunsetGradient />
      <SafeAreaView style={styles.flex} edges={['top', 'left', 'right']}>
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.brand}>
            <PilotBadge size={72} />
            <Text style={styles.appName} accessibilityRole="header">{t('common.appName')}</Text>
            <Text style={styles.tagline}>{t('common.tagline')}</Text>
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
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.gradientEnd },
  flex: { flex: 1 },
  brand: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingTop: space.xl,
    paddingBottom: space.xl,
  },
  // Wordmark: Ink, weight 800, no tracking (spec §8). Ink on coral ≈ 4.3:1.
  appName: { ...type.display, fontSize: 40, lineHeight: 48, color: color.ink, marginTop: space.xs },
  tagline: { ...type.bodyStrong, color: color.onGradientMuted, marginTop: space.xxs },
  card: {
    flex: 1,
    backgroundColor: color.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    ...elevation.raised,
  },
  cardContent: {
    paddingHorizontal: layout.screenPaddingH + space.xs,
    paddingTop: space.xxl,
    paddingBottom: space.xxxl + space.sm,
  },
});
