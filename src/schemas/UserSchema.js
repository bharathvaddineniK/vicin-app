/**
 * FIRESTORE USER COLLECTION SCHEMA
 * Collection: 'users'
 * Document ID: email.toLowerCase() OR phone_${phoneNumber}
 */

export const UserSchema = {
  // Document structure in Firestore collection 'users'
  uid: 'string',                    // Unique identifier (email or phone-based)
  email: 'string',                  // User's email (if signed up with email) OR empty string
  phoneNumber: 'string',            // User's phone (if signed up with phone) OR empty string
  
  // Profile Information (from ProfileSetupScreen)
  username: 'string',               // Required - unique username from profile setup
  age: 'number',                    // Required - user's age from profile setup
  gender: 'string',                 // Required - user's gender from profile setup
  
  // Optional Fields (can be added after profile creation)
  photoURL: 'string',               // Optional - profile picture URL
  verified: 'boolean',              // Optional - verification status
  
  // System Fields
  createdAt: 'string',              // ISO timestamp when account was created
  lastLoginAt: 'string',            // ISO timestamp of last login
  accountStatus: 'string',          // 'active', 'suspended', 'deleted'
};

/**
 * EXAMPLE DOCUMENTS IN FIRESTORE
 */

// Email-based user document
export const EmailUserExample = {
  // Document ID: 'vaddineni.bharath@gmail.com'
  uid: 'vaddineni.bharath@gmail.com',
  email: 'vaddineni.bharath@gmail.com',
  phoneNumber: '',
  username: 'bharath_v',
  age: 25,
  gender: 'male',
  photoURL: '',
  verified: false,
  createdAt: '2025-08-10T16:44:47.123Z',
  lastLoginAt: '2025-08-10T16:44:47.123Z',
  accountStatus: 'active'
};

// Phone-based user document
export const PhoneUserExample = {
  // Document ID: 'phone_15551234567'
  uid: 'phone_15551234567',
  email: '',
  phoneNumber: '+15551234567',
  username: 'john_doe',
  age: 30,
  gender: 'male',
  photoURL: '',
  verified: false,
  createdAt: '2025-08-10T16:44:47.123Z',
  lastLoginAt: '2025-08-10T16:44:47.123Z',
  accountStatus: 'active'
};

/**
 * FIRESTORE OPERATIONS USED
 */

export const FirestoreOperations = {
  // Create user document
  createUser: `
    const userRef = doc(db, 'users', email.toLowerCase());
    await setDoc(userRef, userData);
  `,
  
  // Check if user exists
  checkUserExists: `
    const userRef = doc(db, 'users', email.toLowerCase());
    const userSnap = await getDoc(userRef);
    return userSnap.exists();
  `,
  
  // Get user profile
  getUserProfile: `
    const userRef = doc(db, 'users', uid);
    const userSnap = await getDoc(userRef);
    return userSnap.data();
  `,
  
  // Update user profile
  updateUserProfile: `
    const userRef = doc(db, 'users', uid);
    await updateDoc(userRef, { ...data, updatedAt: new Date().toISOString() });
  `,
  
  // Query user by phone number
  findUserByPhone: `
    const usersRef = collection(db, 'users');
    const q = query(usersRef, where('phoneNumber', '==', phoneNumber));
    const querySnapshot = await getDocs(q);
  `
};

/**
 * COLLECTION STRUCTURE IN FIREBASE CONSOLE
 * 
 * Firestore Database
 * └── users (collection)
 *     ├── vaddineni.bharath@gmail.com (document)
 *     │   ├── uid: "vaddineni.bharath@gmail.com"
 *     │   ├── email: "vaddineni.bharath@gmail.com"
 *     │   ├── phoneNumber: ""
 *     │   ├── username: "bharath_v"
 *     │   ├── age: 25
 *     │   ├── gender: "male"
 *     │   ├── photoURL: ""
 *     │   ├── verified: false
 *     │   ├── createdAt: "2025-08-10T16:44:47.123Z"
 *     │   ├── lastLoginAt: "2025-08-10T16:44:47.123Z"
 *     │   └── accountStatus: "active"
 *     │
 *     ├── phone_15551234567 (document)
 *     │   ├── uid: "phone_15551234567"
 *     │   ├── email: ""
 *     │   ├── phoneNumber: "+15551234567"
 *     │   ├── username: "john_doe"
 *     │   ├── age: 30
 *     │   ├── gender: "male"
 *     │   ├── photoURL: ""
 *     │   ├── verified: false
 *     │   ├── createdAt: "2025-08-10T16:44:47.123Z"
 *     │   ├── lastLoginAt: "2025-08-10T16:44:47.123Z"
 *     │   └── accountStatus: "active"
 *     │
 *     └── ... (more user documents)
 */
