import AppsFlyer from 'react-native-appsflyer';
import { setPendingDeepLink } from '../redux/slice/navigationSlice';
import { store } from '../redux/store';
import { Alert } from 'react-native';

const APPSFLYER_DEV_KEY = 'dQNWbaG2jaen65ADMCck7H';

let isInitializing = false;

type DeepLinkPayload = Record<string, unknown>;

type DeepLinkResult = {
  status?: 'FOUND' | 'NOT_FOUND' | 'ERROR';
  deepLink?: DeepLinkPayload | string;
  error?: unknown;
};

// Parse AppsFlyer deep link data
const parseDeepLink = (
  value: DeepLinkPayload | string | undefined,
): DeepLinkPayload | null => {
  if (!value) {
    return null;
  }
  console.log('value data', value);
  if (typeof value === 'string') {
    try {
      return JSON.parse(value) as DeepLinkPayload;
    } catch (error) {
      console.log('Unable to parse AppsFlyer deep link:', error);
      return null;
    }
  }

  return value;
};

// Convert AppsFlyer parameters into Redux destination
const parseContactLink = (data: DeepLinkPayload) => {
  const deepLinkValue = 'contact';
  const source = data.source;
  const id = data.contactid;

  console.log('Deep Link Value:', deepLinkValue);
  console.log('Contact Source:', source);
  console.log('Contact ID:', id);

  // Validate destination
  if (deepLinkValue !== 'contact') {
    console.log('Invalid deep link destination');
    return null;
  }

  // Validate source
  if (typeof source !== 'string' || !['api', 'local'].includes(source)) {
    console.log('Invalid contact source:', source);
    return null;
  }

  // Validate contact ID
  if (typeof id !== 'string' || !/^[1-9]\d*$/.test(id)) {
    console.log('Invalid contact ID:', id);
    return null;
  }

  return {
    screen: 'ContactDetails' as const,
    params: {
      source: source as 'api' | 'local',
      id,
    },
  };
};

// AppsFlyer Unified Deep Linking callback
const handleDeepLink = (result: DeepLinkResult): void => {
  console.log('AppsFlyer Deep Link Result:', result);
  // console.log('Complete AppsFlyer Result:', JSON.stringify(result, null, 2));

  console.log('AppsFlyer Status:', result.status);
  console.log('AppsFlyer Error:', result.error);

  if (result.status === 'ERROR') {
    console.log('UDL network error:', result.error);
    return;
  }
  if (result.status === 'FOUND') {
    const deepLink = parseDeepLink(result.deepLink);
    console.log('deeplink data', deepLink);
    if (!deepLink) {
      console.log('AppsFlyer deep link data is empty');
      return;
    }

    const destination = parseContactLink(deepLink);

    console.log('destinaton data:', destination);

    if (!destination) {
      console.log('Invalid AppsFlyer contact destination');
      return;
    }

    console.log('Valid AppsFlyer Destination:', destination);

    // Save destination in existing Redux state.
    // PendingDeepLinkProcessor handles navigation after readiness.
    store.dispatch(setPendingDeepLink(destination));

    console.log('AppsFlyer pending deep link saved');
  } else if (result.status === 'NOT_FOUND') {
    console.log('AppsFlyer: No deep link found');
  } else if (result.status === 'ERROR') {
    console.error('AppsFlyer deep link error:', result.error);
  }
};

// Initialize AppsFlyer once
export const initializeAppsFlyer = (): void => {
  if (isInitializing) {
    console.log('AppsFlyer already initialized or initializing');
    return;
  }

  isInitializing = true;
  console.log('see AppsFlyer Contents', AppsFlyer);
  // 1. Register UDL listener before init()
  AppsFlyer.registerDeepLinkListener({
    onDeepLinking: handleDeepLink,
  }).catch(error => {
    console.error('AppsFlyer listener error:', error);
  });

  // 2. Enable debug logs
  AppsFlyer.enableDebug({
    //automatically enable Appsflyer logs..
    enabled: __DEV__,
  }).catch(error => {
    console.error('AppsFlyer debug error:', error);
  });

  const ONE_LINK_TEMPLATE_ID = 'Aelc';

  // 3. Register session listener
  AppsFlyer.registerSessionReadyListener(() => {
    console.log('AppsFlyer session is ready');

    // Step 1: Configure OneLink template
    AppsFlyer.setAppInviteOneLink({
      oneLinkId: ONE_LINK_TEMPLATE_ID,
    })
      .then(() => {
        console.log('OneLink template configured successfully');

        // Step 2: Start SDK only once
        return AppsFlyer.start();
      })
      .then(() => {
        console.log('AppsFlyer SDK started successfully');
      })
      .catch(error => {
        console.error('AppsFlyer configuration/start failed:', error);
      });
  }).catch(error => {
    console.error('AppsFlyer session listener registration failed:', error);
  });

  // 4. Initialize SDK
  AppsFlyer.init({
    devKey: APPSFLYER_DEV_KEY,
    appId: null,
  })
    .then(result => {
      console.log('AppsFlyer SDK initialized:', result);
    })
    .catch(error => {
      console.error('AppsFlyer initialization failed:', error);
      isInitializing = false;
    });
};

// 6. Generate Contact Invite Link

export const generateContactInviteLink = async (
  contactId: string,
  source: 'api' | 'local',
): Promise<string> => {
  try {
    if (!contactId || !String(contactId).trim()) {
      throw new Error('Contact ID is required');
    }

    const link = await AppsFlyer.generateInviteLink({
      parameters: {
        channel: 'contact_sharing',
        campaign: 'contact_directory',
        // userParams: {
        //   deep_link_value: 'contact',
        //   deep_link_sub1: source,
        //   deep_link_sub2: String(contactId),
        // },
      },
    });

    const finalLink = `${link}/contact?source=${encodeURIComponent(
      source,
    )}&contactid=${encodeURIComponent(contactId)}`;

    if (!finalLink || typeof finalLink !== 'string') {
      throw new Error('Invalid invite link received');
    }

    // if (!link || typeof link !== 'string') {
    //   throw new Error('Invalid invite link received');
    // }

    console.log('Generated Invite Link:', finalLink);
    console.log('Contact Source:', source);
    console.log('Contact ID:', contactId);

    return finalLink;
  } catch (error) {
    console.error('Invite link generation failed:', error);
    Alert.alert('Failed', 'Unable To Genrate Link');
    throw error;
  }
};
