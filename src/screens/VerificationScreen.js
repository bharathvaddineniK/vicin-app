import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, KeyboardAvoidingView, Platform, TouchableOpacity, TextInput } from 'react-native';
import { Button, Card } from '../components';

const VerificationScreen = ({ navigation, route }) => {
  const { email, phoneNumber, isSignUp = false, verificationType = 'email', testOTP, confirmation } = route.params || {};
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [timeLeft, setTimeLeft] = useState(300); // 5 minutes
  const inputRefs = useRef([]);

  useEffect(() => {
    // Start countdown timer
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const handleCodeChange = (value, index) => {
    // Only allow numbers
    if (!/^\d*$/.test(value)) return;

    const newCode = [...code];
    newCode[index] = value;
    setCode(newCode);

    // Auto-focus next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto-verify when all digits are entered
    if (newCode.every(digit => digit !== '') && newCode.join('').length === 6) {
      handleVerify(newCode.join(''));
    }
  };

  const handleKeyPress = (e, index) => {
    if (e.nativeEvent.key === 'Backspace' && !code[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async (verificationCode = null) => {
    const codeToVerify = verificationCode || code.join('');
    
    if (codeToVerify.length !== 6) {
      Alert.alert('Invalid Code', 'Please enter the complete 6-digit verification code.');
      return;
    }

    setLoading(true);

    try {
      if (verificationType === 'email' && email) {
        // Use Firebase OTP verification
        const FirebaseAuthService = require('../services/FirebaseAuthService').default;
        const result = await FirebaseAuthService.verifyEmailOTP(email, codeToVerify);
        
        if (result.success) {
          if (isSignUp) {
            // For signup, check if we need user details
            if (result.requiresUserDetails) {
              // Navigate to profile setup to collect user details
              Alert.alert(
                'Email Verified! ✅',
                'Your email has been verified. Now let\'s complete your profile!',
                [
                  {
                    text: 'Continue',
                    onPress: () => {
                      navigation.navigate('profile-setup', { 
                        email: email,
                        isSignUp: true,
                        verificationType: 'email'
                      });
                    }
                  }
                ]
              );
            } else {
              // Account created successfully
              Alert.alert(
                'Account Created! 🎉',
                'Your email has been verified and account created successfully!',
                [
                  {
                    text: 'Continue',
                    onPress: () => {
                      navigation.reset({
                        index: 0,
                        routes: [{ name: 'login' }],
                      });
                    }
                  }
                ]
              );
            }
          } else {
            // Login flow - check if profile completion is needed
            if (result.requiresUserDetails) {
              Alert.alert(
                'Complete Your Profile',
                result.message || 'Please complete your profile setup with username, age, and gender to continue.',
                [
                  {
                    text: 'Complete Profile',
                    onPress: () => {
                      navigation.navigate('profile-setup', {
                        email: email,
                        isSignUp: false, // This is a login flow
                        verificationType: 'email',
                        existingProfile: result.profile
                      });
                    }
                  }
                ]
              );
            } else {
              // Login flow - profile is complete
              Alert.alert(
                'Welcome Back! 🎉',
                'You have been successfully signed in.',
                [
                  {
                    text: 'Continue',
                    onPress: () => {
                      navigation.reset({
                        index: 0,
                        routes: [{ name: 'login' }],
                      });
                    }
                  }
                ]
              );
            }
          }
        } else {
          Alert.alert('Verification Failed', result.error || 'Invalid verification code. Please try again.');
          setCode(['', '', '', '', '', '']);
          inputRefs.current[0]?.focus();
        }
      } else if (phoneNumber) {
        // Phone verification using custom OTP system
        const FirebaseAuthService = require('../services/FirebaseAuthService').default;
        
        console.log(`🔄 Verifying phone OTP for: ${phoneNumber} with code: ${codeToVerify}`);
        // Pass null for userDetails to trigger account creation immediately
        const result = await FirebaseAuthService.verifyPhoneOTP(phoneNumber, codeToVerify, null);
        
        if (result.success) {
          if (result.requiresUserDetails) {
            if (isSignUp || result.flow === 'signup') {
              // For signup, redirect to profile setup
              Alert.alert(
                'Phone Verified! ✅',
                'Your phone number has been verified successfully. Let\'s set up your profile with a username, age, and gender.',
                [
                  {
                    text: 'Continue',
                    onPress: () => {
                      navigation.navigate('profile-setup', {
                        phoneNumber: phoneNumber,
                        userId: result.user?.uid || `phone_${phoneNumber.replace(/\D/g, '')}`,
                        isSignUp: true,
                        verificationType: 'phone'
                      });
                    }
                  }
                ]
              );
            } else {
              // For login with incomplete profile
              Alert.alert(
                'Complete Your Profile',
                result.message || 'Please complete your profile setup with username, age, and gender to continue.',
                [
                  {
                    text: 'Complete Profile',
                    onPress: () => {
                      navigation.navigate('profile-setup', {
                        phoneNumber: phoneNumber,
                        isSignUp: false, // This is a login flow
                        verificationType: 'phone',
                        existingProfile: result.profile
                      });
                    }
                  }
                ]
              );
            }
          } else {
            // For login, user is already authenticated with complete profile
            Alert.alert(
              'Welcome Back! 🎉',
              'You have been successfully signed in.',
              [
                {
                  text: 'Continue',
                  onPress: () => {
                    navigation.reset({
                      index: 0,
                      routes: [{ name: 'login' }],
                    });
                  }
                }
              ]
            );
          }
        } else {
          console.error('❌ Phone verification failed:', result.error);
          Alert.alert('Verification Failed', result.error || 'Invalid verification code. Please try again.');
          setCode(['', '', '', '', '', '']);
          inputRefs.current[0]?.focus();
        }
      } else {
        // Fallback for testing - show test OTP hint
        if (testOTP && codeToVerify === testOTP) {
          Alert.alert(
            'Code Verified! ✅',
            'Test verification successful!',
            [
              {
                text: 'Continue',
                onPress: () => {
                  navigation.navigate('profile-setup', { 
                    email: email || 'test@example.com',
                    isSignUp: isSignUp
                  });
                }
              }
            ]
          );
        } else {
          Alert.alert(
            'Invalid Code', 
            testOTP ? `Expected: ${testOTP}, Got: ${codeToVerify}` : 'The verification code you entered is incorrect. Please try again.'
          );
          setCode(['', '', '', '', '', '']);
          inputRefs.current[0]?.focus();
        }
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to verify code. Please try again.');
      setCode(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    setResendLoading(true);
    
    try {
      // Simulate resending code
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Reset timer
      setTimeLeft(300);
      
      Alert.alert(
        'Code Resent! 📱',
        `A new verification code has been sent to ${email}. Please check your ${/^\+?[\d\s\-\(\)]+$/.test(email) ? 'phone' : 'email'}.`
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to resend code. Please try again.');
    } finally {
      setResendLoading(false);
    }
  };

  const handleChangeEmail = () => {
    navigation.goBack();
  };

  const isPhone = /^\+?[\d\s\-\(\)]+$/.test(email);

  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <View style={styles.iconContainer}>
            <Text style={styles.icon}>📱</Text>
          </View>
          <Text style={styles.title}>Enter Verification Code</Text>
          <Text style={styles.subtitle}>
            We've sent a 6-digit code to{'\n'}
            <Text style={styles.emailText}>{email}</Text>
          </Text>
        </View>

        <Card style={styles.formCard}>
          <Text style={styles.formTitle}>Verification Code</Text>
          <Text style={styles.formSubtitle}>
            Enter the code from your {isPhone ? 'text message' : 'email'}
          </Text>
          
          <View style={styles.codeContainer}>
            {code.map((digit, index) => (
              <TextInput
                key={index}
                ref={(ref) => inputRefs.current[index] = ref}
                style={[
                  styles.codeInput,
                  digit && styles.codeInputFilled,
                  loading && styles.codeInputDisabled
                ]}
                value={digit}
                onChangeText={(value) => handleCodeChange(value, index)}
                onKeyPress={(e) => handleKeyPress(e, index)}
                keyboardType="numeric"
                maxLength={1}
                textAlign="center"
                editable={!loading}
                selectTextOnFocus
              />
            ))}
          </View>

          <View style={styles.timerContainer}>
            <Text style={styles.timerText}>
              {timeLeft > 0 ? (
                `Code expires in ${formatTime(timeLeft)}`
              ) : (
                'Code has expired'
              )}
            </Text>
          </View>

          <Button
            title={loading ? "Verifying..." : "Verify Code"}
            onPress={() => handleVerify()}
            disabled={loading || code.some(digit => !digit)}
            style={styles.verifyButton}
          />
        </Card>

        <View style={styles.actionsContainer}>
          <Text style={styles.actionText}>Didn't receive the code?</Text>
          
          <TouchableOpacity
            style={styles.actionButton}
            onPress={handleResendCode}
            disabled={resendLoading || timeLeft > 255} // Allow resend after 45 seconds (300-45=255)
          >
            <Text style={[
              styles.actionButtonText,
              (resendLoading || timeLeft > 255) && styles.actionButtonTextDisabled
            ]}>
              {resendLoading ? "Resending..." : 
               timeLeft > 255 ? `Resend in ${Math.ceil((timeLeft - 255) / 1)}s` : "Resend Code"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={handleChangeEmail}
          >
            <Text style={styles.actionButtonText}>
              Use Different {isPhone ? 'Phone Number' : 'Email'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.helpContainer}>
          <Text style={styles.helpText}>
            Having trouble? Make sure to check your spam folder or try resending the code.
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  scrollContent: {
    flexGrow: 1,
    padding: 20,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  iconContainer: {
    width: 80,
    height: 80,
    backgroundColor: '#2E8B57',
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#000000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  icon: {
    fontSize: 32,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#2E8B57',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 22,
  },
  emailText: {
    fontWeight: '600',
    color: '#3B82F6',
  },
  formCard: {
    marginBottom: 24,
  },
  formTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
    textAlign: 'center',
  },
  formSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 20,
  },
  codeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
    paddingHorizontal: 8,
  },
  codeInput: {
    width: 45,
    height: 56,
    borderWidth: 2,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    fontSize: 24,
    fontWeight: '600',
    color: '#111827',
    backgroundColor: '#FFFFFF',
  },
  codeInputFilled: {
    borderColor: '#2E8B57',
    backgroundColor: '#F0FDF4',
  },
  codeInputDisabled: {
    backgroundColor: '#F3F4F6',
    color: '#9CA3AF',
  },
  timerContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  timerText: {
    fontSize: 14,
    color: '#6B7280',
  },
  verifyButton: {
    marginTop: 8,
    backgroundColor: '#3B82F6', // Force blue background
    borderColor: '#3B82F6',     // Force blue border
    borderWidth: 2,             // Make border more visible
  },
  actionsContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  actionText: {
    fontSize: 16,
    color: '#6B7280',
    marginBottom: 16,
    textAlign: 'center',
  },
  actionButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  actionButtonText: {
    fontSize: 16,
    color: '#3B82F6',
    fontWeight: '600',
    textAlign: 'center',
  },
  actionButtonTextDisabled: {
    color: '#9CA3AF',
  },
  helpContainer: {
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    padding: 16,
  },
  helpText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },
});

export default VerificationScreen;
