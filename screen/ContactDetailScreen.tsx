import React, { useCallback, useEffect, useRef, useState } from 'react';

import {
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../navigation/types';

import { useContacts } from '../context/ContactContext';

import { useAppDispatch, useAppSelector } from '../redux/hooks/reduxHooks';

import { toggleFavorite, updateContact } from '../redux/slice/contactSlice';

import type { Contact } from '../Components/ContactForm';

import CallIcon from '../assets/icons/call.svg';
import SmsIcon from '../assets/icons/sms.svg';
import EmailIcon from '../assets/icons/email.svg';
import ShareIcon from '../assets/icons/share.svg';
import CopyIcon from '../assets/icons/copy.svg';
import ArrowIconpng from '../assets/icons/arrow.png';
import EditIcon from '../assets/icons/edit.svg';
import NetInfo from '@react-native-community/netinfo';

import {
  copyContact,
  handleShareContactLink,
  openDialer,
  openEmail,
  openSms,
  shareContact,
} from '../utils/contactActions';
import ContactForm from '../Components/ContactForm';
import { fetchContactDetails } from '../redux/usersThunks';
import { generateContactInviteLink } from '../services/appsflyerService';

type Props = NativeStackScreenProps<RootStackParamList, 'ContactDetails'>;

const ContactDetailsScreen = ({ route, navigation }: Props) => {
  const { contactId, source } = route.params;
  console.log('Contact ID:', contactId);
  console.log('Contact source:', source);

  const [isEditVisible, setIsEditVisible] = useState(false);
  // Separate API loading/error state; do not redeclare the existing isLoading variable.
  const [isContactLoading, setIsContactLoading] = useState(false);
  const [contactError, setContactError] = useState<string | null>(null);
  const requestInProgress = useRef(false);
  // to show loading indictor
  const [isGeneratingLink, setIsGeneratingLink] = useState(false);
  // prevent multiple request
  const isGeneratingRef = useRef(false);
  // Context API contacts
  const { contacts: contextContacts, isLoading: contextLoading } =
    useContacts();

  // Redux
  const dispatch = useAppDispatch();

  const localContacts = useAppSelector(state => state.contacts.localContacts);

  const favorites = useAppSelector(state => state.contacts.favorites);

  const theme = useAppSelector(state => state.settings.theme);

  // DummyJSON users from Redux thunk
  const { users, status: usersStatus } = useAppSelector(state => state.users);

  // Theme configuration
  const isDark = theme === 'dark';

  const colors = {
    background: isDark ? '#101820' : '#F4F7FB',
    surface: isDark ? '#1B2935' : '#FFFFFF',
    card: isDark ? '#223442' : '#F8FAFC',
    text: isDark ? '#F1F5F9' : '#172B3A',
    secondaryText: isDark ? '#A8BAC8' : '#64748B',
    border: isDark ? '#344957' : '#E2E8F0',
    primary: isDark ? '#0F9F91' : '#0D9488',
    primaryText: '#FFFFFF',
    iconBackground: isDark ? '#4a6d7d' : '#E0F2F1',
    avatarBackground: isDark ? '#294653' : '#DCEFEB',
    avatarText: isDark ? '#5EEAD4' : '#0F766E',
    // favoriteBackground: isDark ? '#3A2B35' : '#FCE7EF',
    favoriteText: isDark ? '#FDA4AF' : '#BE185D',
  };

  // Convert DummyJSON users into Contact format
  const reduxUsers: Contact[] = users.map(user => ({
    id: String(user.id),
    name: `${user.firstName} ${user.lastName}`,
    phone: user.phone,
    email: user.email,
    image: user.image,
  }));

  // JSONPlaceholder contacts
  const jsonPlaceholderContacts = contextContacts.filter(contact =>
    contact.id.startsWith('users_'),
  );

  // Combine all three contact sources
  const allContacts: Contact[] = [
    ...localContacts,
    ...reduxUsers,
    ...jsonPlaceholderContacts,
  ];
  console.log('All contacts', allContacts);

  // validate source and contact id
  const isValidSource = source === 'api' || source === 'local';

  const isValidId =
    typeof contactId === 'string' && contactId.trim().length > 0;

  // Find contact according to its source
  let contact: Contact | undefined;

  if (source === 'api') {
    // Search DummyJSON contact
    contact = reduxUsers.find(item => String(item.id) === contactId);

    // If not found, search JSONPlaceholder contact
    if (!contact) {
      contact = contextContacts.find(item => item.id === `users_${contactId}`);
    }
  }

  if (source === 'local') {
    // Search locally saved Redux contact
    contact = localContacts.find(
      item => item.id === contactId || item.id === `local_${contactId}`,
    );
  }

  // Find selected contact
  // const contact = allContacts.find(item => item.id === String(contactId));
  // Favorite status
  const isFavorite = contact ? favorites.includes(contact.id) : false;

  // Load a DummyJSON contact when it is not already present in Redux/context.
  // JSONPlaceholder contacts are checked first so we do not request them from DummyJSON.
  const loadContact = useCallback(async () => {
    if (source !== 'api') {
      return;
    }

    const cachedReduxContact = users.some(
      user => String(user.id) === String(contactId),
    );

    const cachedContextContact = contextContacts.some(
      item => item.id === `users_${contactId}`,
    );

    if (cachedReduxContact || cachedContextContact || contextLoading) {
      return;
    }

    // Prevent two requests for the same screen while one request is running.
    if (requestInProgress.current) {
      return;
    }

    requestInProgress.current = true;
    setIsContactLoading(true);
    setContactError(null);

    try {
      const networkState = await NetInfo.fetch();

      if (
        networkState.isConnected === false ||
        networkState.isInternetReachable === false
      ) {
        setContactError(
          'No internet connection. Please check your connection and retry.',
        );
        return;
      }

      await dispatch(fetchContactDetails(String(contactId))).unwrap();
    } catch (error) {
      console.log('Contact details request failed:', error);
      setContactError(
        'Unable to load contact. Please check your connection and try again.',
      );
    } finally {
      requestInProgress.current = false;
      setIsContactLoading(false);
    }
  }, [source, contactId, users, contextContacts, contextLoading, dispatch]);

  // Automatically fetch the API contact when it is missing from the caches.
  useEffect(() => {
    if (source === 'api' && !contact && !contextLoading) {
      void loadContact();
    }
  }, [source, contact, contextLoading, loadContact]);

  // Validate after hooks have been declared, so hook order stays consistent.
  if (!isValidSource || !isValidId) {
    return (
      <View>
        <Text>Invalid contact link.</Text>
      </View>
    );
  }

  // Combined loading state for existing context/API loading and this screen's request.
  const isLoading =
    contextLoading ||
    usersStatus === 'loading' ||
    isContactLoading ||
    (source === 'api' && !contact && !contactError);

  // Get initials from contact name
  const getInitials = (name: string) => {
    const words = name.trim().split(/\s+/);
    if (words.length === 1) {
      return words[0].substring(0, 2).toUpperCase();
    }
    return (words[0][0] + words[words.length - 1][0]).toUpperCase();
  };

  // Toggle Favorite
  const handleToggleFavorite = () => {
    if (!contact) {
      return;
    }
    dispatch(toggleFavorite(contact.id));
  };

  // Loading Screen
  if (isLoading && !contact) {
    return (
      <View
        style={[
          styles.loadingContainer,
          { backgroundColor: colors.background },
        ]}
      >
        <ActivityIndicator size="large" color={colors.primary} />

        <Text style={[styles.loadingText, { color: colors.text }]}>
          Loading contact...
        </Text>
      </View>
    );
  }

  //  deeplink or one linkshare button function

  const handleShareContact = async () => {
    // Prevent multiple simultaneous requests
    if (isGeneratingRef.current) {
      return;
    }

    if (!contact?.id) {
      Alert.alert('Error', 'Contact ID not found');
      return;
    }

    isGeneratingRef.current = true;
    setIsGeneratingLink(true);

    try {
      // Generate dynamic AppsFlyer OneLink
      const inviteLink = await generateContactInviteLink(
        String(contactId),
        source,
      );

      // Open native share sheet
      await Share.share({
        message: `Check out this contact:\n${inviteLink}`,
      });
    } catch (error) {
      console.error('Share contact error:', error);

      Alert.alert(
        'Sharing Failed',
        'Unable to generate contact invite link. Please try again.',
      );
    } finally {
      isGeneratingRef.current = false;
      setIsGeneratingLink(false);
    }
  };

  // Network/API error with Retry option.
  if (contactError) {
    return (
      <View
        style={[
          styles.notFoundContainer,
          {
            backgroundColor: colors.background,
            paddingHorizontal: Platform.OS === 'ios' ? 24 : 16,
          },
        ]}
      >
        <Text style={[styles.heading, { color: colors.text }]}>
          {contactError}
        </Text>

        <Pressable
          style={[styles.backButton, { backgroundColor: colors.primary }]}
          onPress={() => void loadContact()}
          disabled={isContactLoading}
        >
          <Text style={styles.backButtonText}>
            {isContactLoading ? 'Retrying...' : 'Retry'}
          </Text>
        </Pressable>

        <Pressable
          style={styles.backButton}
          onPress={() => navigation.navigate('ContactList')}
        >
          <Text style={[styles.backButtonText, { color: colors.primary }]}>
            Go Back
          </Text>
        </Pressable>
      </View>
    );
  }

  // Contact Not Found
  if (!contact) {
    return (
      <View
        style={[
          styles.notFoundContainer,
          {
            backgroundColor: colors.background,
            paddingHorizontal: Platform.OS === 'ios' ? 24 : 16,
          },
        ]}
      >
        <Text style={[styles.heading, { color: colors.text }]}>
          Contact not found!
        </Text>
        <Pressable
          style={[styles.backButton]}
          onPress={() => navigation.navigate('ContactList')}
        >
          <Text style={styles.backButtonText}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[
        styles.contentContainer,
        {
          paddingHorizontal: Platform.OS === 'ios' ? 24 : 16,
        },
      ]}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.contactDetail}>
        {/* <Pressable onPress={() => navigation.goBack()} hitSlop={10}> */}
        <Pressable
          onPress={() => navigation.navigate('ContactList')}
          hitSlop={10}
        >
          <View>
            <Image
              source={ArrowIconpng}
              style={[
                styles.backIcon,
                { backgroundColor: colors.iconBackground },
              ]}
              resizeMode="contain"
            />
          </View>
        </Pressable>

        <Text style={[styles.heading, { color: colors.text }]}>
          Contact Details
        </Text>
      </View>

      {/* share deep link button */}

      {/* <Pressable onPress={handleShareContact} disabled={isGeneratingLink}>
          {isGeneratingLink ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text
              style={[
                styles.share,
                { color: colors.text, backgroundColor: colors.primary },
              ]}
            >
              Share Contact deep link
            </Text>
          )}
        </Pressable> */}
      {source === 'api' && (
        <Pressable onPress={handleShareContact} disabled={isGeneratingLink}>
          {isGeneratingLink ? (
            <ActivityIndicator color="#ee1414" />
          ) : (
            <Text
              style={[
                styles.share,
                {
                  color: colors.text,
                  backgroundColor: colors.primary,
                },
              ]}
            >
              Share Contact deep link
            </Text>
          )}
        </Pressable>
      )}

      {source === 'local' && (
        <Text
          style={{
            color: colors.text,
            marginTop: 15,
            textAlign: 'center',
          }}
        >
          This contact is saved only on your device. Cross-device sharing
          requires backend synchronization.
        </Text>
      )}

      {/* Contact Avatar with Edit Icon */}
      <View style={styles.avatarContainer}>
        <View
          style={[styles.avatar, { backgroundColor: colors.avatarBackground }]}
        >
          {contact.image ? (
            <Image
              source={{ uri: contact.image }}
              style={styles.avatarImage}
              resizeMode="cover"
            />
          ) : (
            <Text style={[styles.initials, { color: colors.avatarText }]}>
              {getInitials(contact.name)}
            </Text>
          )}
        </View>

        <Pressable
          style={[styles.editButton, { backgroundColor: colors.primary }]}
          onPress={() => setIsEditVisible(true)}
        >
          <ContactForm
            visible={isEditVisible}
            contacts={allContacts}
            editingContact={contact}
            onClose={() => setIsEditVisible(false)}
            onSave={updatedContact => {
              dispatch(updateContact(updatedContact));
              setIsEditVisible(false);
            }}
          />
          <Text style={styles.editIcon}>
            {' '}
            <EditIcon width={20} height={20} />
          </Text>
        </Pressable>
      </View>
      {/* Contact Name */}
      <Text style={[styles.nameContent, { color: colors.text }]}>
        {contact.name}
      </Text>
      {/* Favorite Button */}
      <Pressable
        style={[
          styles.favoriteButton,
          // { backgroundColor: colors.favoriteBackground },
        ]}
        onPress={handleToggleFavorite}
      >
        <Text style={[styles.buttonText, { color: colors.favoriteText }]}>
          {isFavorite ? '❤️ Remove from Favorites' : '♡ Add to Favorites'}
        </Text>
      </Pressable>
      {/* Call, SMS, Mail and Share Buttons */}
      <View style={styles.allButtons}>
        {/* Call Button */}
        <Pressable
          style={[
            styles.allButtonsContent,
            { backgroundColor: colors.primary },
          ]}
          onPress={() => openDialer(contact.phone)}
          disabled={isLoading}
        >
          <CallIcon width={24} height={28} />

          <Text style={styles.actionButtonText}>Call</Text>
        </Pressable>

        {/* SMS Button */}
        <Pressable
          style={[
            styles.allButtonsContent,
            { backgroundColor: colors.primary },
          ]}
          onPress={() => openSms(contact.phone, contact.name)}
          disabled={isLoading}
        >
          <SmsIcon width={24} height={28} />

          <Text style={styles.actionButtonText}>SMS</Text>
        </Pressable>

        {/* Mail Button */}
        <Pressable
          style={[
            styles.allButtonsContent,
            { backgroundColor: colors.primary },
            (!contact.email || isLoading) && styles.disabledButton,
          ]}
          onPress={() => openEmail(contact.email, contact.name)}
          disabled={!contact.email || isLoading}
        >
          <EmailIcon width={24} height={28} />

          <Text style={styles.actionButtonText}>Mail</Text>
        </Pressable>

        {/* Share Button */}
        <Pressable
          style={[
            styles.allButtonsContent,
            { backgroundColor: colors.primary },
          ]}
          onPress={() =>
            shareContact(contact.name, contact.phone, contact.email)
          }
          disabled={isLoading}
        >
          <ShareIcon width={24} height={28} />

          <Text style={styles.actionButtonText}>Share</Text>
        </Pressable>
      </View>
      {/* Contact Information Card */}
      <View
        style={[
          styles.detailsCard,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        <Text style={[styles.contactInfo, { color: colors.text }]}>
          Contact Information
        </Text>

        {/* Phone Details */}
        <View
          style={[
            styles.phoneCard,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
            },
          ]}
        >
          <View style={styles.phoneCardInner}>
            <View
              style={[
                styles.iconContainer,
                { backgroundColor: colors.iconBackground },
              ]}
            >
              <CallIcon width={24} height={28} />
            </View>

            <View style={styles.detailTextContainer}>
              <Text style={[styles.label, { color: colors.secondaryText }]}>
                Phone
              </Text>

              <Text style={[styles.value, { color: colors.text }]}>
                {contact.phone}
              </Text>
            </View>
          </View>

          <Pressable onPress={() => copyContact(contact.phone)} hitSlop={10}>
            <View
              style={[
                styles.iconContainer,
                { backgroundColor: colors.iconBackground },
              ]}
            >
              <CopyIcon width={24} height={28} />
            </View>
          </Pressable>
        </View>

        {/* Email Details */}
        <View
          style={[
            styles.phoneCard,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
            },
          ]}
        >
          <View style={styles.phoneCardInner}>
            <View
              style={[
                styles.iconContainer,
                { backgroundColor: colors.iconBackground },
              ]}
            >
              <EmailIcon width={24} height={28} />
            </View>

            <View style={styles.detailTextContainer}>
              <Text style={[styles.label, { color: colors.secondaryText }]}>
                Email
              </Text>

              <Text style={[styles.value, { color: colors.text }]}>
                {contact.email || 'No Email'}
              </Text>
            </View>
          </View>
        </View>

        {/* Favorite Status */}
        <View style={styles.favoriteStatus}>
          <Text style={[styles.label, { color: colors.secondaryText }]}>
            Favorite Status
          </Text>

          <Text style={[styles.value, { color: colors.text }]}>
            {isFavorite ? 'Yes ❤️' : 'No'}
          </Text>
        </View>

        {/* <View>
          <Text>Edit</Text>
        </View> */}
      </View>
    </ScrollView>
  );
};

export default ContactDetailsScreen;

// STYLES
const styles = StyleSheet.create({
  contentContainer: {
    flexGrow: 1,
    paddingTop: 20,
    paddingBottom: 30,
  },

  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  loadingText: {
    fontSize: 16,
    marginTop: 12,
  },

  notFoundContainer: {
    flex: 1,
    justifyContent: 'center',
  },

  contactDetail: {
    marginTop: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  backIcon: {
    width: 34,
    height: 24,
    padding: 13,
    borderRadius: 13,
  },

  avatar: {
    height: 100,
    width: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginTop: 30,
    marginBottom: 18,
  },
  avatarContainer: {
    alignSelf: 'center',
    marginTop: 30,
    marginBottom: 18,
    position: 'relative',
  },

  editButton: {
    position: 'absolute',
    right: 0,
    // left:9,
    bottom: 5,
    // top: 12,
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#877777',
    elevation: 4,
  },

  editIcon: {
    fontSize: 5,
  },
  initials: {
    fontSize: 32,
    fontWeight: 'bold',
  },

  heading: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
  },

  nameContent: {
    fontSize: 25,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 18,
  },

  favoriteButton: {
    // paddingVertical: 12,
    // paddingHorizontal: 20,
    // borderRadius: 10,
    alignItems: 'center',
    alignSelf: 'center',
    marginBottom: 22,
  },

  buttonText: {
    fontSize: 15,
    fontWeight: 'bold',
  },

  allButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    marginBottom: 22,
  },

  allButtonsContent: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    elevation: 2,
  },

  actionButtonText: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },

  disabledButton: {
    opacity: 0.5,
  },

  detailsCard: {
    padding: 16,
    borderRadius: 14,
    marginBottom: 20,
    borderWidth: 1,
    elevation: 2,
  },

  contactInfo: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },

  phoneCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderRadius: 12,
    padding: 12,
    marginVertical: 6,
    borderWidth: 1,
  },

  phoneCardInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    flex: 1,
  },

  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },

  detailTextContainer: {
    flex: 1,
  },

  label: {
    fontSize: 13,
    fontWeight: '500',
    marginTop: 4,
  },

  value: {
    fontSize: 15,
    fontWeight: '600',
    marginTop: 5,
  },

  favoriteStatus: {
    marginTop: 10,
  },

  backButton: {
    padding: 14,
    alignItems: 'center',
    marginTop: 15,
    borderRadius: 10,
  },

  backButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    borderRadius: 50,
  },
  share: {
    padding: 14,
    textAlign: 'center',
    marginTop: 15,
    borderRadius: 10,
    fontSize: 16,
  },
});
