
import {createSlice, PayloadAction} from '@reduxjs/toolkit';

export type ContactSource = 'local' | 'api';

export type PendingDeepLink = {
  screen: 'ContactDetails';
  params: {
    source: ContactSource;
    id: string;
  };
};

type NavigationState = {
  pendingDeepLink: PendingDeepLink | null;
};
const initialState: NavigationState = {
  pendingDeepLink: null,
};
const navigationSlice = createSlice({
  name: 'navigation',
  initialState,
  reducers: {
    // Save the destination that needs to open after login
    setPendingDeepLink: (
      state,
      action: PayloadAction<PendingDeepLink>,
    ) => {
      state.pendingDeepLink = action.payload;
    },
    // Clear the destination after successful processing
    clearPendingDeepLink: state => {
      state.pendingDeepLink = null;
    },
  },
});

export const {
  setPendingDeepLink,
  clearPendingDeepLink,
} = navigationSlice.actions;

export default navigationSlice.reducer;
