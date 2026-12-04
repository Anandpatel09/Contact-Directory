import React, { useEffect, useState } from 'react';
import axios from 'axios';

import {
  ActivityIndicator,
  Alert,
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

import type { Image as CropPickerImage } from 'react-native-image-crop-picker';
import ProfileImagePicker from './ProfileImagePicker';

// import ProfileImagePicker from './components/ProfileImagePicker';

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

// API URL
const API_URL = 'https://aisenseapi.com/services/v1/storage';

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

  // Image states
  const [image, setImage] = useState<string | null>(null);

  const [selectedImageAsset, setSelectedImageAsset] =
    useState<CropPickerImage | null>(null);

  // Loading states
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Validation errors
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

    setErrors({
      name: '',
      phone: '',
      email: '',
    });
  };

  // Load existing contact data when editing
  useEffect(() => {
    if (!visible) {
      return;
    }

    if (editingContact) {
      setName(editingContact.name || '');
      setPhone(editingContact.phone || '');
      setEmail(editingContact.email || '');

      // Existing image is already uploaded
      setImage(editingContact.image || null);

      // No need to upload the existing image again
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

    // Name validation
    if (name.trim() === '') {
      newErrors.name = 'Name is required';
      valid = false;
    }

    // Phone validation
    if (!/^\d{10}$/.test(phone.trim())) {
      newErrors.phone = 'Phone number must contain 10 digits';
      valid = false;
    }

    // Duplicate phone validation
    const duplicatePhone = contacts.some(contact => {
      return (
        contact.phone === phone.trim() && contact.id !== editingContact?.id
      );
    });

    if (duplicatePhone) {
      newErrors.phone = 'Phone number already exists';
      valid = false;
    }

    // Email validation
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

  // Upload cropped and compressed image to API
  const uploadProfileImage = async (
    asset: CropPickerImage,
  ): Promise<string> => {
    if (!asset.path) {
      throw new Error('Image path is missing.');
    }
    if (!asset.mime) {
      throw new Error('Image format is missing.');
    }

    const extension = asset.mime === 'image/png' ? 'png' : 'jpg';

    // Create multipart form data
    const formData = new FormData();
    formData.append('file', {
      uri: asset.path,
      name: asset.filename || `profile-${Date.now()}.${extension}`,
      type: asset.mime,
    } as any);

    try {
      const response = await axios.post(API_URL, formData);

      console.log('Upload status:', response.status);
      console.log('Upload response:', response.data);

      // Read uploaded image URL
      const imageUrl = response.data?.storage_url;

      if (typeof imageUrl !== 'string' || imageUrl.trim() === '') {
        throw new Error('Image URL was not returned by the server.');
      }

      return imageUrl.trim();
    } catch (error: any) {
      console.log('Image upload error:', error);

      if (error.response) {
        console.log('Server response:', error.response.data);

        throw new Error(
          error.response.data?.message ||
            `Upload failed. Server status: ${error.response.status}`,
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

  // Save contact
  const handleSave = async () => {
    // Prevent repeated save/upload
    if (saving || uploading) {
      return;
    }

    // Validate form
    if (!validateForm()) {
      return;
    }

    try {
      setSaving(true);
      // Keep existing image URL if no new image is selected
      let uploadedImageUrl = image;

      // Upload only when a new image has been selected
      if (selectedImageAsset) {
        setUploading(true);

        uploadedImageUrl = await uploadProfileImage(selectedImageAsset);

        console.log('Uploaded image URL:', uploadedImageUrl);

        // Update preview with server URL
        setImage(uploadedImageUrl);

        // Prevent uploading the same image again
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

      console.log('Contact to save:', updatedContact);

      // Send contact to parent component
      // Parent component will dispatch Redux action
      await onSave(updatedContact);

      // Reset form after successful save
      resetForm();
    } catch (error: any) {
      console.log('Save contact error:', error);

      Alert.alert(
        'Save Error',
        error.message || 'Unable to save contact. Please try again.',
      );
    } finally {
      setUploading(false);
      setSaving(false);
    }
  };

  return (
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
            {/* Heading */}
            <Text style={styles.heading}>
              {editingContact ? 'Edit Contact' : 'Add New Contact'}
            </Text>

            {/* Reusable Profile Image Picker */}
            <ProfileImagePicker
              name={name}
              imageUri={image}
              onImageSelected={selectedImage => {
                setImage(selectedImage.path);
                setSelectedImageAsset(selectedImage);
              }}
              onRemoveImage={() => {
                setImage(null);
                setSelectedImageAsset(null);
              }}
              disabled={saving || uploading}
            />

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
});
