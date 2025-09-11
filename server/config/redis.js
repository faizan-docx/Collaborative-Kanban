const { createClient } = require('redis');

// If REDIS_URL is not provided or invalid, use an in-memory fallback with a minimal Redis-like API
const url = process.env.REDIS_URL;
const hasValidRedisUrl = typeof url === 'string' && /^redis:\/\//i.test(url);

if (!hasValidRedisUrl) {
  const store = new Map();

  const memoryClient = {
    async connect() { /* no-op */ },
    async quit() { /* no-op */ },
    on() { /* no-op */ },
    async hSet(key, field, value) {
      const existing = store.get(key) || {};
      existing[field] = value;
      store.set(key, existing);
      return 1;
    },
    async hGetAll(key) {
      return store.get(key) || {};
    },
    async hDel(key, field) {
      const existing = store.get(key) || {};
      if (field in existing) {
        delete existing[field];
        store.set(key, existing);
        return 1;
      }
      return 0;
    },
    async expire(key, _seconds) {
      // not implemented in-memory
      return 1;
    }
  };

  module.exports = memoryClient;
} else {
  const redisClient = createClient({
    url: process.env.REDIS_URL,
    password: process.env.REDIS_PASSWORD,
    socket: {
      reconnectStrategy: (retries) => Math.min(retries * 50, 1000)
    }
  });

  redisClient.on('error', (err) => {
    console.error('Redis Client Error:', err);
  });

  redisClient.on('connect', () => {
    console.log('Redis Client Connected');
  });

  redisClient.on('ready', () => {
    console.log('Redis Client Ready');
  });

  module.exports = redisClient;
}
