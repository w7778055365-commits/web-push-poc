const mysql = require('mysql2/promise');
const crypto = require('crypto');

// 数据库连接配置
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'web_push_db'
};

// 创建连接池
const pool = mysql.createPool({
  ...dbConfig,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

/**
 * 初始化数据库和表结构
 */
async function initDatabase() {
  try {
    // 先连接到 MySQL（不指定数据库）
    const tempPool = mysql.createPool({
      host: dbConfig.host,
      port: dbConfig.port,
      user: dbConfig.user,
      password: dbConfig.password
    });

    // 创建数据库（如果不存在）
    await tempPool.execute(`CREATE DATABASE IF NOT EXISTS ${dbConfig.database} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    console.log(`[DB] 数据库 ${dbConfig.database} 已就绪`);
    
    await tempPool.end();

    // 创建订阅表
    const createTableSQL = `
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
    `;

    await pool.execute(createTableSQL);
    console.log('[DB] 数据表 subscriptions 已就绪');
    
    return true;
  } catch (error) {
    console.error('[DB] 数据库初始化失败:', error);
    throw error;
  }
}

/**
 * 生成浏览器唯一标识（MD5）
 * 基于 endpoint + keys 生成
 */
function generateIdentifier(subscription) {
  const { endpoint, keys } = subscription;
  const data = `${endpoint}${keys.p256dh}${keys.auth}`;
  return crypto.createHash('md5').update(data).digest('hex');
}

/**
 * 保存或更新订阅
 */
async function saveSubscription(subscription, userAgent = '') {
  const identifier = generateIdentifier(subscription);
  const { endpoint, keys } = subscription;
  
  const sql = `
    INSERT INTO subscriptions (identifier, endpoint, p256dh, auth, user_agent) 
    VALUES (?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE 
      endpoint = VALUES(endpoint),
      p256dh = VALUES(p256dh),
      auth = VALUES(auth),
      user_agent = VALUES(user_agent),
      updated_at = CURRENT_TIMESTAMP
  `;
  
  const [result] = await pool.execute(sql, [
    identifier,
    endpoint,
    keys.p256dh,
    keys.auth,
    userAgent
  ]);
  
  return { identifier, success: true, affectedRows: result.affectedRows };
}

/**
 * 根据标识获取订阅信息
 */
async function getSubscriptionByIdentifier(identifier) {
  const sql = 'SELECT * FROM subscriptions WHERE identifier = ?';
  const [rows] = await pool.execute(sql, [identifier]);
  
  if (rows.length === 0) {
    return null;
  }
  
  const row = rows[0];
  return {
    endpoint: row.endpoint,
    keys: {
      p256dh: row.p256dh,
      auth: row.auth
    }
  };
}

/**
 * 获取所有订阅
 */
async function getAllSubscriptions() {
  const sql = 'SELECT * FROM subscriptions ORDER BY created_at DESC';
  const [rows] = await pool.execute(sql);
  
  return rows.map(row => ({
    identifier: row.identifier,
    endpoint: row.endpoint,
    user_agent: row.user_agent,
    created_at: row.created_at,
    updated_at: row.updated_at,
    subscription: {
      endpoint: row.endpoint,
      keys: {
        p256dh: row.p256dh,
        auth: row.auth
      }
    }
  }));
}

/**
 * 删除订阅
 */
async function deleteSubscription(identifier) {
  const sql = 'DELETE FROM subscriptions WHERE identifier = ?';
  const [result] = await pool.execute(sql, [identifier]);
  return result.affectedRows > 0;
}

/**
 * 根据 endpoint 删除订阅
 */
async function deleteSubscriptionByEndpoint(endpoint) {
  const sql = 'DELETE FROM subscriptions WHERE endpoint = ?';
  const [result] = await pool.execute(sql, [endpoint]);
  return result.affectedRows > 0;
}

/**
 * 获取订阅总数
 */
async function getSubscriptionCount() {
  const sql = 'SELECT COUNT(*) as count FROM subscriptions';
  const [rows] = await pool.execute(sql);
  return rows[0].count;
}

module.exports = {
  pool,
  initDatabase,
  generateIdentifier,
  saveSubscription,
  getSubscriptionByIdentifier,
  getAllSubscriptions,
  deleteSubscription,
  deleteSubscriptionByEndpoint,
  getSubscriptionCount
};

