
import React, { useState } from 'react';

import {
  ActivityIndicator,
  Alert,
  Image as RNImage,
  Linking,
  Modal,
  PermissionsAndroid,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import ImageCropPicker, {
  Image as CropPickerImage,
} from 'react-native-image-crop-picker';

const MAX_FILE_SIZE = 5 * 1024 * 1024;

type Props = {
  name: string;
  imageUri: string | null;
  onImageSelected: (image: CropPickerImage) => void;
  onRemoveImage: () => void;
  disabled?: boolean;
};

const ProfileImagePicker = ({
  name,
  imageUri,
  onImageSelected,
  onRemoveImage,
  disabled = false,
}: Props) => {
  const [optionsVisible, setOptionsVisible] = useState(false);
  const [loading, setLoading] = useState(false);

  // Request Android camera permission
  const requestCameraPermission = async (): Promise<boolean> => {
    if (Platform.OS !== 'android') {
      return true;
    }

    try {
      const permission = PermissionsAndroid.PERMISSIONS.CAMERA;

      const alreadyGranted =
        await PermissionsAndroid.check(permission);

      if (alreadyGranted) {
        return true;
      }

      const result = await PermissionsAndroid.request(
        permission,
        {
          title: 'Camera Permission',
          message:
            'ContactDirectory needs camera access to take your profile photo.',
          buttonPositive: 'Allow',
          buttonNegative: 'Cancel',
        },
      );

      if (result === PermissionsAndroid.RESULTS.GRANTED) {
        return true;
      }

      if (
        result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN
      ) {
        Alert.alert(
          'Camera Permission Required',
          'Please enable camera permission from app settings.',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Open Settings',
              onPress: () => Linking.openSettings(),
            },
          ],
        );

        return false;
      }

      Alert.alert(
        'Permission Denied',
        'Camera permission is required to take a profile photo.',
      );

      return false;
    } catch (error) {
      console.log('Camera permission error:', error);
      Alert.alert('Error', 'Unable to request camera permission.');
      return false;
    }
  };

  // Validate cropped and compressed image
  const validateImage = (image: CropPickerImage): boolean => {
    const allowedFormats = ['image/jpeg', 'image/png'];

    if (!allowedFormats.includes(image.mime)) {
      Alert.alert(
        'Invalid Image',
        'Only JPEG and PNG images are allowed.',
      );
      return false;
    }

    const sizeInMB = image.size / (1024 * 1024);

    console.log(
      'Compressed image size:',
      sizeInMB.toFixed(2),
      'MB',
    );

    if (image.size > MAX_FILE_SIZE) {
      Alert.alert(
        'Image Too Large',
        `Image size is ${sizeInMB.toFixed(2)} MB. Maximum allowed size is 5 MB.`,
      );
      return false;
    }

    return true;
  };

  // Open camera or gallery and crop image
  const handlePickImage = async (
    source: 'camera' | 'gallery',
  ) => {
    setOptionsVisible(false);

    try {
      if (source === 'camera') {
        const hasPermission = await requestCameraPermission();

        if (!hasPermission) {
          return;
        }
      }

      setLoading(true);

      const cropOptions = {
        mediaType: 'photo' as const,
        width: 1000,
        height: 1000,
        cropping: true,
        cropperToolbarTitle: 'Crop Profile Image',
        cropperCircleOverlay: true,
        compressImageMaxWidth: 800,
        compressImageMaxHeight: 800,
        compressImageQuality: 0.7,
      };

      const selectedImage =
        source === 'camera'
          ? await ImageCropPicker.openCamera(cropOptions)
          : await ImageCropPicker.openPicker(cropOptions);

      if (!validateImage(selectedImage)) {
        return;
      }

      // Send cropped image to parent component
      onImageSelected(selectedImage);
    } catch (error: any) {
      if (error.code === 'E_PICKER_CANCELLED') {
        return;
      }

      console.log('Profile image picker error:', error);

      Alert.alert(
        'Image Error',
        error.message || 'Unable to select or crop image.',
      );
    } finally {
      setLoading(false);
    }
  };

  // Remove profile image
  const handleRemoveImage = () => {
    setOptionsVisible(false);
    onRemoveImage();
  };

  // Generate initials
  const initials = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map(word => word[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <>
      {/* Profile Image Preview */}
      <View style={styles.profileContainer}>
        <View style={styles.avatarContainer}>
          {imageUri ? (
            <RNImage
              source={{ uri: imageUri }}
              style={styles.profileImage}
              resizeMode="cover"
            />
          ) : (
            <Text style={styles.avatarInitials}>
              {initials || '👤'}
            </Text>
          )}

          {/* Edit Photo Button */}
          <Pressable
            style={styles.editPhotoButton}
            onPress={() => setOptionsVisible(true)}
            disabled={disabled || loading}
          >
            <Text style={styles.editPhotoIcon}>📷</Text>
          </Pressable>
        </View>

        <Text style={styles.photoLabel}>
          {imageUri ? 'Change Profile Photo' : 'Add Profile Photo'}
        </Text>

        {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator color="#2196F3" />
            <Text style={styles.loadingText}>
              Preparing image...
            </Text>
          </View>
        )}
      </View>

      {/* Photo Options Modal */}
      <Modal
        visible={optionsVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setOptionsVisible(false)}
      >
        <Pressable
          style={styles.modalBackground}
          onPress={() => setOptionsVisible(false)}
        >
          <Pressable
            style={styles.optionsContainer}
            onPress={event => event.stopPropagation()}
          >
            <Text style={styles.modalHeading}>
              Profile Photo
            </Text>

            {/* Camera */}
            <Pressable
              style={styles.option}
              onPress={() => handlePickImage('camera')}
              disabled={disabled || loading}
            >
              <Text style={styles.optionIcon}>📷</Text>
              <Text style={styles.optionText}>Take Photo</Text>
            </Pressable>

            {/* Gallery */}
            <Pressable
              style={styles.option}
              onPress={() => handlePickImage('gallery')}
              disabled={disabled || loading}
            >
              <Text style={styles.optionIcon}>🖼️</Text>
              <Text style={styles.optionText}>
                Choose from Gallery
              </Text>
            </Pressable>

            {/* Remove */}
            {imageUri && (
              <Pressable
                style={styles.option}
                onPress={handleRemoveImage}
                disabled={disabled || loading}
              >
                <Text style={styles.optionIcon}>🗑️</Text>
                <Text style={[styles.optionText, styles.removeText]}>
                  Remove Photo
                </Text>
              </Pressable>
            )}

            {/* Cancel */}
            <Pressable
              style={styles.cancelButton}
              onPress={() => setOptionsVisible(false)}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
};

export default ProfileImagePicker;

const styles = StyleSheet.create({
  profileContainer: {
    alignItems: 'center',
    marginBottom: 25,
  },

  avatarContainer: {
    width: 115,
    height: 115,
    borderRadius: 60,
    backgroundColor: '#DCEFEB',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    overflow: 'visible',
  },

  profileImage: {
    width: '100%',
    height: '100%',
    borderRadius: 60,
  },

  avatarInitials: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#0F766E',
  },

  editPhotoButton: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#2196F3',
    width: 36,
    height: 36,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },

  editPhotoIcon: {
    fontSize: 17,
  },

  photoLabel: {
    marginTop: 10,
    fontSize: 13,
    color: '#64748B',
  },

  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 8,
  },

  loadingText: {
    color: '#64748B',
    fontSize: 12,
  },

  modalBackground: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },

  optionsContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 22,
    paddingBottom: 30,
  },

  modalHeading: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#222222',
    marginBottom: 15,
  },

  option: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },

  optionIcon: {
    fontSize: 22,
    marginRight: 15,
  },

  optionText: {
    fontSize: 16,
    color: '#333333',
    fontWeight: '500',
  },

  removeText: {
    color: 'red',
  },

  cancelButton: {
    backgroundColor: '#EEEEEE',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 18,
  },

  cancelText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333333',
  },
});
