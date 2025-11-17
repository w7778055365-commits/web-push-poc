// Service Worker - 处理推送事件

self.addEventListener('install', () => {
  console.log('[SW] 安装中...');
  // 立即激活最新脚本，避免等待旧版本注销
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  console.log('[SW] 激活中...');
  // 让所有客户端立即受控
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  console.log('[SW] 收到 push 事件');
  
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (error) {
    console.error('[SW] push payload 解析失败', error);
  }

  console.log('[SW] Push 数据:', data);
  
  const title = data.title || '收到新推送';
  const options = {
    body: data.body || '点击查看详情',
    data: { url: data.url || '/' },
    badge: data.badge,
    icon: data.icon || 'https://www.svgrepo.com/show/279362/bell-notification.svg',
    tag: 'web-push-notification',
    requireInteraction: false, // 自动消失
    vibrate: [200, 100, 200], // 震动模式
    timestamp: Date.now()
  };

  event.waitUntil(
    self.registration
      .showNotification(title, options)
      .then(() => {
        console.log('[SW] 通知展示成功:', title);
      })
      .catch((error) => {
        console.error('[SW] 通知展示失败:', error);
      })
  );
});

self.addEventListener('notificationclick', (event) => {
  console.log('[SW] 通知被点击');
  
  event.notification.close();
  
  const targetUrl = event.notification.data?.url || '/';
  const fullUrl = new URL(targetUrl, self.location.origin).href;

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      // 尝试找到已打开的窗口
      for (const client of clientList) {
        if (client.url === fullUrl && 'focus' in client) {
          console.log('[SW] 聚焦到已有窗口');
          return client.focus();
        }
      }

      // 没有找到，打开新窗口
      if (clients.openWindow) {
        console.log('[SW] 打开新窗口:', fullUrl);
        return clients.openWindow(fullUrl);
      }

      return null;
    })
  );
});

self.addEventListener('notificationclose', (event) => {
  console.log('[SW] 通知被关闭');
});

// 处理推送订阅变更
self.addEventListener('pushsubscriptionchange', (event) => {
  console.log('[SW] 订阅发生变更');
  
  event.waitUntil(
    self.registration.pushManager.subscribe(event.oldSubscription.options)
      .then((subscription) => {
        console.log('[SW] 重新订阅成功');
        return fetch('/api/subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(subscription)
        });
      })
      .catch((error) => {
        console.error('[SW] 重新订阅失败:', error);
      })
  );
});

