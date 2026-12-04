// Import React and hooks
import React, { useEffect, useState } from 'react';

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

// Firebase Authentication Provider
import { AuthProvider } from './context/AuthContext';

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
import { RootStackParamList } from './navigation/types';
import { PermissionsAndroid, Platform } from 'react-native';

const App = () => {
  // Store foreground notification details
  const [notification, setNotification] = useState<{
    title: string;
    message: string;
    contactId?: string;
  } | null>(null);

  // STEP 1: Request notification permission

  useEffect(() => {
    const setupMessaging = async () => {
      try {
        // Ask the user for notification permission
        const permissionGranted = await requestNotificationPermission();

        // Stop if permission is denied
        if (!permissionGranted) {
          console.log(
            'Notification permission denied. System notifications are disabled.',
          );
          return;
        }
        // Retrieve Firebase Cloud Messaging token
        const token = await getFCMToken();

        // Display token in Metro console
        if (token) {
          console.log('Device FCM Token:', token);
        }
      } catch (error) {
        console.log('Firebase messaging setup error:', error);
      }
    };

    setupMessaging();
  }, []);

  // STEP 2: Handle foreground notifications
  // check for the permission

  const checkNotificationPermission = async () => {
    if (Platform.OS === 'android' && Platform.Version >= 33) {
      const permission = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
      );

      return permission;
    }

    return true;
  };

  useEffect(() => {
    const unsubscribe = onMessage(getMessaging(), async remoteMessage => {
      // Check notification permission
      const hasPermission = await checkNotificationPermission();

      if (!hasPermission) {
        console.log('Notification permission denied');
        return;
      }
      console.log('message remotejndv dsd    vdf c  ', remoteMessage);
      const contactId = remoteMessage.data?.contactId;
      // Show foreground notification banner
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

  // STEP 3: Handle background notification taps

  useEffect(() => {
    // Listen when user taps notification in background
    const unsubscribe = onNotificationOpenedApp(
      getMessaging(),
      remoteMessage => {
        console.log('Notification opened from background:', remoteMessage);

        // Navigate to the contact details screen
        handleNotificationNavigation(remoteMessage);
      },
    );

    return unsubscribe;
  }, []);

  // STEP 4: Handle terminated app notification taps
  useEffect(() => {
    // Check whether the app was launched by tapping a notification
    getInitialNotification(getMessaging())
      .then(remoteMessage => {
        if (remoteMessage) {
          console.log('App opened from terminated state:', remoteMessage);

          // Navigate using the notification contact ID
          handleNotificationNavigation(remoteMessage);
        }
      })
      .catch(error => {
        console.log('Initial notification error:', error);
      });
  }, []);

  //tell React Navigation which screen should open when it receives a URL.
  const linking: LinkingOptions<RootStackParamList> = {
    prefixes: ['contactdirectory://'],

    config: {
      screens: {
        ContactDetails: 'contact/:contactId',
      },
    },
  };

  return (
    <Provider store={store}>
      {/* Restore saved Redux state */}
      <ReduxPersistence>
        {/* Provide contact data */}
        <ContactProvider>
          {/* Navigation container */}
          <NavigationContainer
            ref={navigationRef}
            onReady={handlePendingNotification}
            linking={linking}
          >
            {/* Firebase authentication provider */}
            <AuthProvider>
              {/* Main application navigation */}
              <AppNavigator />

              {/* Show notification banner for foreground messages */}
              {notification && (
                <NotificationBanner
                  title={notification.title}
                  message={notification.message}
                  // Close the notification banner
                  onClose={() => {
                    setNotification(null);
                  }}
                  // Navigate to ContactDetailsScreen on banner tap
                  onPress={() => {
                    if (notification.contactId) {
                      openContactFromNotification(notification.contactId);
                    } else {
                      console.log('Contact ID not found in notification');
                    }

                    // Hide banner after tapping
                    setNotification(null);
                  }}
                />
              )}
            </AuthProvider>
          </NavigationContainer>
        </ContactProvider>
      </ReduxPersistence>
    </Provider>
  );
};

export default App;
