import React from 'react';
import { Platform, Pressable, StyleSheet, Text } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { CircleHelp, LogOut } from 'lucide-react-native';
import type { RootStackParamList } from './types';
import HomeScreen from '../components/trips/HomeScreen';
import CreateTripScreen from '../components/trips/CreateTripScreen';
import TripDetailScreen from '../components/trips/TripDetailScreen';
import AddDestinationScreen from '../components/trips/AddDestinationScreen';
import TravellersScreen from '../components/trips/TravellersScreen';
import JoinTripScreen from '../components/trips/JoinTripScreen';
import DecisionsScreen from '../components/polls/DecisionsScreen';
import CreatePollScreen from '../components/polls/CreatePollScreen';
import PollScreen from '../components/polls/PollScreen';
import { confirm } from '../components/ui/Dialog';
import VerifyEmailScreen from '../components/account/VerifyEmailScreen';
import RecommendationsScreen from '../components/ai/RecommendationsScreen';
import SupportScreen from '../components/ai/SupportScreen';
import { useAuth } from '../context/SessionContext';
import { color, layout, space, type } from '../theme/tokens';

const Stack = createNativeStackNavigator<RootStackParamList>();

function LogoutButton() {
  const { t } = useTranslation();
  const { signOut } = useAuth();

  const confirmLogout = async () => {
    if (await confirm(t('auth.logout.confirmTitle'), t('auth.logout.confirmMessage'), t('auth.logout.confirm'))) signOut();
  };

  return (
    <Pressable
      onPress={confirmLogout}
      accessibilityRole="button"
      accessibilityLabel={t('auth.logout.confirmTitle')}
      hitSlop={space.sm}
      style={[styles.logout, Platform.OS === 'web' && styles.logoutWeb]}
    >
      <LogOut color={color.onSignal} size={20} strokeWidth={layout.iconStroke} />
      <Text style={styles.logoutText}>{t('auth.logout.button')}</Text>
    </Pressable>
  );
}

function HelpButton({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={t('support.headerTitle')}
      hitSlop={space.sm}
      style={[styles.logout, Platform.OS === 'web' && styles.helpWeb]}
    >
      <CircleHelp color={color.onSignal} size={20} strokeWidth={layout.iconStroke} />
      <Text style={styles.logoutText}>{t('support.open')}</Text>
    </Pressable>
  );
}

export default function MainNavigator() {
  const { t } = useTranslation();
  return (
    <Stack.Navigator
      initialRouteName="Home"
      screenOptions={{
        headerTintColor: color.onSignal,
        headerStyle: { backgroundColor: color.signal },
        headerTitleStyle: { fontFamily: type.h3.fontFamily, fontSize: type.h3.fontSize, fontWeight: '700', color: color.onSignal },
        headerTitleAlign: 'center', // iOS default; Android and web start at the left
        headerShadowVisible: false,
        headerBackButtonDisplayMode: 'minimal',
        contentStyle: { backgroundColor: color.surface },
      }}
    >
      <Stack.Screen
        name="Home"
        component={HomeScreen}
        options={({ navigation }) => ({
          title: t('home.headerTitle'),
          headerLeft: () => <HelpButton onPress={() => navigation.navigate('Support')} />,
          headerRight: () => <LogoutButton />,
        })}
      />
      <Stack.Screen name="CreateTrip" component={CreateTripScreen} options={{ title: t('createTrip.headerTitle') }} />
      <Stack.Screen name="TripDetail" component={TripDetailScreen} options={{ title: t('tripDetail.headerTitle') }} />
      <Stack.Screen
        name="AddDestination"
        component={AddDestinationScreen}
        options={{ title: t('addDestination.headerTitle') }}
      />
      <Stack.Screen name="Travellers" component={TravellersScreen} options={{ title: t('travellers.headerTitle') }} />
      <Stack.Screen name="Decisions" component={DecisionsScreen} options={{ title: t('polls.decisionsTitle') }} />
      <Stack.Screen name="CreatePoll" component={CreatePollScreen} options={{ title: t('polls.createTitle') }} />
      <Stack.Screen name="Poll" component={PollScreen} options={{ title: t('polls.pollTitle') }} />
      <Stack.Screen name="JoinTrip" component={JoinTripScreen} options={{ title: t('join.headerTitle') }} />
      <Stack.Screen name="VerifyEmail" component={VerifyEmailScreen} options={{ title: t('verifyEmail.headerTitle') }} />
      <Stack.Screen
        name="Recommendations"
        component={RecommendationsScreen}
        options={{ title: t('pilot.headerTitle') }}
      />
      <Stack.Screen name="Support" component={SupportScreen} options={{ title: t('support.headerTitle') }} />
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({
  logout: { flexDirection: 'row', alignItems: 'center', gap: space.xxs, minHeight: 44, paddingHorizontal: space.xxs },
  // The native headers already keep their buttons off the edge.
  logoutWeb: { marginRight: space.md },
  helpWeb: { marginLeft: space.md },
  logoutText: { ...type.bodyStrong, color: color.onSignal },
});
