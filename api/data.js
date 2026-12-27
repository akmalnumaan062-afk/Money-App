import Redis from 'ioredis';

function getRedis() {
  return new Redis(process.env.REDIS_URL, {
    maxRetriesPerRequest: 3,
    lazyConnect: true,
    enableAutoPipelining: true
  });
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { action, token } = req.body;

  const redis = getRedis();
  let redisError = false;

  try {
    await redis.connect();
  } catch (e) {
    redisError = true;
  }

  if (redisError) {
    return res.status(500).json({ error: 'Database connection failed.' });
  }

  try {
    if (!token) {
      await redis.disconnect();
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const rawSession = await redis.get(`session:${token}`);
    if (!rawSession) {
      await redis.disconnect();
      return res.status(401).json({ error: 'Session expired. Please login again.' });
    }

    const session = JSON.parse(rawSession);
    const userId = session.userId;

    if (action === 'save') {
      const { chartData } = req.body;
      if (!chartData) {
        await redis.disconnect();
        return res.status(400).json({ error: 'No chart data provided' });
      }
      await redis.set(`chart:${userId}`, JSON.stringify(chartData));
      await redis.disconnect();
      return res.status(200).json({ message: 'Data saved successfully' });
    }

    if (action === 'load') {
      const raw = await redis.get(`chart:${userId}`);
      await redis.disconnect();
      let chartData = null;
      if (raw) {
        try { chartData = JSON.parse(raw); } catch(e) { chartData = null; }
      }
      return res.status(200).json({ chartData });
    }

    if (action === 'delete') {
      await redis.del(`chart:${userId}`);
      await redis.disconnect();
      return res.status(200).json({ message: 'Survey deleted successfully' });
    }

    await redis.disconnect();
    return res.status(400).json({ error: 'Invalid action' });

  } catch (err) {
    console.error('Data API error:', err);
    await redis.disconnect();
    return res.status(500).json({ error: 'Server error. Please try again.' });
  }
}
