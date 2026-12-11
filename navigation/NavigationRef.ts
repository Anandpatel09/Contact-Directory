import {createNavigationContainerRef} from '@react-navigation/native';

import type {RootStackParamList} from './types';

// Create navigation reference
export const navigationRef =
  createNavigationContainerRef<RootStackParamList>();

// Store notification contact details until navigation is ready
let pendingContact: {
  source: 'api' | 'local';
  contactId: string;
} | null = null;

// Track authentication status
let isAuthenticated = false;

// Update authentication status
export const setNotificationAuthReady = (authenticated: boolean) => {
  isAuthenticated = authenticated;

  handlePendingNotification();
};
// Navigate to contact details
export const openContactFromNotification = (
  contactId: string,
  source: 'api' | 'local' = 'api',
) => {
  if (!contactId || contactId.trim() === '') {
    console.log('Invalid Contact ID');
    return;
  }
  // Save pending contact
  pendingContact = {
    source,
    contactId,
  };
  handlePendingNotification();
};

// Navigate when all conditions are ready
export const handlePendingNotification = () => {
  if (!pendingContact) {
    return;
  }
  // Wait for authentication
  if (!isAuthenticated) {
    console.log('Waiting for authentication...');
    return;
  }
  // Wait for navigation
  if (!navigationRef.isReady()) {
    console.log('Waiting for navigation...');
    return;
  }
  const contact = pendingContact;
  // Clear pending contact
  pendingContact = null;
  // Navigate to ContactDetails
  navigationRef.navigate('ContactDetails', {
    source: contact.source,
    contactId: contact.contactId,
  });
  console.log('Navigating to ContactDetails:', contact);
};
