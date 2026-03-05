import { 
  collection, 
  doc, 
  setDoc, 
  updateDoc, 
  query, 
  where, 
  onSnapshot, 
  getDoc,
  Timestamp,
  serverTimestamp,
  deleteDoc
} from "firebase/firestore";
import { db } from "./firebase";
import { format } from "date-fns";

export interface Habit {
  id: string;
  uid: string;
  title: string;
  category: string;
  active: boolean;
  frequency: "daily";
  reminderTimes: string[];
  createdAt: any;
  updatedAt: any;
}

export interface Checkin {
  uid: string;
  date: string; // YYYY-MM-DD
  done: Record<string, boolean>;
  notes?: string;
  updatedAt: any;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  timezone: string;
  notificationsEnabled: boolean;
  fcmTokens: Record<string, boolean>;
  createdAt: any;
}

// Habits
export const subscribeToHabits = (uid: string, callback: (habits: Habit[]) => void) => {
  const q = query(collection(db, "habits"), where("uid", "==", uid));
  return onSnapshot(q, (snapshot) => {
    const habits = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Habit));
    callback(habits);
  });
};

export const createHabit = async (uid: string, data: Partial<Habit>) => {
  const habitRef = doc(collection(db, "habits"));
  await setDoc(habitRef, {
    ...data,
    uid,
    active: true,
    frequency: "daily",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
};

export const updateHabit = async (habitId: string, data: Partial<Habit>) => {
  const habitRef = doc(db, "habits", habitId);
  await updateDoc(habitRef, {
    ...data,
    updatedAt: serverTimestamp(),
  });
};

export const deleteHabit = async (habitId: string) => {
  await deleteDoc(doc(db, "habits", habitId));
};

// Checkins
export const getCheckinId = (uid: string, date: string) => `${uid}_${date}`;

export const subscribeToCheckin = (uid: string, date: string, callback: (checkin: Checkin | null) => void) => {
  const checkinId = getCheckinId(uid, date);
  return onSnapshot(doc(db, "checkins", checkinId), (doc) => {
    if (doc.exists()) {
      callback(doc.data() as Checkin);
    } else {
      callback(null);
    }
  });
};

export const toggleHabitCheckin = async (uid: string, date: string, habitId: string, isDone: boolean) => {
  const checkinId = getCheckinId(uid, date);
  const checkinRef = doc(db, "checkins", checkinId);
  const checkinSnap = await getDoc(checkinRef);

  if (checkinSnap.exists()) {
    await updateDoc(checkinRef, {
      [`done.${habitId}`]: isDone,
      updatedAt: serverTimestamp(),
    });
  } else {
    await setDoc(checkinRef, {
      uid,
      date,
      done: { [habitId]: isDone },
      updatedAt: serverTimestamp(),
    });
  }
};

export const updateCheckinNotes = async (uid: string, date: string, notes: string) => {
  const checkinId = getCheckinId(uid, date);
  const checkinRef = doc(db, "checkins", checkinId);
  await setDoc(checkinRef, {
    uid,
    date,
    notes,
    updatedAt: serverTimestamp(),
  }, { merge: true });
};

// User Profile
export const subscribeToUserProfile = (uid: string, callback: (profile: UserProfile | null) => void) => {
  return onSnapshot(doc(db, "users", uid), (doc) => {
    if (doc.exists()) {
      callback(doc.data() as UserProfile);
    } else {
      callback(null);
    }
  });
};

export const updateUserProfile = async (uid: string, data: Partial<UserProfile>) => {
  const userRef = doc(db, "users", uid);
  await setDoc(userRef, {
    ...data,
    updatedAt: serverTimestamp(),
  }, { merge: true });
};

export const registerFcmToken = async (uid: string, token: string) => {
  const userRef = doc(db, "users", uid);
  await updateDoc(userRef, {
    [`fcmTokens.${token.replace(/\./g, '_')}`]: true,
    notificationsEnabled: true,
  });
};
