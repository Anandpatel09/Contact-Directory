
import React from 'react';

import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
} from 'react-native';

interface NotificationBannerProps {
  title: string;
  message: string;
  onClose: () => void;
  onPress: () => void;
}

const NotificationBanner = ({
  title,
  message,
  onClose,
  onPress,
}: NotificationBannerProps) => {
  return (
    <Pressable
      style={styles.container}
      onPress={onPress}
      android_ripple={{color: '#E5E7EB'}}
    >
      {/* Notification Icon */}
      <View style={styles.iconContainer}>
        <Text style={styles.icon}>🔔</Text>
      </View>

      {/* Notification Content */}
      <View style={styles.textContainer}>
        <View style={styles.header}>
          <Text style={styles.appName}>Contact Directory</Text>
          <Text style={styles.time}>Now</Text>
        </View>

        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>

        <Text style={styles.message} numberOfLines={2}>
          {message}
        </Text>
      </View>

      {/* Close Button */}
      <Pressable
        onPress={onClose}
        style={styles.closeButton}
        hitSlop={10}
      >
        <Text style={styles.close}>✕</Text>
      </Pressable>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: Platform.OS === 'android' ? 12 : 55,
    left: 15,
    right: 15,

    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 15,

    flexDirection: 'row',
    alignItems: 'center',

    borderWidth: 1,
    borderColor: '#E5E7EB',

    elevation: 10,

    shadowColor: '#000000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.18,
    shadowRadius: 8,

    zIndex: 9999,
  },

  iconContainer: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#EEF2FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },

  icon: {
    fontSize: 21,
  },

  textContainer: {
    flex: 1,
    marginRight: 8,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },

  appName: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
  },

  time: {
    fontSize: 11,
    color: '#94A3B8',
  },

  title: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },

  message: {
    fontSize: 13,
    color: '#4B5563',
    lineHeight: 19,
  },

  closeButton: {
    padding: 5,
    alignSelf: 'flex-start',
  },

  close: {
    fontSize: 16,
    fontWeight: '600',
    color: '#9CA3AF',
  },
});

export default NotificationBanner;
