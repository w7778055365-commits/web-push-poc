// 简易 Express + web-push 服务端，用来验证 PWA 推送流程
const path = require('path');
const express = require('express');
const webpush = require('web-push');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 4000;

const VAPID_FILE = path.join(__dirname, 'vapid-keys.json');

/**
 * 保证 VAPID 密钥在磁盘持久化：有文件就读取，没有就生成后写入。
 */
function loadVapidKeys() {
  if (fs.existsSync(VAPID_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(VAPID_FILE, 'utf8'));
      if (parsed.publicKey && parsed.privateKey) {
        console.log(`[vapid] 读取已存在的 VAPID 密钥 ${VAPID_FILE}`);
        return parsed;
      }
    } catch (error) {
      console.warn('[vapid] 解析已存在的 VAPID 文件失败，重新生成', error.message);
    }
  }

  const generated = webpush.generateVAPIDKeys();
  fs.writeFileSync(VAPID_FILE, JSON.stringify(generated, null, 2));
  console.log(`[vapid] 生成新的 VAPID 密钥并写入 ${VAPID_FILE}`);
  return generated;
}

const vapidKeys = loadVapidKeys();
webpush.setVapidDetails('mailto:web-push-poc@example.com', vapidKeys.publicKey, vapidKeys.privateKey);

// 使用内存 Map 暂存订阅信息，重启后会清空
const subscriptions = new Map();

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

// 前端获取公钥以便调用 PushManager.subscribe
app.get('/api/vapid-public-key', (req, res) => {
  res.json({ key: vapidKeys.publicKey });
});

// 保存订阅对象（endpoint + 密钥）
app.post('/api/subscribe', (req, res) => {
  const subscription = req.body;

  if (!subscription || !subscription.endpoint) {
    return res.status(400).json({ error: '缺少订阅数据' });
  }

  subscriptions.set(subscription.endpoint, { subscription, createdAt: new Date().toISOString() });
  res.status(201).json({ ok: true, total: subscriptions.size });
});

// 手动触发广播推送
app.post('/api/push', async (req, res) => {
  const { title = '有新的服务请求', body = '点击打开页面查看详情', url = '/' } = req.body || {};
  const payload = JSON.stringify({ title, body, url });
  const results = [];

  for (const [endpoint, record] of subscriptions.entries()) {
    console.log(`[push] 准备发送到 ${endpoint}`);
    try {
      await webpush.sendNotification(record.subscription, payload);
      console.log(`[push] 成功发送到 ${endpoint}`);
      results.push({ endpoint, ok: true });
    } catch (error) {
      const shouldRemove = error.statusCode === 404 || error.statusCode === 410;
      if (shouldRemove) {
        subscriptions.delete(endpoint);
      }
      console.error('[push] 发送失败', endpoint, error.statusCode, error.body || error.message);
      results.push({ endpoint, ok: false, error: error.message });
    }
  }

  res.json({ attempted: results.length, delivered: results.filter((item) => item.ok).length, results });
});

// 方便清理所有订阅
app.delete('/api/subscriptions', (req, res) => {
  subscriptions.clear();
  res.json({ ok: true });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Web Push PoC 已启动：http://localhost:${PORT}`);
});
