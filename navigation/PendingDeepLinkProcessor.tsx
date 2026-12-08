import React, { useEffect, useRef } from 'react';
// import { useDispatch, useSelector } from 'react-redux';

import type { RootState, AppDispatch } from '../redux/store';
import { clearPendingDeepLink } from '../redux/slice/navigationSlice';

import { navigationRef } from './NavigationRef';
import { fetchContactDetails } from '../redux/usersThunks';
import { useAppDispatch, useAppSelector } from '../redux/hooks/reduxHooks';
type Props = {
  isLoggedIn: boolean;
  isAuthReady: boolean;
  isStorageReady: boolean;
  isNavigationReady: boolean;
  isAuthenticatedNavigatorReady: boolean;
};

const PendingDeepLinkProcessor = ({
  isLoggedIn,
  isAuthReady,
  isStorageReady,
  isNavigationReady,
  isAuthenticatedNavigatorReady,
}: Props) => {
  // const dispatch = useDispatch<AppDispatch>();
  const dispatch = useAppDispatch();

  const pendingDeepLink = useAppSelector(
    (state: RootState) => state.navigation.pendingDeepLink,
  );

  // Prevent the same pending destination from being processed concurrently
  const isProcessing = useRef(false);

  // Read initialized contact caches from Redux
  const localContacts = useAppSelector(
    (state: RootState) => state.contacts.localContacts,
  );

  const users = useAppSelector((state: RootState) => state.users.users);

  useEffect(() => {
    const processPendingDestination = async () => {
      // Check all required readiness conditions
      if (
        !isLoggedIn ||
        !isAuthReady ||
        !isStorageReady ||
        !isNavigationReady ||
        !isAuthenticatedNavigatorReady ||
        !pendingDeepLink
      ) {
        return;
      }

      // Make sure navigation is ready
      if (!navigationRef.isReady()) {
        return;
      }

      // Prevent duplicate processing
      if (isProcessing.current) {
        return;
      }

      isProcessing.current = true;

      const { source, id } = pendingDeepLink.params;

      try {
        if (source === 'local') {
          // Find the contact in initialized local Redux data
          const localContact = localContacts.find(
            contact => String(contact.id) === String(id),
          );

          if (!localContact) {
            console.log('Local contact not found:', id);
            dispatch(clearPendingDeepLink());
            // return;
            navigationRef.navigate('ContactDetails', {
              source,
              contactId: String(id),
            });
          }
        }

        if (source === 'api') {
          // Check whether the API contact is already cached
          const cachedContact = users.find(
            user => String(user.id) === String(id),
          );

          // Fetch only when the contact is not available in Redux
          if (!cachedContact) {
            try {
              await dispatch(fetchContactDetails(id)).unwrap();
              
            } catch (error) {
                  console.log('Failed to fetch contact:', error);

            }
          }
        }
        console.log('Pending Deep Link:', pendingDeepLink);
        console.log('Opening Contact:', { source, id });
        // Navigate after the required contact data is available
        navigationRef.navigate('ContactDetails', {
          source,
          contactId: String(id),
        });
        // Clear destination after successful navigation
        dispatch(clearPendingDeepLink());
      } catch (error) {
        console.log('Pending deep link processing failed:', error);
        navigationRef.navigate('ContactDetails', {
          source,
          contactId: String(id),
        });
      } finally {
        isProcessing.current = false;
      }
    };

    processPendingDestination();
  }, [
    isLoggedIn,
    isAuthReady,
    isStorageReady,
    isNavigationReady,
    isAuthenticatedNavigatorReady,
    pendingDeepLink,
    localContacts,
    users,
    dispatch,
  ]);

  return null;
};

export default PendingDeepLinkProcessor;
