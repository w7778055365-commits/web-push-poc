// 前端主应用逻辑
const statusEl = document.getElementById('status');
const identifierBox = document.getElementById('identifierBox');
const identifierEl = document.getElementById('identifier');
const logEl = document.getElementById('log');
const subscribeBtn = document.getElementById('subscribeBtn');
const unsubscribeBtn = document.getElementById('unsubscribeBtn');
const broadcastForm = document.getElementById('broadcastForm');
const targetedForm = document.getElementById('targetedForm');
const refreshBtn = document.getElementById('refreshBtn');
const subscriptionsList = document.getElementById('subscriptionsList');

// 全局变量
let currentSubscription = null;
let currentIdentifier = null;
let swRegistration = null;

// 日志记录函数
const logMessage = (message, type = 'info') => {
  const timestamp = new Date().toLocaleTimeString();
  const entry = document.createElement('div');
  entry.className = `log-entry log-${type}`;
  entry.innerHTML = `<span class="log-time">[${timestamp}]</span> ${message}`;
  logEl.insertBefore(entry, logEl.firstChild);
};

// 更新状态显示
const updateStatus = (message, type = 'info') => {
  statusEl.textContent = message;
  statusEl.className = `status ${type}`;
};

// 更新按钮状态
const updateButtons = (subscribed) => {
  if (subscribed) {
    subscribeBtn.disabled = true;
    unsubscribeBtn.disabled = false;
    identifierBox.style.display = 'block';
  } else {
    subscribeBtn.disabled = false;
    unsubscribeBtn.disabled = true;
    identifierBox.style.display = 'none';
  }
};

// 将 VAPID 公钥从 base64Url 转为 Uint8Array
const urlB64ToUint8Array = (base64String) => {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  return Uint8Array.from([...rawData].map((char) => char.charCodeAt(0)));
};

// POST JSON 请求
const postJSON = async (url, body) => {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });

  const data = await response.json();
  
  if (!response.ok) {
    throw new Error(data.error || `请求失败：${response.status}`);
  }

  return data;
};

// 注册 Service Worker
async function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) {
    throw new Error('当前浏览器不支持 Service Worker');
  }

  swRegistration = await navigator.serviceWorker.register('/sw.js');
  await navigator.serviceWorker.ready;
  logMessage('✅ Service Worker 注册完成', 'success');
  return swRegistration;
}

// 请求通知权限
async function requestNotificationPermission() {
  if (!('Notification' in window)) {
    throw new Error('当前浏览器不支持通知 API');
  }

  const permission = await Notification.requestPermission();
  
  if (permission !== 'granted') {
    throw new Error('用户未授予通知权限');
  }
  
  logMessage('✅ 已获得通知权限', 'success');
  return permission;
}

// 订阅推送
async function subscribeToPush() {
  try {
    updateStatus('正在订阅推送...', 'info');
    logMessage('🔄 开始订阅流程...');

    // 注册 Service Worker
    const registration = swRegistration || await registerServiceWorker();

    // 请求通知权限
    await requestNotificationPermission();

    // 获取 VAPID 公钥
    const { key } = await fetch('/api/vapid-public-key').then((res) => res.json());
    const applicationServerKey = urlB64ToUint8Array(key);

    // 检查是否已有订阅
    let subscription = await registration.pushManager.getSubscription();
    
    if (!subscription) {
      // 创建新订阅
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey
      });
      console.log(subscription)
      logMessage('📝 创建新的 Push 订阅', 'success');
    } else {
      logMessage('♻️ 使用已有订阅', 'info');
    }

    // 上传订阅信息到服务器
    const result = await postJSON('/api/subscribe', subscription);

    currentSubscription = subscription;
    currentIdentifier = result.identifier;
    identifierEl.textContent = result.identifier;

    updateStatus(`✅ 订阅成功！当前共有 ${result.total} 个订阅`, 'success');
    logMessage(`✅ 订阅信息已保存，标识: ${result.identifier}`, 'success');
    updateButtons(true);

  } catch (error) {
    console.error('订阅失败:', error);
    updateStatus(`❌ 订阅失败: ${error.message}`, 'error');
    logMessage(`❌ 订阅失败: ${error.message}`, 'error');
    updateButtons(false);
  }
}

// 取消订阅
async function unsubscribeFromPush() {
  try {
    if (!currentSubscription || !currentIdentifier) {
      throw new Error('当前没有活跃的订阅');
    }

    updateStatus('正在取消订阅...', 'info');
    logMessage('🔄 开始取消订阅...');

    // 从服务器删除订阅
    await postJSON('/api/unsubscribe', { identifier: currentIdentifier });

    // 取消浏览器订阅
    await currentSubscription.unsubscribe();

    currentSubscription = null;
    currentIdentifier = null;
    identifierEl.textContent = '-';

    updateStatus('✅ 已取消订阅', 'warning');
    logMessage('✅ 订阅已成功取消', 'success');
    updateButtons(false);

  } catch (error) {
    console.error('取消订阅失败:', error);
    updateStatus(`❌ 取消订阅失败: ${error.message}`, 'error');
    logMessage(`❌ 取消订阅失败: ${error.message}`, 'error');
  }
}

// 检查现有订阅
async function checkExistingSubscription() {
  try {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      throw new Error('当前浏览器不支持 Web Push');
    }

    const registration = await navigator.serviceWorker.register('/sw.js');
    await navigator.serviceWorker.ready;
    swRegistration = registration;

    const subscription = await registration.pushManager.getSubscription();
    
    if (subscription) {
      // 已有订阅，上传到服务器以获取标识
      const result = await postJSON('/api/subscribe', subscription);
      currentSubscription = subscription;
      currentIdentifier = result.identifier;
      identifierEl.textContent = result.identifier;
      
      updateStatus(`✅ 已订阅推送（共 ${result.total} 个订阅）`, 'success');
      logMessage('✅ 检测到已有订阅', 'success');
      updateButtons(true);
    } else {
      updateStatus('未订阅推送通知', 'warning');
      logMessage('ℹ️ 当前未订阅推送', 'info');
      updateButtons(false);
    }
  } catch (error) {
    console.error('检查订阅失败:', error);
    updateStatus(`❌ ${error.message}`, 'error');
    logMessage(`❌ ${error.message}`, 'error');
    updateButtons(false);
  }
}

// 发送广播推送
async function sendBroadcastPush(formData) {
  try {
    logMessage('🔄 正在发送广播推送...');
    
    const data = {
      title: formData.get('title'),
      body: formData.get('body'),
      url: formData.get('url')
    };

    const result = await postJSON('/api/push/all', data);
    
    logMessage(
      `✅ 广播推送完成：尝试 ${result.attempted} 个，成功 ${result.delivered} 个`,
      'success'
    );
    
  } catch (error) {
    logMessage(`❌ 广播推送失败: ${error.message}`, 'error');
  }
}

// 发送定向推送
async function sendTargetedPush(formData) {
  try {
    const targetIdentifier = formData.get('targetIdentifier');
    logMessage(`🔄 正在向 ${targetIdentifier} 发送推送...`);
    
    const data = {
      title: formData.get('title'),
      body: formData.get('body'),
      url: formData.get('url')
    };

    const result = await postJSON(`/api/push/${targetIdentifier}`, data);
    
    logMessage(`✅ 定向推送成功: ${result.message}`, 'success');
    
  } catch (error) {
    logMessage(`❌ 定向推送失败: ${error.message}`, 'error');
  }
}

// 加载订阅列表
async function loadSubscriptions() {
  try {
    logMessage('🔄 正在加载订阅列表...');
    
    const response = await fetch('/api/subscriptions');
    const result = await response.json();
    
    if (!result.success) {
      throw new Error(result.error);
    }

    const { subscriptions, total } = result;
    
    if (subscriptions.length === 0) {
      subscriptionsList.innerHTML = '<div class="empty-state">暂无订阅</div>';
    } else {
      subscriptionsList.innerHTML = subscriptions.map(sub => `
        <div class="subscription-item">
          <div class="subscription-id">${sub.identifier}</div>
          <div class="subscription-meta">
            ${sub.user_agent ? `浏览器: ${sub.user_agent.substring(0, 60)}...` : ''}
            <br>创建时间: ${new Date(sub.created_at).toLocaleString('zh-CN')}
          </div>
        </div>
      `).join('');
    }
    
    logMessage(`✅ 加载完成，共 ${total} 个订阅`, 'success');
    
  } catch (error) {
    logMessage(`❌ 加载订阅列表失败: ${error.message}`, 'error');
    subscriptionsList.innerHTML = '<div class="empty-state">加载失败</div>';
  }
}

// 事件监听
subscribeBtn.addEventListener('click', subscribeToPush);
unsubscribeBtn.addEventListener('click', unsubscribeFromPush);
refreshBtn.addEventListener('click', loadSubscriptions);

broadcastForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  await sendBroadcastPush(new FormData(broadcastForm));
});

targetedForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  await sendTargetedPush(new FormData(targetedForm));
});

// 初始化
checkExistingSubscription();
logMessage('🚀 应用已启动');

