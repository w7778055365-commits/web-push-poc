// PWA 安装提示组件
import { useState, useEffect } from "react";
import { Snackbar, Alert, Button, Box } from "@mui/material";
import InstallMobileIcon from "@mui/icons-material/InstallMobile";

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const InstallPrompt = () => {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [showPrompt, setShowPrompt] = useState(false);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      // 阻止默认的安装提示
      e.preventDefault();

      const promptEvent = e as BeforeInstallPromptEvent;
      setDeferredPrompt(promptEvent);

      // Service Worker 注册完成后显示自定义提示
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.ready.then(() => {
          setShowPrompt(true);
          console.log("[PWA] Service Worker 已就绪，显示安装提示");
        });
      } else {
        setShowPrompt(true);
      }
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    // 检查是否已经安装
    if (window.matchMedia("(display-mode: standalone)").matches) {
      console.log("[PWA] 应用已安装");
      setShowPrompt(false);
    }

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      );
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) {
      return;
    }

    // 显示安装提示
    await deferredPrompt.prompt();

    // 等待用户选择
    const { outcome } = await deferredPrompt.userChoice;

    console.log(`[PWA] 用户选择: ${outcome}`);

    if (outcome === "accepted") {
      console.log("[PWA] 用户同意安装");
    } else {
      console.log("[PWA] 用户拒绝安装");
    }

    // 清除延迟的提示
    setDeferredPrompt(null);
    setShowPrompt(false);
  };

  const handleClose = () => {
    setShowPrompt(false);
  };

  return (
    <Snackbar
      open={showPrompt}
      anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      onClose={handleClose}
    >
      <Alert
        severity="info"
        icon={<InstallMobileIcon />}
        sx={{ width: "100%", alignItems: "center" }}
        action={
          <Box sx={{ display: "flex", gap: 1 }}>
            <Button
              color="inherit"
              size="small"
              onClick={handleInstallClick}
              variant="outlined"
            >
              安装应用
            </Button>
            <Button color="inherit" size="small" onClick={handleClose}>
              暂不
            </Button>
          </Box>
        }
      >
        <strong>安装 Web Push 应用</strong>
        <br />
        将应用添加到主屏幕，获得更好的使用体验！
      </Alert>
    </Snackbar>
  );
};

export default InstallPrompt;
