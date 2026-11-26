import { getAuth, signInWithPhoneNumber } from '@react-native-firebase/auth';

// Firebase authentication instance
const auth = getAuth();

// Store OTP confirmation
let phoneConfirmation: Awaited<
  ReturnType<typeof signInWithPhoneNumber>
> | null = null;

// Store phone number for resend
let pendingPhoneNumber: string | null = null;

// Send OTP
export const sendPhoneOtp = async (phoneNumber: string) => {
  try {
    // Save phone number for resend
    pendingPhoneNumber = phoneNumber;
    phoneConfirmation = await signInWithPhoneNumber(auth, phoneNumber);
    console.log('OTP sent successfully', phoneConfirmation);
    return true;
  } catch (error) {
    console.log('Send OTP Error:', error);
    throw error;
  }
};

// Resend OTP
export const resendPhoneOtp = async () => {
  try {
    console.log('Resend OTP function started');

    if (!pendingPhoneNumber) {
      throw new Error('Phone number not found.');
    }

    console.log('Sending OTP to:', pendingPhoneNumber);

    const confirmation = await signInWithPhoneNumber(
      auth,
      pendingPhoneNumber,
    );

    phoneConfirmation = confirmation;

    console.log('New OTP sent successfully');

    return true;

  } catch (error) {
    console.log('Resend OTP Error:', error);
    throw error;
  }
};

// Verify OTP
export const verifyPhoneOtp = async (otp: string) => {
  try {
    if (!phoneConfirmation) {
      throw new Error('Please request OTP first.');
    }

    const result = await phoneConfirmation.confirm(otp);
    console.log('verification otp result', result);
    phoneConfirmation = null;
    pendingPhoneNumber = null;

    return result.user;
  } catch (error) {
    console.log('Verify OTP Error:', error);
    throw error;
  }
};

// Logout
export const logoutUser = async () => {
  try {
    await auth.signOut();

    phoneConfirmation = null;
    pendingPhoneNumber = null;
  } catch (error) {
    console.log('Logout Error:', error);
    throw error;
  }
};
