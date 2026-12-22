import React, { useCallback, useEffect, useState } from 'react';
import { Linking, Platform, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { createNavigationContainerRef, NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Animated, {
  useSharedValue, useAnimatedStyle, withTiming, Easing,
} from 'react-native-reanimated';
import PeerTSplash from './components/PeerTSplash';
import AuthScreen from './components/auth/AuthScreen';
import MainNavigator from './navigation/MainNavigator';
import { SessionProvider, useAuth } from './context/SessionContext';
import type { RootStackParamList } from './navigation/types';
import { linking } from './navigation/linking';
import type { AuthResponse } from './services/api';
import DialogHost from './components/ui/Dialog';
import { parseJoinLink } from './utils/invites';

const navigationRef = createNavigationContainerRef<RootStackParamList>();

export default function App() {
  return (
    <SafeAreaProvider>
      <SessionProvider>
        <AppShell />
      </SessionProvider>
    </SafeAreaProvider>
  );
}

/**
 * Which tree renders is derived from the auth status (React Navigation's
 * "auth flow" pattern): signed in → MainNavigator, signed out → AuthScreen.
 * Logging out or a 401 flips the status, which unmounts the navigator and
 * discards its stack.
 */
function AppShell() {
  const { status, signIn } = useAuth();
  const [splashFinished, setSplashFinished] = useState(false);
  const [showSplash, setShowSplash] = useState(true);

  // Reveal once the splash animation is done AND the stored session was read.
  // `status` never returns to 'loading', so this flips to true exactly once.
  const ready = splashFinished && status !== 'loading';

  const splashOpacity = useSharedValue(1);
  const authOpacity = useSharedValue(0);

  const splashStyle = useAnimatedStyle(() => ({ opacity: splashOpacity.value }));
  const authStyle = useAnimatedStyle(() => ({ opacity: authOpacity.value }));

  useEffect(() => {
    if (!ready) return;
    splashOpacity.value = withTiming(0, { duration: 500, easing: Easing.out(Easing.cubic) });
    // Auth stays at full opacity afterwards, so it is visible after a later logout too.
    authOpacity.value = withTiming(1, { duration: 600, easing: Easing.out(Easing.cubic) });
    const timer = setTimeout(() => setShowSplash(false), 700);
    return () => clearTimeout(timer);
  }, [ready]);

  const handleSplashFinish = useCallback(() => setSplashFinished(true), []);

  // peert://join/<code>: captured here rather than via React Navigation's
  // `linking`, because the navigator only exists once signed in. A link that
  // opens the app while signed out survives login and is handled afterwards.
  // On the web the address bar does this job (navigation/linking.ts).
  const [pendingJoinCode, setPendingJoinCode] = useState<string | null>(null);
  const [navReady, setNavReady] = useState(false);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    Linking.getInitialURL().then((url) => {
      const code = parseJoinLink(url);
      if (code) setPendingJoinCode(code);
    }).catch(() => undefined);
    const sub = Linking.addEventListener('url', ({ url }) => {
      const code = parseJoinLink(url);
      if (code) setPendingJoinCode(code);
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (status !== 'signedIn') setNavReady(false);
  }, [status]);

  // Right after sign-up, open email verification (its code was just emailed).
  // A pending join link wins: Home keeps offering verification afterwards.
  const [verifyAfterSignUp, setVerifyAfterSignUp] = useState(false);

  useEffect(() => {
    if (!navReady || status !== 'signedIn' || !navigationRef.isReady()) return;
    if (pendingJoinCode) {
      navigationRef.navigate('JoinTrip', { code: pendingJoinCode });
      setPendingJoinCode(null);
      setVerifyAfterSignUp(false);
    } else if (verifyAfterSignUp) {
      // On the web a join link is the address itself, already open by now.
      if (navigationRef.getCurrentRoute()?.name !== 'JoinTrip') navigationRef.navigate('VerifyEmail', { sent: true });
      setVerifyAfterSignUp(false);
    }
  }, [pendingJoinCode, verifyAfterSignUp, navReady, status]);

  const handleAuthenticated = useCallback(
    async (token: string, user: AuthResponse['user'], opts?: { justRegistered?: boolean }) => {
      if (opts?.justRegistered) setVerifyAfterSignUp(true);
      await signIn({ token, user });
    },
    [signIn],
  );

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      {ready && status === 'signedOut' && (
        <Animated.View style={[StyleSheet.absoluteFill, authStyle]}>
          <AuthScreen onAuthenticated={handleAuthenticated} />
        </Animated.View>
      )}

      {ready && status === 'signedIn' && (
        <View style={StyleSheet.absoluteFill}>
          <NavigationContainer
            ref={navigationRef}
            onReady={() => setNavReady(true)}
            linking={linking}
            documentTitle={{ formatter: (options) => (options?.title && options.title !== 'PeerT' ? `${options.title} · PeerT` : 'PeerT') }}
          >
            <MainNavigator />
          </NavigationContainer>
        </View>
      )}

      {showSplash && (
        <Animated.View
          style={[StyleSheet.absoluteFill, splashStyle]}
          pointerEvents={ready ? 'none' : 'auto'}
        >
          <PeerTSplash onFinish={handleSplashFinish} />
        </Animated.View>
      )}

      <DialogHost />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
