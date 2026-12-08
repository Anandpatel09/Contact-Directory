
import React, { useEffect, useState } from 'react';

import AsyncStorage from '@react-native-async-storage/async-storage';

import { useAppDispatch, useAppSelector } from './hooks/reduxHooks';

import { hydrateContacts } from './slice/contactSlice';

import { hydrateSettings } from './slice/settingsSlice';

import type { Contact } from '../Components/ContactForm';

import { hydratePayment, PaymentHistory } from './slice/paymentSlice';

type ThemePreference = 'light' | 'dark';

type DisplayPreference = 'list' | 'cards';

type Props = {
  children: React.ReactNode;
  onReady: () => void;
};

const ReduxPersistence = ({ children, onReady }: Props) => {
  const dispatch = useAppDispatch();

  // Redux state
  const localContacts = useAppSelector(state => state.contacts.localContacts);

  const favorites = useAppSelector(state => state.contacts.favorites);

  const theme = useAppSelector(state => state.settings.theme);

  const displayMode = useAppSelector(state => state.settings.displayMode);

  const paymentHistory = useAppSelector(state => state.payment.paymentHistory);

  const [isHydrated, setIsHydrated] = useState(false);

  // LOAD DATA FROM ASYNC STORAGE
  useEffect(() => {
    const loadSavedData = async () => {
      try {
        const [
          savedContacts,
          savedFavorites,
          savedTheme,
          savedDisplayMode,
          savedHistoryData,
        ] = await Promise.all([
          AsyncStorage.getItem('localContacts'),
          AsyncStorage.getItem('favoriteContacts'),
          AsyncStorage.getItem('appTheme'),
          AsyncStorage.getItem('displayMode'),
          AsyncStorage.getItem('paymentHistory'),
        ]);

        const parsedContacts: Contact[] = savedContacts
          ? JSON.parse(savedContacts)
          : [];

        const parsedFavorites: string[] = savedFavorites
          ? JSON.parse(savedFavorites)
          : [];

        const parsedHistoryData: PaymentHistory[] = savedHistoryData
          ? JSON.parse(savedHistoryData)
          : [];

        dispatch(
          hydrateContacts({
            localContacts: Array.isArray(parsedContacts) ? parsedContacts : [],
            favorites: Array.isArray(parsedFavorites) ? parsedFavorites : [],
          }),
        );

        const validTheme: ThemePreference =
          savedTheme === 'dark' ? 'dark' : 'light';

        const validDisplayMode: DisplayPreference =
          savedDisplayMode === 'cards' ? 'cards' : 'list';

        dispatch(
          hydrateSettings({
            theme: validTheme,
            displayMode: validDisplayMode,
          }),
        );

        dispatch(
          hydratePayment(
            Array.isArray(parsedHistoryData) ? parsedHistoryData : [],
          ),
        );

        console.log('Redux persistence hydration completed');
      } catch (error) {
        console.log('Error loading saved Redux data:', error);
      } finally {
        setIsHydrated(true);

        // Inform App.tsx that storage is ready
        onReady();
      }
    };

    loadSavedData();
  }, [dispatch, onReady]);

  // SAVE REDUX DATA TO ASYNC STORAGE
  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    const saveData = async () => {
      try {
        await AsyncStorage.setItem(
          'localContacts',
          JSON.stringify(localContacts),
        );

        await AsyncStorage.setItem(
          'favoriteContacts',
          JSON.stringify(favorites),
        );

        await AsyncStorage.setItem('appTheme', theme);

        await AsyncStorage.setItem('displayMode', displayMode);

        await AsyncStorage.setItem(
          'paymentHistory',
          JSON.stringify(paymentHistory),
        );
      } catch (error) {
        console.log('Error saving Redux data:', error);
      }
    };

    saveData();
  }, [
    isHydrated,
    localContacts,
    favorites,
    theme,
    displayMode,
    paymentHistory,
  ]);

  // Wait until saved data is restored
  if (!isHydrated) {
    return null;
  }

  return <>{children}</>;
};

export default ReduxPersistence;
