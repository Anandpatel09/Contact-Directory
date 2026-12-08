import React, { useEffect } from 'react';

import { createNativeStackNavigator } from '@react-navigation/native-stack';

import type { RootStackParamList } from './types';

import ContactListScreen from '../screen/ContactListScreen';
import ContactDetailsScreen from '../screen/ContactDetailScreen';
import FavoritesScreen from '../screen/FavoriteScreen';

import PhoneLoginScreen from '../screen/PhoneLoginScreen';
import OtpVerificationScreen from '../screen/OtpVerificationScreen';

import { useAuth } from '../context/AuthContext';

import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { setNotificationAuthReady } from './NavigationRef';
import PaymentDemoScreen from '../screen/PaymentDemoScreen';
import PaymentFailureScreen from '../screen/PaymentFailureScreen';
import PaymentSuccessScreen from '../screen/PaymentSuccessScreen';
import PaymentHistory from '../screen/PaymentHistory';

const Stack = createNativeStackNavigator<RootStackParamList>();
// Define AppNavigator props
type AppNavigatorProps = {
  onAuthenticatedReady: (ready: boolean) => void;
};
const AppNavigator = ({ onAuthenticatedReady }: AppNavigatorProps) => {
  const { user, loading } = useAuth();

  // Check authentication before opening pending notification
  // useEffect(() => {
  //   if (!loading && user) {
  //     // User is authenticated
  //     setNotificationAuthReady(true);
  //   } else {
  //     // User is logged out or authentication is loading
  //     setNotificationAuthReady(false);
  //   }
  // }, [user, loading]);

  useEffect(() => {
    if (!loading && user) {
      // User is authenticated
      setNotificationAuthReady(true);

      // Authenticated navigator is ready
      onAuthenticatedReady(true);
    } else {
      // User is logged out or authentication is loading
      setNotificationAuthReady(false);

      // Authenticated navigator is not ready
      onAuthenticatedReady(false);
    }
  }, [user, loading, onAuthenticatedReady]);

  // Show loader while Firebase checks login session
  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="#29d699" />
      </View>
    );
  }

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      {!user ? (
        <>
          {/* Login screen */}
          <Stack.Screen name="PhoneLogin" component={PhoneLoginScreen} />

          {/* OTP verification screen */}
          <Stack.Screen
            name="OtpVerification"
            component={OtpVerificationScreen}
          />
        </>
      ) : (
        <>
          {/* Contact list */}
          <Stack.Screen name="ContactList" component={ContactListScreen} />

          {/* Contact details */}
          <Stack.Screen
            name="ContactDetails"
            component={ContactDetailsScreen}
            // getId={({ params }) => String(params.contactId)}
            getId={({ params }) => `${params.source}:${params.contactId}`}
          />

          {/* Favorites */}
          <Stack.Screen name="Favorites" component={FavoritesScreen} />
          {/* payment navigation */}
          <Stack.Screen name="PaymentDemo" component={PaymentDemoScreen} />
          <Stack.Screen
            name="PaymentSuccess"
            component={PaymentSuccessScreen}
          />

          <Stack.Screen
            name="PaymentFailure"
            component={PaymentFailureScreen}
          />
          <Stack.Screen name="PaymentHistory" component={PaymentHistory} />
        </>
      )}
    </Stack.Navigator>
  );
};

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default AppNavigator;
