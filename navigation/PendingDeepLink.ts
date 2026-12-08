import { navigationRef } from './NavigationRef';

type ContactSource = 'local' | 'api';

let pendingUrl: string | null = null;
let lastProcessedUrl: string | null = null;

// Save incoming deep link
export const savePendingDeepLink = (url: string) => {
  if (!url) {
    return;
  }
  pendingUrl = url;
  console.log('Pending deep link saved:', url);
};

// Process pending deep link
// export const processPendingDeepLink = (
//   isAuthReady: boolean,
//   isStorageReady: boolean,
//   isNavigationReady: boolean,
// ) => {
//   // Check application initialization
//   if (!isAuthReady || !isStorageReady || !isNavigationReady) {
//     console.log('Waiting for app initialization...', {
//       isAuthReady,
//       isStorageReady,
//       isNavigationReady,
//     });
//     return;
//   }
//   // Check pending URL
//   if (!pendingUrl) {
//     return;
//   }
//   // Check navigation readiness
//   if (!navigationRef.isReady()) {
//     console.log('Navigation is not ready yet.');
//     return;
//   }
//   const url = pendingUrl;
//   try {
//     // Parse URL
//     const parsedUrl = new URL(url);
//     console.log('parseURL', parsedUrl);
//     // const screen = parsedUrl.hostname;
//     const screen = parsedUrl.protocol;
//     const parts = parsedUrl.pathname.split('/').filter(Boolean);
//     const [source, contactId] = parts;
//     console.log('Deep link URL:', url);
//     console.log('Screen:', screen);
//     console.log('Source:', source);
//     console.log('Contact ID:', contactId);
//     // Validate URL
//     if (
//       parsedUrl.protocol !== 'contactdirectory:' ||
//       screen !== 'contact' ||
//       (source !== 'local' && source !== 'api') ||
//       !contactId
//     ) {
//       console.log('Invalid contact link:', url);
//       pendingUrl = null;
//       return;
//     }
//     // Prevent duplicate processing
//     if (lastProcessedUrl === url) {
//       console.log('Deep link already processed:', url);
//       pendingUrl = null;
//       return;
//     }
//     // Prepare navigation parameters
//     const navigationParams = {
//       source: source as ContactSource,
//       contactId: String(contactId),
//     };
//     // Clear pending URL
//     pendingUrl = null;
//     // Save processed URL
//     lastProcessedUrl = url;
//     // Navigate to ContactDetails
//     navigationRef.navigate('ContactDetails', navigationParams);
//     console.log('Deep link processed successfully:', navigationParams);
//   } catch (error) {
//     console.log('Deep link processing error:', error);
//     // Keep URL pending if parsing/navigation fails
//     pendingUrl = url;
//   }
// };

export const processPendingDeepLink = (
  isAuthReady: boolean,
  isStorageReady: boolean,
  isNavigationReady: boolean,
  isLoggedIn: boolean,
) => {
  // Step 1: Check application readiness
  if (!isAuthReady || !isStorageReady || !isNavigationReady) {
    console.log('Waiting for app initialization...');
    return;
  }
  // Step 2: Check pending URL
  if (!pendingUrl) {
    return;
  }
  // Step 3: Check login status
  if (!isLoggedIn) {
    console.log('User is logged out. Keeping deep link pending.');
    return;
  }

  // Step 4: Check navigation readiness
  if (!navigationRef.isReady()) {
    console.log('Navigation is not ready.');
    return;
  }

  const url = pendingUrl;

  try {
    console.log('Original deep link:', url);

    // Remove query parameters and hash
    const cleanUrl = url.trim().split(/[?#]/)[0];

    // Validate scheme
    if (!/^contactdirectory:/i.test(cleanUrl)) {
      console.log('Invalid URL scheme:', cleanUrl);
      pendingUrl = null;
      return;
    }

    // Remove custom scheme and slashes
    const withoutScheme = cleanUrl.replace(/^contactdirectory:\/*/i, '');

    // Extract URL parts
    const parts = withoutScheme.split('/').filter(Boolean);

    const [screen, source, contactId] = parts;

    console.log('URL parts:', parts);
    console.log('Screen:', screen);
    console.log('Source:', source);
    console.log('Contact ID:', contactId);

    // Validate URL
    if (
      screen !== 'contact' ||
      (source !== 'local' && source !== 'api') ||
      !contactId
    ) {
      console.log('Invalid contact link:', url);
      pendingUrl = null;
      return;
    }

    // Prevent duplicate processing
    if (lastProcessedUrl === url) {
      console.log('Deep link already processed:', url);
      pendingUrl = null;
      return;
    }

    // Prepare navigation parameters
    const navigationParams = {
      source: source as ContactSource,
      contactId: String(contactId),
    };

    // Clear pending URL
    pendingUrl = null;

    // Save processed URL
    lastProcessedUrl = url;

    // Navigate to ContactDetails
    navigationRef.navigate('ContactDetails', navigationParams);

    console.log('Deep link processed successfully:', navigationParams);
  } catch (error) {
    console.log('Deep link processing error:', error);
    pendingUrl = url;
  }
};

// Reset duplicate protection when required
export const resetProcessedDeepLink = () => {
  lastProcessedUrl = null;
};
