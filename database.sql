-- Web Push 数据库初始化脚本
-- 如果需要手动创建数据库，可以执行此脚本

-- 创建数据库
CREATE DATABASE IF NOT EXISTS web_push_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 使用数据库
USE web_push_db;

-- 创建订阅表
CREATE TABLE IF NOT EXISTS subscriptions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  identifier VARCHAR(32) NOT NULL UNIQUE COMMENT '浏览器唯一标识(MD5)',
  endpoint TEXT NOT NULL COMMENT '推送端点URL',
  p256dh TEXT NOT NULL COMMENT '公钥',
  auth TEXT NOT NULL COMMENT '认证密钥',
  user_agent TEXT COMMENT '浏览器UA',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  INDEX idx_identifier (identifier),
  INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='推送订阅表';

-- 查看表结构
DESCRIBE subscriptions;

-- 初始化完成
SELECT '数据库初始化完成！' AS message;

