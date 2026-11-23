// helper 
import {openContactFromNotification} from '../navigation/NavigationRef';

interface NotificationMessage {
  data?: {
    [key: string]: string | object | undefined;
    
  };
}

export const handleNotificationNavigation = (
  remoteMessage: NotificationMessage,
) => {
  const contactId = remoteMessage.data?.contactId;

  if (typeof contactId !== 'string' || contactId.trim() === '') {
    console.log('Contact ID is missing or invalid');
    return;
  }

  console.log('Notification Contact ID:', contactId);

  openContactFromNotification(contactId);
};