import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, KeyboardAvoidingView, Platform, TouchableOpacity } from 'react-native';
import { Button, Card, Input } from '../components';

const ProfileSetupScreen = ({ navigation, route }) => {
  const { email, phoneNumber, isSignUp = true, existingProfile = null } = route.params || {};
  const [loading, setLoading] = useState(false);
  const [username, setUsername] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('');
  const [errors, setErrors] = useState({});
  const [usernameChecking, setUsernameChecking] = useState(false);
  const [usernameAvailable, setUsernameAvailable] = useState(null);

  const genderOptions = [
    { value: 'male', label: 'Male', emoji: '👨' },
    { value: 'female', label: 'Female', emoji: '👩' },
    { value: 'non-binary', label: 'Non-binary', emoji: '🧑' },
    { value: 'prefer-not-to-say', label: 'Prefer not to say', emoji: '🤐' },
  ];


  const validateUsername = async (usernameValue) => {
    const newErrors = { ...errors };
    delete newErrors.username;

    if (!usernameValue.trim()) {
      newErrors.username = 'Username is required';
      setUsernameAvailable(null);
      setErrors(newErrors);
      return false;
    }

    // Username format validation
    if (usernameValue.length < 3) {
      newErrors.username = 'Username must be at least 3 characters';
      setUsernameAvailable(null);
      setErrors(newErrors);
      return false;
    }

    if (usernameValue.length > 20) {
      newErrors.username = 'Username must be less than 20 characters';
      setUsernameAvailable(null);
      setErrors(newErrors);
      return false;
    }

    if (!/^[a-zA-Z0-9_]+$/.test(usernameValue)) {
      newErrors.username = 'Username can only contain letters, numbers, and underscores';
      setUsernameAvailable(null);
      setErrors(newErrors);
      return false;
    }

    if (/^[0-9]/.test(usernameValue)) {
      newErrors.username = 'Username cannot start with a number';
      setUsernameAvailable(null);
      setErrors(newErrors);
      return false;
    }

    // Check availability using real Firebase service
    setUsernameChecking(true);
    try {
      const FirebaseAuthService = (await import('../services/FirebaseAuthService')).default;
      const isUnavailable = await FirebaseAuthService.checkUsernameExists(usernameValue);
      
      if (isUnavailable) {
        newErrors.username = 'This username is already taken';
        setUsernameAvailable(false);
      } else {
        setUsernameAvailable(true);
      }
    } catch (error) {
      console.error('Username check error:', error);
      newErrors.username = 'Unable to check username availability';
      setUsernameAvailable(null);
    } finally {
      setUsernameChecking(false);
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0 && usernameAvailable;
  };

  const handleUsernameChange = (value) => {
    setUsername(value);
    setUsernameAvailable(null);
    
    // Clear previous errors
    const newErrors = { ...errors };
    delete newErrors.username;
    setErrors(newErrors);

    // Debounce username validation
    if (value.trim()) {
      const timeoutId = setTimeout(() => {
        validateUsername(value);
      }, 500);
      
      // Store timeout ID to clear if needed
      return () => clearTimeout(timeoutId);
    }
  };

  const validateForm = () => {
    const newErrors = {};

    // Username validation - more flexible
    if (!username.trim()) {
      newErrors.username = 'Username is required';
    } else if (username.length < 3) {
      newErrors.username = 'Username must be at least 3 characters';
    } else if (username.length > 20) {
      newErrors.username = 'Username must be less than 20 characters';
    } else if (!/^[a-zA-Z0-9_]+$/.test(username)) {
      newErrors.username = 'Username can only contain letters, numbers, and underscores';
    } else if (/^[0-9]/.test(username)) {
      newErrors.username = 'Username cannot start with a number';
    } else if (usernameAvailable === false) {
      newErrors.username = 'Please choose a different username';
    }

    // Age validation
    if (!age.trim()) {
      newErrors.age = 'Age is required';
    } else {
      const ageNum = parseInt(age);
      if (isNaN(ageNum) || ageNum < 13) {
        newErrors.age = 'You must be at least 13 years old';
      } else if (ageNum > 120) {
        newErrors.age = 'Please enter a valid age';
      }
    }

    // Gender validation
    if (!gender) {
      newErrors.gender = 'Please select your gender';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleCompleteProfile = async () => {
    if (!validateForm()) return;

    setLoading(true);

    try {
      // Import the auth service
      const FirebaseAuthService = (await import('../services/FirebaseAuthService')).default;
      
      // Create user profile data
      const userDetails = {
        username: username,
        age: age,
        gender: gender,
        photoURL: '',
        verified: true
      };

      let result;
      
      if (phoneNumber) {
        // Phone signup flow - update existing incomplete profile
        result = await FirebaseAuthService.handlePhoneSignupFlow(phoneNumber, userDetails);
      } else if (email) {
        // Email flow - update existing incomplete profile
        result = await FirebaseAuthService.updateIncompleteProfile(email, userDetails);
      } else {
        throw new Error('No email or phone number provided');
      }
      
      if (result.success) {
        const welcomeMessage = isSignUp ? 'Welcome to Vicin! 🎉' : 'Profile Updated! ✅';
        const detailMessage = isSignUp 
          ? `Your account has been created successfully!\n\nUsername: @${username}\nAge: ${age}\nGender: ${genderOptions.find(g => g.value === gender)?.label}`
          : `Your profile has been updated successfully!\n\nUsername: @${username}\nAge: ${age}\nGender: ${genderOptions.find(g => g.value === gender)?.label}`;
        
        Alert.alert(
          welcomeMessage,
          detailMessage,
          [
            {
              text: 'Start Exploring',
              onPress: () => {
                console.log('Profile created/updated in Firestore:', result.profile);
                // Navigate to main app
                navigation.reset({
                  index: 0,
                  routes: [{ name: 'login' }], // For demo, go back to login
                });
              }
            }
          ]
        );
      } else {
        Alert.alert('Error', result.error || 'Failed to create profile. Please try again.');
      }
    } catch (error) {
      console.error('Profile creation error:', error);
      Alert.alert('Error', 'Failed to create profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getUsernameStatusIcon = () => {
    if (usernameChecking) return '⏳';
    if (usernameAvailable === true) return '✅';
    if (usernameAvailable === false) return '❌';
    return '';
  };

  const getUsernameStatusColor = () => {
    if (usernameAvailable === true) return '#22C55E';
    if (usernameAvailable === false) return '#EF4444';
    return '#6B7280';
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
          <View style={styles.iconContainer}>
            <Text style={styles.icon}>👤</Text>
          </View>
          <Text style={styles.title}>Complete Your Profile</Text>
          <Text style={styles.subtitle}>
            Tell us a bit about yourself to personalize your Vicin experience
          </Text>
        </View>

        <Card style={styles.formCard}>
          <Text style={styles.formTitle}>Profile Information</Text>
          <Text style={styles.formSubtitle}>
            This information helps your neighbors connect with you
          </Text>
          
          {/* Username Input */}
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Username</Text>
            <View style={styles.usernameContainer}>
              <Input
                value={username}
                onChangeText={handleUsernameChange}
                placeholder="Enter your username"
                autoCapitalize="none"
                autoCorrect={false}
                style={[
                  styles.input,
                  usernameAvailable === true && styles.inputSuccess,
                  usernameAvailable === false && styles.inputError
                ]}
                error={errors.username}
              />
              <View style={styles.usernameStatus}>
                <Text style={[styles.statusIcon, { color: getUsernameStatusColor() }]}>
                  {getUsernameStatusIcon()}
                </Text>
              </View>
            </View>
            {usernameAvailable === true && (
              <Text style={styles.successText}>✅ Username is available!</Text>
            )}
            <Text style={styles.usernameHint}>
              3-20 characters, letters, numbers, and underscores only
            </Text>
            
          </View>

          {/* Age Input */}
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Age</Text>
            <Input
              value={age}
              onChangeText={setAge}
              placeholder="Enter your age"
              keyboardType="numeric"
              maxLength={3}
              style={styles.input}
              error={errors.age}
            />
            <Text style={styles.inputHint}>
              You must be at least 13 years old to use Vicin
            </Text>
          </View>

          {/* Gender Selection */}
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Gender</Text>
            <View style={styles.genderContainer}>
              {genderOptions.map((option) => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.genderOption,
                    gender === option.value && styles.genderOptionSelected
                  ]}
                  onPress={() => setGender(option.value)}
                >
                  <Text style={styles.genderEmoji}>{option.emoji}</Text>
                  <Text style={[
                    styles.genderLabel,
                    gender === option.value && styles.genderLabelSelected
                  ]}>
                    {option.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            {errors.gender && <Text style={styles.errorText}>{errors.gender}</Text>}
          </View>

          <Button
            title={loading ? "Creating Profile..." : "Complete Profile"}
            onPress={handleCompleteProfile}
            disabled={loading || usernameChecking || !username.trim() || !age.trim() || !gender}
            style={styles.completeButton}
          />
        </Card>

        <View style={styles.privacyNote}>
          <Text style={styles.privacyText}>
            🔒 Your age and gender help us show you relevant local content. This information is private and won't be shared with other users unless you choose to include it in your posts.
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
    paddingTop: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  iconContainer: {
    width: 80,
    height: 80,
    backgroundColor: '#3B82F6',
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
    color: '#3B82F6',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 22,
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
  errorText: {
    fontSize: 12,
    color: '#EF4444',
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
  completeButton: {
    marginTop: 16,
    backgroundColor: '#3B82F6',
    borderColor: '#3B82F6',
    borderWidth: 2,
  },
  privacyNote: {
    backgroundColor: '#EBF4FF',
    borderRadius: 8,
    padding: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#3B82F6',
  },
  privacyText: {
    fontSize: 12,
    color: '#1E40AF',
    lineHeight: 16,
    textAlign: 'center',
  },
});

export default ProfileSetupScreen;
