// 加载环境变量
require('dotenv').config();
// Web Push 后端服务 - 支持 MySQL 数据库存储
const path = require("path");
const express = require("express");
const cors = require("cors");
const webpush = require("web-push");
const fs = require("fs");
const db = require("./server/db");

const app = express();
const PORT = process.env.PORT || 4000;

//npx web-push generate-vapid-keys --json > vapid-keys.json 生成vapid-keys.json文件
const VAPID_FILE = path.join(__dirname, "vapid-keys.json");
const VAPID_EMAIL =
  process.env.VAPID_EMAIL || "mailto:web-push-poc@example.com";

/**
 * 保证 VAPID 密钥在磁盘持久化：有文件就读取，没有就生成后写入。
 */
function loadVapidKeys() {
  if (fs.existsSync(VAPID_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(VAPID_FILE, "utf8"));
      if (parsed.publicKey && parsed.privateKey) {
        console.log(`[vapid] 读取已存在的 VAPID 密钥 ${VAPID_FILE}`);
        return parsed;
      }
    } catch (error) {
      console.warn(
        "[vapid] 解析已存在的 VAPID 文件失败，重新生成",
        error.message
      );
    }
  }

  const generated = webpush.generateVAPIDKeys();
  fs.writeFileSync(VAPID_FILE, JSON.stringify(generated, null, 2));
  console.log(`[vapid] 生成新的 VAPID 密钥并写入 ${VAPID_FILE}`);
  return generated;
}

// 初始化 VAPID 配置
const vapidKeys = loadVapidKeys();
webpush.setVapidDetails(VAPID_EMAIL, vapidKeys.publicKey, vapidKeys.privateKey);

// 中间件
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "client")));

// ==================== API 路由 ====================

/**
 * 获取 VAPID 公钥
 */
app.get("/api/vapid-public-key", (req, res) => {
  res.json({ key: vapidKeys.publicKey });
});

/**
 * 订阅推送 - 保存订阅信息到数据库
 */
app.post("/api/subscribe", async (req, res) => {
  try {
    const subscription = req.body;
    const userAgent = req.get("User-Agent") || "";
    console.log(subscription);
    if (!subscription || !subscription.endpoint || !subscription.keys) {
      return res.status(400).json({
        success: false,
        error: "缺少订阅数据",
      });
    }

    const result = await db.saveSubscription(subscription, userAgent);
    const total = await db.getSubscriptionCount();

    res.status(201).json({
      success: true,
      identifier: result.identifier,
      total: total,
      message: "订阅成功",
    });

    console.log(`[subscribe] 新订阅: ${result.identifier}`);
  } catch (error) {
    console.error("[subscribe] 错误:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * 取消订阅
 */
app.post("/api/unsubscribe", async (req, res) => {
  try {
    const { identifier } = req.body;

    if (!identifier) {
      return res.status(400).json({
        success: false,
        error: "缺少标识符",
      });
    }

    const deleted = await db.deleteSubscription(identifier);

    if (deleted) {
      res.json({
        success: true,
        message: "取消订阅成功",
      });
      console.log(`[unsubscribe] 已删除: ${identifier}`);
    } else {
      res.status(404).json({
        success: false,
        error: "订阅不存在",
      });
    }
  } catch (error) {
    console.error("[unsubscribe] 错误:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * 获取所有订阅列表
 */
app.get("/api/subscriptions", async (req, res) => {
  try {
    const subscriptions = await db.getAllSubscriptions();
    res.json({
      success: true,
      total: subscriptions.length,
      subscriptions: subscriptions.map((sub) => ({
        identifier: sub.identifier,
        user_agent: sub.user_agent,
        created_at: sub.created_at,
        updated_at: sub.updated_at,
      })),
    });
  } catch (error) {
    console.error("[subscriptions] 错误:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * 向所有订阅者广播推送
 */
app.post("/api/push/all", async (req, res) => {
  try {
    const {
      title = "新通知",
      body = "您有新的消息",
      url = "/",
    } = req.body || {};
    const payload = JSON.stringify({ title, body, url });

    const subscriptions = await db.getAllSubscriptions();
    const results = [];

    for (const record of subscriptions) {
      try {
        await webpush.sendNotification(record.subscription, payload);
        console.log(`[push] 成功发送到 ${record.identifier}`);
        results.push({
          identifier: record.identifier,
          success: true,
        });
      } catch (error) {
        console.error(`[push] 发送失败 ${record.identifier}:`, error.message);

        // 如果是 404/410 错误，说明订阅已失效，删除它
        if (error.statusCode === 404 || error.statusCode === 410) {
          await db.deleteSubscriptionByEndpoint(record.endpoint);
          console.log(`[push] 已删除失效订阅: ${record.identifier}`);
        }

        results.push({
          identifier: record.identifier,
          success: false,
          error: error.message,
        });
      }
    }

    const successCount = results.filter((r) => r.success).length;

    res.json({
      success: true,
      attempted: results.length,
      delivered: successCount,
      results,
    });
  } catch (error) {
    console.error("[push/all] 错误:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * 向指定标识的浏览器发送推送
 */
app.post("/api/push/:identifier", async (req, res) => {
  try {
    const { identifier } = req.params;
    const {
      title = "新通知",
      body = "您有新的消息",
      url = "/",
    } = req.body || {};

    const subscription = await db.getSubscriptionByIdentifier(identifier);

    if (!subscription) {
      return res.status(404).json({
        success: false,
        error: "订阅不存在",
      });
    }

    const payload = JSON.stringify({ title, body, url });

    try {
      await webpush.sendNotification(subscription, payload);
      console.log(`[push] 成功发送到 ${identifier}`);

      res.json({
        success: true,
        identifier,
        message: "推送发送成功",
      });
    } catch (error) {
      console.error(`[push] 发送失败 ${identifier}:`, error.message);

      // 如果订阅失效，删除它
      if (error.statusCode === 404 || error.statusCode === 410) {
        await db.deleteSubscription(identifier);
        console.log(`[push] 已删除失效订阅: ${identifier}`);
      }

      res.status(500).json({
        success: false,
        error: error.message,
        statusCode: error.statusCode,
      });
    }
  } catch (error) {
    console.error("[push/:identifier] 错误:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * 清空所有订阅（仅用于测试）
 */
app.delete("/api/subscriptions", async (req, res) => {
  try {
    await db.pool.execute("DELETE FROM subscriptions");
    res.json({
      success: true,
      message: "所有订阅已清空",
    });
    console.log("[subscriptions] 已清空所有订阅");
  } catch (error) {
    console.error("[subscriptions] 清空失败:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// ==================== 启动服务 ====================

async function startServer() {
  try {
    // 初始化数据库
    console.log("[server] 正在初始化数据库...");
    await db.initDatabase();
    console.log("[server] 数据库初始化完成");

    // 启动服务器
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`\n========================================`);
      console.log(`🚀 Web Push 服务已启动`);
      console.log(`📍 访问地址: http://localhost:${PORT}`);
      console.log(`📊 数据库: ${process.env.DB_NAME || "web_push_db"}`);
      console.log(`========================================\n`);
    });
  } catch (error) {
    console.error("[server] 启动失败:", error);
    process.exit(1);
  }
}

startServer();
