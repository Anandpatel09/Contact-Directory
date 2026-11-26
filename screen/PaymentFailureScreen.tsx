import React from 'react';
import { View, Text, Pressable } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'PaymentFailure'>;

const PaymentFailureScreen = ({ route, navigation }: Props) => {
  const { message } = route.params;

  return (
    <View
      style={{
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
      }}
    >
      <Text style={{ fontSize: 55 }}>☹️</Text>

      <Text
        style={{
          fontSize: 45,
          fontWeight: 'bold',
          marginTop: 15,
          color: 'red',
        }}
      >
        Payment Failed
      </Text>

      <Text style={{ marginTop: 12, textAlign: 'center', fontSize: 25 }}>
        {'something went wrong'}
      </Text>

      <Pressable
        onPress={() => navigation.replace('PaymentDemo')}
        style={{
          backgroundColor: '#12A6AD',
          padding: 10,
          marginTop: 20,
        }}
      >
        <Text style={{ color: 'white', fontWeight: 'bold' }}>
          Retry Payment
        </Text>
      </Pressable>

      <Pressable
        onPress={() => navigation.popToTop()}
        style={{ padding: 15, marginTop: 10 }}
      >
        <Text>Back to Home</Text>
      </Pressable>
    </View>
  );
};

export default PaymentFailureScreen;
