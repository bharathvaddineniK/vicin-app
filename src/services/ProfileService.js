import AsyncStorage from '@react-native-async-storage/async-storage';

class ProfileService {
  // Check if user has completed their profile
  async isProfileComplete(email) {
    try {
      const profileData = await AsyncStorage.getItem(`profile_${email}`);
      if (!profileData) return false;
      
      const profile = JSON.parse(profileData);
      return !!(profile.username && profile.age && profile.gender);
    } catch (error) {
      console.error('Failed to check profile completion:', error);
      return false;
    }
  }

  // Save profile data
  async saveProfile(email, profileData) {
    try {
      const profile = {
        email,
        ...profileData,
        completedAt: new Date().toISOString(),
        isComplete: true
      };
      
      await AsyncStorage.setItem(`profile_${email}`, JSON.stringify(profile));
      console.log('Profile saved for:', email);
      return { success: true };
    } catch (error) {
      console.error('Failed to save profile:', error);
      return { success: false, error: error.message };
    }
  }

  // Save partial profile data (for abandonment recovery)
  async savePartialProfile(email, partialData) {
    try {
      const existingData = await this.getProfile(email);
      const profile = {
        email,
        ...existingData,
        ...partialData,
        lastUpdated: new Date().toISOString(),
        isComplete: false
      };
      
      await AsyncStorage.setItem(`profile_${email}`, JSON.stringify(profile));
      console.log('Partial profile saved for:', email);
      return { success: true };
    } catch (error) {
      console.error('Failed to save partial profile:', error);
      return { success: false, error: error.message };
    }
  }

  // Get profile data
  async getProfile(email) {
    try {
      const profileData = await AsyncStorage.getItem(`profile_${email}`);
      if (!profileData) return null;
      
      return JSON.parse(profileData);
    } catch (error) {
      console.error('Failed to get profile:', error);
      return null;
    }
  }

  // Check if user has started but not completed profile setup
  async hasIncompleteProfile(email) {
    try {
      const profile = await this.getProfile(email);
      return profile && !profile.isComplete;
    } catch (error) {
      console.error('Failed to check incomplete profile:', error);
      return false;
    }
  }

  // Delete profile data
  async deleteProfile(email) {
    try {
      await AsyncStorage.removeItem(`profile_${email}`);
      return { success: true };
    } catch (error) {
      console.error('Failed to delete profile:', error);
      return { success: false, error: error.message };
    }
  }

  // Mark account as created (even if profile incomplete)
  async markAccountCreated(email, hasPasskey = false) {
    try {
      const accountData = {
        email,
        createdAt: new Date().toISOString(),
        hasPasskey,
        profileComplete: false
      };
      
      await AsyncStorage.setItem(`account_${email}`, JSON.stringify(accountData));
      console.log('Account marked as created for:', email);
      return { success: true };
    } catch (error) {
      console.error('Failed to mark account as created:', error);
      return { success: false, error: error.message };
    }
  }

  // Check if account exists (regardless of profile completion)
  async accountExists(email) {
    try {
      const accountData = await AsyncStorage.getItem(`account_${email}`);
      return !!accountData;
    } catch (error) {
      console.error('Failed to check if account exists:', error);
      return false;
    }
  }

  // Get account data
  async getAccount(email) {
    try {
      const accountData = await AsyncStorage.getItem(`account_${email}`);
      if (!accountData) return null;
      
      return JSON.parse(accountData);
    } catch (error) {
      console.error('Failed to get account data:', error);
      return null;
    }
  }
}

export default new ProfileService();
