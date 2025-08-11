import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert, Platform } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';

class BiometricAuthService {
  constructor() {
    this.isInitialized = false;
    this.biometryTypes = [];
    this.isAvailable = false;
    this.isEnrolled = false;
  }

  async initialize() {
    if (this.isInitialized) return;

    try {
      // Check if biometric authentication is available
      const isAvailable = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      const supportedTypes = await LocalAuthentication.supportedAuthenticationTypesAsync();
      const securityLevel = await LocalAuthentication.getEnrolledLevelAsync();
      
      this.isAvailable = isAvailable;
      this.isEnrolled = isEnrolled;
      this.biometryTypes = supportedTypes;
      this.isInitialized = true;
      
      console.log('BiometricAuth initialized:', {
        available: this.isAvailable,
        enrolled: this.isEnrolled,
        supportedTypes: this.biometryTypes,
        securityLevel: securityLevel,
        platform: Platform.OS,
        platformVersion: Platform.Version
      });

      // Log detailed biometric capabilities
      console.log('Detailed biometric info:', {
        hasHardware: isAvailable,
        isEnrolled: isEnrolled,
        supportedAuthTypes: supportedTypes.map(type => {
          switch(type) {
            case LocalAuthentication.AuthenticationType.FINGERPRINT:
              return 'FINGERPRINT';
            case LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION:
              return 'FACIAL_RECOGNITION';
            case LocalAuthentication.AuthenticationType.IRIS:
              return 'IRIS';
            default:
              return `UNKNOWN_${type}`;
          }
        }),
        securityLevel: securityLevel
      });
    } catch (error) {
      console.error('Failed to initialize biometric auth:', error);
      console.error('Error details:', {
        message: error.message,
        stack: error.stack,
        name: error.name
      });
      this.isAvailable = false;
      this.isEnrolled = false;
      this.biometryTypes = [];
      this.isInitialized = true;
    }
  }

  async isSupported() {
    await this.initialize();
    return this.isAvailable && this.isEnrolled;
  }

  getBiometryTypes() {
    return this.biometryTypes;
  }

  getBiometryDisplayName() {
    if (!this.isAvailable || !this.isEnrolled) {
      return 'Biometric Authentication';
    }

    // Check what types are available
    if (this.biometryTypes.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
      return 'Face ID';
    } else if (this.biometryTypes.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
      return Platform.OS === 'ios' ? 'Touch ID' : 'Fingerprint';
    } else if (this.biometryTypes.includes(LocalAuthentication.AuthenticationType.IRIS)) {
      return 'Iris Recognition';
    } else {
      return 'Biometric Authentication';
    }
  }

  getBiometryIcon() {
    if (!this.isAvailable || !this.isEnrolled) {
      return '🔐';
    }

    // Check what types are available
    if (this.biometryTypes.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
      return '🔓'; // Face ID
    } else if (this.biometryTypes.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
      return '👆'; // Touch ID / Fingerprint
    } else if (this.biometryTypes.includes(LocalAuthentication.AuthenticationType.IRIS)) {
      return '👁️'; // Iris
    } else {
      return '🔐';
    }
  }

  async createPasskey(email) {
    try {
      console.log('🔐 Starting passkey creation for:', email);
      
      await this.initialize();
      
      console.log('🔐 Biometric status check:', {
        isAvailable: this.isAvailable,
        isEnrolled: this.isEnrolled,
        biometryTypes: this.biometryTypes,
        platform: Platform.OS,
        platformVersion: Platform.Version
      });
      
      if (!this.isAvailable) {
        const error = 'Biometric authentication hardware not available on this device';
        console.error('🔐 Hardware not available:', error);
        throw new Error(error);
      }

      if (!this.isEnrolled) {
        const error = 'No biometric credentials are enrolled on this device';
        console.error('🔐 No biometrics enrolled:', error);
        throw new Error(error);
      }

      console.log('🔐 Attempting biometric authentication...');
      
      // Authenticate with biometrics to create passkey
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: `Set up ${this.getBiometryDisplayName()} for Vicin`,
        cancelLabel: 'Cancel',
        disableDeviceFallback: true, // Force biometric-only, no passcode fallback
      });

      console.log('🔐 Authentication result:', {
        success: result.success,
        error: result.error,
        warning: result.warning
      });

      if (result.success) {
        console.log('🔐 Authentication successful, generating passkey...');
        
        // Generate a unique key for this user
        const publicKey = this.generatePublicKey(email);
        
        console.log('🔐 Generated public key:', publicKey);
        
        // Store the passkey data
        const passkeyData = {
          publicKey: publicKey,
          createdAt: new Date().toISOString(),
          email,
          biometryTypes: this.biometryTypes,
          platform: Platform.OS,
          platformVersion: Platform.Version
        };
        
        console.log('🔐 Storing passkey data:', passkeyData);
        
        await AsyncStorage.setItem(`passkey_${email}`, JSON.stringify(passkeyData));

        console.log('🔐 Passkey created successfully for:', email, 'with', this.getBiometryDisplayName());
        return { success: true, publicKey: publicKey };
      } else {
        console.error('🔐 Authentication failed:', {
          error: result.error,
          warning: result.warning
        });
        
        const errorMessage = result.error === 'user_cancel' 
          ? 'Biometric setup was cancelled' 
          : `Biometric setup failed: ${result.error || 'Unknown error'}`;
        return { success: false, error: errorMessage };
      }
    } catch (error) {
      console.error('🔐 Failed to create passkey - Exception:', {
        message: error.message,
        stack: error.stack,
        name: error.name
      });
      return { success: false, error: error.message };
    }
  }

  async authenticateWithPasskey(email) {
    try {
      await this.initialize();
      
      if (!this.isAvailable) {
        throw new Error('Biometric authentication hardware not available on this device');
      }

      if (!this.isEnrolled) {
        throw new Error('No biometric credentials are enrolled on this device');
      }

      // Check if user has a passkey
      const passkeyData = await AsyncStorage.getItem(`passkey_${email}`);
      if (!passkeyData) {
        throw new Error('No passkey found for this email');
      }

      const { publicKey } = JSON.parse(passkeyData);

      // Perform biometric authentication
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: `Sign in to Vicin with ${this.getBiometryDisplayName()}`,
        cancelLabel: 'Cancel',
        disableDeviceFallback: true, // Force biometric-only, no passcode fallback
      });

      if (result.success) {
        // Generate a signature for this authentication
        const signature = this.generateSignature(email);
        
        console.log('Biometric authentication successful for:', email);
        return {
          success: true,
          signature: signature,
          publicKey: publicKey,
          biometryTypes: this.biometryTypes
        };
      } else {
        const errorMessage = result.error === 'user_cancel' 
          ? 'Biometric authentication was cancelled' 
          : 'Biometric authentication failed';
        return { success: false, error: errorMessage };
      }
    } catch (error) {
      console.error('Passkey authentication failed:', error);
      return { success: false, error: error.message };
    }
  }

  async hasPasskey(email) {
    try {
      const passkeyData = await AsyncStorage.getItem(`passkey_${email}`);
      return !!passkeyData;
    } catch (error) {
      console.error('Failed to check for passkey:', error);
      return false;
    }
  }

  async deletePasskey(email) {
    try {
      await AsyncStorage.removeItem(`passkey_${email}`);
      return { success: true };
    } catch (error) {
      console.error('Failed to delete passkey:', error);
      return { success: false, error: error.message };
    }
  }

  generatePublicKey(email) {
    // Generate a unique public key for this user
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 15);
    return `pk_${email.replace(/[^a-zA-Z0-9]/g, '')}_${timestamp}_${random}`;
  }

  generateSignature(email) {
    // Generate a signature for authentication
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 15);
    return `sig_${email.replace(/[^a-zA-Z0-9]/g, '')}_${timestamp}_${random}`;
  }

  async promptForBiometricPermission() {
    return new Promise((resolve) => {
      Alert.alert(
        'Enable Biometric Authentication',
        `Would you like to use ${this.getBiometryDisplayName()} for quick and secure sign-ins? This is more secure than passwords and much faster than magic links.`,
        [
          {
            text: 'Not Now',
            style: 'cancel',
            onPress: () => resolve(false)
          },
          {
            text: `Enable ${this.getBiometryDisplayName()}`,
            onPress: () => resolve(true)
          }
        ]
      );
    });
  }

  async setUserPreference(email, preference) {
    try {
      await AsyncStorage.setItem(`user_pref_${email}`, preference);
      console.log(`User preference set for ${email}: ${preference}`);
    } catch (error) {
      console.error('Failed to set user preference:', error);
    }
  }

  async getUserPreference(email) {
    try {
      const preference = await AsyncStorage.getItem(`user_pref_${email}`);
      return preference || 'code'; // Default to code if no preference set
    } catch (error) {
      console.error('Failed to get user preference:', error);
      return 'code';
    }
  }

  async getStoredEmails() {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const passkeyKeys = keys.filter(key => key.startsWith('passkey_'));
      const emails = [];
      
      for (const key of passkeyKeys) {
        const data = await AsyncStorage.getItem(key);
        if (data) {
          try {
            const { email } = JSON.parse(data);
            emails.push(email);
          } catch (parseError) {
            console.warn('Failed to parse passkey data for key:', key);
          }
        }
      }
      
      return emails;
    } catch (error) {
      console.error('Failed to get stored emails:', error);
      return [];
    }
  }

  // Helper method to check what type of biometrics are available
  async getBiometricCapabilities() {
    await this.initialize();
    
    return {
      isAvailable: this.isAvailable,
      isEnrolled: this.isEnrolled,
      biometryTypes: this.biometryTypes,
      displayName: this.getBiometryDisplayName(),
      icon: this.getBiometryIcon(),
      platform: Platform.OS
    };
  }

  // Check security level
  async getSecurityLevel() {
    try {
      const securityLevel = await LocalAuthentication.getEnrolledLevelAsync();
      return securityLevel;
    } catch (error) {
      console.error('Failed to get security level:', error);
      return LocalAuthentication.SecurityLevel.NONE;
    }
  }

  // Check if device supports biometric authentication
  async checkBiometricSupport() {
    await this.initialize();
    
    if (!this.isAvailable) {
      return {
        supported: false,
        reason: 'Biometric authentication hardware is not available on this device'
      };
    }

    if (!this.isEnrolled) {
      return {
        supported: false,
        reason: 'No biometric credentials are enrolled on this device. Please set up Face ID, Touch ID, or fingerprint in your device settings.'
      };
    }

    return {
      supported: true,
      types: this.biometryTypes,
      displayName: this.getBiometryDisplayName()
    };
  }

  // Debug function to test biometric authentication
  async testBiometricAuth() {
    try {
      console.log('🧪 Starting biometric test...');
      
      await this.initialize();
      
      console.log('🧪 Test - Initialization complete:', {
        isAvailable: this.isAvailable,
        isEnrolled: this.isEnrolled,
        biometryTypes: this.biometryTypes,
        platform: Platform.OS,
        platformVersion: Platform.Version
      });

      if (!this.isAvailable || !this.isEnrolled) {
        console.log('🧪 Test - Biometrics not available or not enrolled');
        return {
          success: false,
          error: 'Biometrics not available or not enrolled',
          details: {
            isAvailable: this.isAvailable,
            isEnrolled: this.isEnrolled
          }
        };
      }

      console.log('🧪 Test - Attempting authentication...');
      
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Test biometric authentication',
        cancelLabel: 'Cancel',
        disableDeviceFallback: true,
      });

      console.log('🧪 Test - Authentication result:', result);

      return {
        success: result.success,
        error: result.error,
        warning: result.warning,
        details: result
      };
    } catch (error) {
      console.error('🧪 Test - Exception during biometric test:', error);
      return {
        success: false,
        error: error.message,
        exception: {
          name: error.name,
          message: error.message,
          stack: error.stack
        }
      };
    }
  }
}

export default new BiometricAuthService();
