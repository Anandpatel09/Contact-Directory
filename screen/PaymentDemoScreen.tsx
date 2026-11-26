import React, { useEffect, useState } from 'react';

import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { API_BASE_URL, RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET } from '@env';
import RazorpayCheckout from 'react-native-razorpay';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import axios from 'axios';
import CryptoJS from 'crypto-js';
import { addPayment, PaymentHistory } from '../redux/slice/paymentSlice';
import { useAppDispatch } from '../redux/hooks/reduxHooks';

// import Razorpay from 'razorpay';
type Props = NativeStackScreenProps<RootStackParamList, 'PaymentDemo'>;
const PaymentDemoScreen = ({ navigation }: Props) => {
  const [loading, setLoading] = useState(false);
  const dispatch = useAppDispatch();

  //razorpay order api

  // const handlePayment = async () => {
  //   try {
  //     //  create a Razorpay order
  //     setLoading(true);
  //     const response = await axios.post(
  //       'https://api.razorpay.com/v1/orders',
  //       {
  //         amount: 19900,
  //         currency: 'INR',
  //       },
  //       {
  //         auth: {
  //           username: RAZORPAY_KEY_ID,
  //           password: RAZORPAY_KEY_SECRET,
  //         },
  //         headers: {
  //           'Content-Type': 'application/json',
  //         },
  //       },
  //     );

  //     console.log(' response from Rayzorpay API ------->:', response.data);

  //     const orderData = response.data;
  //     if (!orderData.id) {
  //       throw new Error('Order ID not received');
  //     }
  //     // Open Razorpay Checkout
  //     const options = {
  //       description: 'Payment for Contact Booklet',
  //       currency: orderData.currency,
  //       key: RAZORPAY_KEY_ID,
  //       amount: orderData.amount,
  //       name: 'Contact Directory',
  //       order_id: orderData.id,

  //       prefill: {
  //         email: 'test@example.com',
  //         contact: '9999999999',
  //         name: 'Anand Patel',
  //       },

  //       theme: {
  //         color: '#091a3e',
  //       },
  //     };

  //     const paymentData = await RazorpayCheckout.open(options);

  //     console.log('payment data from Razorpay checkout', paymentData);

  //     // /checkout data

  //     // 1. Combine order_id and payment_id with a pipe (|)
  //     const payload = `${paymentData.razorpay_order_id}|${paymentData.razorpay_payment_id}`;

  //     // 2. Generate the HMAC-SHA256 hex string
  //     const generatedSignature = CryptoJS.HmacSHA256(
  //       payload,
  //       RAZORPAY_KEY_SECRET,
  //     ).toString(CryptoJS.enc.Hex);

  //     // 3. Compare with Razorpay's signature
  //     if (generatedSignature === paymentData.razorpay_signature) {
  //       console.log('Payment Verified Successfully!');
  //       // storing the data for  payment history
  //       const newPayment: PaymentHistory = {
  //         id: paymentData.razorpay_payment_id,
  //         amount: orderData.amount,
  //         paymentId: paymentData.razorpay_payment_id,
  //         orderId: paymentData.razorpay_order_id,
  //         status: 'success',
  //         created_at: orderData.created_at,
  //       };
  //       console.log(
  //         'newdata from razorpay api and rarorpaychekout',
  //         newPayment,
  //       );
  //       dispatch(addPayment(newPayment));

  //       // navigate to payment success
  //       navigation.replace('PaymentSuccess', {
  //         paymentId: paymentData.razorpay_payment_id,
  //       });
  //     }
  //   } catch (error: any) {
  //     console.log('Razorpay APi Error', error);

  //     //navigate to payment failure
  //     navigation.replace('PaymentFailure', {
  //       message: error?.description || 'Payment failed',
  //     });
  //   } finally {
  //     setLoading(false);
  //   }
  // };

  const handlePayment = async () => {
    let orderData: any = null;

    try {
      setLoading(true);

      // 1. Create Razorpay order
      const response = await axios.post(
        'https://api.razorpay.com/v1/orders',
        {
          amount: 19900,
          currency: 'INR',
        },
        {
          auth: {
            username: RAZORPAY_KEY_ID,
            password: RAZORPAY_KEY_SECRET,
          },
          headers: {
            'Content-Type': 'application/json',
          },
        },
      );

      orderData = response.data;

      if (!orderData.id) {
        throw new Error('Order ID not received');
      }

      // 2. Open Razorpay Checkout
      const options = {
        description: 'Payment for Contact Booklet',
        currency: orderData.currency,
        key: RAZORPAY_KEY_ID,
        amount: orderData.amount,
        name: 'Contact Directory',
        order_id: orderData.id,

        prefill: {
          email: 'test@example.com',
          contact: '9999999999',
          name: 'Anand Patel',
        },

        theme: {
          color: '#091a3e',
        },
      };

      const paymentData = await RazorpayCheckout.open(options);

      // 3. Verify payment signature
      const payload = `${paymentData.razorpay_order_id}|${paymentData.razorpay_payment_id}`;

      const generatedSignature = CryptoJS.HmacSHA256(
        payload,
        RAZORPAY_KEY_SECRET,
      ).toString(CryptoJS.enc.Hex);

      // 4. If signature is valid
      if (generatedSignature === paymentData.razorpay_signature) {
        const newPayment: PaymentHistory = {
          id: paymentData.razorpay_payment_id,
          amount: orderData.amount,
          paymentId: paymentData.razorpay_payment_id,
          orderId: paymentData.razorpay_order_id,
          status: 'success',
          created_at: orderData.created_at,
        };

        dispatch(addPayment(newPayment));

        navigation.replace('PaymentSuccess', {
          paymentId: paymentData.razorpay_payment_id,
        });
      } else {
        // 5. Signature verification failed
        const failedPayment: PaymentHistory = {
          id: paymentData.razorpay_payment_id,
          amount: orderData.amount,
          paymentId: paymentData.razorpay_payment_id,
          orderId: paymentData.razorpay_order_id,
          status: 'failed',
          created_at: orderData.created_at,
          errorMessage: 'Payment signature verification failed',
        };

        dispatch(addPayment(failedPayment));

        navigation.replace('PaymentFailure', {
          message: 'Payment verification failed',
        });
      }
    } catch (error: any) {
      console.log('Razorpay API Error:', error);

      // 6. Save failed payment if an order was created
      if (orderData?.id) {
        const failedPayment: PaymentHistory = {
          id: error?.metadata?.payment_id || orderData.id,
          amount: orderData.amount,
          paymentId: error?.metadata?.payment_id || null,
          orderId: orderData.id,
          status: 'failed',
          created_at: orderData.created_at,
          errorMessage:
            error?.description || error?.error?.description || 'Payment failed',
        };

        dispatch(addPayment(failedPayment));
      }

      navigation.replace('PaymentFailure', {
        message:
          error?.description || error?.error?.description || 'Payment failed',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Payment Demo</Text>

      <View style={styles.card}>
        <View style={styles.bookImage}>
          <Text style={styles.bookEmoji}>📒</Text>
        </View>

        <Text style={styles.productName}>Contact Booklet</Text>

        <Text style={styles.description}>
          A physical printed booklet containing your saved contacts.
        </Text>

        <View style={styles.divider} />

        <View style={styles.priceRow}>
          <Text style={styles.priceLabel}>Product Price</Text>
          <Text style={styles.price}>₹199</Text>
        </View>

        <View style={styles.priceRow}>
          <Text style={styles.priceLabel}>Delivery</Text>
          <Text style={styles.price}>Free</Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.priceRow}>
          <Text style={styles.totalLabel}>Total Amount</Text>
          <Text style={styles.totalPrice}>₹199</Text>
        </View>

        <TouchableOpacity
          style={[styles.payButton, loading && styles.disabledButton]}
          onPress={handlePayment}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.payButtonText}>Pay Now ₹199</Text>
          )}
        </TouchableOpacity>

        <Text style={styles.secureText}>
          🔒 Secure payment powered by Razorpay
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F6FA',
    padding: 20,
    justifyContent: 'center',
  },
  heading: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#222222',
    marginBottom: 20,
    textAlign: 'center',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 0,
    padding: 20,
    elevation: 4,
  },
  bookImage: {
    height: 140,
    backgroundColor: '#daf4f1',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  bookEmoji: {
    fontSize: 75,
  },
  productName: {
    fontSize: 21,
    fontWeight: 'bold',
    color: '#222222',
    textAlign: 'center',
  },
  description: {
    fontSize: 14,
    color: '#777777',
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 21,
  },
  divider: {
    height: 1,
    backgroundColor: '#EEEEEE',
    marginVertical: 18,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 7,
  },
  priceLabel: {
    fontSize: 15,
    color: '#666666',
  },
  price: {
    fontSize: 15,
    color: '#222222',
    fontWeight: '600',
  },
  totalLabel: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#222222',
  },
  totalPrice: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#eb252c',
  },
  payButton: {
    backgroundColor: '#091a3e',
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 22,
  },
  disabledButton: {
    opacity: 0.6,
  },
  payButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: 'bold',
  },
  secureText: {
    textAlign: 'center',
    color: '#777777',
    fontSize: 12,
    marginTop: 15,
  },
});

export default PaymentDemoScreen;
