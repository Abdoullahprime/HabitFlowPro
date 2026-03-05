import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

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
export const googleProvider = new GoogleAuthProvider();
