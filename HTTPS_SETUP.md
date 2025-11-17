# 手机测试 HTTPS 配置指南

由于 Web Push API 要求 HTTPS（Service Worker 只能在 HTTPS 或 localhost 下运行），在手机上测试时需要配置 HTTPS 环境。

## 方案一：使用 ngrok（推荐）

### 1. 安装 ngrok

**macOS (使用 Homebrew):**
```bash
brew install ngrok
```

**其他系统：**
访问 [ngrok 官网](https://ngrok.com/download) 下载对应系统版本

### 2. 注册并获取 Token（可选，但推荐）

1. 访问 https://ngrok.com/ 注册免费账号
2. 登录后在 Dashboard 获取 authtoken
3. 配置 token：
```bash
ngrok config add-authtoken YOUR_AUTH_TOKEN
```

### 3. 启动应用

首先启动本地服务：
```bash
npm start
```

服务会在 `http://localhost:4000` 运行

### 4. 启动 ngrok 隧道

在新的终端窗口运行：
```bash
ngrok http 4000
```

### 5. 获取 HTTPS 地址

ngrok 启动后会显示类似信息：
```
Session Status                online
Account                       your_email (Plan: Free)
Version                       3.x.x
Region                        Asia Pacific (ap)
Latency                       -
Web Interface                 http://127.0.0.1:4040
Forwarding                    https://abc123.ngrok-free.app -> http://localhost:4000
```

**使用显示的 HTTPS 地址**（如 `https://abc123.ngrok-free.app`）在手机浏览器访问即可！

### 6. 手机访问

1. 确保手机和电脑在同一网络（ngrok 不需要，但本地网络测试需要）
2. 在手机浏览器输入 ngrok 提供的 HTTPS 地址
3. 点击"订阅推送通知"
4. 测试推送功能

### ngrok 优点
- ✅ 自动提供 HTTPS
- ✅ 无需配置证书
- ✅ 支持公网访问
- ✅ 免费版本足够测试使用
- ✅ 提供 Web 界面查看请求（访问 http://127.0.0.1:4040）

### ngrok 注意事项
- ⚠️ 免费版每次重启会更换域名
- ⚠️ 免费版有连接数限制
- ⚠️ 域名更换后需要重新订阅推送

---

## 方案二：使用 localtunnel

### 1. 安装 localtunnel
```bash
npm install -g localtunnel
```

### 2. 启动应用
```bash
npm start
```

### 3. 创建隧道
```bash
lt --port 4000
```

会得到类似 `https://abc-def-123.loca.lt` 的 HTTPS 地址

### 4. 手机访问

首次访问可能需要输入 tunnel password（页面会显示）

---

## 方案三：使用 Cloudflare Tunnel

### 1. 安装 cloudflared
```bash
brew install cloudflare/cloudflare/cloudflared
```

### 2. 登录
```bash
cloudflared tunnel login
```

### 3. 创建隧道
```bash
cloudflared tunnel create web-push-test
```

### 4. 配置并运行
```bash
cloudflared tunnel --url http://localhost:4000
```

---

## 方案四：自签名证书（仅测试用）

### 1. 安装 mkcert
```bash
brew install mkcert
mkcert -install
```

### 2. 生成证书
```bash
cd /Users/apple/Desktop/workcode/web-push-poc
mkcert localhost 192.168.x.x # 替换为你的局域网 IP
```

### 3. 修改 server.js 支持 HTTPS

在 `server.js` 中添加：
```javascript
const https = require('https');
const fs = require('fs');

const options = {
  key: fs.readFileSync('./localhost-key.pem'),
  cert: fs.readFileSync('./localhost.pem')
};

https.createServer(options, app).listen(4000, '0.0.0.0', () => {
  console.log('HTTPS server running on https://localhost:4000');
});
```

### 4. 手机配置

需要在手机上安装 mkcert 根证书，步骤较复杂，不推荐。

---

## 推荐流程

### 最佳实践：ngrok + 免费账号

1. **启动本地服务**
```bash
npm start
```

2. **启动 ngrok**（新终端）
```bash
ngrok http 4000
```

3. **复制 HTTPS 地址**
从 ngrok 输出中复制 `https://xxx.ngrok-free.app` 地址

4. **手机访问**
- 在手机浏览器打开该地址
- 允许通知权限
- 订阅推送
- 复制显示的浏览器唯一标识（MD5）

5. **电脑端发送测试**
- 在电脑上打开同样的 ngrok 地址
- 在"定向推送"中输入手机的唯一标识
- 发送推送，手机会收到通知

---

## 常见问题

### Q: ngrok 域名每次都变怎么办？
A: 
- 免费版确实会变，但不影响测试
- 升级付费版可以使用固定域名
- 或使用 Cloudflare Tunnel（免费且固定）

### Q: 手机访问 ngrok 显示警告页面？
A: 
- ngrok 免费版会显示警告页面
- 点击"Visit Site"继续访问即可
- 或注册 ngrok 账号可减少警告

### Q: 推送无法到达手机？
A: 
- 确认手机已成功订阅（检查订阅列表）
- 确认手机浏览器保持在后台
- iOS Safari 需要将网页"添加到主屏幕"才能接收后台推送
- Android Chrome 支持较好

### Q: iOS 设备无法接收推送？
A: 
- iOS Safari 16.4+ 才支持 Web Push
- 需要将网站"添加到主屏幕"
- 必须以 PWA 模式运行

---

## 测试检查清单

- [ ] 本地服务正常运行（http://localhost:4000）
- [ ] ngrok 隧道正常启动
- [ ] HTTPS 地址可以正常访问
- [ ] 手机浏览器已授予通知权限
- [ ] 手机已成功订阅（能看到 MD5 标识）
- [ ] 订阅列表中能看到手机订阅记录
- [ ] 广播推送可以到达手机
- [ ] 定向推送可以到达指定手机
- [ ] 点击通知可以打开对应页面

---

## 生产环境部署

如果要部署到生产环境，推荐：

1. **使用 Nginx + Let's Encrypt**
```bash
# 安装 certbot
sudo apt install certbot python3-certbot-nginx

# 获取证书
sudo certbot --nginx -d your-domain.com

# 自动续期
sudo certbot renew --dry-run
```

2. **使用云服务商提供的 HTTPS**
- 阿里云 SLB
- 腾讯云 CLB
- AWS ELB
- Vercel/Netlify（如果是纯静态前端）

3. **使用 Cloudflare（免费）**
- 添加域名到 Cloudflare
- 启用"完全"SSL 模式
- 自动获得 HTTPS

---

**现在就开始使用 ngrok 测试吧！** 🚀

