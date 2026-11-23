import { getMessaging, getToken } from '@react-native-firebase/messaging';

import { PermissionsAndroid, Platform } from 'react-native';
export const requestNotificationPermission = async () => {
  try {
    if (Platform.OS === 'android' && Platform.Version >= 33) {
      const permission = PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS;

      const alreadyGranted = await PermissionsAndroid.check(permission);

      if (alreadyGranted) {
        return true;
      }

      const result = await PermissionsAndroid.request(permission, {
        title: 'Notification Permission',
        message: 'Contact Directory needs permission to send notifications.',
        buttonPositive: 'Allow',
        buttonNegative: 'Deny',
      });

      return result === PermissionsAndroid.RESULTS.GRANTED;
    }

    return true;
  } catch (error) {
    console.log('Notification permission error:', error);
    return false;
  }
};
// get token
export const getFCMToken = async () => {
  try {
    const messaging = getMessaging();

    const token = await getToken(messaging);

    console.log('FCM Registration Token:', token);

    return token;
  } catch (error) {
    console.log('FCM Token Error:', error);
    return null;
  }
};
