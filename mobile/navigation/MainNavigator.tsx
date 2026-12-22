import React from 'react';
import { Alert, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { RootStackParamList } from './types';
import HomeScreen from '../components/trips/HomeScreen';
import CreateTripScreen from '../components/trips/CreateTripScreen';
import TripDetailScreen from '../components/trips/TripDetailScreen';
import AddDestinationScreen from '../components/trips/AddDestinationScreen';
import { useAuth } from '../context/SessionContext';

const Stack = createNativeStackNavigator<RootStackParamList>();

function LogoutButton() {
  const { signOut } = useAuth();

  const confirmLogout = () => {
    Alert.alert('Cerrar sesión', '¿Seguro que quieres salir?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Salir', style: 'destructive', onPress: signOut },
    ]);
  };

  return (
    <TouchableOpacity
      onPress={confirmLogout}
      accessibilityRole="button"
      accessibilityLabel="Cerrar sesión"
      hitSlop={12}
    >
      <Text style={styles.logoutText}>Salir</Text>
    </TouchableOpacity>
  );
}

export default function MainNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="Home"
      screenOptions={{
        headerTintColor: '#1a6eb5',
        headerTitleStyle: { color: '#1E3A5F' },
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen
        name="Home"
        component={HomeScreen}
        options={{ title: 'PeerT', headerRight: () => <LogoutButton /> }}
      />
      <Stack.Screen name="CreateTrip" component={CreateTripScreen} options={{ title: 'Nuevo viaje' }} />
      <Stack.Screen name="TripDetail" component={TripDetailScreen} options={{ title: 'Viaje' }} />
      <Stack.Screen name="AddDestination" component={AddDestinationScreen} options={{ title: 'Agregar destino' }} />
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({
  logoutText: {
    color: '#1a6eb5',
    fontSize: 16,
    fontWeight: '600',
  },
});
