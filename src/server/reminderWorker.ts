import admin from "firebase-admin";
import cron from "node-cron";
import { format, parseISO } from "date-fns";
import { toZonedTime } from "date-fns-tz";

let db: admin.firestore.Firestore;
let messaging: admin.messaging.Messaging;

const initializeFirebase = () => {
  if (admin.apps.length) {
    db = admin.firestore();
    messaging = admin.messaging();
    return;
  }

  const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT;
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "oneall-4e654";

  try {
    if (serviceAccount) {
      console.log("Initializing Firebase Admin with Service Account...");
      admin.initializeApp({
        credential: admin.credential.cert(JSON.parse(serviceAccount)),
        projectId: projectId,
      });
    } else {
      console.warn("FIREBASE_SERVICE_ACCOUNT not found. Attempting applicationDefault...");
      admin.initializeApp({
        credential: admin.credential.applicationDefault(),
        projectId: projectId,
      });
    }
    db = admin.firestore();
    messaging = admin.messaging();
  } catch (error) {
    console.error("Failed to initialize Firebase Admin:", error);
    throw error;
  }
};

export const startReminderWorker = () => {
  console.log("Starting Reminder Worker...");
  
  // Run every minute
  cron.schedule("* * * * *", async () => {
    const now = new Date();
    
    try {
      // Ensure Firebase is initialized
      if (!db) initializeFirebase();

      console.log(`Checking reminders at ${now.toISOString()}`);
      
      const remindersSnapshot = await db.collection("reminders")
        .where("enabled", "==", true)
        .get();

      for (const doc of remindersSnapshot.docs) {
        const reminder = doc.data();
        const reminderId = doc.id;
        
        // Get user timezone
        const userSettingsDoc = await db.collection("users").doc(reminder.uid).get();
        const timezone = userSettingsDoc.exists ? userSettingsDoc.data()?.timezone : "UTC";
        
        if (isReminderDue(reminder, now, timezone)) {
          await sendNotification(reminder, reminderId);
        }
      }
    } catch (error: any) {
      if (error.code === 7 || error.message?.includes("PERMISSION_DENIED")) {
        console.error("CRITICAL: Firebase Permission Denied. Please check your FIREBASE_SERVICE_ACCOUNT and Firestore rules.");
      } else {
        console.error("Error in reminder worker:", error);
      }
    }
  });
};

const isReminderDue = (reminder: any, now: Date, timezone: string) => {
  const zonedNow = toZonedTime(now, timezone);
  const currentTime = format(zonedNow, "HH:mm");
  
  // Check if time matches
  if (currentTime !== reminder.time) return false;
  
  // Check if already sent in the last hour to avoid duplicates within the same minute/window
  const lastSentAt = reminder.lastSentAt?.toDate();
  if (lastSentAt && (now.getTime() - lastSentAt.getTime()) < 3600000) {
    return false;
  }

  const dayOfWeek = zonedNow.getDay(); // 0 (Sun) - 6 (Sat)
  const dayOfMonth = zonedNow.getDate();

  switch (reminder.frequency) {
    case "daily":
      return true;
    case "weekly":
      return reminder.daysOfWeek?.includes(dayOfWeek);
    case "multiple-days":
      return reminder.daysOfWeek?.includes(dayOfWeek);
    case "monthly":
      return reminder.dayOfMonth === dayOfMonth;
    case "bi-weekly":
      if (!reminder.specificDate) return false;
      const startDate = parseISO(reminder.specificDate);
      const diffDays = Math.floor((zonedNow.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
      return diffDays >= 0 && diffDays % 14 === 0;
    default:
      return false;
  }
};

const sendNotification = async (reminder: any, reminderId: string) => {
  try {
    // Get target title
    let title = "Habit Reminder";
    if (reminder.targetType === "habit") {
      const habitDoc = await db.collection("habits").doc(reminder.targetId).get();
      if (habitDoc.exists) title = habitDoc.data()?.title;
    } else {
      // For subhabits, we need to find it. This is a bit more complex since they are subcollections.
      // We'll search all habits for this user.
      const habitsSnapshot = await db.collection("habits").where("uid", "==", reminder.uid).get();
      for (const hDoc of habitsSnapshot.docs) {
        const subhabitDoc = await hDoc.ref.collection("subhabits").doc(reminder.targetId).get();
        if (subhabitDoc.exists) {
          title = subhabitDoc.data()?.title;
          break;
        }
      }
    }

    // Get user's FCM token
    const tokenDoc = await db.collection("fcm_tokens").doc(reminder.uid).get();
    if (!tokenDoc.exists) {
      console.log(`No FCM token found for user ${reminder.uid}`);
      return;
    }
    const token = tokenDoc.data()?.token;

    const message = {
      notification: {
        title: title,
        body: `Time for your ${reminder.targetType} reminder`,
      },
      token: token,
    };

    await messaging.send(message);
    console.log(`Notification sent to ${reminder.uid} for ${reminder.targetType} ${reminder.targetId}`);

    // Update lastSentAt
    await db.collection("reminders").doc(reminderId).update({
      lastSentAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  } catch (error) {
    console.error("Error sending notification:", error);
  }
};
