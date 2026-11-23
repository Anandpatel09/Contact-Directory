import {createNavigationContainerRef} from '@react-navigation/native';

import type {RootStackParamList} from './types';

// Create navigation reference
export const navigationRef =
  createNavigationContainerRef<RootStackParamList>();

// Store notification contact ID until navigation is ready
let pendingContactId: string | null = null;

// Track whether authentication has completed successfully
let isAuthenticated = false;

// Update authentication status
export const setNotificationAuthReady = (authenticated: boolean) => {
  isAuthenticated = authenticated;

  // Try pending notification navigation
  handlePendingNotification();
};

// Navigate to contact details
export const openContactFromNotification = (contactId: string) => {
  if (!contactId || contactId.trim() === '') {
    console.log('Invalid Contact ID');
    return;
  }

  // Save contact ID
  pendingContactId = contactId;

  // Try navigation
  handlePendingNotification();
};

// Navigate when all conditions are ready
export const handlePendingNotification = () => {
  // Check if notification is pending
  if (!pendingContactId) {
    return;
  }

  // Wait until authentication is complete
  if (!isAuthenticated) {
    console.log('Waiting for authentication...');
    return;
  }

  // Wait until NavigationContainer is ready
  if (!navigationRef.isReady()) {
    console.log('Waiting for navigation...');
    return;
  }

  const contactId = pendingContactId;

  // Clear pending ID
  pendingContactId = null;

  // Navigate to ContactDetails
  navigationRef.navigate('ContactDetails', {
    contactId: contactId,
  });

  console.log('Navigating to ContactDetails:', contactId);
};