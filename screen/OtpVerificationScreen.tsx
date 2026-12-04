import React, { useEffect, useState } from 'react';

import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../navigation/types';

import { verifyPhoneOtp, resendPhoneOtp } from '../services/firebaseAuth';

type Props = NativeStackScreenProps<RootStackParamList, 'OtpVerification'>;

const RESEND_COOLDOWN = 30;

const OtpVerificationScreen = ({ navigation }: Props) => {
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);

  // Resend OTP states
  const [secondsRemaining, setSecondsRemaining] = useState(RESEND_COOLDOWN);
  const [resendLoading, setResendLoading] = useState(false);

  // OTP countdown
  useEffect(() => {
    if (secondsRemaining <= 0) {
      return;
    }
    const timer = setTimeout(() => {
      setSecondsRemaining(previousSeconds => previousSeconds - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [secondsRemaining]);

  // Verify OTP
  const handleVerifyOtp = async () => {
    if (!/^\d{6}$/.test(otp)) {
      Alert.alert('Invalid OTP', 'Please enter a valid 6-digit OTP.');
      return;
    }
    try {
      setLoading(true);
      const user = await verifyPhoneOtp(otp);
      Alert.alert(
        'Login Successful',
        'Welcome! Your phone number is verified.',
      );
      console.log('Firebase User ID:', user.uid);
      console.log('Phone Number:', user.phoneNumber);

      // navigation.reset({
      //   index: 0,
      //   routes: [{ name: 'ContactList' }],
      // });
    } catch (error: any) {
      Alert.alert(
        'Verification Failed',
        error?.message || 'Incorrect OTP. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  };

  // Resend OTP
 const handleResendOtp = async () => {
  if (secondsRemaining > 0 || resendLoading || loading) {
    return;
  }
  try {
    console.log('Resend button clicked');
    setResendLoading(true);
    const result = await resendPhoneOtp();
    console.log('Resend result:', result);

    setSecondsRemaining(RESEND_COOLDOWN);
    setOtp('');

    Alert.alert(
      'OTP Sent',
      'A new OTP has been sent to your phone number.',
    );

  } catch (error: any) {
    console.log('Screen resend error:', error);

    Alert.alert(
      'Resend Failed',
      error?.message || 'Unable to resend OTP.',
    );

  } finally {
    console.log('Resend process completed');
    setResendLoading(false);
  }
};


  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${String(minutes).padStart(2, '0')}:${String(
      remainingSeconds,
    ).padStart(2, '0')}`;
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Verify OTP</Text>

      <Text style={styles.subtitle}>Enter the 6-digit verification code</Text>

      <TextInput
        style={styles.input}
        value={otp}
        onChangeText={text => setOtp(text.replace(/\D/g, '').slice(0, 6))}
        placeholder="- - - - - -"
        placeholderTextColor="#000000"
        keyboardType="number-pad"
        maxLength={6}
        textAlign="center"
      />

      <Pressable
        style={[styles.button, loading && styles.disabledButton]}
        onPress={handleVerifyOtp}
        disabled={loading || resendLoading}
      >
        {loading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.buttonText}>Verify OTP</Text>
        )}
      </Pressable>

      {/* Resend OTP Section */}
      <View style={styles.resendContainer}>
        {resendLoading ? (
          <ActivityIndicator color="#3d414e" />
        ) : secondsRemaining > 0 ? (
          <Text style={styles.timerText}>
            Resend OTP in {formatTime(secondsRemaining)}
          </Text>
        ) : (
          <Pressable onPress={handleResendOtp} disabled={loading}>
            <Text style={styles.resendText}>Resend OTP</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
};

export default OtpVerificationScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F6FA',
    justifyContent: 'center',
    padding: 24,
  },

  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#222222',
    marginBottom: 8,
  },

  subtitle: {
    fontSize: 15,
    color: '#777777',
    marginBottom: 30,
  },

  input: {
    height: 60,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DDDDDD',
    borderRadius: 10,
    fontSize: 24,
    letterSpacing: 8,
    color: '#222222',
  },

  button: {
    height: 55,
    width: 130,
    backgroundColor: '#3d414e',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 25,
    alignSelf: 'flex-end',
  },

  disabledButton: {
    opacity: 0.6,
  },

  buttonText: {
    color: '#fffefe',
    fontSize: 16,
    fontWeight: 'bold',
  },

  resendContainer: {
    marginTop: 25,
    alignItems: 'center',
    minHeight: 25,
    justifyContent: 'center',
  },

  timerText: {
    fontSize: 15,
    color: '#777777',
  },

  resendText: {
    fontSize: 16,
    color: '#091a3e',
    fontWeight: 'bold',
  },
});
