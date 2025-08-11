import React, { useState } from 'react';
import { View, Text, StyleSheet, Alert } from 'react-native';
import { Button, Card, Input } from '../components';
import FirebaseAuthService from '../services/FirebaseAuthService';

const AuthTestScreen = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const testEmailAuth = async () => {
    if (!email.trim()) {
      Alert.alert('Error', 'Please enter an email address');
      return;
    }

    setLoading(true);
    try {
      const result = await FirebaseAuthService.sendEmailOTP(email);
      
      if (result.success) {
        // Check if it's a fallback (email service failed)
        if (result.fallbackOTP) {
          Alert.alert(
            'Email Service Issue 📧',
            result.message,
            [
              {
                text: 'Enter OTP',
                onPress: () => promptForOTP(email)
              }
            ]
          );
        } else {
          // Real email sent successfully
          Alert.alert(
            'Email Sent! 📧',
            result.message,
            [
              {
                text: 'Enter OTP',
                onPress: () => promptForOTP(email)
              }
            ]
          );
        }
      } else {
        Alert.alert('Error', result.error || 'Failed to send OTP');
      }
    } catch (error) {
      Alert.alert('Error', 'Something went wrong: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const promptForOTP = (email) => {
    Alert.prompt(
      'Enter OTP',
      `Enter the 6-digit code sent to ${email}`,
      [
        {
          text: 'Cancel',
          style: 'cancel'
        },
        {
          text: 'Verify',
          onPress: (otp) => verifyOTP(email, otp)
        }
      ],
      'plain-text',
      '',
      'numeric'
    );
  };

  const verifyOTP = async (email, otp) => {
    if (!otp || otp.length !== 6) {
      Alert.alert('Error', 'Please enter a valid 6-digit OTP');
      return;
    }

    setLoading(true);
    try {
      const result = await FirebaseAuthService.verifyEmailOTP(email, otp);
      
      if (result.success) {
        Alert.alert(
          'Success! 🎉',
          'Email verified successfully! Account created.',
          [{ text: 'OK' }]
        );
      } else {
        Alert.alert('Error', result.error || 'Invalid OTP');
      }
    } catch (error) {
      Alert.alert('Error', 'Verification failed: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const testSocialAuth = async (provider) => {
    setLoading(true);
    try {
      let result;
      if (provider === 'Google') {
        result = await FirebaseAuthService.signInWithGoogle();
      } else if (provider === 'Apple') {
        result = await FirebaseAuthService.signInWithApple();
      }

      Alert.alert(
        provider + ' Test',
        result.success ? 'Success!' : result.error,
        [{ text: 'OK' }]
      );
    } catch (error) {
      Alert.alert('Error', error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Card style={styles.card}>
        <Text style={styles.title}>🔥 Firebase Auth Test</Text>
        <Text style={styles.subtitle}>Test the authentication system</Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Email OTP Authentication</Text>
          <Input
            value={email}
            onChangeText={setEmail}
            placeholder="Enter your email"
            keyboardType="email-address"
            autoCapitalize="none"
            style={styles.input}
          />
          <Button
            title={loading ? "Sending..." : "Send OTP Code"}
            onPress={testEmailAuth}
            disabled={loading}
            style={styles.button}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Social Authentication</Text>
          <Button
            title="Test Google Sign-In"
            onPress={() => testSocialAuth('Google')}
            disabled={loading}
            style={[styles.button, styles.googleButton]}
          />
          <Button
            title="Test Apple Sign-In"
            onPress={() => testSocialAuth('Apple')}
            disabled={loading}
            style={[styles.button, styles.appleButton]}
          />
        </View>

        <Button
          title="← Back to Sign Up"
          variant="outline"
          onPress={() => navigation.navigate('signup')}
          style={styles.backButton}
        />
      </Card>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    padding: 20,
    justifyContent: 'center',
  },
  card: {
    padding: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 32,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 16,
  },
  input: {
    marginBottom: 16,
  },
  button: {
    marginBottom: 12,
  },
  googleButton: {
    backgroundColor: '#4285F4',
    borderColor: '#4285F4',
  },
  appleButton: {
    backgroundColor: '#000000',
    borderColor: '#000000',
  },
  backButton: {
    marginTop: 16,
  },
});

export default AuthTestScreen;
