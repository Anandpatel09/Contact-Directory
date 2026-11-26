import React from 'react';
import { View, Text, Pressable } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'PaymentSuccess'>;

const PaymentSuccessScreen = ({ route, navigation }: Props) => {
  const { paymentId } = route.params;

  return (
    <View
      style={{
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
      }}
    >
      <Text style={{ fontSize: 55 }}>💰</Text>

      <Text style={{ fontSize: 26, fontWeight: 'bold', marginTop: 15 }}>
        Payment Successful!
      </Text>

      <Text style={{ marginTop: 12, textAlign: 'center' }}>
        Your contact booklet order has been paid successfully.
      </Text>

      <Text style={{ marginTop: 15 }}>Payment ID: {paymentId}</Text>

      <Pressable
        onPress={() => navigation.popToTop()}
        style={{
          backgroundColor: '#12A6AD',
          padding: 10,
          marginTop: 25,
        }}
      >
        <Text style={{ color: 'white', fontWeight: 'bold' }}>Back to Home</Text>
      </Pressable>
    </View>
  );
};

export default PaymentSuccessScreen;
