// 类型定义

export interface PushSubscription {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

export interface SubscriptionInfo {
  identifier: string;
  user_agent: string;
  created_at: string;
  updated_at: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  error?: string;
  data?: T;
}

export interface SubscribeResponse {
  success: boolean;
  identifier: string;
  total: number;
  message: string;
}

export interface SubscriptionsResponse {
  success: boolean;
  total: number;
  subscriptions: SubscriptionInfo[];
}

export interface PushResponse {
  success: boolean;
  attempted?: number;
  delivered?: number;
  results?: Array<{
    identifier: string;
    success: boolean;
    error?: string;
  }>;
  identifier?: string;
  message?: string;
}

export interface PushPayload {
  title: string;
  body: string;
  url: string;
}

export interface LogEntry {
  id: string;
  timestamp: Date;
  message: string;
  type: "info" | "success" | "error" | "warning";
}
