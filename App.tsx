import React, { useEffect, useState } from 'react';

// React Native components
import {
  Linking,
  PermissionsAndroid,
  Platform,
  View,
  Text,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';

// Redux Provider
import { Provider } from 'react-redux';

// Navigation Container
import { NavigationContainer, LinkingOptions } from '@react-navigation/native';

// Redux store
import { store } from './redux/store';

// Redux persistence
import ReduxPersistence from './redux/ReduxPersistence';

// Contact Context
import { ContactProvider } from './context/ContactContext';

// App navigation
import AppNavigator from './navigation/AppNavigator';

// Firebase Authentication Provider and hook
import { AuthProvider, useAuth } from './context/AuthContext';

// Firebase notification permission and token functions
import {
  getFCMToken,
  requestNotificationPermission,
} from './services/notificationService';

// Firebase Messaging functions
import {
  getMessaging,
  onMessage,
  onNotificationOpenedApp,
  getInitialNotification,
} from '@react-native-firebase/messaging';

// Custom notification banner
import NotificationBanner from './Components/NotificationBanner';

// Navigation reference functions
import {
  navigationRef,
  handlePendingNotification,
  openContactFromNotification,
} from './navigation/NavigationRef';

// Notification navigation helper
import { handleNotificationNavigation } from './services/notificationNavigation';

// Navigation types
import { RootStackParamList } from './navigation/types';

// Redux deep link action
import { setPendingDeepLink } from './redux/slice/navigationSlice';

// Pending deep link processor
import PendingDeepLinkProcessor from './navigation/PendingDeepLinkProcessor';
import { initializeAppsFlyer } from './services/appsflyerService'; //

// AUTH READINESS OBSERVER

type AuthReadinessProps = {
  onReady: (ready: boolean) => void;
  onLoginChange: (loggedIn: boolean) => void;
};

const AuthReadinessObserver = ({
  onReady,
  onLoginChange,
}: AuthReadinessProps) => {
  const { loading, user } = useAuth();

  useEffect(() => {
    // Authentication initialization completed
    onReady(!loading);

    // Check whether user is logged in
    onLoginChange(!!user);
  }, [loading, user, onReady, onLoginChange]);

  return null;
};

// MAIN APP COMPONENT

const App = () => {
  // Application readiness states
  const [isStorageReady, setIsStorageReady] = useState(false);

  const [isAuthReady, setIsAuthReady] = useState(false);

  const [isNavigationReady, setIsNavigationReady] = useState(false);

  const [isLoggedIn, setIsLoggedIn] = useState(false);

  const [isAuthenticatedNavigatorReady, setIsAuthenticatedNavigatorReady] =
    useState(false);

  //initialize appflyer

  useEffect(() => {
    initializeAppsFlyer();
  }, []);

  // Foreground notification details
  const [notification, setNotification] = useState<{
    title: string;
    message: string;
    contactId?: string;
  } | null>(null);

  // STEP 1: HANDLE INCOMING DEEP LINKS

  useEffect(() => {
    // Handle incoming URL
    const handleIncomingURL = (url: string) => {
      console.log('Incoming deep link:', url);

      // Remove query parameters and hash
      const cleanUrl = url.trim().split(/[?#]/)[0];

      // Remove custom URL scheme
      const withoutScheme = cleanUrl.replace(/^contactdirectory:\/*/i, '');

      // Split URL into parts
      const parts = withoutScheme.split('/').filter(Boolean);

      const [screen, source, contactId] = parts;

      // Validate URL
      if (
        screen !== 'contact' ||
        (source !== 'local' && source !== 'api') ||
        !contactId ||
        parts.length !== 3
      ) {
        console.log('Invalid deep link:', url);
        return;
      }

      // Save valid destination in Redux
      store.dispatch(
        setPendingDeepLink({
          screen: 'ContactDetails',
          params: {
            source,
            id: String(contactId),
          },
        }),
      );

      console.log('Pending deep link saved:', {
        screen: 'ContactDetails',
        source,
        id: contactId,
      });
    };

    // Check URL when app is completely closed
    const checkInitialURL = async () => {
      try {
        const url = await Linking.getInitialURL();

        console.log('Initial URL:', url);

        if (url) {
          handleIncomingURL(url);
        }
      } catch (error) {
        console.log('Initial URL error:', error);
      }
    };

    checkInitialURL();

    // Handle URL when app is already running
    const subscription = Linking.addEventListener('url', ({ url }) => {
      handleIncomingURL(url);
    });

    return () => {
      subscription.remove();
    };
  }, []);

  // STEP 2: REQUEST NOTIFICATION PERMISSION

  useEffect(() => {
    const setupMessaging = async () => {
      try {
        // Request notification permission
        const permissionGranted = await requestNotificationPermission();

        if (!permissionGranted) {
          console.log(
            'Notification permission denied. Notifications are disabled.',
          );
          return;
        }

        // Get FCM token
        const token = await getFCMToken();

        if (token) {
          console.log('Device FCM Token:', token);
        }
      } catch (error) {
        console.log('Firebase messaging setup error:', error);
      }
    };

    setupMessaging();
  }, []);

  // STEP 3: CHECK NOTIFICATION PERMISSION

  const checkNotificationPermission = async () => {
    if (Platform.OS === 'android' && Platform.Version >= 33) {
      const permission = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
      );

      return permission;
    }

    return true;
  };

  // STEP 4: HANDLE FOREGROUND NOTIFICATIONS

  useEffect(() => {
    const unsubscribe = onMessage(getMessaging(), async remoteMessage => {
      const hasPermission = await checkNotificationPermission();
      if (!hasPermission) {
        console.log('Notification permission denied');
        return;
      }
      console.log('Foreground notification:', remoteMessage);
      const contactId = remoteMessage.data?.contactId;
      // Show notification banner
      setNotification({
        title: remoteMessage.notification?.title || 'New Notification',
        message:
          remoteMessage.notification?.body ||
          'You have received a new message.',
        contactId: typeof contactId === 'string' ? contactId : undefined,
      });
    });
    return unsubscribe;
  }, []);

  // STEP 5: HANDLE BACKGROUND NOTIFICATION TAPS

  useEffect(() => {
    const unsubscribe = onNotificationOpenedApp(
      getMessaging(),
      remoteMessage => {
        console.log('Notification opened from background:', remoteMessage);
        handleNotificationNavigation(remoteMessage);
      },
    );
    return unsubscribe;
  }, []);

  // STEP 6: HANDLE TERMINATED APP NOTIFICATION TAPS

  useEffect(() => {
    getInitialNotification(getMessaging())
      .then(remoteMessage => {
        if (remoteMessage) {
          console.log(
            'App opened from terminated notification:',
            remoteMessage,
          );

          handleNotificationNavigation(remoteMessage);
        }
      })
      .catch(error => {
        console.log('Initial notification error:', error);
      });
  }, []);

  // STEP 7: REACT NAVIGATION LINKING CONFIGURATION

  const linking: LinkingOptions<RootStackParamList> = {
    prefixes: ['contactdirectory://'],
    config: {
      screens: {
        ContactDetails: 'contact/:source/:contactId',
      },
    },
    // Deep links are handled manually
    getInitialURL: async () => {
      return null;
    },
    // Disable automatic URL subscription
    subscribe: () => {
      return () => {};
    },
  };
  // STEP 8: RENDER APPLICATION
  return (
    <Provider store={store}>
      {/* Restore Redux saved data */}
      <ReduxPersistence
        onReady={() => {
          console.log('Redux storage is ready');

          setIsStorageReady(true);
        }}
      >
        {/* Contact API Context */}
        <ContactProvider>
          {/* Navigation Container */}
          <NavigationContainer
            ref={navigationRef}
            linking={linking}
            onReady={() => {
              console.log('Navigation is ready');

              // Process pending FCM notification
              handlePendingNotification();

              // Mark navigation as ready
              setIsNavigationReady(true);
            }}
          >
            {/* Firebase Authentication Provider */}
            <AuthProvider>
              {/* Observe authentication readiness */}
              <AuthReadinessObserver
                onReady={setIsAuthReady}
                onLoginChange={setIsLoggedIn}
              />

              {/* Main Navigation */}
              <AppNavigator
                onAuthenticatedReady={setIsAuthenticatedNavigatorReady}
              />

              {/* Process pending deep link */}
              <PendingDeepLinkProcessor
                isLoggedIn={isLoggedIn}
                isAuthReady={isAuthReady}
                isStorageReady={isStorageReady}
                isNavigationReady={isNavigationReady}
                isAuthenticatedNavigatorReady={isAuthenticatedNavigatorReady}
              />

              {/* Foreground Notification Banner */}
              {notification && (
                <NotificationBanner
                  title={notification.title}
                  message={notification.message}
                  onClose={() => {
                    setNotification(null);
                  }}
                  onPress={() => {
                    if (notification.contactId) {
                      openContactFromNotification(notification.contactId);
                    } else {
                      console.log('Contact ID not found in notification');
                    }

                    setNotification(null);
                  }}
                />
              )}

              {/* Application Initialization Loader */}
              {(!isAuthReady || !isStorageReady) && (
                <View style={styles.loadingOverlay}>
                  <ActivityIndicator size="large" color="#007AFF" />

                  <Text style={styles.loadingText}>
                    Initializing application...
                  </Text>
                </View>
              )}
            </AuthProvider>
          </NavigationContainer>
        </ContactProvider>
      </ReduxPersistence>
    </Provider>
  );
};

// STYLES

const styles = StyleSheet.create({
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 999,
  },

  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#333333',
  },
});

export default App;
