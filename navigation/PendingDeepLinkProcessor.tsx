import { useEffect, useRef } from 'react';

import type { RootState } from '../redux/store';
import { clearPendingDeepLink } from '../redux/slice/navigationSlice';

import { navigationRef } from './NavigationRef';
import { fetchContactDetails } from '../redux/usersThunks';
import { useAppDispatch, useAppSelector } from '../redux/hooks/reduxHooks';
import { Alert } from 'react-native';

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
  const dispatch = useAppDispatch();

  const pendingDeepLink = useAppSelector(
    (state: RootState) => state.navigation.pendingDeepLink,
  );

  const localContacts = useAppSelector(
    (state: RootState) => state.contacts.localContacts,
  );

  const users = useAppSelector((state: RootState) => state.users.users);

  const isProcessing = useRef(false);

  useEffect(() => {
    const processPendingDestination = async () => {
      // Check application readiness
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
        // Validate incoming destination
        if (
          !['api', 'local'].includes(source) ||
          !id ||
          !/^[1-9]\d*$/.test(String(id))
        ) {
          console.log('Invalid pending deep link:', pendingDeepLink);
          dispatch(clearPendingDeepLink());
          return;
        }

        // Handle local contacts
        if (source === 'local') {
          const localContact = localContacts.find(
            contact => String(contact.id) === String(id),
          );

          if (!localContact) {
            console.log('Local contact not found:', id);
            dispatch(clearPendingDeepLink());
            return;
          }
        }

        // Handle API contacts
        if (source === 'api') {
          const cachedContact = users.find(
            user => String(user.id) === String(id),
          );

          if (!cachedContact) {
            try {
              await dispatch(fetchContactDetails(String(id))).unwrap();
            } catch (error) {
              console.log('Failed to fetch contact:', error);
              Alert.alert(
                'Contact Not Available',
                'Unable to Redirect to Contact Detail Page ',
              );
              dispatch(clearPendingDeepLink());
              return;
            }
          }
        }

        // Navigate only after contact is available
        console.log('Opening Contact:', { source, id });

        navigationRef.navigate('ContactDetails', {
          source,
          contactId: String(id),
        });

        dispatch(clearPendingDeepLink());
      } catch (error) {
        console.log('Pending deep link processing failed:', error);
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
