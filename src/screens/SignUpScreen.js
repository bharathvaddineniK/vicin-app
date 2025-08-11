import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, KeyboardAvoidingView, Platform, TouchableOpacity } from 'react-native';
import { Button, Card, Input } from '../components';
import BiometricAuth from '../services/BiometricAuth';
import ProfileService from '../services/ProfileService';
import FirebaseAuthService from '../services/FirebaseAuthService';

const SignUpScreen = ({ navigation }) => {
  const [loading, setLoading] = useState(false);
  const [biometricSupported, setBiometricSupported] = useState(false);
  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState({});
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  useEffect(() => {
    initializeBiometrics();
  }, []);

  const initializeBiometrics = async () => {
    try {
      const supported = await BiometricAuth.isSupported();
      setBiometricSupported(supported);
    } catch (error) {
      console.error('Failed to initialize biometrics:', error);
    }
  };

  const validateForm = () => {
    const newErrors = {};

    // Email/Phone validation
    if (!email.trim()) {
      newErrors.email = 'Email or phone number is required';
    } else if (!/\S+@\S+\.\S+/.test(email) && !/^\+?[\d\s\-\(\)]+$/.test(email)) {
      newErrors.email = 'Please enter a valid email or phone number';
    }

    // Terms validation
    if (!agreedToTerms) {
      newErrors.terms = 'Please agree to the Terms of Service and Privacy Policy';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleGetStarted = async () => {
    if (!validateForm()) return;

    setLoading(true);

    try {
      // Check if biometrics are supported and ask user preference
      if (biometricSupported) {
        const wantsPasskey = await promptPasskeyPreference();
        
        if (wantsPasskey) {
          await setupWithPasskey();
        } else {
          await setupWithCode();
        }
      } else {
        // No biometrics available, use code method
        await setupWithCode();
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to create account. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const promptPasskeyPreference = () => {
    return new Promise((resolve) => {
      Alert.alert(
        'Choose Your Sign-In Method',
        `Would you like to use ${BiometricAuth.getBiometryDisplayName()} for instant sign-ins? This is more secure and faster than codes.\n\nIf you choose "Not Now", we'll send you a verification code instead.`,
        [
          {
            text: 'Not Now',
            style: 'cancel',
            onPress: () => resolve(false)
          },
          {
            text: `Use ${BiometricAuth.getBiometryDisplayName()}`,
            onPress: () => resolve(true)
          }
        ]
      );
    });
  };

  const setupWithPasskey = async () => {
    try {
      // Create the passkey
      const result = await BiometricAuth.createPasskey(email);
      
      if (result.success) {
        // Store user preference for passkey
        await BiometricAuth.setUserPreference(email, 'passkey');
        
        // Mark account as created
        await ProfileService.markAccountCreated(email, true);
        
        Alert.alert(
          'Account Created! 🎉',
          `Your account has been created with ${BiometricAuth.getBiometryDisplayName()} authentication. Now let's complete your profile!`,
          [
            {
              text: 'Continue',
              onPress: () => {
                console.log('Account created with passkey for:', email);
                // Navigate to profile setup, not login
                navigation.navigate('profile-setup', { email, hasPasskey: true });
              }
            }
          ]
        );
      } else {
        // If passkey creation fails, fall back to code
        Alert.alert(
          'Passkey Setup Failed',
          'Unable to set up biometric authentication. We\'ll send you a verification code instead.',
          [
            {
              text: 'Continue',
              onPress: () => setupWithCode()
            }
          ]
        );
      }
    } catch (error) {
      console.error('Passkey setup failed:', error);
      await setupWithCode();
    }
  };

  const setupWithCode = async () => {
    try {
      // Determine if it's email or phone
      const isEmail = /\S+@\S+\.\S+/.test(email);
      
      if (isEmail) {
        // Use OTP email authentication
        const result = await FirebaseAuthService.sendEmailOTP(email);
        
        if (result.success) {
          // Check if it's a fallback (email service failed)
          if (result.fallbackOTP) {
            Alert.alert(
              'Email Service Issue 📧',
              result.message,
              [
                {
                  text: 'Enter Code',
                  onPress: () => {
                    navigation.navigate('verification', {
                      email: email,
                      isSignUp: true,
                      verificationType: 'email'
                    });
                  }
                }
              ]
            );
          } else {
            // Real email sent successfully
            Alert.alert(
              'Check Your Email! 📧',
              result.message,
              [
                {
                  text: 'Enter Code',
                  onPress: () => {
                    navigation.navigate('verification', {
                      email: email,
                      isSignUp: true,
                      verificationType: 'email'
                    });
                  }
                }
              ]
            );
          }
        } else {
          Alert.alert('Error', result.error || 'Failed to send verification code. Please try again.');
        }
      } else {
        // Use phone signup OTP
        const result = await FirebaseAuthService.sendPhoneSignupOTP(email);
        
        if (result.success) {
          // Check if it's a fallback (SMS service failed)
          if (result.fallbackOTP) {
            Alert.alert(
              'SMS Service Issue 📱',
              result.message,
              [
                {
                  text: 'Enter Code',
                  onPress: () => {
                    navigation.navigate('verification', {
                      phoneNumber: email,
                      isSignUp: true,
                      verificationType: 'phone'
                    });
                  }
                }
              ]
            );
          } else {
            // Real SMS sent successfully
            Alert.alert(
              'Check Your Messages! 📱',
              result.message,
              [
                {
                  text: 'Enter Code',
                  onPress: () => {
                    navigation.navigate('verification', {
                      phoneNumber: email,
                      isSignUp: true,
                      verificationType: 'phone'
                    });
                  }
                }
              ]
            );
          }
        } else {
          Alert.alert('Error', result.error || 'Failed to send verification code. Please try again.');
        }
      }
    } catch (error) {
      console.error('Setup with code error:', error);
      Alert.alert('Error', 'Failed to send verification. Please try again.');
    }
  };

  const handleSocialSignUp = async (provider) => {
    if (!agreedToTerms) {
      Alert.alert('Terms Required', `Please agree to the Terms of Service and Privacy Policy to continue with ${provider} sign up.`);
      return;
    }
    
    setLoading(true);
    
    try {
      let result;
      
      if (provider === 'Google') {
        result = await FirebaseAuthService.signInWithGoogle();
      } else if (provider === 'Apple') {
        result = await FirebaseAuthService.signInWithApple();
      }
      
      if (result.success) {
        // Store biometric credentials if supported
        if (biometricSupported) {
          await FirebaseAuthService.storeBiometricCredentials(result.user.uid, result.user.email);
        }
        
        Alert.alert(
          'Account Created! 🎉',
          `Welcome to Vicin! Your account has been created with ${provider}. Let's complete your profile.`,
          [
            {
              text: 'Continue',
              onPress: () => {
                navigation.navigate('profile-setup', { 
                  email: result.user.email,
                  userId: result.user.uid,
                  provider: provider.toLowerCase()
                });
              }
            }
          ]
        );
      } else {
        Alert.alert('Sign Up Failed', result.error || `Failed to sign up with ${provider}. Please try again.`);
      }
    } catch (error) {
      console.error(`${provider} sign up error:`, error);
      Alert.alert('Error', `Failed to sign up with ${provider}. Please try again.`);
    } finally {
      setLoading(false);
    }
  };


  const handleSignIn = () => {
    navigation.navigate('login');
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.logo}>
            <View style={styles.logoIcon}>
              <View style={styles.mapPin}>
                <View style={styles.pinCenter} />
              </View>
              <View style={styles.communityFigures}>
                <View style={[styles.figure, styles.figure1]} />
                <View style={[styles.figure, styles.figure2]} />
                <View style={[styles.figure, styles.figure3]} />
              </View>
            </View>
          </View>
          <Text style={styles.title}>Join Vicin</Text>
          <Text style={styles.subtitle}>Discover what's happening in your neighborhood</Text>
        </View>

        <Card style={styles.formCard}>
          <Text style={styles.formTitle}>Create Your Account</Text>
          <Text style={styles.formSubtitle}>
            Enter your email or phone number to get started
          </Text>
          
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Email or Phone Number</Text>
            <Input
              value={email}
              onChangeText={setEmail}
              placeholder="Enter email or phone number"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.input}
              error={errors.email}
            />
          </View>


          <TouchableOpacity 
            style={styles.checkboxContainer}
            onPress={() => setAgreedToTerms(!agreedToTerms)}
          >
            <View style={[styles.checkbox, agreedToTerms && styles.checkboxChecked]}>
              {agreedToTerms && <Text style={styles.checkmark}>✓</Text>}
            </View>
            <View style={styles.checkboxTextContainer}>
              <Text style={styles.checkboxText}>
                I agree to the{' '}
              </Text>
              <TouchableOpacity onPress={() => Alert.alert('Terms of Service', 'Terms of Service:\n\n1. Use the app respectfully\n2. No spam or inappropriate content\n3. Respect your neighbors\n4. Keep posts relevant to your local area\n5. Report any issues to support\n\nLast updated: January 2025')}>
                <Text style={styles.linkText}>Terms of Service</Text>
              </TouchableOpacity>
              <Text style={styles.checkboxText}> and </Text>
              <TouchableOpacity onPress={() => Alert.alert('Privacy Policy', 'Privacy Policy:\n\n• We collect location data to show local posts\n• Your email is used for account management\n• We do not sell your personal information\n• Posts are visible to users within 5 miles\n• You can delete your account anytime\n• We use secure passwordless authentication\n\nLast updated: January 2025')}>
                <Text style={styles.linkText}>Privacy Policy</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
          {errors.terms && <Text style={styles.errorText}>{errors.terms}</Text>}

          <Button
            title={loading ? "Creating Account..." : "Get Started"}
            onPress={handleGetStarted}
            disabled={loading}
            style={styles.getStartedButton}
          />
        </Card>

        <View style={styles.socialSection}>
          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>or continue with</Text>
            <View style={styles.dividerLine} />
          </View>

          <View style={styles.socialButtons}>
            <TouchableOpacity 
              style={[styles.socialButton, styles.appleButton]}
              onPress={() => handleSocialSignUp('Apple')}
            >
              <Text style={styles.appleLogo}>🍎</Text>
              <Text style={[styles.socialButtonText, styles.appleButtonText]}>Apple</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.socialButton, styles.googleButton]}
              onPress={() => handleSocialSignUp('Google')}
            >
              <View style={styles.googleLogoContainer}>
                <Text style={styles.googleG}>G</Text>
              </View>
              <Text style={[styles.socialButtonText, styles.googleButtonText]}>Google</Text>
            </TouchableOpacity>
          </View>

          <Button
            title="👤 Continue as Guest"
            variant="ghost"
            onPress={() => Alert.alert('Guest Mode', 'Browse your neighborhood without an account')}
            style={styles.guestButton}
          />
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Already have an account?</Text>
          <Button
            title="Sign In"
            variant="outline"
            onPress={handleSignIn}
            style={styles.signInButton}
          />
        </View>

        {biometricSupported && (
          <View style={styles.securityNote}>
            <Text style={styles.securityText}>
              {BiometricAuth.getBiometryIcon()} {BiometricAuth.getBiometryDisplayName()} authentication available for enhanced security and convenience.
            </Text>
          </View>
        )}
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
    paddingTop: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  logo: {
    marginBottom: 16,
  },
  logoIcon: {
    width: 80,
    height: 80,
    backgroundColor: '#2E8B57',
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    shadowColor: '#000000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  mapPin: {
    width: 24,
    height: 30,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pinCenter: {
    width: 8,
    height: 8,
    backgroundColor: '#FF7F50',
    borderRadius: 4,
  },
  communityFigures: {
    position: 'absolute',
    width: 60,
    height: 60,
  },
  figure: {
    width: 8,
    height: 8,
    backgroundColor: '#FF7F50',
    borderRadius: 4,
    position: 'absolute',
  },
  figure1: {
    top: 8,
    left: 26,
  },
  figure2: {
    bottom: 12,
    left: 12,
  },
  figure3: {
    bottom: 12,
    right: 12,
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
    marginBottom: 24,
    lineHeight: 20,
  },
  inputContainer: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  input: {
    marginBottom: 0,
  },
  inputSuccess: {
    borderColor: '#22C55E',
    backgroundColor: '#F0FDF4',
  },
  inputError: {
    borderColor: '#EF4444',
    backgroundColor: '#FEF2F2',
  },
  usernameContainer: {
    position: 'relative',
  },
  usernameStatus: {
    position: 'absolute',
    right: 12,
    top: 12,
    height: 24,
    width: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusIcon: {
    fontSize: 16,
  },
  successText: {
    fontSize: 12,
    color: '#22C55E',
    marginTop: 4,
  },
  usernameHint: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
  },
  inputHint: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
  },
  genderContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  genderOption: {
    flex: 1,
    minWidth: '45%',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  genderOptionSelected: {
    borderColor: '#3B82F6',
    backgroundColor: '#EBF4FF',
  },
  genderEmoji: {
    fontSize: 20,
    marginRight: 8,
  },
  genderLabel: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  genderLabelSelected: {
    color: '#3B82F6',
    fontWeight: '600',
  },
  errorText: {
    fontSize: 12,
    color: '#EF4444',
    marginTop: 4,
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 24,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderWidth: 2,
    borderColor: '#D1D5DB',
    borderRadius: 4,
    marginRight: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  checkboxChecked: {
    backgroundColor: '#3B82F6',
    borderColor: '#3B82F6',
  },
  checkmark: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  checkboxTextContainer: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  checkboxText: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
  linkText: {
    fontSize: 14,
    color: '#3B82F6',
    textDecorationLine: 'underline',
    lineHeight: 20,
  },
  getStartedButton: {
    marginTop: 8,
    backgroundColor: '#3B82F6', // Force blue background
    borderColor: '#3B82F6',     // Force blue border
    borderWidth: 2,             // Make border more visible
  },
  socialSection: {
    marginBottom: 24,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E5E7EB',
  },
  dividerText: {
    marginHorizontal: 16,
    fontSize: 14,
    color: '#6B7280',
  },
  socialButtons: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  socialButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    gap: 8,
  },
  appleButton: {
    backgroundColor: '#000000',
    borderColor: '#000000',
  },
  googleButton: {
    backgroundColor: '#FFFFFF',
    borderColor: '#D1D5DB',
  },
  appleLogo: {
    fontSize: 18,
    color: '#FFFFFF',
    width: 20,
    height: 20,
    textAlign: 'center',
    lineHeight: 20,
  },
  googleLogoContainer: {
    width: 20,
    height: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  googleG: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#4285F4',
    textAlign: 'center',
  },
  socialButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  appleButtonText: {
    color: '#FFFFFF',
  },
  googleButtonText: {
    color: '#374151',
  },
  guestButton: {
    alignSelf: 'center',
  },
  footer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  footerText: {
    fontSize: 16,
    color: '#6B7280',
    marginBottom: 16,
  },
  signInButton: {
    minWidth: 200,
  },
  securityNote: {
    backgroundColor: '#F0FDF4',
    borderRadius: 8,
    padding: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#22C55E',
  },
  securityText: {
    fontSize: 12,
    color: '#15803D',
    lineHeight: 16,
    textAlign: 'center',
    marginBottom: 12,
  },
  debugButton: {
    backgroundColor: '#3B82F6',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    alignSelf: 'center',
  },
  debugButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  testSection: {
    alignItems: 'center',
    marginBottom: 20,
  },
  firebaseTestButton: {
    backgroundColor: '#FF6B35',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    shadowColor: '#000000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  firebaseTestButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
});

export default SignUpScreen;
