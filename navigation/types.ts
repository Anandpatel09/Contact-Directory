export type RootStackParamList = {
  ContactList: undefined;

  ContactDetails: {
    source: 'api' | 'local';
    contactId: string;
  };

  Favorites: undefined;
  //firebase authentication screen
  PhoneLogin: undefined;
  OtpVerification: undefined;
  PaymentDemo: undefined;
  PaymentSuccess: {
    paymentId: string;
  };

  PaymentFailure: {
    message: string;
  };
  PaymentHistory: undefined;
};
