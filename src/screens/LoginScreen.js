import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, KeyboardAvoidingView, Platform, TouchableOpacity, Linking } from 'react-native';
import { Button, Card, Input } from '../components';
import FirebaseAuthService from '../services/FirebaseAuthService';
import BiometricAuth from '../services/BiometricAuth';

const LoginScreen = ({ navigation, route }) => {
  const [loading, setLoading] = useState(false);
  const [biometricSupported, setBiometricSupported] = useState(false);
  const [email, setEmail] = useState(route?.params?.email || '');
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(route?.params?.message || '');

  useEffect(() => {
    initializeBiometrics();
    checkForEmailLink();
  }, []);

  const initializeBiometrics = async () => {
    try {
      const supported = await BiometricAuth.isSupported();
      setBiometricSupported(supported);
      
      // Check if user has biometric credentials stored
      if (supported) {
        const credentials = await FirebaseAuthService.getBiometricCredentials();
        if (credentials.email) {
          setEmail(credentials.email);
        }
      }
    } catch (error) {
      console.error('Failed to initialize biometrics:', error);
    }
  };

  const checkForEmailLink = async () => {
    try {
      // No longer using email links - using OTP system instead
      // This function is kept for compatibility but does nothing
      console.log('Email link checking disabled - using OTP system');
    } catch (error) {
      console.error('Email link check error:', error);
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!email.trim()) {
      newErrors.email = 'Email or phone number is required';
    } else if (!/\S+@\S+\.\S+/.test(email) && !/^\+?[\d\s\-\(\)]+$/.test(email)) {
      newErrors.email = 'Please enter a valid email or phone number';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSignIn = async () => {
    if (!validateForm()) return;

    setLoading(true);

    try {
      // Check if user wants to use biometrics
      if (biometricSupported) {
        const credentials = await FirebaseAuthService.getBiometricCredentials();
        if (credentials.userId && credentials.email === email) {
          const biometricResult = await BiometricAuth.authenticate();
          if (biometricResult.success) {
            // User authenticated with biometrics, sign them in
            Alert.alert(
              'Welcome Back! 🎉',
              'You have been signed in successfully.',
              [
                {
                  text: 'Continue',
                  onPress: () => {
                    // Navigate to main app or profile check
                    navigation.navigate('profile-setup', {
                      email: credentials.email,
                      userId: credentials.userId,
                      returning: true
                    });
                  }
                }
              ]
            );
            return;
          }
        }
      }

      // Fallback to email/phone authentication
      await signInWithEmailOrPhone();
    } catch (error) {
      console.error('Sign in error:', error);
      Alert.alert('Error', 'Failed to sign in. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const signInWithEmailOrPhone = async () => {
    const isEmail = /\S+@\S+\.\S+/.test(email);
    
    if (isEmail) {
      // Send LOGIN email OTP (not signup)
      const result = await FirebaseAuthService.sendLoginOTP(email);
      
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
                    isSignUp: false,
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
                    isSignUp: false,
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
      // Send phone LOGIN verification (not signup)
      const result = await FirebaseAuthService.sendPhoneLoginOTP(email);
      
      if (result.success) {
        navigation.navigate('verification', {
          phoneNumber: email,
          confirmation: result.confirmation,
          isSignUp: false,
          verificationType: 'phone'
        });
      } else {
        Alert.alert('Error', result.error || 'Failed to send verification code. Please try again.');
      }
    }
  };

  const handleSocialSignIn = async (provider) => {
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
          'Welcome Back! 🎉',
          `You have been signed in with ${provider}.`,
          [
            {
              text: 'Continue',
              onPress: () => {
                // Check if profile is complete
                navigation.navigate('profile-setup', {
                  email: result.user.email,
                  userId: result.user.uid,
                  provider: provider.toLowerCase(),
                  returning: true
                });
              }
            }
          ]
        );
      } else {
        Alert.alert('Sign In Failed', result.error || `Failed to sign in with ${provider}. Please try again.`);
      }
    } catch (error) {
      console.error(`${provider} sign in error:`, error);
      Alert.alert('Error', `Failed to sign in with ${provider}. Please try again.`);
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = () => {
    navigation.navigate('signup');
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
          <Text style={styles.title}>Welcome Back</Text>
          <Text style={styles.subtitle}>Sign in to your Vicin account</Text>
          {message ? <Text style={styles.message}>{message}</Text> : null}
        </View>

        <Card style={styles.formCard}>
          <Text style={styles.formTitle}>Sign In</Text>
          <Text style={styles.formSubtitle}>
            Enter your email or phone number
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

          <Button
            title={loading ? "Signing In..." : "Sign In"}
            onPress={handleSignIn}
            disabled={loading}
            style={styles.signInButton}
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
              onPress={() => handleSocialSignIn('Apple')}
              disabled={loading}
            >
              <Text style={styles.appleLogo}>🍎</Text>
              <Text style={[styles.socialButtonText, styles.appleButtonText]}>Apple</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.socialButton, styles.googleButton]}
              onPress={() => handleSocialSignIn('Google')}
              disabled={loading}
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
          <Text style={styles.footerText}>Don't have an account?</Text>
          <Button
            title="Sign Up"
            variant="outline"
            onPress={handleSignUp}
            style={styles.signUpButton}
          />
        </View>

        {biometricSupported && (
          <View style={styles.securityNote}>
            <Text style={styles.securityText}>
              {BiometricAuth.getBiometryIcon()} {BiometricAuth.getBiometryDisplayName()} authentication available for quick sign-in.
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
  message: {
    fontSize: 14,
    color: '#3B82F6',
    textAlign: 'center',
    marginTop: 8,
    fontStyle: 'italic',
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
    marginBottom: 24,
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
  errorText: {
    fontSize: 12,
    color: '#EF4444',
    marginTop: 4,
  },
  signInButton: {
    backgroundColor: '#2E8B57',
    borderColor: '#2E8B57',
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
  signUpButton: {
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
  },
});

export default LoginScreen;
