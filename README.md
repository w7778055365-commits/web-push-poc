# Web Push 推送管理系统

一个完整的 Web Push 推送解决方案，支持前后端分离、MySQL 数据库存储、浏览器唯一标识管理、订阅/取消订阅、广播推送和定向推送。

## ✨ 功能特性

- 🔐 **安全可靠**：使用 VAPID 密钥进行身份验证
- 💾 **持久化存储**：MySQL 数据库存储订阅信息
- 🆔 **唯一标识**：为每个浏览器生成 MD5 唯一标识
- 📱 **订阅管理**：支持主动订阅和取消订阅
- 📢 **广播推送**：向所有订阅者发送推送通知
- 🎯 **定向推送**：通过唯一标识向指定浏览器发送推送
- 🎨 **现代化 UI**：漂亮的渐变色界面设计
- 📊 **订阅列表**：实时查看所有订阅者信息
- 📝 **操作日志**：记录所有操作和推送结果

## 🏗️ 技术架构

### 后端
- **Node.js** + **Express**：Web 服务框架
- **MySQL2**：数据库连接和操作
- **web-push**：Web Push 协议实现
- **cors**：跨域资源共享支持
- **dotenv**：环境变量管理

### 前端
- **React 18**：现代化 UI 框架
- **TypeScript**：类型安全
- **Material-UI (MUI)**：优秀的 UI 组件库
- **Axios**：HTTP 客户端
- **Vite**：快速的构建工具
- **Service Worker**：PWA 核心技术
- **Push API**：浏览器推送 API
- **Notification API**：通知 API

### 数据库
- **MySQL**：关系型数据库
- 表结构：`subscriptions`（订阅信息表）

## 📋 系统要求

- Node.js >= 18
- MySQL >= 5.7
- 支持 Service Worker 和 Push API 的现代浏览器（Chrome、Firefox、Edge 等）

## 🚀 快速开始

### 1. 安装后端依赖

```bash
npm install
```

### 2. 安装前端依赖

```bash
cd frontend
npm install
cd ..
```

> 📱 **手机测试提示：** 如需在手机上测试，请查看 [HTTPS_SETUP.md](./HTTPS_SETUP.md) 配置 HTTPS 环境（推荐使用 ngrok）

### 3. 配置数据库

确保 MySQL 服务已启动，然后配置数据库连接信息。

**方式一：使用环境变量**

创建 `.env` 文件（参考 `.env.example`）：

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=web_push_db

PORT=4000
VAPID_EMAIL=web-push-poc@example.com
```

**方式二：直接修改默认配置**

编辑 `server/db.js` 文件中的数据库配置：

```javascript
const dbConfig = {
  host: 'localhost',
  port: 3306,
  user: 'root',
  password: 'your_password',
  database: 'web_push_db'
};
```

### 4. 启动服务

**方式一：开发模式（推荐）**

前端和后端分别启动，支持热更新：

```bash
# 终端1：启动后端
npm run dev

# 终端2：启动前端
npm run frontend:dev
```

然后访问：`http://localhost:3000`

**方式二：生产模式**

先构建前端，然后启动后端：

```bash
# 构建前端
npm run frontend:build

# 启动后端
npm start
```

然后访问：`http://localhost:4000`

服务启动后会自动：
- 创建数据库（如果不存在）
- 创建 `subscriptions` 表（如果不存在）
- 生成 VAPID 密钥（如果不存在）

## 📚 API 接口文档

### 获取 VAPID 公钥

```
GET /api/vapid-public-key
```

**响应示例：**
```json
{
  "key": "BLdqJNPEL5-a0j4Q2PlvbOy-Lm6HXuY6MmEMtFrAWKQ..."
}
```

### 订阅推送

```
POST /api/subscribe
Content-Type: application/json
```

**请求体：**
```json
{
  "endpoint": "https://fcm.googleapis.com/fcm/send/...",
  "keys": {
    "p256dh": "...",
    "auth": "..."
  }
}
```

**响应示例：**
```json
{
  "success": true,
  "identifier": "a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6",
  "total": 5,
  "message": "订阅成功"
}
```

### 取消订阅

```
POST /api/unsubscribe
Content-Type: application/json
```

**请求体：**
```json
{
  "identifier": "a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6"
}
```

**响应示例：**
```json
{
  "success": true,
  "message": "取消订阅成功"
}
```

### 获取所有订阅

```
GET /api/subscriptions
```

**响应示例：**
```json
{
  "success": true,
  "total": 5,
  "subscriptions": [
    {
      "identifier": "a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6",
      "user_agent": "Mozilla/5.0...",
      "created_at": "2025-11-17T08:00:00.000Z",
      "updated_at": "2025-11-17T08:00:00.000Z"
    }
  ]
}
```

### 广播推送（向所有订阅者）

```
POST /api/push/all
Content-Type: application/json
```

**请求体：**
```json
{
  "title": "新的工单待处理",
  "body": "系统检测到一条新的服务请求",
  "url": "/"
}
```

**响应示例：**
```json
{
  "success": true,
  "attempted": 5,
  "delivered": 4,
  "results": [
    {
      "identifier": "a1b2c3d4...",
      "success": true
    }
  ]
}
```

### 定向推送（向指定浏览器）

```
POST /api/push/:identifier
Content-Type: application/json
```

**请求体：**
```json
{
  "title": "您有一条专属消息",
  "body": "这是一条只发送给您的推送消息",
  "url": "/"
}
```

**响应示例：**
```json
{
  "success": true,
  "identifier": "a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6",
  "message": "推送发送成功"
}
```

### 清空所有订阅（测试用）

```
DELETE /api/subscriptions
```

**响应示例：**
```json
{
  "success": true,
  "message": "所有订阅已清空"
}
```

## 🗄️ 数据库结构

### subscriptions 表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT | 主键，自增 |
| identifier | VARCHAR(32) | 浏览器唯一标识（MD5），唯一索引 |
| endpoint | TEXT | 推送端点 URL |
| p256dh | TEXT | 公钥 |
| auth | TEXT | 认证密钥 |
| user_agent | TEXT | 浏览器 UA |
| created_at | TIMESTAMP | 创建时间 |
| updated_at | TIMESTAMP | 更新时间 |

## 🔑 浏览器唯一标识生成规则

浏览器唯一标识通过以下方式生成：

```javascript
MD5(endpoint + p256dh + auth)
```

这确保了：
- 每个浏览器的订阅都有唯一标识
- 标识符长度固定为 32 位
- 即使重新订阅，相同浏览器的标识符保持一致

## 🎯 使用场景

### 1. 订阅推送
1. 访问系统首页
2. 点击"订阅推送通知"按钮
3. 浏览器会请求通知权限，点击"允许"
4. 订阅成功后，会显示浏览器的唯一标识（MD5）

### 2. 广播推送
1. 在"广播推送"卡片中填写通知标题、内容和跳转 URL
2. 点击"发送广播推送"按钮
3. 所有订阅者都会收到推送通知

### 3. 定向推送
1. 在"定向推送"卡片中输入目标浏览器的唯一标识（MD5）
2. 填写通知标题、内容和跳转 URL
3. 点击"发送定向推送"按钮
4. 只有指定的浏览器会收到推送通知

### 4. 查看订阅列表
1. 在"所有订阅列表"卡片中点击"刷新列表"按钮
2. 查看所有订阅者的标识符、浏览器 UA 和订阅时间
3. 复制标识符用于定向推送

### 5. 取消订阅
1. 点击"取消订阅"按钮
2. 当前浏览器的订阅会被删除
3. 不再接收推送通知

## 📂 项目结构

```
web-push-poc/
├── frontend/               # React 前端源码
│   ├── src/
│   │   ├── components/    # React 组件
│   │   ├── services/      # API 服务
│   │   ├── types/         # TypeScript 类型
│   │   ├── utils/         # 工具函数
│   │   ├── App.tsx        # 主应用
│   │   └── main.tsx       # 入口文件
│   ├── public/
│   │   ├── sw.js          # Service Worker
│   │   └── manifest.json  # PWA 配置
│   ├── package.json       # 前端依赖
│   ├── tsconfig.json      # TypeScript 配置
│   └── vite.config.ts     # Vite 配置
├── client/                 # 前端构建输出（生产用）
├── server/                 # 后端代码
│   └── db.js              # 数据库操作模块
├── server.js              # 后端主程序
├── package.json           # 后端依赖
├── .env                   # 环境变量配置
├── vapid-keys.json        # VAPID 密钥（自动生成）
├── database.sql           # 数据库初始化脚本
├── HTTPS_SETUP.md         # HTTPS 配置指南
└── README.md              # 说明文档
```

## 🔧 开发说明

### 修改数据库连接

编辑 `server/db.js`：

```javascript
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'web_push_db'
};
```

### 修改服务端口

编辑 `server.js` 或使用环境变量：

```javascript
const PORT = process.env.PORT || 4000;
```

### 重新生成 VAPID 密钥

删除 `vapid-keys.json` 文件，重启服务会自动生成新的密钥。

**注意：** 更换密钥后，所有已有的订阅都会失效，需要重新订阅。

## 🐛 常见问题

### 1. 推送无法接收

- 确认浏览器已授予通知权限
- 确认已成功订阅推送
- 检查浏览器是否支持 Service Worker 和 Push API
- 确认 VAPID 密钥配置正确

### 2. 数据库连接失败

- 确认 MySQL 服务已启动
- 检查数据库连接配置是否正确
- 确认数据库用户权限

### 3. HTTPS 要求

Service Worker 和 Push API 要求使用 HTTPS（本地开发可以使用 localhost）。

**手机测试：** 需要 HTTPS 环境，推荐使用 ngrok：
```bash
# 终端1：启动服务
npm start

# 终端2：启动 ngrok
ngrok http 4000
```

详细配置请查看 [HTTPS_SETUP.md](./HTTPS_SETUP.md)

### 4. 订阅失效

如果推送返回 404 或 410 错误，说明订阅已失效，系统会自动从数据库中删除。

## 📖 参考资料

- [Web Push Protocol](https://datatracker.ietf.org/doc/html/rfc8030)
- [Service Worker API](https://developer.mozilla.org/zh-CN/docs/Web/API/Service_Worker_API)
- [Push API](https://developer.mozilla.org/zh-CN/docs/Web/API/Push_API)
- [Notification API](https://developer.mozilla.org/zh-CN/docs/Web/API/Notifications_API)
- [web-push-libs](https://github.com/web-push-libs/web-push)

## 📄 许可证

MIT License

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

---

**享受推送通知的乐趣！** 🎉

