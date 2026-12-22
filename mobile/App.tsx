import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Animated, {
  useSharedValue, useAnimatedStyle, withTiming, Easing,
} from 'react-native-reanimated';
import PeerTSplash from './components/PeerTSplash';
import AuthScreen from './components/auth/AuthScreen';
import MainNavigator from './navigation/MainNavigator';
import { SessionProvider, useAuth } from './context/SessionContext';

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

  const handleAuthenticated = useCallback(
    (token: string) => signIn(token),
    [signIn],
  );

  return (
    <View style={styles.root}>
      <StatusBar style={ready && status === 'signedIn' ? 'dark' : 'light'} />

      {ready && status === 'signedOut' && (
        <Animated.View style={[StyleSheet.absoluteFill, authStyle]}>
          <AuthScreen onAuthenticated={handleAuthenticated} />
        </Animated.View>
      )}

      {ready && status === 'signedIn' && (
        <View style={StyleSheet.absoluteFill}>
          <NavigationContainer>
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
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
