import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Modal,
  Alert,
  Image,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';
import { useAuth } from '@/context/AuthContext';
import * as ImagePicker from 'expo-image-picker';

const BACKEND_URL = 'https://drive-deals-backend.vercel.app';

interface UserProfile {
  firstName: string;
  lastName: string;
  email: string;
  profilePicture?: string;
}

interface ChangePasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  email?: string | null;
}

const ChangePasswordModal = ({ isOpen, onClose, email }: ChangePasswordModalProps) => {
  const [step, setStep] = useState<'request' | 'verify'>('request');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleRequestOtp = async () => {
    setError('');

    if (!email) {
      setError('Email not available');
      return;
    }

    try {
      setLoading(true);
      await axios.post(`${BACKEND_URL}/auth/request-password-change`, {
        email,
      });

      setStep('verify');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to request OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyAndChangePassword = async () => {
    setError('');

    if (!otp || !newPassword || !confirmPassword) {
      setError('All fields are required');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    try {
      setLoading(true);
      await axios.post(`${BACKEND_URL}/auth/verify-otp-and-change-password`, {
        email,
        otp,
        newPassword,
      });

      Alert.alert('Success', 'Password changed successfully');
      handleClose();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to change password');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setStep('request');
    setOtp('');
    setNewPassword('');
    setConfirmPassword('');
    setError('');
    setShowPassword(false);
    setShowConfirmPassword(false);
    onClose();
  };

  return (
    <Modal visible={isOpen} transparent animationType="fade" onRequestClose={handleClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Change Password</Text>
            <TouchableOpacity onPress={handleClose} disabled={loading}>
              <Ionicons name="close" size={24} color="#333" />
            </TouchableOpacity>
          </View>

          {/* Error Message */}
          {error && (
            <View style={styles.errorMessage}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {/* Form */}
          <ScrollView style={styles.modalForm} showsVerticalScrollIndicator={false}>
            {step === 'request' ? (
              <>
                <Text style={styles.stepInfo}>
                  An OTP will be sent to your email address.
                </Text>

                <TouchableOpacity
                  style={[styles.submitBtn, loading && styles.disabledBtn]}
                  onPress={handleRequestOtp}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <Text style={styles.submitBtnText}>Request OTP</Text>
                  )}
                </TouchableOpacity>
              </>
            ) : (
              <>
                <View style={styles.formGroup}>
                  <Text style={styles.label}>OTP Code</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter 6-digit OTP"
                    placeholderTextColor="#999"
                    maxLength={6}
                    keyboardType="number-pad"
                    value={otp}
                    onChangeText={setOtp}
                    editable={!loading}
                  />
                  <Text style={styles.otpHint}>Check your email for OTP (expires in 5 minutes)</Text>
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.label}>New Password</Text>
                  <View style={styles.passwordInputContainer}>
                    <TextInput
                      style={styles.passwordInput}
                      placeholder="Enter new password"
                      placeholderTextColor="#999"
                      secureTextEntry={!showPassword}
                      value={newPassword}
                      onChangeText={setNewPassword}
                      editable={!loading}
                    />
                    <TouchableOpacity onPress={() => setShowPassword(!showPassword)} disabled={loading}>
                      <Ionicons name={showPassword ? 'eye' : 'eye-off'} size={20} color="#0652a9" />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.label}>Confirm Password</Text>
                  <View style={styles.passwordInputContainer}>
                    <TextInput
                      style={styles.passwordInput}
                      placeholder="Confirm new password"
                      placeholderTextColor="#999"
                      secureTextEntry={!showConfirmPassword}
                      value={confirmPassword}
                      onChangeText={setConfirmPassword}
                      editable={!loading}
                    />
                    <TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)} disabled={loading}>
                      <Ionicons name={showConfirmPassword ? 'eye' : 'eye-off'} size={20} color="#0652a9" />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.modalActions}>
                  <TouchableOpacity
                    style={[styles.cancelBtn, loading && styles.disabledBtn]}
                    onPress={() => setStep('request')}
                    disabled={loading}
                  >
                    <Text style={styles.cancelBtnText}>Back</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.submitBtn, loading && styles.disabledBtn]}
                    onPress={handleVerifyAndChangePassword}
                    disabled={loading}
                  >
                    {loading ? (
                      <ActivityIndicator color="#fff" size="small" />
                    ) : (
                      <Text style={styles.submitBtnText}>Change Password</Text>
                    )}
                  </TouchableOpacity>
                </View>
              </>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [imageLoading, setImageLoading] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState<'success' | 'error'>('success');
  const [error, setError] = useState('');
  const [isEditMode, setIsEditMode] = useState(false);
  const [editFirstName, setEditFirstName] = useState('');
  const [editLastName, setEditLastName] = useState('');
  const [updateNameLoading, setUpdateNameLoading] = useState(false);

  // Fetch profile on mount
  useEffect(() => {
    if (!user.email) {
      setError('User not logged in. Please login first.');
      setLoading(false);
      return;
    }

    const fetchProfile = async () => {
      try {
        setLoading(true);
        const res = await axios.post(`${BACKEND_URL}/user-profile/get`, {
          email: user.email,
        });

        setProfile({
          firstName: res.data.firstName || '',
          lastName: res.data.lastName || '',
          email: res.data.email || user.email,
          profilePicture: res.data.profilePicture,
        });
        setError('');
      } catch (err: any) {
        console.log('Error fetching profile:', err);
        setError(err.response?.data?.message || 'Failed to load profile');
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [user.email]);

  const handleImageUpload = async () => {
    try {
      // Request image library permissions
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'We need permission to access your photos.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.5, // Reduced from 0.8 to compress more
      });

      if (!result.canceled && result.assets[0]) {
        const image = result.assets[0];
        setImageLoading(true);
        setMessage('');
        setError('');

        console.log('Image details:', {
          email: user.email,
          fileName: image.fileName,
          fileType: image.type,
          fileSize: image.fileSize,
          uri: image.uri,
        });

        const formData = new FormData();
        formData.append('email', user.email || '');
        formData.append('file', {
          uri: image.uri,
          type: image.type || 'image/jpeg',
          name: image.fileName || `profile-${Date.now()}.jpg`,
        } as any);

        console.log('Starting upload to:', `${BACKEND_URL}/user-profile/update-picture`);

        // Add timeout for the fetch request
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 60000); // 60 second timeout

        try {
          const fetchResponse = await fetch(
            `${BACKEND_URL}/user-profile/update-picture`,
            {
              method: 'POST',
              body: formData,
              signal: controller.signal,
            }
          );

          clearTimeout(timeoutId);
          console.log('Upload response received. Status:', fetchResponse.status);

          if (!fetchResponse.ok) {
            const errorText = await fetchResponse.text();
            console.log('Error response:', errorText);
            throw new Error(`Upload failed with status ${fetchResponse.status}`);
          }

          const fetchData = await fetchResponse.json();
          console.log('Upload successful. Response:', fetchData);

          setProfile((prev) =>
            prev
              ? {
                  ...prev,
                  profilePicture: fetchData.profilePicture || fetchData.profile_image,
                }
              : null
          );
          setMessage('Profile image updated successfully');
          setMessageType('success');
        } catch (fetchErr: any) {
          clearTimeout(timeoutId);
          if (fetchErr.name === 'AbortError') {
            throw new Error('Upload timed out. Please try with a smaller image.');
          }
          throw fetchErr;
        }
      }
    } catch (err: any) {
      console.log('Upload error:', err.message);
      const errorMsg = err.message || 'Failed to upload image. Try a smaller file.';
      setError(errorMsg);
      setMessageType('error');
      Alert.alert('Upload Failed', errorMsg);
    } finally {
      setImageLoading(false);
    }
  };

  const handleUpdateName = async () => {
    if (!editFirstName.trim() || !editLastName.trim()) {
      setError('First and last names are required');
      return;
    }

    try {
      setUpdateNameLoading(true);
      setMessage('');
      setError('');

      await axios.post(`${BACKEND_URL}/users/update-name`, {
        email: user.email,
        firstName: editFirstName.trim(),
        lastName: editLastName.trim(),
      });

      setProfile((prev) =>
        prev
          ? {
              ...prev,
              firstName: editFirstName.trim(),
              lastName: editLastName.trim(),
            }
          : null
      );

      setMessage('Name updated successfully');
      setMessageType('success');
      setIsEditMode(false);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update name');
      setMessageType('error');
    } finally {
      setUpdateNameLoading(false);
    }
  };

  const handleEnterEditMode = () => {
    if (profile) {
      setEditFirstName(profile.firstName);
      setEditLastName(profile.lastName);
      setIsEditMode(true);
      setMessage('');
      setError('');
    }
  };

  const handleCancelEdit = () => {
    setIsEditMode(false);
    setEditFirstName('');
    setEditLastName('');
    setError('');
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#0652a9" style={{ marginTop: 50 }} />
      </View>
    );
  }

  if (!profile) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Failed to load profile. Please try again.</Text>
      </View>
    );
  }

  const initials = `${profile.firstName.charAt(0)}${profile.lastName.charAt(0)}`.toUpperCase();

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.profileCard}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>My Profile</Text>
        </View>

        {/* Messages */}
        {message && (
          <View style={[styles.message, messageType === 'success' ? styles.successMessage : styles.errorMessageBox]}>
            <Ionicons
              name={messageType === 'success' ? 'checkmark-circle' : 'close-circle'}
              size={20}
              color={messageType === 'success' ? '#155724' : '#721c24'}
              style={{ marginRight: 8 }}
            />
            <Text style={[styles.messageText, messageType === 'success' ? styles.successText : styles.errorText]}>
              {message}
            </Text>
          </View>
        )}

        {error && (
          <View style={styles.errorMessageBox}>
            <Ionicons name="close-circle" size={20} color="#721c24" style={{ marginRight: 8 }} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {/* Profile Image Section */}
        <View style={styles.imageSection}>
          <View style={styles.imageContainer}>
            {profile.profilePicture ? (
              <Image source={{ uri: profile.profilePicture }} style={styles.profileImage} />
            ) : (
              <View style={styles.placeholderImage}>
                <Text style={styles.initials}>{initials}</Text>
              </View>
            )}
            <TouchableOpacity
              style={[styles.uploadLabel, imageLoading && styles.disabledBtn]}
              onPress={handleImageUpload}
              disabled={imageLoading}
            >
              {imageLoading ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Ionicons name="camera" size={18} color="#fff" />
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* User Info */}
        <View style={styles.infoSection}>
          {!isEditMode ? (
            <>
              <View style={styles.infoGroup}>
                <Text style={styles.label}>First Name</Text>
                <Text style={styles.infoValue}>{profile.firstName}</Text>
              </View>

              <View style={styles.infoGroup}>
                <Text style={styles.label}>Last Name</Text>
                <Text style={styles.infoValue}>{profile.lastName}</Text>
              </View>

              <View style={styles.infoGroup}>
                <Text style={styles.label}>Email</Text>
                <Text style={styles.infoValue}>{user.email || 'Not available'}</Text>
              </View>
            </>
          ) : (
            <>
              <View style={styles.formGroup}>
                <Text style={styles.label}>First Name</Text>
                <TextInput
                  style={styles.input}
                  value={editFirstName}
                  onChangeText={setEditFirstName}
                  placeholder="First name"
                  placeholderTextColor="#999"
                  editable={!updateNameLoading}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Last Name</Text>
                <TextInput
                  style={styles.input}
                  value={editLastName}
                  onChangeText={setEditLastName}
                  placeholder="Last name"
                  placeholderTextColor="#999"
                  editable={!updateNameLoading}
                />
              </View>

              <View style={styles.infoGroup}>
                <Text style={styles.label}>Email</Text>
                <Text style={styles.infoValue}>{user.email || 'Not available'}</Text>
              </View>

              <View style={styles.editActions}>
                <TouchableOpacity
                  style={[styles.cancelEditBtn, updateNameLoading && styles.disabledBtn]}
                  onPress={handleCancelEdit}
                  disabled={updateNameLoading}
                >
                  <Ionicons name="close" size={16} color="#333" style={{ marginRight: 6 }} />
                  <Text style={styles.cancelEditBtnText}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.saveBtn, updateNameLoading && styles.disabledBtn]}
                  onPress={handleUpdateName}
                  disabled={updateNameLoading}
                >
                  {updateNameLoading ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <>
                      <Ionicons name="checkmark" size={16} color="#fff" style={{ marginRight: 6 }} />
                      <Text style={styles.saveBtnText}>Save Changes</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          {!isEditMode && (
            <TouchableOpacity style={styles.editBtn} onPress={handleEnterEditMode}>
              <Ionicons name="pencil" size={16} color="#0652a9" style={{ marginRight: 6 }} />
              <Text style={styles.editBtnText}>Edit Profile</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={styles.passwordBtn}
            onPress={() => setShowPasswordModal(true)}
          >
            <Ionicons name="lock-closed" size={16} color="#fff" style={{ marginRight: 6 }} />
            <Text style={styles.passwordBtnText}>Change Password</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Password Change Modal */}
      <ChangePasswordModal
        isOpen={showPasswordModal}
        onClose={() => setShowPasswordModal(false)}
        email={user.email}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0f',
    padding: 16,
  },
  profileCard: {
    backgroundColor: '#16171f',
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#222',
  },
  header: {
    backgroundColor: '#1D3D47',
    paddingVertical: 30,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: '#fff',
  },
  message: {
    marginHorizontal: 12,
    marginTop: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  successMessage: {
    backgroundColor: 'rgba(212, 255, 58, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(212, 255, 58, 0.3)',
  },
  errorMessageBox: {
    marginHorizontal: 12,
    marginTop: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: 'rgba(255, 51, 85, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255, 51, 85, 0.3)',
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  messageText: {
    fontSize: 14,
    flex: 1,
    color: '#d4ff3a',
  },
  successText: {
    color: '#d4ff3a',
  },
  errorText: {
    color: '#ff3355',
  },
  imageSection: {
    paddingVertical: 24,
    paddingHorizontal: 16,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  imageContainer: {
    position: 'relative',
    marginBottom: 12,
  },
  profileImage: {
    width: 150,
    height: 150,
    borderRadius: 75,
    borderWidth: 4,
    borderColor: '#d4ff3a',
  },
  placeholderImage: {
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: '#0652a9',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: '#d4ff3a',
  },
  initials: {
    fontSize: 48,
    fontWeight: '900',
    color: '#fff',
  },
  uploadLabel: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#d4ff3a',
    borderWidth: 2,
    borderColor: '#16171f',
    borderRadius: 25,
    width: 50,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoSection: {
    paddingVertical: 20,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  infoGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: '#d4ff3a',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  infoValue: {
    fontSize: 16,
    color: '#ccc',
    backgroundColor: '#0a0a0f',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#222',
  },
  formGroup: {
    marginBottom: 16,
  },
  input: {
    fontSize: 16,
    color: '#fff',
    backgroundColor: '#0a0a0f',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#222',
  },
  editActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  editBtn: {
    flex: 1,
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: '#d4ff3a',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  editBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#d4ff3a',
  },
  passwordBtn: {
    flex: 1,
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#d4ff3a',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  passwordBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0a0a0f',
  },
  actions: {
    paddingVertical: 20,
    paddingHorizontal: 16,
    flexDirection: 'row',
    gap: 12,
  },
  cancelEditBtn: {
    flex: 1,
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#444',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelEditBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ccc',
  },
  saveBtn: {
    flex: 1,
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#d4ff3a',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0a0a0f',
  },
  disabledBtn: {
    opacity: 0.5,
  },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#16171f',
    borderRadius: 20,
    width: '85%',
    maxHeight: '80%',
    borderWidth: 1,
    borderColor: '#222',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
  },
  modalForm: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  stepInfo: {
    fontSize: 14,
    color: '#ccc',
    marginBottom: 20,
    lineHeight: 20,
  },
  otpHint: {
    fontSize: 12,
    color: '#888',
    marginTop: 6,
    fontStyle: 'italic',
  },
  passwordInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#222',
    borderRadius: 8,
    paddingRight: 10,
    backgroundColor: '#0a0a0f',
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: '#fff',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  cancelBtn: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#444',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ccc',
  },
  submitBtn: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#d4ff3a',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  submitBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0a0a0f',
  },
});
