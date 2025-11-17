const statusEl = document.getElementById('status');
const logEl = document.getElementById('log');
const triggerForm = document.getElementById('triggerForm');

const logMessage = (message) => {
  const timestamp = new Date().toLocaleTimeString();
  logEl.textContent = `[${timestamp}] ${message}\n` + logEl.textContent;
};

// 将 VAPID 公钥从 base64Url 转为 Uint8Array，供 PushManager 使用
const urlB64ToUint8Array = (base64String) => {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  return Uint8Array.from([...rawData].map((char) => char.charCodeAt(0)));
};

const postJSON = async (url, body) => {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });

  if (!response.ok) {
    throw new Error(`请求失败：${response.status}`);
  }

  return response.json();
};

async function registerAndSubscribe() {
  if (!('serviceWorker' in navigator)) {
    throw new Error('当前浏览器不支持 Service Worker');
  }

  if (!('PushManager' in window)) {
    throw new Error('当前浏览器不支持 Push API');
  }

  const registration = await navigator.serviceWorker.register('/sw.js');
  await navigator.serviceWorker.ready;
  logMessage('Service Worker 注册完成');
  console.log('[app] 当前 Service Worker', registration);

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    throw new Error('用户未授予通知权限');
  }
  logMessage('已获得通知权限');

  const { key } = await fetch('/api/vapid-public-key').then((res) => res.json());
  console.log('[app] 从服务器获取到的 VAPID 公钥', key);
  const applicationServerKey = urlB64ToUint8Array(key);

  let subscription = await registration.pushManager.getSubscription();
  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey
    });
    logMessage('创建新的 Push 订阅');
    console.log('[app] 新订阅对象', subscription);
  } else {
    logMessage('复用已有订阅');
    console.log('[app] 复用的订阅对象', subscription);
  }

  await postJSON('/api/subscribe', subscription);
  logMessage('订阅信息已上传到服务器');
  statusEl.textContent = '订阅成功，可接收推送';
}

async function init() {
  try {
    statusEl.textContent = '正在配置推送…';
    await registerAndSubscribe();
  } catch (error) {
    console.error(error);
    statusEl.textContent = error.message;
    logMessage(error.message);
  }
}

init();

triggerForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const formData = new FormData(triggerForm);
  const body = {
    title: formData.get('title'),
    body: formData.get('body'),
    url: formData.get('url')
  };

  try {
    const response = await postJSON('/api/push', body);
    logMessage(
      `尝试推送 ${response.attempted} 个订阅，成功 ${response.delivered} 个，详细：${JSON.stringify(
        response.results
      )}`
    );
  } catch (error) {
    logMessage(`推送失败：${error.message}`);
  }
});
