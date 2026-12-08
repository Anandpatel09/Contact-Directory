

import { configureStore } from '@reduxjs/toolkit';

import contactsReducer from './slice/contactSlice';
import settingsReducer from './slice/settingsSlice';
import usersReducer from './slice/usersSlice';
import paymentReducer from './slice/paymentSlice'
import navigationReducer from './slice/navigationSlice';
export const store = configureStore({
  reducer: {
    contacts: contactsReducer,
    settings: settingsReducer,
    users: usersReducer,
    payment: paymentReducer,
    navigation: navigationReducer,

  },
});

// Get the complete Redux state type
export type RootState = ReturnType<typeof store.getState>;

// Get the dispatch function type
export type AppDispatch = typeof store.dispatch;
