import React from 'react';

import { View, Text, FlatList, StyleSheet } from 'react-native';

import { useSelector } from 'react-redux';

import type { RootState } from '../redux/store';

const PaymentHistoryScreen = () => {
  const historyData = useSelector(
    (state: RootState) => state.payment.paymentHistory,
  );

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Payment History</Text>

      <FlatList
        data={historyData}
        keyExtractor={item => item.id}
        ListEmptyComponent={<Text>No payment history found.</Text>}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text>Amount: ₹{item.amount / 100}</Text>

            <Text>Payment ID: {item.paymentId}</Text>

            <Text>Order ID: {item.orderId}</Text>
            <Text>Order Date: {' '}  {new Date(item.created_at).toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        })}</Text>

            <Text>Status: {item.status}</Text>
          </View>
        )}
      />
    </View>
  );
};

export default PaymentHistoryScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#F5F6FA',
  },

  heading: {
    fontSize: 25,
    fontWeight: 'bold',
    color: '#222222',
    marginBottom: 20,
  },

  card: {
    backgroundColor: '#FFFFFF',
    padding: 15,
    borderRadius: 10,
    marginBottom: 12,
    elevation: 3,
    gap: 8,
  },
});
