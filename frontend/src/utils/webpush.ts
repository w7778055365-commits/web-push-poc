// Web Push 工具函数

/**
 * 将 VAPID 公钥从 base64Url 转为 Uint8Array
 */
/**
 * 将 VAPID 公钥从 base64Url 转为 Uint8Array
 */
/**
 * 将 VAPID 公钥从 base64Url 转为 Uint8Array
 */
export function urlB64ToUint8Array(base64String: string): BufferSource {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  return Uint8Array.from([...rawData].map((char) => char.charCodeAt(0)));
}

/**
 * 检查浏览器是否支持 Service Worker
 */
export function isServiceWorkerSupported(): boolean {
  return "serviceWorker" in navigator;
}

/**
 * 检查浏览器是否支持 Push API
 */
export function isPushSupported(): boolean {
  return "PushManager" in window;
}

/**
 * 检查浏览器是否支持通知 API
 */
export function isNotificationSupported(): boolean {
  return "Notification" in window;
}

/**
 * 请求通知权限
 */
export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (!isNotificationSupported()) {
    throw new Error("当前浏览器不支持通知 API");
  }

  return await Notification.requestPermission();
}

/**
 * 注册 Service Worker
 */
export async function registerServiceWorker(): Promise<ServiceWorkerRegistration> {
  if (!isServiceWorkerSupported()) {
    throw new Error("当前浏览器不支持 Service Worker");
  }

  const registration = await navigator.serviceWorker.register("/sw.js");
  await navigator.serviceWorker.ready;
  console.log("[SW] Service Worker 注册完成");

  return registration;
}

/**
 * 获取 Push 订阅
 */
export async function getPushSubscription(
  registration: ServiceWorkerRegistration
): Promise<globalThis.PushSubscription | null> {
  return await registration.pushManager.getSubscription();
}

/**
 * 创建 Push 订阅
 */
export async function createPushSubscription(
  registration: ServiceWorkerRegistration,
  applicationServerKey: BufferSource
): Promise<globalThis.PushSubscription> {
  return await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey,
  });
}

/**
 * 取消 Push 订阅
 */
export async function unsubscribePush(
  subscription: globalThis.PushSubscription
): Promise<boolean> {
  return await subscription.unsubscribe();
}
