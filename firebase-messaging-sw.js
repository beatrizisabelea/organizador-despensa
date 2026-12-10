// Service worker das notificações (Firebase Cloud Messaging). Mostra a notificação com o app fechado.
importScripts("https://www.gstatic.com/firebasejs/10.12.5/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.12.5/firebase-messaging-compat.js");
firebase.initializeApp({
  apiKey: "AIzaSyCstQnzclXYAt4lZC-QHUWqPqCyrmGt-LQ",
  authDomain: "planejamento-despensa.firebaseapp.com",
  projectId: "planejamento-despensa",
  storageBucket: "planejamento-despensa.firebasestorage.app",
  messagingSenderId: "785937846651",
  appId: "1:785937846651:web:3cc22440933293f2bdadde"
});
firebase.messaging();
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(clients.openWindow(self.registration.scope));
});
