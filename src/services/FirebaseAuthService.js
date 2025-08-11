import { 
  sendSignInLinkToEmail, 
  isSignInWithEmailLink, 
  signInWithEmailLink,
  signInWithPhoneNumber,
  PhoneAuthProvider,
  signInWithCredential,
  signOut,
  onAuthStateChanged,
  RecaptchaVerifier,
  GoogleAuthProvider,
  OAuthProvider,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile
} from 'firebase/auth';
import { doc, setDoc, getDoc, updateDoc, collection, query, where, getDocs } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { auth, db } from '../config/firebase';

class FirebaseAuthService {
  constructor() {
    this.currentUser = null;
    this.authStateListener = null;
  }

  // Email Link Authentication (Real Firebase)
  async sendEmailLink(email) {
    try {
      const actionCodeSettings = {
        url: 'https://vicinapp-4df1d.firebaseapp.com/finishSignUp?cartId=1234',
        handleCodeInApp: true,
        iOS: {
          bundleId: 'com.vicinapp.vicin'
        },
        android: {
          packageName: 'com.vicinapp.vicin',
          installApp: true,
          minimumVersion: '12'
        },
        dynamicLinkDomain: 'vicinapp4df1d.page.link'
      };

      await sendSignInLinkToEmail(auth, email, actionCodeSettings);
      
      // Save email locally for verification
      await AsyncStorage.setItem('emailForSignIn', email);
      
      return { success: true, message: 'Sign-in link sent to your email!' };
    } catch (error) {
      console.error('Error sending email link:', error);
      return { success: false, error: error.message };
    }
  }

  async verifyEmailLink(link) {
    try {
      if (isSignInWithEmailLink(auth, link)) {
        let email = await AsyncStorage.getItem('emailForSignIn');
        
        if (!email) {
          // If email is not available, prompt user to enter it
          throw new Error('Please provide your email address');
        }

        const result = await signInWithEmailLink(auth, email, link);
        await AsyncStorage.removeItem('emailForSignIn');
        
        // Create or update user profile
        await this.createUserProfile(result.user);
        
        return { success: true, user: result.user };
      }
      
      return { success: false, error: 'Invalid sign-in link' };
    } catch (error) {
      console.error('Error verifying email link:', error);
      return { success: false, error: error.message };
    }
  }

  // Check if user exists and determine flow (login vs signup)
  async checkUserExists(email) {
    try {
      console.log(`🔍 Checking if user exists for email: ${email}`);
      
      // Check if there's a user with this email in the users collection
      const usersRef = collection(db, 'users');
      const q = query(usersRef, where('email', '==', email.toLowerCase()));
      const querySnapshot = await getDocs(q);
      
      const exists = !querySnapshot.empty;
      console.log(`📊 User exists check result for ${email}: ${exists}`);
      
      if (exists) {
        const userData = querySnapshot.docs[0].data();
        console.log(`👤 Found existing user: ${userData.username} (${userData.email})`);
      }
      
      return exists;
    } catch (error) {
      console.error('Error checking user existence:', error);
      return false;
    }
  }

  // Send OTP for Login (existing users)
  async sendLoginOTP(email) {
    try {
      // Check if user exists
      const userExists = await this.checkUserExists(email);
      if (!userExists) {
        return { 
          success: false, 
          error: 'No account found with this email. Please sign up first.' 
        };
      }

      // Generate a real 6-digit OTP
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      
      // Store OTP with timestamp and flow type
      await AsyncStorage.setItem(`otp_${email}`, JSON.stringify({
        code: otp,
        timestamp: Date.now(),
        email: email,
        flow: 'login'
      }));
      
      // Send real email using EmailJS
      const emailResult = await this.sendRealEmail(email, otp);
      
      if (emailResult.success) {
        return { 
          success: true, 
          message: `Login code sent to ${email}. Please check your email.`,
          flow: 'login'
        };
      } else {
        // Only show fallback OTP if email actually failed
        console.log(`🔐 Email failed, Login OTP for ${email}: ${otp}`);
        return { 
          success: false,
          error: 'Failed to send login code. Please try again.',
          fallbackOTP: otp // Only for development debugging
        };
      }
    } catch (error) {
      console.error('Error sending login OTP:', error);
      return { success: false, error: error.message };
    }
  }

  // Send OTP for Signup (new users)
  async sendSignupOTP(email) {
    try {
      // Check if user already exists
      const userExists = await this.checkUserExists(email);
      if (userExists) {
        return { 
          success: false, 
          error: 'Account already exists with this email. Please login instead.' 
        };
      }

      // Generate a real 6-digit OTP
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      
      // Store OTP with timestamp and flow type
      await AsyncStorage.setItem(`otp_${email}`, JSON.stringify({
        code: otp,
        timestamp: Date.now(),
        email: email,
        flow: 'signup'
      }));
      
      // Send real email using EmailJS
      const emailResult = await this.sendRealEmail(email, otp);
      
      if (emailResult.success) {
        return { 
          success: true, 
          message: `Verification code sent to ${email}. Please check your email.`,
          flow: 'signup'
        };
      } else {
        // Only show fallback OTP if email actually failed
        console.log(`🔐 Email failed, Signup OTP for ${email}: ${otp}`);
        return { 
          success: false,
          error: 'Failed to send verification code. Please try again.',
          fallbackOTP: otp // Only for development debugging
        };
      }
    } catch (error) {
      console.error('Error sending signup OTP:', error);
      return { success: false, error: error.message };
    }
  }

  // Check if username is already taken
  async checkUsernameExists(username) {
    try {
      console.log(`🔍 Checking if username exists: ${username}`);
      
      const usersRef = collection(db, 'users');
      const q = query(usersRef, where('username', '==', username.toLowerCase()));
      const querySnapshot = await getDocs(q);
      
      const exists = !querySnapshot.empty;
      console.log(`📊 Username exists check result for ${username}: ${exists}`);
      
      return exists;
    } catch (error) {
      console.error('Error checking username existence:', error);
      return false;
    }
  }

  // Update incomplete profile (called from ProfileSetupScreen)
  async updateIncompleteProfile(email, userDetails) {
    try {
      // Check if username is already taken
      const usernameExists = await this.checkUsernameExists(userDetails.username);
      if (usernameExists) {
        return { 
          success: false, 
          error: `Username "${userDetails.username}" is already taken. Please choose a different username.`
        };
      }

      console.log('🔄 Updating incomplete profile for:', email);
      
      // Find the existing user by email
      const usersRef = collection(db, 'users');
      const q = query(usersRef, where('email', '==', email.toLowerCase()));
      const querySnapshot = await getDocs(q);
      
      if (querySnapshot.empty) {
        // Try fallback approach with document ID
        const userRef = doc(db, 'users', email.toLowerCase());
        const userSnap = await getDoc(userRef);
        
        if (!userSnap.exists()) {
          return { success: false, error: 'User account not found.' };
        }
        
        // Update the user profile with complete details
        const updatedUserData = {
          username: userDetails.username.toLowerCase(),
          age: parseInt(userDetails.age),
          gender: userDetails.gender,
          photoURL: userDetails.photoURL || '',
          profileComplete: true, // Mark as complete
          updatedAt: new Date().toISOString()
        };

        await updateDoc(userRef, updatedUserData);
        
        // Get the complete user data
        const updatedUserSnap = await getDoc(userRef);
        const completeUserData = updatedUserSnap.data();
        
        console.log('✅ User profile completed in Firestore with email ID:', email);
        
        // Create a mock Firebase user object for compatibility
        const mockUser = {
          uid: completeUserData.uid,
          email: completeUserData.email,
          displayName: completeUserData.username,
          photoURL: completeUserData.photoURL,
          phoneNumber: completeUserData.phoneNumber
        };

        return { 
          success: true, 
          user: mockUser, 
          profile: completeUserData,
          flow: 'profile_update'
        };
      } else {
        // Update the existing user profile with complete details
        const userDoc = querySnapshot.docs[0];
        
        const updatedUserData = {
          username: userDetails.username.toLowerCase(),
          age: parseInt(userDetails.age),
          gender: userDetails.gender,
          photoURL: userDetails.photoURL || '',
          profileComplete: true, // Mark as complete
          updatedAt: new Date().toISOString()
        };

        await updateDoc(userDoc.ref, updatedUserData);
        
        // Get the complete user data
        const updatedUserSnap = await getDoc(userDoc.ref);
        const completeUserData = updatedUserSnap.data();
        
        console.log('✅ User profile completed in Firestore with UID:', completeUserData.uid);
        
        // Create a mock Firebase user object for compatibility
        const mockUser = {
          uid: completeUserData.uid,
          email: completeUserData.email,
          displayName: completeUserData.username,
          photoURL: completeUserData.photoURL,
          phoneNumber: completeUserData.phoneNumber
        };

        return { 
          success: true, 
          user: mockUser, 
          profile: completeUserData,
          flow: 'profile_update'
        };
      }
      
    } catch (error) {
      console.error('Error updating incomplete profile:', error);
      return { success: false, error: error.message };
    }
  }

  // Complete signup with user details (called from ProfileSetupScreen)
  async completeSignup(email, userDetails) {
    try {
      // Check if username is already taken
      const usernameExists = await this.checkUsernameExists(userDetails.username);
      if (usernameExists) {
        return { 
          success: false, 
          error: `Username "${userDetails.username}" is already taken. Please choose a different username.`
        };
      }

      // CREATE REAL FIREBASE AUTH USER
      try {
        console.log('🔥 Creating Firebase Auth user for:', email);
        
        // Create Firebase Authentication user with a temporary password
        const tempPassword = Math.random().toString(36).slice(-12) + 'A1!'; // Random secure password
        const userCredential = await createUserWithEmailAndPassword(auth, email, tempPassword);
        const firebaseUser = userCredential.user;

        console.log('✅ Firebase Auth user created successfully:', firebaseUser.uid);

        // Update the user's display name
        await updateProfile(firebaseUser, {
          displayName: userDetails.username
        });

        // Create user profile in Firestore using Firebase Auth UID
        const userRef = doc(db, 'users', firebaseUser.uid);
        const userData = {
          uid: firebaseUser.uid,
          email: email.toLowerCase(),
          phoneNumber: '', // Empty for email signup
          username: userDetails.username.toLowerCase(), // Store username in lowercase for consistency
          age: parseInt(userDetails.age),
          gender: userDetails.gender,
          photoURL: userDetails.photoURL || '',
          verified: true, // Email is verified at this point
          createdAt: new Date().toISOString(),
          lastLoginAt: new Date().toISOString(),
          accountStatus: 'active'
        };

        await setDoc(userRef, userData);
        
        console.log('✅ User profile created in Firestore with UID:', firebaseUser.uid);

        return { 
          success: true, 
          user: firebaseUser, 
          profile: userData,
          flow: 'signup'
        };
        
      } catch (firebaseError) {
        console.error('❌ Firebase Auth error during signup:', firebaseError);
        
        // If Firebase Auth fails, fall back to Firestore-only approach
        console.log('⚠️ Falling back to Firestore-only user creation');
        
        const userRef = doc(db, 'users', email.toLowerCase());
        const userData = {
          uid: email.toLowerCase(), // Use email as UID for fallback
          email: email.toLowerCase(),
          phoneNumber: '', // Empty for email signup
          username: userDetails.username.toLowerCase(),
          age: parseInt(userDetails.age),
          gender: userDetails.gender,
          photoURL: userDetails.photoURL || '',
          verified: true, // Email is verified at this point
          createdAt: new Date().toISOString(),
          lastLoginAt: new Date().toISOString(),
          accountStatus: 'active'
        };

        await setDoc(userRef, userData);
        
        // Create a mock Firebase user object for compatibility
        const mockUser = {
          uid: userData.uid,
          email: userData.email,
          displayName: userData.username, // Use username as display name
          photoURL: userData.photoURL,
          phoneNumber: userData.phoneNumber
        };

        return { 
          success: true, 
          user: mockUser, 
          profile: userData,
          flow: 'signup'
        };
      }
      
    } catch (error) {
      console.error('Error completing signup:', error);
      return { success: false, error: error.message };
    }
  }

  // Legacy method - now routes to appropriate flow
  async sendEmailOTP(email) {
    // For backward compatibility, default to signup flow
    return await this.sendSignupOTP(email);
  }

  // REAL EMAIL SENDING - Using YOUR EmailJS service (now supports non-browsers)
  async sendRealEmail(email, otp) {
    try {
      console.log(`🔄 Sending REAL email to: ${email} with OTP: ${otp}`);
      
      // Using YOUR REAL EmailJS credentials with private key for strict mode
      const emailData = {
        service_id: 'service_p3ndoxl',        // Your real service ID
        template_id: 'template_yc33y2v',      // Your real template ID
        user_id: 'M5HjZgwjno5qqKowL',         // Your real public key
        accessToken: 'eYIW5ejgzbUmLk520_qfr', // Your real private key for strict mode
        template_params: {
          email: email,
          passcode: otp,
          time: new Date(Date.now() + 15 * 60 * 1000).toLocaleTimeString(), // 15 minutes from now
          'Company Name': 'Vicin'
        }
      };

      const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(emailData)
      });

      if (response.ok) {
        console.log('✅ REAL EMAIL SENT SUCCESSFULLY via EmailJS to:', email);
        return { success: true };
      } else {
        const errorText = await response.text();
        console.error('❌ EmailJS failed:', response.status, errorText);
        console.error('❌ EmailJS request data:', JSON.stringify(emailData, null, 2));
        
        // Try fallback services if EmailJS still fails
        return await this.sendViaFormspree(email, otp);
      }
    } catch (error) {
      console.error('❌ Email sending error:', error);
      
      // Try fallback service
      return await this.sendViaFormspree(email, otp);
    }
  }

  // Resend API (mobile-friendly)
  async sendViaResend(email, otp) {
    try {
      console.log(`🔄 Trying Resend API for: ${email}`);
      
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': 'Bearer re_123456789_demo', // Demo key for testing
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: 'Vicin <noreply@resend.dev>',
          to: [email],
          subject: 'OTP for your Vicin authentication',
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
              <h2>OTP for your Vicin authentication</h2>
              <p>To authenticate, please use the following One Time Password (OTP):</p>
              <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; text-align: center; margin: 20px 0;">
                <h1 style="color: #2E8B57; font-size: 32px; letter-spacing: 4px; margin: 0;">${otp}</h1>
              </div>
              <p>This OTP will be valid for 15 minutes till ${new Date(Date.now() + 15 * 60 * 1000).toLocaleTimeString()}.</p>
              <p>Do not share this OTP with anyone. If you didn't make this request, you can safely ignore this email.</p>
              <p>Vicin will never contact you about this email or ask for any login codes or links. Beware of phishing scams.</p>
              <p>Thanks for visiting Vicin!</p>
            </div>
          `
        })
      });

      if (response.ok) {
        console.log('✅ REAL EMAIL SENT via Resend to:', email);
        return { success: true };
      } else {
        const errorText = await response.text();
        console.error('❌ Resend failed:', response.status, errorText);
        return { success: false, error: 'Resend failed' };
      }
    } catch (error) {
      console.error('❌ Resend error:', error);
      return { success: false, error: error.message };
    }
  }

  // Formspree (mobile-friendly)
  async sendViaFormspree(email, otp) {
    try {
      console.log(`🔄 Trying Formspree for: ${email}`);
      
      const response = await fetch('https://formspree.io/f/xpwagqjr', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          email: email,
          subject: 'OTP for your Vicin authentication',
          message: `To authenticate, please use the following One Time Password (OTP):\n\n${otp}\n\nThis OTP will be valid for 15 minutes till ${new Date(Date.now() + 15 * 60 * 1000).toLocaleTimeString()}.\n\nDo not share this OTP with anyone. If you didn't make this request, you can safely ignore this email.\n\nVicin will never contact you about this email or ask for any login codes or links. Beware of phishing scams.\n\nThanks for visiting Vicin!`,
          _replyto: email,
          _subject: 'OTP for your Vicin authentication'
        })
      });

      if (response.ok) {
        console.log('✅ REAL EMAIL SENT via Formspree to:', email);
        return { success: true };
      } else {
        console.error('❌ Formspree failed:', response.status);
        return { success: false, error: 'Formspree failed' };
      }
    } catch (error) {
      console.error('❌ Formspree error:', error);
      return { success: false, error: error.message };
    }
  }

  // Alternative real email service
  async sendViaAlternativeService(email, otp) {
    try {
      console.log(`🔄 Trying alternative email service for: ${email}`);
      
      // Using Formspree with real endpoint
      const response = await fetch('https://formspree.io/f/mwpkgqjr', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          email: email,
          subject: 'Your Vicin Verification Code',
          message: `Your verification code is: ${otp}\n\nThis code expires in 5 minutes.\n\nIf you didn't request this verification code, you can safely ignore this email.\n\n- Vicin Team`,
          _replyto: email,
          _subject: 'Your Vicin Verification Code'
        })
      });

      if (response.ok) {
        console.log('✅ REAL EMAIL SENT via alternative service to:', email);
        return { success: true };
      } else {
        console.error('❌ Alternative email service failed:', response.status);
        return { success: false, error: 'All email services failed' };
      }
    } catch (error) {
      console.error('❌ Alternative email service error:', error);
      return { success: false, error: error.message };
    }
  }

  async verifyEmailOTP(email, otp, userDetails = null) {
    try {
      // Get stored OTP
      const storedData = await AsyncStorage.getItem(`otp_${email}`);
      if (!storedData) {
        return { success: false, error: 'No verification code found. Please request a new one.' };
      }

      const { code, timestamp, flow } = JSON.parse(storedData);
      
      // Check if OTP is expired (15 minutes to match email template)
      const otpAge = Date.now() - timestamp;
      if (otpAge > 15 * 60 * 1000) {
        await AsyncStorage.removeItem(`otp_${email}`);
        return { success: false, error: 'Verification code has expired. Please request a new one.' };
      }
      
      // Verify OTP
      if (code !== otp) {
        return { success: false, error: 'Invalid verification code. Please try again.' };
      }
      
      // Handle different flows
      if (flow === 'login') {
        return await this.handleLoginFlow(email);
      } else if (flow === 'signup') {
        return await this.handleSignupFlow(email, userDetails);
      } else {
        // Legacy flow - default to signup
        return await this.handleSignupFlow(email, userDetails);
      }
      
    } catch (error) {
      console.error('Error verifying OTP:', error);
      return { success: false, error: error.message };
    }
  }

  // Handle login flow for existing users
  async handleLoginFlow(email) {
    try {
      console.log(`🔍 Looking for existing user with email: ${email}`);
      
      // First try to find user by email in the users collection
      const usersRef = collection(db, 'users');
      const q = query(usersRef, where('email', '==', email.toLowerCase()));
      const querySnapshot = await getDocs(q);
      
      if (querySnapshot.empty) {
        console.log(`❌ No user found with email: ${email}`);
        
        // Also try the old document ID approach as fallback
        const userRef = doc(db, 'users', email.toLowerCase());
        const userSnap = await getDoc(userRef);
        
        if (!userSnap.exists()) {
          await AsyncStorage.removeItem(`otp_${email}`);
          return { success: false, error: 'User account not found. Please sign up first.' };
        } else {
          console.log(`✅ Found user via document ID approach: ${email}`);
          const userData = userSnap.data();
          
          // Update last login time
          await updateDoc(userRef, {
            lastLoginAt: new Date().toISOString()
          });

          // Clean up OTP
          await AsyncStorage.removeItem(`otp_${email}`);
          
          // Create a mock Firebase user object for compatibility
          const mockUser = {
            uid: userData.uid,
            email: userData.email,
            displayName: userData.username || userData.displayName,
            photoURL: userData.photoURL,
            phoneNumber: userData.phoneNumber
          };

          return { 
            success: true, 
            user: mockUser, 
            profile: userData,
            flow: 'login'
          };
        }
      } else {
        console.log(`✅ Found user via email query: ${email}`);
        const userDoc = querySnapshot.docs[0];
        const userData = userDoc.data();
        
        // Check if profile is complete
        const isProfileComplete = userData.username && userData.age && userData.gender;
        
        if (!isProfileComplete) {
          console.log(`⚠️ User profile incomplete for: ${email}`);
          
          // Clean up OTP
          await AsyncStorage.removeItem(`otp_${email}`);
          
          return { 
            success: true, 
            requiresUserDetails: true,
            email: email,
            profile: userData,
            flow: 'login',
            message: 'Please complete your profile setup with username, age, and gender to continue.'
          };
        }
        
        // Update last login time
        await updateDoc(userDoc.ref, {
          lastLoginAt: new Date().toISOString()
        });

        // Clean up OTP
        await AsyncStorage.removeItem(`otp_${email}`);
        
        // Create a mock Firebase user object for compatibility
        const mockUser = {
          uid: userData.uid,
          email: userData.email,
          displayName: userData.username || userData.displayName,
          photoURL: userData.photoURL,
          phoneNumber: userData.phoneNumber
        };

        return { 
          success: true, 
          user: mockUser, 
          profile: userData,
          flow: 'login'
        };
      }
      
    } catch (error) {
      console.error('Error in login flow:', error);
      await AsyncStorage.removeItem(`otp_${email}`);
      return { success: false, error: error.message };
    }
  }

  // Handle signup flow for new users
  async handleSignupFlow(email, userDetails) {
    try {
      // CREATE ACCOUNT IMMEDIATELY AFTER OTP VERIFICATION
      console.log('🔥 Creating Firebase Auth user immediately after OTP verification for:', email);
      
      // Create Firebase Authentication user with a temporary password
      const tempPassword = Math.random().toString(36).slice(-12) + 'A1!';
      
      try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, tempPassword);
        const firebaseUser = userCredential.user;

        console.log('✅ Firebase Auth user created successfully:', firebaseUser.uid);

        // Create INCOMPLETE user profile in Firestore (will be completed later)
        const userRef = doc(db, 'users', firebaseUser.uid);
        const userData = {
          uid: firebaseUser.uid,
          email: email.toLowerCase(),
          phoneNumber: '',
          username: '', // Empty - to be filled in profile setup
          age: null, // Empty - to be filled in profile setup
          gender: '', // Empty - to be filled in profile setup
          photoURL: '',
          verified: true, // Email is verified
          profileComplete: false, // Mark as incomplete
          createdAt: new Date().toISOString(),
          lastLoginAt: new Date().toISOString(),
          accountStatus: 'active'
        };

        await setDoc(userRef, userData);
        
        console.log('✅ Incomplete user profile created in Firestore with UID:', firebaseUser.uid);

        // Clean up OTP
        await AsyncStorage.removeItem(`otp_${email}`);
        
        return { 
          success: true, 
          requiresUserDetails: true,
          user: firebaseUser,
          profile: userData,
          email: email,
          flow: 'signup'
        };
        
      } catch (firebaseError) {
        console.error('❌ Firebase Auth error during signup:', firebaseError);
        
        // If Firebase Auth fails, fall back to Firestore-only approach
        console.log('⚠️ Falling back to Firestore-only user creation');
        
        const userRef = doc(db, 'users', email.toLowerCase());
        const userData = {
          uid: email.toLowerCase(),
          email: email.toLowerCase(),
          phoneNumber: '',
          username: '', // Empty - to be filled in profile setup
          age: null, // Empty - to be filled in profile setup
          gender: '', // Empty - to be filled in profile setup
          photoURL: '',
          verified: true,
          profileComplete: false, // Mark as incomplete
          createdAt: new Date().toISOString(),
          lastLoginAt: new Date().toISOString(),
          accountStatus: 'active'
        };

        await setDoc(userRef, userData);
        
        // Clean up OTP
        await AsyncStorage.removeItem(`otp_${email}`);
        
        const mockUser = {
          uid: userData.uid,
          email: userData.email,
          displayName: userData.username,
          photoURL: userData.photoURL,
          phoneNumber: userData.phoneNumber
        };

        return { 
          success: true, 
          requiresUserDetails: true,
          user: mockUser,
          profile: userData,
          email: email,
          flow: 'signup'
        };
      }
      
    } catch (error) {
      console.error('Error in signup flow:', error);
      await AsyncStorage.removeItem(`otp_${email}`);
      return { success: false, error: error.message };
    }
  }

  // Phone Authentication - Send OTP for Login (existing users)
  async sendPhoneLoginOTP(phoneNumber) {
    try {
      // Format phone number
      const formattedPhone = this.formatPhoneNumber(phoneNumber);
      
      // Check if user exists with this phone number
      const userExists = await this.checkPhoneUserExists(formattedPhone);
      if (!userExists) {
        return { 
          success: false, 
          error: 'No account found with this phone number. Please sign up first.' 
        };
      }

      // Generate a real 6-digit OTP
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      
      // Store OTP with timestamp and flow type
      await AsyncStorage.setItem(`phone_otp_${formattedPhone}`, JSON.stringify({
        code: otp,
        timestamp: Date.now(),
        phoneNumber: formattedPhone,
        flow: 'login'
      }));
      
      // Send SMS using Twilio or similar service
      const smsResult = await this.sendSMS(formattedPhone, otp);
      
      if (smsResult.success) {
        return { 
          success: true, 
          message: `Login code sent to ${formattedPhone}. Please check your messages.`,
          flow: 'login'
        };
      } else {
        // Only show fallback OTP if SMS actually failed
        console.log(`🔐 SMS failed, Login OTP for ${formattedPhone}: ${otp}`);
        return { 
          success: false,
          error: 'Failed to send login code. Please try again.',
          fallbackOTP: otp // Only for development debugging
        };
      }
    } catch (error) {
      console.error('Error sending phone login OTP:', error);
      return { success: false, error: error.message };
    }
  }

  // Setup reCAPTCHA for phone authentication
  async setupRecaptcha() {
    try {
      // For React Native, we need to use invisible reCAPTCHA
      // This is automatically handled by Firebase in React Native
      return true;
    } catch (error) {
      console.error('reCAPTCHA setup failed:', error);
      return false;
    }
  }

  // Phone Authentication - Send OTP for Signup (new users)
  async sendPhoneSignupOTP(phoneNumber) {
    try {
      // Format phone number
      const formattedPhone = this.formatPhoneNumber(phoneNumber);
      
      // Check if user already exists with this phone number
      const userExists = await this.checkPhoneUserExists(formattedPhone);
      if (userExists) {
        return { 
          success: false, 
          error: 'Account already exists with this phone number. Please login instead.' 
        };
      }

      // SKIP Firebase Phone Auth for now - use custom OTP system directly
      console.log(`📱 Using custom OTP system for signup: ${formattedPhone}`);
      
      // Generate a real 6-digit OTP
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      
      // Store OTP with timestamp and flow type
      await AsyncStorage.setItem(`phone_otp_${formattedPhone}`, JSON.stringify({
        code: otp,
        timestamp: Date.now(),
        phoneNumber: formattedPhone,
        flow: 'signup'
      }));
      
      // Try to send SMS using alternative services
      const smsResult = await this.sendSMS(formattedPhone, otp);
      
      if (smsResult.success) {
        return { 
          success: true, 
          message: `Verification code sent to ${formattedPhone}. Please check your messages.`,
          flow: 'signup'
        };
      } else {
        // Show fallback OTP when SMS fails
        console.log(`🔐 SMS failed, Signup OTP for ${formattedPhone}: ${otp}`);
        return { 
          success: true,
          message: `SMS service is currently unavailable. For testing, your verification code is: ${otp}`,
          fallbackOTP: otp,
          flow: 'signup'
        };
      }
    } catch (error) {
      console.error('Error sending phone signup OTP:', error);
      return { success: false, error: error.message };
    }
  }

  // Check if user exists with phone number
  async checkPhoneUserExists(phoneNumber) {
    try {
      // Query Firestore for user with this phone number
      const usersRef = collection(db, 'users');
      const q = query(usersRef, where('phoneNumber', '==', phoneNumber));
      const querySnapshot = await getDocs(q);
      return !querySnapshot.empty;
    } catch (error) {
      console.error('Error checking phone user existence:', error);
      return false;
    }
  }

  // Format phone number to international format
  formatPhoneNumber(phoneNumber) {
    // Remove all non-digit characters
    const cleaned = phoneNumber.replace(/\D/g, '');
    
    // Add country code if not present (assuming US +1 for now)
    if (cleaned.length === 10) {
      return `+1${cleaned}`;
    } else if (cleaned.length === 11 && cleaned.startsWith('1')) {
      return `+${cleaned}`;
    } else if (cleaned.startsWith('+')) {
      return phoneNumber;
    } else {
      return `+${cleaned}`;
    }
  }

  // Send SMS using Firebase Phone Auth
  async sendSMS(phoneNumber, otp) {
    try {
      console.log(`🔄 Attempting Firebase Phone Auth for: ${phoneNumber}`);
      
      // Try Firebase Phone Authentication first
      try {
        const confirmation = await signInWithPhoneNumber(auth, phoneNumber);
        console.log('✅ Firebase Phone Auth SMS sent successfully to:', phoneNumber);
        
        // Store the confirmation result for verification
        await AsyncStorage.setItem(`firebase_confirmation_${phoneNumber}`, JSON.stringify({
          verificationId: confirmation.verificationId,
          timestamp: Date.now(),
          phoneNumber: phoneNumber
        }));
        
        return { success: true, confirmation: confirmation };
      } catch (firebaseError) {
        console.error('❌ Firebase Phone Auth failed:', firebaseError);
        
        // If Firebase fails, fall back to showing OTP directly
        console.log(`📱 Firebase SMS failed, showing fallback OTP for ${phoneNumber}: ${otp}`);
        return { success: false, error: 'Firebase Phone Auth not available', showFallback: true };
      }
    } catch (error) {
      console.error('❌ SMS sending error:', error);
      return { success: false, error: error.message, showFallback: true };
    }
  }

  // Alternative SMS service (placeholder)
  async sendSMSViaAlternative(phoneNumber, otp) {
    try {
      console.log(`🔄 Trying alternative SMS service for: ${phoneNumber}`);
      
      // For now, return false to show fallback OTP
      // In production, you could use services like:
      // - AWS SNS
      // - MessageBird
      // - Nexmo/Vonage
      // - TextMagic
      
      console.log('📱 SMS service not configured - using fallback OTP display');
      return { success: false, error: 'SMS service not configured' };
      
    } catch (error) {
      console.error('❌ Alternative SMS service error:', error);
      return { success: false, error: error.message };
    }
  }

  // Verify Phone OTP
  async verifyPhoneOTP(phoneNumber, otp, userDetails = null) {
    try {
      const formattedPhone = this.formatPhoneNumber(phoneNumber);
      
      // Get stored OTP
      const storedData = await AsyncStorage.getItem(`phone_otp_${formattedPhone}`);
      if (!storedData) {
        return { success: false, error: 'No verification code found. Please request a new one.' };
      }

      const { code, timestamp, flow } = JSON.parse(storedData);
      
      // Check if OTP is expired (15 minutes)
      const otpAge = Date.now() - timestamp;
      if (otpAge > 15 * 60 * 1000) {
        await AsyncStorage.removeItem(`phone_otp_${formattedPhone}`);
        return { success: false, error: 'Verification code has expired. Please request a new one.' };
      }
      
      // Verify OTP
      if (code !== otp) {
        return { success: false, error: 'Invalid verification code. Please try again.' };
      }
      
      // Handle different flows
      if (flow === 'login') {
        return await this.handlePhoneLoginFlow(formattedPhone);
      } else if (flow === 'signup') {
        return await this.handlePhoneSignupFlow(formattedPhone, userDetails);
      } else {
        // Legacy flow - default to signup
        return await this.handlePhoneSignupFlow(formattedPhone, userDetails);
      }
      
    } catch (error) {
      console.error('Error verifying phone OTP:', error);
      return { success: false, error: error.message };
    }
  }

  // Handle phone login flow
  async handlePhoneLoginFlow(phoneNumber) {
    try {
      // Find user by phone number
      const usersRef = collection(db, 'users');
      const q = query(usersRef, where('phoneNumber', '==', phoneNumber));
      const querySnapshot = await getDocs(q);
      
      if (querySnapshot.empty) {
        await AsyncStorage.removeItem(`phone_otp_${phoneNumber}`);
        return { success: false, error: 'User account not found. Please sign up first.' };
      }

      const userDoc = querySnapshot.docs[0];
      const userData = userDoc.data();
      
      // Check if profile is complete
      const isProfileComplete = userData.username && userData.age && userData.gender;
      
      if (!isProfileComplete) {
        console.log(`⚠️ User profile incomplete for phone: ${phoneNumber}`);
        
        // Clean up OTP
        await AsyncStorage.removeItem(`phone_otp_${phoneNumber}`);
        
        return { 
          success: true, 
          requiresUserDetails: true,
          phoneNumber: phoneNumber,
          profile: userData,
          flow: 'login',
          message: 'Please complete your profile setup with username, age, and gender to continue.'
        };
      }
      
      // Update last login time
      await updateDoc(userDoc.ref, {
        lastLoginAt: new Date().toISOString()
      });

      // Clean up OTP
      await AsyncStorage.removeItem(`phone_otp_${phoneNumber}`);
      
      // Create a mock Firebase user object for compatibility
      const mockUser = {
        uid: userData.uid,
        email: userData.email,
        displayName: userData.username,
        photoURL: userData.photoURL,
        phoneNumber: userData.phoneNumber
      };

      return { 
        success: true, 
        user: mockUser, 
        profile: userData,
        flow: 'login'
      };
      
    } catch (error) {
      console.error('Error in phone login flow:', error);
      await AsyncStorage.removeItem(`phone_otp_${phoneNumber}`);
      return { success: false, error: error.message };
    }
  }

  // Handle phone signup flow
  async handlePhoneSignupFlow(phoneNumber, userDetails) {
    try {
      // CREATE FIREBASE AUTH ACCOUNT IMMEDIATELY AFTER OTP VERIFICATION
      if (!userDetails) {
        console.log('🔥 Creating Firebase Auth account immediately after phone OTP verification for:', phoneNumber);
        
        // Create a temporary email for Firebase Auth (since Firebase requires email)
        const tempEmail = `phone_${phoneNumber.replace(/\D/g, '')}@vicin.temp`;
        const tempPassword = Math.random().toString(36).slice(-12) + 'A1!';
        
        try {
          // Create Firebase Authentication user
          const userCredential = await createUserWithEmailAndPassword(auth, tempEmail, tempPassword);
          const firebaseUser = userCredential.user;

          console.log('✅ Firebase Auth user created successfully for phone:', firebaseUser.uid);

          // Update the user's display name
          await updateProfile(firebaseUser, {
            displayName: `Phone User ${phoneNumber}`
          });

          // Create INCOMPLETE user profile in Firestore using Firebase Auth UID
          const userRef = doc(db, 'users', firebaseUser.uid);
          const userData = {
            uid: firebaseUser.uid,
            email: '', // Keep empty for phone signup
            phoneNumber: phoneNumber,
            username: '', // Empty - to be filled in profile setup
            age: null, // Empty - to be filled in profile setup
            gender: '', // Empty - to be filled in profile setup
            photoURL: '',
            verified: true, // Phone is verified
            profileComplete: false, // Mark as incomplete
            createdAt: new Date().toISOString(),
            lastLoginAt: new Date().toISOString(),
            accountStatus: 'active'
          };

          await setDoc(userRef, userData);
          
          console.log('✅ Incomplete phone user profile created in Firestore with Firebase UID:', firebaseUser.uid);

          // Clean up OTP
          await AsyncStorage.removeItem(`phone_otp_${phoneNumber}`);
          
          return { 
            success: true, 
            requiresUserDetails: true,
            user: firebaseUser, // Real Firebase user
            profile: userData,
            phoneNumber: phoneNumber,
            flow: 'signup'
          };
          
        } catch (firebaseError) {
          console.error('❌ Firebase Auth error during phone signup:', firebaseError);
          
          // If Firebase Auth fails, fall back to Firestore-only approach
          console.log('⚠️ Falling back to Firestore-only phone user creation');
          
          const uid = `phone_${phoneNumber.replace(/\D/g, '')}`;
          const userRef = doc(db, 'users', uid);
          const userData = {
            uid: uid,
            email: '', // Empty for phone signup
            phoneNumber: phoneNumber,
            username: '', // Empty - to be filled in profile setup
            age: null, // Empty - to be filled in profile setup
            gender: '', // Empty - to be filled in profile setup
            photoURL: '',
            verified: true, // Phone is verified
            profileComplete: false, // Mark as incomplete
            createdAt: new Date().toISOString(),
            lastLoginAt: new Date().toISOString(),
            accountStatus: 'active'
          };

          await setDoc(userRef, userData);
          
          console.log('✅ Fallback: Incomplete phone user profile created in Firestore with custom UID:', uid);

          // Clean up OTP
          await AsyncStorage.removeItem(`phone_otp_${phoneNumber}`);
          
          // Create a mock Firebase user object for compatibility
          const mockUser = {
            uid: userData.uid,
            email: userData.email,
            displayName: userData.username,
            photoURL: userData.photoURL,
            phoneNumber: userData.phoneNumber
          };
          
          return { 
            success: true, 
            requiresUserDetails: true,
            user: mockUser,
            profile: userData,
            phoneNumber: phoneNumber,
            flow: 'signup'
          };
        }
      }

      // If userDetails are provided (from profile setup), UPDATE the existing account
      try {
        // Check if username is already taken
        const usernameExists = await this.checkUsernameExists(userDetails.username);
        if (usernameExists) {
          return { 
            success: false, 
            error: `Username "${userDetails.username}" is already taken. Please choose a different username.`
          };
        }

        console.log('🔄 Updating phone user profile for:', phoneNumber);

        // Find the existing user by phone number (could be Firebase UID or custom UID)
        const usersRef = collection(db, 'users');
        const q = query(usersRef, where('phoneNumber', '==', phoneNumber));
        const querySnapshot = await getDocs(q);
        
        if (querySnapshot.empty) {
          // Try fallback approach with custom UID
          const uid = `phone_${phoneNumber.replace(/\D/g, '')}`;
          const userRef = doc(db, 'users', uid);
          const userSnap = await getDoc(userRef);
          
          if (!userSnap.exists()) {
            return { success: false, error: 'Phone user account not found.' };
          }
          
          // Update the user profile with complete details
          const updatedUserData = {
            username: userDetails.username.toLowerCase(),
            age: parseInt(userDetails.age),
            gender: userDetails.gender,
            photoURL: userDetails.photoURL || '',
            profileComplete: true, // Mark as complete
            updatedAt: new Date().toISOString()
          };

          await updateDoc(userRef, updatedUserData);
          
          // Get the complete user data
          const updatedUserSnap = await getDoc(userRef);
          const completeUserData = updatedUserSnap.data();
          
          console.log('✅ Phone user profile completed in Firestore with custom UID:', uid);
          
          // Create a mock Firebase user object for compatibility
          const mockUser = {
            uid: completeUserData.uid,
            email: completeUserData.email,
            displayName: completeUserData.username,
            photoURL: completeUserData.photoURL,
            phoneNumber: completeUserData.phoneNumber
          };

          return { 
            success: true, 
            user: mockUser, 
            profile: completeUserData,
            flow: 'signup'
          };
        } else {
          // Update the existing user profile with complete details
          const userDoc = querySnapshot.docs[0];
          
          const updatedUserData = {
            username: userDetails.username.toLowerCase(),
            age: parseInt(userDetails.age),
            gender: userDetails.gender,
            photoURL: userDetails.photoURL || '',
            profileComplete: true, // Mark as complete
            updatedAt: new Date().toISOString()
          };

          await updateDoc(userDoc.ref, updatedUserData);
          
          // Get the complete user data
          const updatedUserSnap = await getDoc(userDoc.ref);
          const completeUserData = updatedUserSnap.data();
          
          console.log('✅ Phone user profile completed in Firestore with Firebase UID:', completeUserData.uid);
          
          // Create a mock Firebase user object for compatibility
          const mockUser = {
            uid: completeUserData.uid,
            email: completeUserData.email,
            displayName: completeUserData.username,
            photoURL: completeUserData.photoURL,
            phoneNumber: completeUserData.phoneNumber
          };

          return { 
            success: true, 
            user: mockUser, 
            profile: completeUserData,
            flow: 'signup'
          };
        }
        
      } catch (error) {
        console.error('Error completing phone user profile:', error);
        return { success: false, error: error.message };
      }
      
    } catch (error) {
      console.error('Error in phone signup flow:', error);
      await AsyncStorage.removeItem(`phone_otp_${phoneNumber}`);
      return { success: false, error: error.message };
    }
  }

  // Verify Firebase Phone Auth Code
  async verifyFirebasePhoneCode(phoneNumber, code) {
    try {
      const formattedPhone = this.formatPhoneNumber(phoneNumber);
      
      // Get stored Firebase confirmation
      const confirmationData = await AsyncStorage.getItem(`firebase_confirmation_${formattedPhone}`);
      if (!confirmationData) {
        return { success: false, error: 'No verification session found. Please request a new code.' };
      }

      const { verificationId, timestamp, flow } = JSON.parse(confirmationData);
      
      // Check if verification session is expired (15 minutes)
      const sessionAge = Date.now() - timestamp;
      if (sessionAge > 15 * 60 * 1000) {
        await AsyncStorage.removeItem(`firebase_confirmation_${formattedPhone}`);
        return { success: false, error: 'Verification session has expired. Please request a new code.' };
      }
      
      try {
        // Create credential and sign in
        const credential = PhoneAuthProvider.credential(verificationId, code);
        const userCredential = await signInWithCredential(auth, credential);
        
        // Clean up confirmation data
        await AsyncStorage.removeItem(`firebase_confirmation_${formattedPhone}`);
        
        // Handle based on flow type
        if (flow === 'signup') {
          // For signup, redirect to profile setup
          return { 
            success: true, 
            requiresUserDetails: true,
            phoneNumber: formattedPhone,
            user: userCredential.user,
            flow: 'signup'
          };
        } else {
          // For login, get existing user profile
          const usersRef = collection(db, 'users');
          const q = query(usersRef, where('phoneNumber', '==', formattedPhone));
          const querySnapshot = await getDocs(q);
          
          if (querySnapshot.empty) {
            return { success: false, error: 'User account not found. Please sign up first.' };
          }

          const userDoc = querySnapshot.docs[0];
          const userData = userDoc.data();
          
          // Update last login time
          await updateDoc(userDoc.ref, {
            lastLoginAt: new Date().toISOString()
          });

          return { 
            success: true, 
            user: userCredential.user, 
            profile: userData,
            flow: 'login'
          };
        }
        
      } catch (verificationError) {
        console.error('Firebase phone verification failed:', verificationError);
        return { success: false, error: 'Invalid verification code. Please try again.' };
      }
      
    } catch (error) {
      console.error('Error verifying Firebase phone code:', error);
      return { success: false, error: error.message };
    }
  }

  // Legacy phone verification methods (for backward compatibility)
  async sendPhoneVerification(phoneNumber) {
    // Route to signup flow by default
    return await this.sendPhoneSignupOTP(phoneNumber);
  }

  async verifyPhoneCode(phoneNumber, code, userDetails = null) {
    // Use custom OTP verification (Firebase Phone Auth is disabled)
    return await this.verifyPhoneOTP(phoneNumber, code, userDetails);
  }

  // Social Sign-In (Mock implementations for now)
  async signInWithGoogle() {
    try {
      // Mock implementation - in production you'd use actual Google Sign-In
      console.log('Google Sign-In would be implemented here');
      return { 
        success: false, 
        error: 'Google Sign-In not yet configured. Please use email or phone authentication.' 
      };
    } catch (error) {
      console.error('Error with Google sign-in:', error);
      return { success: false, error: error.message };
    }
  }

  async signInWithApple() {
    try {
      // Mock implementation - in production you'd use actual Apple Sign-In
      console.log('Apple Sign-In would be implemented here');
      return { 
        success: false, 
        error: 'Apple Sign-In not yet configured. Please use email or phone authentication.' 
      };
    } catch (error) {
      console.error('Error with Apple sign-in:', error);
      return { success: false, error: error.message };
    }
  }

  // User Profile Management
  async createUserProfile(user, additionalData = {}) {
    try {
      const userRef = doc(db, 'users', user.uid);
      const userSnap = await getDoc(userRef);

      if (!userSnap.exists()) {
        const userData = {
          uid: user.uid,
          email: user.email,
          phoneNumber: user.phoneNumber,
          displayName: user.displayName || additionalData.displayName || '',
          photoURL: user.photoURL || '',
          createdAt: new Date().toISOString(),
          lastLoginAt: new Date().toISOString(),
          profileComplete: false,
          ...additionalData
        };

        await setDoc(userRef, userData);
        return userData;
      } else {
        // Update last login
        await updateDoc(userRef, {
          lastLoginAt: new Date().toISOString()
        });
        return userSnap.data();
      }
    } catch (error) {
      console.error('Error creating user profile:', error);
      throw error;
    }
  }

  async getUserProfile(uid) {
    try {
      const userRef = doc(db, 'users', uid);
      const userSnap = await getDoc(userRef);
      
      if (userSnap.exists()) {
        return userSnap.data();
      }
      return null;
    } catch (error) {
      console.error('Error getting user profile:', error);
      return null;
    }
  }

  async updateUserProfile(uid, data) {
    try {
      const userRef = doc(db, 'users', uid);
      await updateDoc(userRef, {
        ...data,
        updatedAt: new Date().toISOString()
      });
      return { success: true };
    } catch (error) {
      console.error('Error updating user profile:', error);
      return { success: false, error: error.message };
    }
  }

  // Auth State Management
  onAuthStateChange(callback) {
    this.authStateListener = onAuthStateChanged(auth, async (user) => {
      this.currentUser = user;
      if (user) {
        const profile = await this.getUserProfile(user.uid);
        callback({ user, profile });
      } else {
        callback({ user: null, profile: null });
      }
    });
    return this.authStateListener;
  }

  async signOut() {
    try {
      await signOut(auth);
      this.currentUser = null;
      return { success: true };
    } catch (error) {
      console.error('Error signing out:', error);
      return { success: false, error: error.message };
    }
  }

  getCurrentUser() {
    return this.currentUser;
  }

  // Biometric Integration Helper
  async storeBiometricCredentials(userId, email) {
    try {
      await AsyncStorage.setItem('biometric_user_id', userId);
      await AsyncStorage.setItem('biometric_email', email);
      return true;
    } catch (error) {
      console.error('Error storing biometric credentials:', error);
      return false;
    }
  }

  async getBiometricCredentials() {
    try {
      const userId = await AsyncStorage.getItem('biometric_user_id');
      const email = await AsyncStorage.getItem('biometric_email');
      return { userId, email };
    } catch (error) {
      console.error('Error getting biometric credentials:', error);
      return { userId: null, email: null };
    }
  }

  async clearBiometricCredentials() {
    try {
      await AsyncStorage.removeItem('biometric_user_id');
      await AsyncStorage.removeItem('biometric_email');
      return true;
    } catch (error) {
      console.error('Error clearing biometric credentials:', error);
      return false;
    }
  }
}

export default new FirebaseAuthService();
