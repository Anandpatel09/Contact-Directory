/**
 * @format
 */

import { AppRegistry } from 'react-native';
import App from './App';

// for notification 
import {
    getMessaging,
    setBackgroundMessageHandler,
} from '@react-native-firebase/messaging';

import { name as appName } from './app.json';

// for notification  : This handler must be registered outside your React component. It runs when a message is received while the app is in the background or terminated
setBackgroundMessageHandler(
    getMessaging(),
    async remoteMessage => {
        console.log('Background notification received:', remoteMessage);

        console.log(
            'Notification title:',
            remoteMessage.notification?.title,
        );

        console.log(
            'Notification body:',
            remoteMessage.notification?.body,
        );
    },
);


AppRegistry.registerComponent(appName, () => App);
