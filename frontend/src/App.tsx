// 主应用组件
import { useState, useEffect } from "react";
import {
  Container,
  Box,
  Typography,
  ThemeProvider,
  createTheme,
  CssBaseline,
  Alert,
  Snackbar,
} from "@mui/material";
import InstallPrompt from "./components/InstallPrompt";
import StatusCard from "./components/StatusCard";
import BroadcastPushForm from "./components/BroadcastPushForm";
import TargetedPushForm from "./components/TargetedPushForm";
import SubscriptionsList from "./components/SubscriptionsList";
import ActivityLog from "./components/ActivityLog";
import * as api from "./services/api";
import * as webpush from "./utils/webpush";
import type { SubscriptionInfo, LogEntry } from "./types";

// 创建主题
const theme = createTheme({
  palette: {
    primary: {
      main: "#667eea",
    },
    secondary: {
      main: "#764ba2",
    },
  },
});

function App() {
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [identifier, setIdentifier] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState("正在检查浏览器支持...");
  const [statusType, setStatusType] = useState<
    "info" | "success" | "warning" | "error"
  >("info");
  const [subscriptions, setSubscriptions] = useState<SubscriptionInfo[]>([]);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [subscriptionsLoading, setSubscriptionsLoading] = useState(false);
  const [swRegistration, setSwRegistration] =
    useState<ServiceWorkerRegistration | null>(null);
  const [currentSubscription, setCurrentSubscription] =
    useState<globalThis.PushSubscription | null>(null);

  // Toast 通知
  const [toastOpen, setToastOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [toastSeverity, setToastSeverity] = useState<
    "success" | "error" | "info" | "warning"
  >("info");

  // 添加日志
  const addLog = (message: string, type: LogEntry["type"] = "info") => {
    const log: LogEntry = {
      id: `${Date.now()}-${Math.random()}`,
      timestamp: new Date(),
      message,
      type,
    };
    setLogs((prev) => [log, ...prev].slice(0, 50)); // 只保留最近50条
  };

  // 显示 Toast
  const showToast = (
    message: string,
    severity: "success" | "error" | "info" | "warning" = "info"
  ) => {
    setToastMessage(message);
    setToastSeverity(severity);
    setToastOpen(true);
  };

  // 更新状态
  const updateStatus = (
    message: string,
    type: "info" | "success" | "warning" | "error" = "info"
  ) => {
    setStatusMessage(message);
    setStatusType(type);
  };

  // 检查现有订阅
  const checkExistingSubscription = async () => {
    try {
      if (!webpush.isServiceWorkerSupported() || !webpush.isPushSupported()) {
        throw new Error("当前浏览器不支持 Web Push");
      }

      const registration = await webpush.registerServiceWorker();
      setSwRegistration(registration);

      const subscription = await webpush.getPushSubscription(registration);
      if (subscription) {
        // 已有订阅，上传到服务器以获取标识
        const result = await api.subscribe(subscription.toJSON() as any);
        setCurrentSubscription(subscription);
        setIdentifier(result.identifier);
        setIsSubscribed(true);
        updateStatus(`✅ 已订阅推送（共 ${result.total} 个订阅）`, "success");
        addLog("✅ 检测到已有订阅", "success");
      } else {
        updateStatus("未订阅推送通知", "warning");
        addLog("ℹ️ 当前未订阅推送", "info");
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "检查订阅失败";
      updateStatus(`❌ ${errorMessage}`, "error");
      addLog(`❌ ${errorMessage}`, "error");
    }
  };

  // 订阅推送
  const handleSubscribe = async () => {
    setLoading(true);
    try {
      updateStatus("正在订阅推送...", "info");
      addLog("🔄 开始订阅流程...");

      // 注册 Service Worker
      const registration =
        swRegistration || (await webpush.registerServiceWorker());
      setSwRegistration(registration);

      // 请求通知权限
      const permission = await webpush.requestNotificationPermission();
      if (permission !== "granted") {
        throw new Error("用户未授予通知权限");
      }
      addLog("✅ 已获得通知权限", "success");

      // 获取 VAPID 公钥
      const key = await api.getVapidPublicKey();
      const applicationServerKey = webpush.urlB64ToUint8Array(key);
      // 检查是否已有订阅
      let subscription = await webpush.getPushSubscription(registration);

      if (!subscription) {
        // 创建新订阅
        subscription = await webpush.createPushSubscription(
          registration,
          applicationServerKey
        );
        addLog("📝 创建新的 Push 订阅", "success");
        addLog("订阅失效时间: " + subscription.expirationTime, "info");
      } else {
        addLog("♻️ 使用已有订阅", "info");
      }

      // 上传订阅信息到服务器
      const result = await api.subscribe(subscription.toJSON() as any);

      setCurrentSubscription(subscription);
      setIdentifier(result.identifier);
      setIsSubscribed(true);

      updateStatus(`✅ 订阅成功！当前共有 ${result.total} 个订阅`, "success");
      addLog(`✅ 订阅信息已保存，标识: ${result.identifier}`, "success");
      showToast("订阅成功！", "success");
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "订阅失败";
      updateStatus(`❌ 订阅失败: ${errorMessage}`, "error");
      addLog(`❌ 订阅失败: ${errorMessage}`, "error");
      showToast(`订阅失败: ${errorMessage}`, "error");
    } finally {
      setLoading(false);
    }
  };

  // 取消订阅
  const handleUnsubscribe = async () => {
    setLoading(true);
    try {
      if (!currentSubscription || !identifier) {
        throw new Error("当前没有活跃的订阅");
      }

      updateStatus("正在取消订阅...", "info");
      addLog("🔄 开始取消订阅...");

      // 从服务器删除订阅
      await api.unsubscribe(identifier);

      // 取消浏览器订阅
      await webpush.unsubscribePush(currentSubscription);

      setCurrentSubscription(null);
      setIdentifier(null);
      setIsSubscribed(false);

      updateStatus("✅ 已取消订阅", "warning");
      addLog("✅ 订阅已成功取消", "success");
      showToast("已取消订阅", "success");
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "取消订阅失败";
      updateStatus(`❌ 取消订阅失败: ${errorMessage}`, "error");
      addLog(`❌ 取消订阅失败: ${errorMessage}`, "error");
      showToast(`取消订阅失败: ${errorMessage}`, "error");
    } finally {
      setLoading(false);
    }
  };

  // 广播推送
  const handleBroadcastPush = async (data: {
    title: string;
    body: string;
    url: string;
  }) => {
    try {
      addLog("🔄 正在发送广播推送...");
      const result = await api.pushToAll(data);
      addLog(
        `✅ 广播推送完成：尝试 ${result.attempted} 个，成功 ${result.delivered} 个`,
        "success"
      );
      showToast(`广播推送完成：成功 ${result.delivered} 个`, "success");
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "广播推送失败";
      addLog(`❌ 广播推送失败: ${errorMessage}`, "error");
      showToast(`广播推送失败: ${errorMessage}`, "error");
    }
  };

  // 定向推送
  const handleTargetedPush = async (
    targetIdentifier: string,
    data: { title: string; body: string; url: string }
  ) => {
    try {
      addLog(`🔄 正在向 ${targetIdentifier} 发送推送...`);
      const result = await api.pushToTarget(targetIdentifier, data);
      addLog(`✅ 定向推送成功: ${result.message}`, "success");
      showToast("定向推送成功！", "success");
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "定向推送失败";
      addLog(`❌ 定向推送失败: ${errorMessage}`, "error");
      showToast(`定向推送失败: ${errorMessage}`, "error");
    }
  };

  // 加载订阅列表
  const handleLoadSubscriptions = async () => {
    setSubscriptionsLoading(true);
    try {
      addLog("🔄 正在加载订阅列表...");
      const result = await api.getSubscriptions();
      setSubscriptions(result.subscriptions);
      addLog(`✅ 加载完成，共 ${result.total} 个订阅`, "success");
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "加载订阅列表失败";
      addLog(`❌ 加载订阅列表失败: ${errorMessage}`, "error");
      showToast(`加载失败: ${errorMessage}`, "error");
    } finally {
      setSubscriptionsLoading(false);
    }
  };

  // 初始化
  useEffect(() => {
    checkExistingSubscription();
    addLog("🚀 应用已启动");
  }, []);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Box sx={{ textAlign: "center", mb: 4 }}>
          <Typography
            variant="h4"
            component="h1"
            gutterBottom
            fontWeight="bold"
          >
            🔔 Web Push 推送管理系统
          </Typography>
        </Box>

        <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
          {/* 状态卡片 */}
          <StatusCard
            isSubscribed={isSubscribed}
            identifier={identifier}
            statusMessage={statusMessage}
            statusType={statusType}
            onSubscribe={handleSubscribe}
            onUnsubscribe={handleUnsubscribe}
            loading={loading}
          />

          {/* 广播推送 */}
          <BroadcastPushForm onSubmit={handleBroadcastPush} />

          {/* 定向推送 */}
          <TargetedPushForm onSubmit={handleTargetedPush} />

          {/* 订阅列表 */}
          <SubscriptionsList
            subscriptions={subscriptions}
            onRefresh={handleLoadSubscriptions}
            loading={subscriptionsLoading}
          />

          {/* 操作日志 */}
          <ActivityLog logs={logs} />
        </Box>

        {/* PWA 安装提示 */}
        <InstallPrompt />

        {/* Toast 通知 */}
        <Snackbar
          open={toastOpen}
          autoHideDuration={3000}
          onClose={() => setToastOpen(false)}
          anchorOrigin={{ vertical: "top", horizontal: "center" }}
        >
          <Alert
            onClose={() => setToastOpen(false)}
            severity={toastSeverity}
            sx={{ width: "100%" }}
          >
            {toastMessage}
          </Alert>
        </Snackbar>
      </Container>
    </ThemeProvider>
  );
}

export default App;
