// API 服务层
import axios from "axios";
import type {
  SubscribeResponse,
  SubscriptionsResponse,
  PushResponse,
  PushPayload,
} from "../types";

const api = axios.create({
  baseURL: "/api",
  headers: {
    "Content-Type": "application/json",
  },
});

/**
 * 获取 VAPID 公钥
 */
export async function getVapidPublicKey(): Promise<string> {
  const response = await api.get<{ key: string }>("/vapid-public-key");
  return response.data.key;
}

/**
 * 订阅推送
 */
export async function subscribe(
  subscription: PushSubscription
): Promise<SubscribeResponse> {
  const response = await api.post<SubscribeResponse>(
    "/subscribe",
    subscription
  );
  return response.data;
}

/**
 * 取消订阅
 */
export async function unsubscribe(identifier: string): Promise<void> {
  await api.post("/unsubscribe", { identifier });
}

/**
 * 获取所有订阅列表
 */
export async function getSubscriptions(): Promise<SubscriptionsResponse> {
  const response = await api.get<SubscriptionsResponse>("/subscriptions");
  return response.data;
}

/**
 * 广播推送（向所有订阅者）
 */
export async function pushToAll(payload: PushPayload): Promise<PushResponse> {
  const response = await api.post<PushResponse>("/push/all", payload);
  return response.data;
}

/**
 * 定向推送（向指定浏览器）
 */
export async function pushToTarget(
  identifier: string,
  payload: PushPayload
): Promise<PushResponse> {
  const response = await api.post<PushResponse>(`/push/${identifier}`, payload);
  return response.data;
}

/**
 * 清空所有订阅（测试用）
 */
export async function clearAllSubscriptions(): Promise<void> {
  await api.delete("/subscriptions");
}

export default api;
