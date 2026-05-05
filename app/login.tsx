import { useAuth } from '@/context/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Modal,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

const BACKEND_URL = 'https://drive-deals-backend.vercel.app';

interface ForgotPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const ForgotPasswordModal = ({ isOpen, onClose }: ForgotPasswordModalProps) => {
  const [step, setStep] = useState<'email' | 'otp' | 'password'>('email');
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotOtp, setForgotOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRequestOtp = async () => {
    setError('');
    setSuccess('');

    if (!forgotEmail.trim()) {
      setError('Email is required');
      return;
    }

    try {
      setLoading(true);
      const res = await axios.post(`${BACKEND_URL}/auth/request-password-change`, {
        email: forgotEmail,
      });

      setSuccess('OTP sent to your email');
      setStep('otp');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to request OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtpAndPassword = async () => {
    setError('');
    setSuccess('');

    if (!forgotOtp || !newPassword || !confirmPassword) {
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
      const res = await axios.post(`${BACKEND_URL}/auth/verify-otp-and-change-password`, {
        email: forgotEmail,
        otp: forgotOtp,
        newPassword,
      });

      setSuccess('Password changed successfully');
      setTimeout(() => {
        handleClose();
      }, 1500);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to change password');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setStep('email');
    setForgotEmail('');
    setForgotOtp('');
    setNewPassword('');
    setConfirmPassword('');
    setError('');
    setSuccess('');
    onClose();
  };

  return (
    <Modal visible={isOpen} transparent animationType="fade" onRequestClose={handleClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Reset Password</Text>
            <TouchableOpacity onPress={handleClose} disabled={loading}>
              <Ionicons name="close" size={24} color="#f4f4f7" />
            </TouchableOpacity>
          </View>

          {/* Messages */}
          {success && <View style={styles.successMessage}>
            <Text style={styles.successText}>{success}</Text>
          </View>}
          {error && <View style={styles.errorMessage}>
            <Text style={styles.errorText}>{error}</Text>
          </View>}

          {/* Form */}
          <ScrollView style={styles.modalForm} showsVerticalScrollIndicator={false}>
            {step === 'email' ? (
              <>
                <Text style={styles.stepInfo}>Enter your email address to receive an OTP</Text>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Email</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter your email"
                    placeholderTextColor="#6b6c7a"
                    keyboardType="email-address"
                    value={forgotEmail}
                    onChangeText={setForgotEmail}
                    editable={!loading}
                  />
                </View>

                <View style={styles.modalActions}>
                  <TouchableOpacity
                    style={[styles.cancelBtn, loading && styles.disabledBtn]}
                    onPress={handleClose}
                    disabled={loading}
                  >
                    <Text style={styles.cancelBtnText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.submitBtn, loading && styles.disabledBtn]}
                    onPress={handleRequestOtp}
                    disabled={loading}
                  >
                    {loading ? (
                      <ActivityIndicator color="#0a0a0f" size="small" />
                    ) : (
                      <Text style={styles.submitBtnText}>Send OTP</Text>
                    )}
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              <>
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>OTP Code</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter 6-digit OTP"
                    placeholderTextColor="#6b6c7a"
                    maxLength={6}
                    keyboardType="number-pad"
                    value={forgotOtp}
                    onChangeText={setForgotOtp}
                    editable={!loading}
                  />
                  <Text style={styles.otpHint}>Check your email for the OTP (expires in 5 minutes)</Text>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>New Password</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter new password"
                    placeholderTextColor="#6b6c7a"
                    secureTextEntry
                    value={newPassword}
                    onChangeText={setNewPassword}
                    editable={!loading}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Confirm Password</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Confirm new password"
                    placeholderTextColor="#6b6c7a"
                    secureTextEntry
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    editable={!loading}
                  />
                </View>

                <View style={styles.modalActions}>
                  <TouchableOpacity
                    style={[styles.cancelBtn, loading && styles.disabledBtn]}
                    onPress={() => setStep('email')}
                    disabled={loading}
                  >
                    <Text style={styles.cancelBtnText}>Back</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.submitBtn, loading && styles.disabledBtn]}
                    onPress={handleVerifyOtpAndPassword}
                    disabled={loading}
                  >
                    {loading ? (
                      <ActivityIndicator color="#0a0a0f" size="small" />
                    ) : (
                      <Text style={styles.submitBtnText}>Reset Password</Text>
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

export default function Login() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'login' | 'otp'>('login');
  const [tempToken, setTempToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [showForgotPasswordModal, setShowForgotPasswordModal] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleLoginSetup = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    try {
      setLoading(true);
      
      // Check for admin credentials
      if (email.trim().toLowerCase() === 'admin' && password === 'admin') {
        console.log('Admin login detected, bypassing OTP...');
        
        // Direct admin login - no OTP needed
        try {
          // Generate a dummy token for admin (client-side only)
          const adminToken = `admin_${Date.now()}_${Math.random().toString(36).substring(7)}`;
          
          await login(adminToken, 'admin', 'admin-user', true);
          console.log('Admin login successful');

          // Add a small delay before navigation
          setTimeout(() => {
            console.log('Navigating to admin panel...');
            router.replace('/admin-panel' as any);
          }, 500);
        } catch (authError: any) {
          console.log('Admin Auth Context error:', authError);
          Alert.alert('Error', 'Failed to login as admin. Please try again.');
        }
        return;
      }

      // Regular user login - continue with OTP
      console.log('Attempting regular login with:', { email: email.trim() });

      const res = await axios.post(`${BACKEND_URL}/auth/login-step1`, {
        email: email.trim(),
        password,
      });

      console.log('Login step 1 successful, got tempToken:', res.data.tempToken ? 'Yes' : 'No');
      setTempToken(res.data.tempToken);
      setStep('otp');
    } catch (error: any) {
      console.log('Login error:', error.response?.data);
      Alert.alert('Error', error.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleOtpStep = async () => {
    const otpTrimmed = otp.trim();

    if (!otpTrimmed) {
      Alert.alert('Error', 'Please enter OTP');
      return;
    }

    if (otpTrimmed.length !== 6) {
      Alert.alert('Error', 'OTP must be exactly 6 digits');
      return;
    }

    try {
      setLoading(true);
      console.log('Sending OTP verification:', {
        tempToken: tempToken.substring(0, 10) + '...',
        otp: otpTrimmed,
      });

      const res = await axios.post(`${BACKEND_URL}/auth/login-step2`, {
        tempToken,
        otp: otpTrimmed,
      });

      console.log('OTP verification successful, response data:', res.data);

      // Check if accessToken exists
      if (!res.data.accessToken) {
        console.log('ERROR: accessToken missing from response');
        Alert.alert('Error', 'Invalid response from server. Missing access token.');
        return;
      }

      try {
        console.log('Saving to Auth Context...');
        // Use the AuthContext to save login data
        await login(res.data.accessToken, email, res.data.userId);
        console.log('Auth Context login successful');

        // Add a small delay before navigation
        setTimeout(() => {
          console.log('Navigating to home...');
          router.replace('/(tabs)' as any);
        }, 500);
      } catch (authError: any) {
        console.log('Auth Context error:', authError);
        Alert.alert('Error', 'Failed to save login data. Please try again.');
      }
    } catch (error: any) {
      console.log('OTP verification error:', {
        status: error.response?.status,
        message: error.response?.data?.message,
        data: error.response?.data,
        fullError: error.message,
      });
      Alert.alert(
        'Verification Failed',
        error.response?.data?.message || 'OTP validation failed. Please try again or request a new OTP.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Logo */}
        <View style={styles.logoContainer}>
          <Text style={styles.logoText}>Drive Deals</Text>
        </View>

        {/* Form Container */}
        <View style={styles.formContainer}>
          <Text style={styles.title}>{step === 'login' ? 'Login' : 'Verify OTP'}</Text>

          {step === 'login' ? (
            <>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Email</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter your email"
                  placeholderTextColor="#6b6c7a"
                  keyboardType="email-address"
                  value={email}
                  onChangeText={setEmail}
                  editable={!loading}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Password</Text>
                <View style={styles.passwordContainer}>
                  <TextInput
                    style={styles.inputPassword}
                    placeholder="Enter your password"
                    placeholderTextColor="#6b6c7a"
                    secureTextEntry={!showPassword}
                    value={password}
                    onChangeText={setPassword}
                    editable={!loading}
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                    disabled={loading}
                  >
                    <Ionicons
                      name={showPassword ? 'eye' : 'eye-off'}
                      size={20}
                      color="#d4ff3a"
                    />
                  </TouchableOpacity>
                </View>
              </View>

              <TouchableOpacity
                style={[styles.loginBtn, loading && styles.disabledBtn]}
                onPress={handleLoginSetup}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#0a0a0f" size="small" />
                ) : (
                  <Text style={styles.loginBtnText}>Login</Text>
                )}
              </TouchableOpacity>

              <View style={styles.footer}>
                <TouchableOpacity
                  onPress={() => setShowForgotPasswordModal(true)}
                  disabled={loading}
                >
                  <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
                </TouchableOpacity>
              </View>
            </>
          ) : (
            <>
              <Text style={styles.otpLabel}>An OTP has been sent to {email}</Text>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>OTP Code</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter OTP"
                  placeholderTextColor="#6b6c7a"
                  maxLength={6}
                  keyboardType="number-pad"
                  value={otp}
                  onChangeText={setOtp}
                  editable={!loading}
                />
              </View>

              <View style={styles.otpActions}>
                <TouchableOpacity
                  style={[styles.backBtn, loading && styles.disabledBtn]}
                  onPress={() => {
                    setStep('login');
                    setOtp('');
                  }}
                  disabled={loading}
                >
                  <Text style={styles.backBtnText}>Back</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.loginBtn, loading && styles.disabledBtn]}
                  onPress={handleOtpStep}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator color="#0a0a0f" size="small" />
                  ) : (
                    <Text style={styles.loginBtnText}>Verify OTP</Text>
                  )}
                </TouchableOpacity>
              </View>
            </>
          )}

          <View style={styles.signupLink}>
            <Text style={styles.signupText}>New to DriveDeals? </Text>
            <TouchableOpacity onPress={() => router.push('/signup')} disabled={loading}>
              <Text style={styles.signupLinkText}>Sign Up</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* Forgot Password Modal */}
      <ForgotPasswordModal
        isOpen={showForgotPasswordModal}
        onClose={() => setShowForgotPasswordModal(false)}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0f',
  },
  scrollContent: {
    flexGrow: 1,
    paddingVertical: 20,
    paddingHorizontal: 16,
  },
  logoContainer: {
    alignItems: 'center',
    marginTop: 40,
    marginBottom: 40,
  },
  logoText: {
    fontSize: 32,
    fontWeight: '800',
    color: '#d4ff3a',
    letterSpacing: 1.5,
  },
  formContainer: {
    backgroundColor: 'rgba(22, 23, 31, 0.95)',
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: '#f4f4f7',
    marginBottom: 24,
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: '#a1a1b0',
    textTransform: 'uppercase',
    marginBottom: 6,
    letterSpacing: 0.5,
  },
  input: {
    backgroundColor: 'rgba(10, 14, 26, 0.6)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: '#f4f4f7',
    fontSize: 14,
  },
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(10, 14, 26, 0.6)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  inputPassword: {
    flex: 1,
    paddingVertical: 12,
    color: '#f4f4f7',
    fontSize: 14,
  },
  loginBtn: {
    backgroundColor: '#d4ff3a',
    borderRadius: 999,
    paddingVertical: 12,
    paddingHorizontal: 20,
    marginTop: 8,
    marginBottom: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginBtnText: {
    color: '#0a0a0f',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  disabledBtn: {
    opacity: 0.6,
  },
  footer: {
    alignItems: 'center',
  },
  forgotPasswordText: {
    color: '#d4ff3a',
    fontSize: 14,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  otpLabel: {
    color: '#a1a1b0',
    fontSize: 14,
    marginBottom: 16,
    textAlign: 'center',
  },
  otpActions: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  backBtn: {
    backgroundColor: 'rgba(22, 23, 31, 0.6)',
    borderRadius: 999,
    paddingVertical: 12,
    paddingHorizontal: 20,
    marginTop: 8,
    marginBottom: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtnText: {
    color: '#a1a1b0',
    fontSize: 14,
    fontWeight: '700',
  },
  signupLink: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  signupText: {
    color: '#a1a1b0',
    fontSize: 14,
  },
  signupLinkText: {
    color: '#d4ff3a',
    fontWeight: '700',
    fontSize: 14,
  },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(10, 10, 15, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalContent: {
    backgroundColor: '#16171f',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    width: '100%',
    maxWidth: 420,
    maxHeight: '80%',
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#f4f4f7',
  },
  modalForm: {
    flex: 1,
  },
  successMessage: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  successText: {
    color: '#86efac',
    fontSize: 14,
    fontWeight: '500',
  },
  errorMessage: {
    backgroundColor: 'rgba(255, 51, 85, 0.15)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 51, 85, 0.3)',
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  errorText: {
    color: '#fca5a5',
    fontSize: 14,
    fontWeight: '500',
  },
  stepInfo: {
    color: '#a1a1b0',
    fontSize: 13,
    marginBottom: 16,
    textAlign: 'center',
  },
  otpHint: {
    color: '#6b6c7a',
    fontSize: 12,
    marginTop: 6,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 16,
  },
  cancelBtn: {
    flex: 1,
    backgroundColor: '#1c1d27',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    color: '#a1a1b0',
    fontWeight: '700',
    fontSize: 14,
  },
  submitBtn: {
    flex: 1,
    backgroundColor: '#d4ff3a',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtnText: {
    color: '#0a0a0f',
    fontWeight: '700',
    fontSize: 14,
  },
});
