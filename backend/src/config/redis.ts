import Redis from 'ioredis';

let redis: Redis;

export const connectRedis = async (): Promise<Redis> => {
  try {
    redis = new Redis({
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379'),
      password: process.env.REDIS_PASSWORD,
      maxRetriesPerRequest: 3,
      lazyConnect: true,
    });

    redis.on('error', (err) => {
      console.error('Redis Client Error:', err);
    });

    redis.on('connect', () => {
      console.log('Redis Client Connected');
    });

    return redis;
  } catch (error) {
    console.error('Failed to connect to Redis:', error);
    throw error;
  }
};

export const getRedis = (): Redis => {
  if (!redis) {
    throw new Error('Redis not initialized. Call connectRedis() first.');
  }
  return redis;
};

// Session management helpers
export const SessionManager = {
  async getSession(sessionId: string) {
    const redis = getRedis();
    const sessionData = await redis.get(`session:${sessionId}`);
    return sessionData ? JSON.parse(sessionData) : null;
  },

  async setSession(sessionId: string, data: any, ttl: number = 86400) {
    const redis = getRedis();
    await redis.setex(`session:${sessionId}`, ttl, JSON.stringify(data));
  },

  async updateSession(sessionId: string, updates: Partial<any>) {
    const session = await this.getSession(sessionId);
    if (session) {
      const updatedSession = { ...session, ...updates };
      await this.setSession(sessionId, updatedSession);
      return updatedSession;
    }
    return null;
  },

  async addMessage(sessionId: string, message: any) {
    const session = await this.getSession(sessionId);
    if (session) {
      const messages = session.messages || [];
      messages.push(message);
      await this.updateSession(sessionId, { messages });
      return messages;
    }
    return null;
  },

  async deleteSession(sessionId: string) {
    const redis = getRedis();
    await redis.del(`session:${sessionId}`);
  },
};
