import { initializeApp } from 'firebase/app';
import { getAuth, initializeAuth, getReactNativePersistence, RecaptchaVerifier } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
  apiKey: "AIzaSyC-noL_bKhA7d8cB1BuBjL3kp6HvsLQAXg",
  authDomain: "vicinapp-4df1d.firebaseapp.com",
  projectId: "vicinapp-4df1d",
  storageBucket: "vicinapp-4df1d.firebasestorage.app",
  messagingSenderId: "496409922839",
  appId: "1:496409922839:web:30edf0642a484af54b7b52",
  measurementId: "G-W21XKRPTRY"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Auth with AsyncStorage persistence
const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage)
});

// Initialize Firestore
const db = getFirestore(app);

export { auth, db };
export default app;
