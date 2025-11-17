# Web Push 前端 - React + TypeScript + MUI

基于 React + TypeScript + Material-UI + Axios 构建的 Web Push 推送管理系统前端。

## 🚀 快速开始

### 安装依赖

```bash
cd frontend
npm install
```

### 开发模式

```bash
npm run dev
```

前端会在 `http://localhost:3000` 启动，并自动代理 API 请求到后端 `http://localhost:4000`。

### 构建生产版本

```bash
npm run build
```

构建后的文件会输出到 `../client` 目录，可以直接被后端服务器使用。

## 📦 技术栈

- **React 18** - UI 框架
- **TypeScript** - 类型安全
- **Vite** - 构建工具
- **Material-UI (MUI)** - UI 组件库
- **Axios** - HTTP 客户端
- **Emotion** - CSS-in-JS

## 🎯 核心功能

### 1. PWA 安装提示
- 当 Service Worker 就绪后自动显示安装提示
- 支持将应用添加到主屏幕
- 优雅的用户体验

### 2. 推送订阅管理
- 一键订阅/取消订阅
- 显示浏览器唯一标识（MD5）
- 实时状态更新

### 3. 推送发送
- **广播推送**：向所有订阅者发送
- **定向推送**：向指定标识发送
- 自定义标题、内容和跳转 URL

### 4. 订阅列表
- 查看所有订阅者信息
- 显示浏览器 UA 和订阅时间
- 一键刷新

### 5. 操作日志
- 实时记录所有操作
- 彩色日志分类
- 最多保留 50 条记录

## 📂 项目结构

```
frontend/
├── public/
│   ├── sw.js              # Service Worker
│   └── manifest.json      # PWA 配置
├── src/
│   ├── components/        # React 组件
│   │   ├── InstallPrompt.tsx      # PWA 安装提示
│   │   ├── StatusCard.tsx         # 状态卡片
│   │   ├── BroadcastPushForm.tsx  # 广播推送表单
│   │   ├── TargetedPushForm.tsx   # 定向推送表单
│   │   ├── SubscriptionsList.tsx  # 订阅列表
│   │   └── ActivityLog.tsx        # 操作日志
│   ├── services/          # API 服务
│   │   └── api.ts         # API 调用
│   ├── types/             # TypeScript 类型
│   │   └── index.ts       # 类型定义
│   ├── utils/             # 工具函数
│   │   └── webpush.ts     # Web Push 工具
│   ├── App.tsx            # 主应用
│   ├── main.tsx           # 入口文件
│   └── vite-env.d.ts      # Vite 类型声明
├── index.html             # HTML 模板
├── package.json           # 依赖配置
├── tsconfig.json          # TypeScript 配置
└── vite.config.ts         # Vite 配置
```

## 🔧 开发说明

### 代理配置

`vite.config.ts` 中配置了 API 代理：

```typescript
proxy: {
  '/api': {
    target: 'http://localhost:4000',
    changeOrigin: true,
  },
}
```

### 构建输出

构建时会将文件输出到 `../client` 目录：

```typescript
build: {
  outDir: '../client',
  emptyOutDir: true,
}
```

### TypeScript 配置

- 严格模式开启
- 使用 ES2020 标准
- 支持 JSX

## 📱 PWA 功能

### manifest.json

定义了应用的基本信息：
- 应用名称
- 图标
- 主题色
- 显示模式（standalone）

### Service Worker

处理推送事件：
- 接收推送消息
- 显示通知
- 处理通知点击
- 管理订阅变更

### 安装提示

监听 `beforeinstallprompt` 事件，在 Service Worker 就绪后显示自定义安装提示。

## 🎨 UI 设计

### Material-UI 主题

```typescript
const theme = createTheme({
  palette: {
    primary: {
      main: '#667eea',
    },
    secondary: {
      main: '#764ba2',
    },
  },
});
```

### 响应式设计

使用 MUI 的 Grid 系统和 Breakpoints 确保在各种设备上都有良好的显示效果。

## 🔐 类型安全

所有 API 调用和组件 Props 都有完整的 TypeScript 类型定义，确保类型安全。

## 📝 开发建议

1. **组件开发**：每个组件职责单一，便于维护
2. **状态管理**：使用 React Hooks 管理状态
3. **错误处理**：所有异步操作都有 try-catch 包裹
4. **用户反馈**：使用 Toast 和 Log 给用户及时反馈
5. **代码规范**：遵循 ESLint 规则

## 🐛 调试

### 浏览器控制台

查看日志输出：
- `[SW]` - Service Worker 相关
- `[PWA]` - PWA 安装相关

### Network 面板

查看 API 请求和响应。

### Application 面板

- 查看 Service Worker 状态
- 查看 Push 订阅
- 查看 Manifest 配置

---

**享受 React + TypeScript 开发的乐趣！** 🎉

