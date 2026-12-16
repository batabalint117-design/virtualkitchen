importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "AIzaSyDvmgSzU3BZ8L45wNy-b8L96EEcTfK4vRk",
  authDomain: "uj-app-94a78.firebaseapp.com",
  projectId: "uj-app-94a78",
  storageBucket: "uj-app-94a78.firebasestorage.app",
  messagingSenderId: "42338157227",
  appId: "1:42338157227:web:493c87ae43e85908342dae"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const notification = payload.notification || {};
  const data = payload.data || {};
  const title = notification.title || data.title || 'Virtual Kitchen';
  const options = {
    body: notification.body || data.body || '',
    icon: notification.icon || '/vk_monogram_log.svg',
    data: { url: data.url || '/' }
  };
  self.registration.showNotification(title, options);
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/';

  event.waitUntil((async () => {
    const clientList = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of clientList) {
      if ('focus' in client) {
        try {
          await client.focus();
          return;
        } catch (err) {
          console.warn('Nem sikerült az ablak előtérbe hozása:', err);
        }
      }
    }
    if (clients.openWindow) {
      await clients.openWindow(targetUrl);
    }
  })());
});
