import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile } from "firebase/auth";
import { getFirestore, enableMultiTabIndexedDbPersistence } from "firebase/firestore";
import { getMessaging, getToken, onMessage } from "firebase/messaging";

const firebaseConfig = {
  apiKey: "AIzaSyAw5aadAgMBuw6uyRVcK_IkkocqcseeAnM",
  authDomain: "oneall-4e654.firebaseapp.com",
  projectId: "oneall-4e654",
  storageBucket: "oneall-4e654.firebasestorage.app",
  messagingSenderId: "146172710548",
  appId: "1:146172710548:web:e841b0ebcbe05449caee81",
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export { createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile };
export const db = getFirestore(app);

// Enable persistence to handle connection issues more gracefully
if (typeof window !== "undefined") {
  enableMultiTabIndexedDbPersistence(db).catch((err) => {
    if (err.code === 'failed-precondition') {
      // Multiple tabs open, persistence can only be enabled in one tab at a a time.
      console.warn('Firestore persistence failed: multiple tabs open');
    } else if (err.code === 'unimplemented') {
      // The current browser doesn't support all of the features required to enable persistence
      console.warn('Firestore persistence is not supported by this browser');
    } else {
      console.error('Firestore persistence error:', err);
    }
  });
}

export const googleProvider = new GoogleAuthProvider();
export const messaging = typeof window !== "undefined" ? getMessaging(app) : null;
export { getToken, onMessage };
