// import { createSlice, PayloadAction } from '@reduxjs/toolkit';

// export type PaymentHistory = {
//   id: string;
//   amount: number;
//   paymentId: string;
//   orderId: string;
//   status: string;
//   created_at: number;
//   errorMessage?: string;
// };

// type PaymentState = {
//   historyData: PaymentHistory[];
// };

// const initialState: PaymentState = {
//   historyData: [],
// };

// const paymentSlice = createSlice({
//   name: 'payment',
//   initialState,

//   reducers: {
//     addPayment: (state, action: PayloadAction<PaymentHistory>) => {
//       state.historyData.push(action.payload);
//     },
//   },
// });

// export const { addPayment } = paymentSlice.actions;

// export default paymentSlice.reducer;

import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export type PaymentHistory = {
  id: string;
  amount: number;
  paymentId: string | null;
  orderId: string;
  status: 'success' | 'failed';
  created_at: number;
  errorMessage?: string;
};

type PaymentState = {
  paymentHistory: PaymentHistory[];
};

const initialState: PaymentState = {
  paymentHistory: [],
};

const paymentSlice = createSlice({
  name: 'payment',
  initialState,
  reducers: {
    addPayment: (state, action: PayloadAction<PaymentHistory>) => {
      state.paymentHistory.push(action.payload);
    },

    hydratePayment: (state, action: PayloadAction<PaymentHistory[]>) => {
      state.paymentHistory = action.payload;
    },

    clearPaymentHistory: state => {
      state.paymentHistory = [];
    },
  },
});

export const { addPayment, hydratePayment, clearPaymentHistory } =
  paymentSlice.actions;

export default paymentSlice.reducer;
