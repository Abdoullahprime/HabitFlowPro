import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { db } from "./firebase";

export interface UserSettings {
  timezone: string;
  githubToken?: string;
  githubUsername?: string;
}

export const getUserSettings = async (uid: string): Promise<UserSettings | null> => {
  const docRef = doc(db, "users", uid);
  const snap = await getDoc(docRef);
  if (snap.exists()) {
    return snap.data() as UserSettings;
  }
  return null;
};

export const updateUserSettings = async (uid: string, settings: Partial<UserSettings>) => {
  const docRef = doc(db, "users", uid);
  const snap = await getDoc(docRef);
  if (snap.exists()) {
    await updateDoc(docRef, settings);
  } else {
    await setDoc(docRef, {
      ...settings,
      timezone: settings.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone
    });
  }
};
