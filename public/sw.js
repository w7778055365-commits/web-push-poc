self.addEventListener('install', () => {
  // 立即激活最新脚本，避免等待旧版本注销
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  // 让所有客户端立即受控
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (error) {
    console.error('[sw] push payload 解析失败', error);
  }

  console.log('[sw] 收到 push 事件', data);
  const title = data.title || '收到推送';
  const options = {
    body: data.body || '没有正文内容',
    data: { url: data.url || '/' },
    badge: data.badge,
    icon: data.icon || 'https://www.svgrepo.com/show/279362/bell-notification.svg',
    tag: 'web-push-poc'
  };

  event.waitUntil(
    self.registration
      .showNotification(title, options)
      .then(() => console.log('[sw] 通知展示完成', title))
      .catch((error) => console.error('[sw] 通知展示失败', error))
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || '/';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.endsWith(targetUrl) && 'focus' in client) {
          return client.focus();
        }
      }

      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }

      return null;
    })
  );
});
