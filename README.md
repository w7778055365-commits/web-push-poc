# Web Push 本地 PoC

> 目的：用最小代码验证 Service Worker + Push API + web-push 服务端的完整链路，方便以后嫁接到正式后端。

## 目录结构

```
web-push-poc/
├── package.json          # 依赖与脚本
├── server.js             # Express + web-push 服务
├── vapid-keys.json       # 自动生成并持久化的 VAPID 密钥
└── public                # 静态页面、前端脚本、Service Worker
    ├── index.html
    ├── app.js
    └── sw.js
```

## 启动步骤

```bash
cd /home/yan/projects/web-push-poc
npm install
npm start
```

- 服务器默认监听 `http://localhost:4000`。
- 由于运行在 `localhost`，无需额外 TLS 证书，浏览器即可允许 Service Worker。
- 首次启动时会自动在目录下生成 `vapid-keys.json` 并复用其中的公私钥，重启不会造成订阅失效。如要重置，可删除该文件后重启服务并重新订阅。

## 使用流程

1. 浏览器访问 `http://localhost:4000`，根据提示授予通知权限。
2. 页面会自动向 `/api/subscribe` 提交 subscription 对象，服务端暂存在内存 `Map` 中。
3. 在页面表单输入想要推送的标题/正文/URL，提交后命中 `/api/push`，把消息广播给所有订阅。
4. Service Worker 监听 `push` 事件展示通知，点击通知会尝试把已有标签页聚焦，没有的话再打开新窗口。
5. `DELETE /api/subscriptions` 可以快速清理缓存（可用 `curl -X DELETE http://localhost:4000/api/subscriptions`）。

## 可扩展思路

- 把 `subscriptions` 改为数据库表，同时记录 `engineer_id`、`user_agent`、`last_seen_at` 等字段。
- 在业务逻辑中写入“推送任务”表，异步 worker 读取后调用 `/api/push` 同样的逻辑。
- 固定 VAPID 密钥并通过环境变量加载，保证订阅在服务重启后依然有效。
- 将 payload 缩减为 `requestId` 等关键字段，前端收到后再请求详情，避免推送内容泄露。
