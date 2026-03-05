importScripts('https://www.gstatic.com/firebasejs/9.0.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.0.0/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "AIzaSyAw5aadAgMBuw6uyRVcK_IkkocqcseeAnM",
  authDomain: "oneall-4e654.firebaseapp.com",
  projectId: "oneall-4e654",
  storageBucket: "oneall-4e654.firebasestorage.app",
  messagingSenderId: "146172710548",
  appId: "1:146172710548:web:e841b0ebcbe05449caee81"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw.js] Received background message ', payload);
  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
    icon: '/logo192.png'
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});
