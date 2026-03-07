import { messaging, getToken, onMessage, db } from "./firebase";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";

const VAPID_KEY = import.meta.env.VITE_FIREBASE_VAPID_KEY;

export const requestNotificationPermission = async (uid: string) => {
  if (!messaging) return;

  try {
    const permission = await Notification.requestPermission();
    if (permission === "granted") {
      const token = await getToken(messaging, {
        vapidKey: VAPID_KEY,
      });

      if (token) {
        console.log("FCM Token:", token);
        // Store token in Firestore
        await setDoc(doc(db, "fcm_tokens", uid), {
          token,
          updatedAt: serverTimestamp(),
        });
        return token;
      }
    }
  } catch (error) {
    console.error("Error getting FCM token:", error);
  }
  return null;
};

export const onMessageListener = () =>
  new Promise((resolve) => {
    if (!messaging) return;
    onMessage(messaging, (payload) => {
      console.log("Message received:", payload);
      resolve(payload);
    });
  });
