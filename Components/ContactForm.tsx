import React, { useEffect, useState } from 'react';
import axios from 'axios';

import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  Asset,
  launchCamera,
  launchImageLibrary,
} from 'react-native-image-picker';

// Contact type
export type Contact = {
  id: string;
  name: string;
  phone: string;
  email: string;
  image: string | null;
};

// Props
type Props = {
  visible: boolean;
  contacts: Contact[];
  editingContact: Contact | null;
  onClose: () => void;
  onSave: (contact: Contact) => void | Promise<void>;
};

// API configuration
const API_URL = 'https://aisenseapi.com/services/v1/storage';
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ContactForm = ({
  visible,
  contacts,
  editingContact,
  onClose,
  onSave,
}: Props) => {
  // Contact form states
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');

  // Image URL or local image URI
  const [image, setImage] = useState<string | null>(null);

  // Keep the complete selected image for uploading
  const [selectedImageAsset, setSelectedImageAsset] = useState<Asset | null>(
    null,
  );

  // Modal and loading states
  const [photoOptionsVisible, setPhotoOptionsVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Form validation errors
  const [errors, setErrors] = useState({
    name: '',
    phone: '',
    email: '',
  });

  // Reset form fields
  const resetForm = () => {
    setName('');
    setPhone('');
    setEmail('');
    setImage(null);
    setSelectedImageAsset(null);
    setPhotoOptionsVisible(false);

    setErrors({
      name: '',
      phone: '',
      email: '',
    });
  };

  // Load existing contact when editing
  useEffect(() => {
    if (!visible) {
      return;
    }

    if (editingContact) {
      setName(editingContact.name);
      setPhone(editingContact.phone);
      setEmail(editingContact.email || '');
      setImage(editingContact.image || null);

      // Existing image is already uploaded
      setSelectedImageAsset(null);
    } else {
      resetForm();
    }
  }, [visible, editingContact]);

  // Close form
  const closeForm = () => {
    if (saving || uploading) {
      return;
    }

    resetForm();
    onClose();
  };

  // Validate contact fields
  const validateForm = (): boolean => {
    let valid = true;

    const newErrors = {
      name: '',
      phone: '',
      email: '',
    };

    if (name.trim() === '') {
      newErrors.name = 'Name is required';
      valid = false;
    }

    if (!/^\d{10}$/.test(phone.trim())) {
      newErrors.phone = 'Phone number must contain 10 digits';
      valid = false;
    }

    const duplicatePhone = contacts.some(contact => {
      return (
        contact.phone === phone.trim() && contact.id !== editingContact?.id
      );
    });

    if (duplicatePhone) {
      newErrors.phone = 'Phone number already exists';
      valid = false;
    }

    if (
      email.trim() !== '' &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      newErrors.email = 'Enter a valid email address';
      valid = false;
    }

    setErrors(newErrors);

    return valid;
  };

  // Validate selected image format and size
  const validateImage = (asset: Asset): boolean => {
    const allowedFormats = ['image/jpeg', 'image/png'];

    if (!asset.type || !allowedFormats.includes(asset.type)) {
      Alert.alert('Invalid Image', 'Only JPEG and PNG images are allowed.');
      return false;
    }

    if (asset.fileSize === undefined) {
      Alert.alert(
        'Unable to Verify Image',
        'Could not determine the image size. Please select another image.',
      );
      return false;
    }

    if (asset.fileSize > MAX_FILE_SIZE) {
      Alert.alert(
        'Image Too Large',
        'Please select an image smaller than or equal to 5 MB.',
      );
      return false;
    }

    return true;
  };

  // Upload selected image to the public API
  const uploadProfileImage = async (asset: Asset): Promise<string> => {
    if (!asset.uri) {
      throw new Error('Image URI is missing.');
    }

    if (!asset.type) {
      throw new Error('Image format is missing.');
    }

    const extension = asset.type === 'image/png' ? 'png' : 'jpg';

    // Create multipart form data
    const formData = new FormData();

    formData.append('file', {
      uri: asset.uri,
      name: asset.fileName || `profile-${Date.now()}.${extension}`,
      type: asset.type,
    } as any);

    try {
      const response = await axios.post(API_URL, formData);

      console.log('Upload status:', response.status);
      console.log('Upload response:', response.data);

      // Get image URL from API response
      const imageUrl = response.data?.storage_url;
      console.log('imageURl response:', imageUrl);

      if (typeof imageUrl !== 'string' || imageUrl.trim() === '') {
        throw new Error('The server did not return a valid image URL.');
      }

      return imageUrl.trim();
    } catch (error: any) {
      console.log('Image upload error:', error);

      if (error.response) {
        console.log('Upload error response:', error.response.data);

        throw new Error(
          error.response.data?.message ||
            `Image upload failed. Status: ${error.response.status}`,
        );
      }

      if (error.request) {
        throw new Error(
          'No response from server. Please check your internet connection.',
        );
      }

      throw error;
    }
  };

  // Save contact and upload image if a new image was selected
  const handleSave = async () => {
    // Prevent multiple saves and uploads
    if (saving || uploading) {
      return;
    }

    if (!validateForm()) {
      return;
    }

    try {
      setSaving(true);

      // Keep existing uploaded URL if no new image is selected
      let uploadedImageUrl = image;

      // Upload only if a new image was selected
      if (selectedImageAsset) {
        setUploading(true);

        uploadedImageUrl = await uploadProfileImage(selectedImageAsset);

        console.log('Uploaded image URL:', uploadedImageUrl);

        // Display uploaded image
        setImage(uploadedImageUrl);

        // Clear selected asset to prevent duplicate upload
        setSelectedImageAsset(null);

        setUploading(false);
      }

      // Create contact object
      const updatedContact: Contact = {
        id: editingContact?.id || String(Date.now()),
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim(),
        image: uploadedImageUrl,
      };

      console.log('Saving contact:', updatedContact);

      // Send contact to parent component
      // Parent component should dispatch Redux action
      await onSave(updatedContact);

      resetForm();
    } catch (error: any) {
      console.log('Save contact error:', error);

      Alert.alert(
        'Upload / Save Error',
        error.message || 'Unable to save contact. Please try again.',
      );
    } finally {
      setUploading(false);
      setSaving(false);
    }
  };

  // Open camera
  const handleTakePhoto = async () => {
    setPhotoOptionsVisible(false);

    try {
      const result = await launchCamera({
        mediaType: 'photo',
        quality: 0.8,
        maxWidth: 1000,
        maxHeight: 1000,
      });

      if (result.didCancel) {
        return;
      }

      if (result.errorCode) {
        Alert.alert(
          'Camera Error',
          result.errorMessage || 'Unable to capture image.',
        );
        return;
      }

      const selectedAsset = result.assets?.[0];

      if (!selectedAsset?.uri) {
        Alert.alert('Error', 'No image was captured.');
        return;
      }

      // Validate selected image
      if (!validateImage(selectedAsset)) {
        return;
      }

      // Show local image preview
      setImage(selectedAsset.uri);

      // Store asset for uploading when Save is pressed
      setSelectedImageAsset(selectedAsset);
    } catch (error: any) {
      console.log('Camera error:', error);

      Alert.alert(
        'Camera Error',
        error.message || 'Something went wrong while opening the camera.',
      );
    }
  };

  // Choose image from gallery
  const handleChooseGallery = async () => {
    setPhotoOptionsVisible(false);

    try {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        quality: 0.8,
        selectionLimit: 1,
        maxWidth: 1000,
        maxHeight: 1000,
      });

      console.log('Choose from gallery:', result);

      if (result.didCancel) {
        return;
      }

      if (result.errorCode) {
        Alert.alert(
          'Gallery Error',
          result.errorMessage || 'Unable to open gallery.',
        );
        return;
      }

      const selectedAsset = result.assets?.[0];

      if (!selectedAsset?.uri) {
        Alert.alert('Error', 'No image was selected.');
        return;
      }

      // Validate selected image
      if (!validateImage(selectedAsset)) {
        return;
      }

      // Show local image preview
      setImage(selectedAsset.uri);

      // Store asset for uploading when Save is pressed
      setSelectedImageAsset(selectedAsset);
    } catch (error: any) {
      console.log('Gallery error:', error);

      Alert.alert(
        'Gallery Error',
        error.message || 'Unable to select image. Please try again.',
      );
    }
  };

  // Remove selected or existing profile image
  const handleRemovePhoto = () => {
    setImage(null);
    setSelectedImageAsset(null);
    setPhotoOptionsVisible(false);
  };

  return (
    <>
      {/* Contact Form Modal */}
      <Modal
        visible={visible}
        transparent
        animationType="slide"
        onRequestClose={closeForm}
      >
        <KeyboardAvoidingView
          style={styles.modalBackground}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContainer}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.formContainer}>
              <Text style={styles.heading}>
                {editingContact ? 'Edit Contact' : 'Add New Contact'}
              </Text>

              {/* Profile Image Section */}
              <View style={styles.profileContainer}>
                <View style={styles.avatarContainer}>
                  {image ? (
                    <Image
                      source={{ uri: image }}
                      style={styles.profileImage}
                      resizeMode="cover"
                      onError={() => {
                        console.log('Unable to load profile image:', image);
                      }}
                    />
                  ) : (
                    <Text style={styles.avatarInitials}>
                      {name.trim()
                        ? name
                            .trim()
                            .split(/\s+/)
                            .map(word => word[0])
                            .slice(0, 2)
                            .join('')
                            .toUpperCase()
                        : '👤'}
                    </Text>
                  )}

                  {/* Edit Photo Icon */}
                  <Pressable
                    style={styles.editPhotoButton}
                    onPress={() => setPhotoOptionsVisible(true)}
                    disabled={saving}
                  >
                    <Text style={styles.editPhotoIcon}>📷</Text>
                  </Pressable>
                </View>

                <Text style={styles.photoLabel}>
                  {image ? 'Change Profile Photo' : 'Add Profile Photo'}
                </Text>

                {selectedImageAsset && (
                  <Text style={styles.selectedImageText}>
                    Image selected. It will upload when you save.
                  </Text>
                )}
              </View>

              {/* Name */}
              <TextInput
                style={styles.input}
                placeholder="Full Name"
                placeholderTextColor="#777777"
                value={name}
                onChangeText={setName}
                editable={!saving}
              />

              {errors.name !== '' && (
                <Text style={styles.error}>{errors.name}</Text>
              )}

              {/* Phone */}
              <TextInput
                style={styles.input}
                placeholder="Phone Number"
                keyboardType="phone-pad"
                placeholderTextColor="#777777"
                maxLength={10}
                value={phone}
                onChangeText={text =>
                  setPhone(text.replace(/\D/g, '').slice(0, 10))
                }
                editable={!saving}
              />

              {errors.phone !== '' && (
                <Text style={styles.error}>{errors.phone}</Text>
              )}

              {/* Email */}
              <TextInput
                style={styles.input}
                placeholder="Email (Optional)"
                keyboardType="email-address"
                autoCapitalize="none"
                placeholderTextColor="#777777"
                value={email}
                onChangeText={setEmail}
                editable={!saving}
              />

              {errors.email !== '' && (
                <Text style={styles.error}>{errors.email}</Text>
              )}

              {/* Save Button */}
              <Pressable
                style={[styles.saveButton, saving && styles.disabledButton]}
                onPress={handleSave}
                disabled={saving || uploading}
              >
                {uploading ? (
                  <View style={styles.loadingContainer}>
                    <ActivityIndicator color="#FFFFFF" size="small" />
                    <Text style={styles.buttonText}>Uploading Image...</Text>
                  </View>
                ) : (
                  <Text style={styles.buttonText}>
                    {saving
                      ? 'Saving...'
                      : editingContact
                      ? 'Update Contact'
                      : 'Save Contact'}
                  </Text>
                )}
              </Pressable>

              {/* Cancel Button */}
              <Pressable
                style={styles.cancelButton}
                onPress={closeForm}
                disabled={saving || uploading}
              >
                <Text style={styles.buttonText}>Cancel</Text>
              </Pressable>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>

      {/* Photo Options Modal */}
      <Modal
        visible={photoOptionsVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setPhotoOptionsVisible(false)}
      >
        <Pressable
          style={styles.photoModalBackground}
          onPress={() => setPhotoOptionsVisible(false)}
        >
          <Pressable
            style={styles.photoOptionsContainer}
            onPress={event => event.stopPropagation()}
          >
            <Text style={styles.photoModalHeading}>Profile Photo</Text>

            {/* Take Photo */}
            <Pressable style={styles.photoOption} onPress={handleTakePhoto}>
              <Text style={styles.photoOptionIcon}>📷</Text>
              <Text style={styles.photoOptionText}>Take Photo</Text>
            </Pressable>

            {/* Choose from Gallery */}
            <Pressable style={styles.photoOption} onPress={handleChooseGallery}>
              <Text style={styles.photoOptionIcon}>🖼️</Text>
              <Text style={styles.photoOptionText}>Choose from Gallery</Text>
            </Pressable>

            {/* Remove Photo */}
            {image && (
              <Pressable style={styles.photoOption} onPress={handleRemovePhoto}>
                <Text style={styles.photoOptionIcon}>🗑️</Text>
                <Text style={[styles.photoOptionText, { color: 'red' }]}>
                  Remove Photo
                </Text>
              </Pressable>
            )}

            {/* Cancel */}
            <Pressable
              style={styles.photoCancelButton}
              onPress={() => setPhotoOptionsVisible(false)}
            >
              <Text style={styles.photoCancelText}>Cancel</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
};

export default ContactForm;

// Styles
const styles = StyleSheet.create({
  modalBackground: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },

  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },

  formContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
  },

  heading: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#222',
    marginBottom: 20,
  },

  input: {
    borderWidth: 1,
    borderColor: '#CCC',
    borderRadius: 8,
    padding: 12,
    marginBottom: 5,
    color: '#222',
  },

  error: {
    color: 'red',
    marginBottom: 10,
  },

  saveButton: {
    backgroundColor: '#2196F3',
    padding: 13,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 15,
  },

  disabledButton: {
    opacity: 0.6,
  },

  cancelButton: {
    backgroundColor: '#777',
    padding: 13,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },

  buttonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },

  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },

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

  selectedImageText: {
    marginTop: 5,
    fontSize: 12,
    color: '#0F766E',
    textAlign: 'center',
  },

  photoModalBackground: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },

  photoOptionsContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 22,
    paddingBottom: 30,
  },

  photoModalHeading: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#222222',
    marginBottom: 15,
  },

  photoOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },

  photoOptionIcon: {
    fontSize: 22,
    marginRight: 15,
  },

  photoOptionText: {
    fontSize: 16,
    color: '#333333',
    fontWeight: '500',
  },

  photoCancelButton: {
    backgroundColor: '#EEEEEE',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 18,
  },

  photoCancelText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333333',
  },
});
