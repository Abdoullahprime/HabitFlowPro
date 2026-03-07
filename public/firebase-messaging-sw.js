importScripts('https://www.gstatic.com/firebasejs/10.10.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.10.0/firebase-messaging-compat.js');

const firebaseConfig = {
  apiKey: "AIzaSyAw5aadAgMBuw6uyRVcK_IkkocqcseeAnM",
  authDomain: "oneall-4e654.firebaseapp.com",
  projectId: "oneall-4e654",
  storageBucket: "oneall-4e654.firebasestorage.app",
  messagingSenderId: "146172710548",
  appId: "1:146172710548:web:e841b0ebcbe05449caee81",
};

firebase.initializeApp(firebaseConfig);

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw.js] Received background message ', payload);
  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
    icon: '/favicon.ico'
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});
