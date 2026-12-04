
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import type { ReactNode } from 'react';

import type { Contact } from '../Components/ContactForm';

import { getContacts } from '../services/api';

import {
  getDeletedContactIds,
  saveDeletedContactIds,
} from '../utils/storage';

type ContactContextType = {
  contacts: Contact[];
  apiContacts: Contact[];
  deletedContactIds: string[];
  isLoading: boolean;
  isRefreshing: boolean;
  error: string;
  refreshContacts: () => Promise<void>;
  deleteContact: (contact: Contact) => Promise<void>;
};

const ContactContext = createContext<ContactContextType | undefined>(
  undefined,
);

type Props = {
  children: ReactNode;
};

export const ContactProvider = ({ children }: Props) => {
  const [apiContacts, setApiContacts] = useState<Contact[]>([]);

  const [deletedContactIds, setDeletedContactIds] = useState<string[]>([]);

  const [isLoading, setIsLoading] = useState(true);

  const [isRefreshing, setIsRefreshing] = useState(false);

  const [error, setError] = useState('');

  // Fetch JSONPlaceholder contacts
  const fetchContacts = useCallback(async () => {
    try {
      const response = await getContacts();

      // Convert API data into Contact format
      const formattedContacts: Contact[] = response.map(user => ({
        id: `users_${user.id}`,
        name: user.name,
        phone: user.phone,
        email: user.email,
        image: null,
      }));

      setApiContacts(formattedContacts);
    } catch (error) {
      console.log('Fetch contacts error:', error);
      throw error;
    }
  }, []);

  // Initial loading
  useEffect(() => {
    const initializeContext = async () => {
      try {
        setIsLoading(true);
        setError('');

        // Get previously deleted contact IDs
        const savedDeletedIds = await getDeletedContactIds();

        setDeletedContactIds(savedDeletedIds);

        // Fetch JSONPlaceholder data
        await fetchContacts();
      } catch (error) {
        console.log('Context initialization error:', error);
        setError('Unable to load contacts.');
      } finally {
        setIsLoading(false);
      }
    };

    initializeContext();
  }, [fetchContacts]);

  // Refresh JSONPlaceholder contacts
  const refreshContacts = useCallback(async () => {
    try {
      setIsRefreshing(true);
      setError('');

      await fetchContacts();
    } catch (error) {
      console.log('Refresh error:', error);
      setError('Unable to refresh contacts.');
    } finally {
      setIsRefreshing(false);
    }
  }, [fetchContacts]);

  // Delete API contact locally
  const deleteContact = useCallback(
    async (contact: Contact) => {
      const updatedIds = [
        ...new Set([...deletedContactIds, contact.id]),
      ];

      // Update state
      setDeletedContactIds(updatedIds);

      // Save deleted IDs in AsyncStorage
      try {
        await saveDeletedContactIds(updatedIds);
      } catch (error) {
        console.log('Delete storage error:', error);
      }
    },
    [deletedContactIds],
  );

  // Hide deleted contacts
  const visibleContacts = useMemo(() => {
    return apiContacts.filter(
      contact => !deletedContactIds.includes(contact.id),
    );
  }, [apiContacts, deletedContactIds]);

  return (
    <ContactContext.Provider
      value={{
        contacts: visibleContacts,
        apiContacts: visibleContacts,
        deletedContactIds,
        isLoading,
        isRefreshing,
        error,
        refreshContacts,
        deleteContact,
      }}
    >
      {children}
    </ContactContext.Provider>
  );
};

// Custom hook
export const useContacts = () => {
  const context = useContext(ContactContext);

  if (!context) {
    throw new Error(
      'useContacts must be used inside ContactProvider',
    );
  }

  return context;
};
