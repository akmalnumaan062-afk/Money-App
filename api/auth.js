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

  const { action } = req.body;

  try {
    if (action === 'register') {
      const { userId, email, password } = req.body;
      if (!userId || !email || !password) {
        return res.status(400).json({ error: 'All fields are required' });
      }
      if (userId.trim().length < 3) {
        return res.status(400).json({ error: 'User ID must be at least 3 characters' });
      }
      if (!email.toLowerCase().endsWith('@gmail.com')) {
        return res.status(400).json({ error: 'Email must be a @gmail.com address' });
      }
      if (password.length < 4) {
        return res.status(400).json({ error: 'Password must be at least 4 characters' });
      }

      const existingUser = await redis.get(`user:${userId.toLowerCase()}`);
      if (existingUser) {
        await redis.disconnect();
        return res.status(409).json({ error: 'User ID already taken. Try another one.' });
      }

      const existingEmail = await redis.get(`email:${email.toLowerCase()}`);
      if (existingEmail) {
        await redis.disconnect();
        return res.status(409).json({ error: 'This email is already registered' });
      }

      const userData = {
        userId: userId.toLowerCase(),
        email: email.toLowerCase(),
        password,
        createdAt: new Date().toISOString()
      };

      await redis.set(`user:${userId.toLowerCase()}`, JSON.stringify(userData));
      await redis.set(`email:${email.toLowerCase()}`, userId.toLowerCase());

      const crypto = await import('crypto');
      const token = crypto.randomBytes(32).toString('hex');
      await redis.set(`session:${token}`, JSON.stringify({ userId: userId.toLowerCase(), email: email.toLowerCase() }), 'EX', 60 * 60 * 24 * 30);

      await redis.disconnect();

      return res.status(201).json({
        message: 'Registration successful!',
        token,
        userId: userId.toLowerCase(),
        email: email.toLowerCase()
      });
    }

    if (action === 'login') {
      const { userId, password } = req.body;
      if (!userId || !password) {
        return res.status(400).json({ error: 'User ID and password required' });
      }

      const raw = await redis.get(`user:${userId.toLowerCase()}`);
      if (!raw) {
        await redis.disconnect();
        return res.status(401).json({ error: 'User ID not found' });
      }

      const user = JSON.parse(raw);
      if (user.password !== password) {
        await redis.disconnect();
        return res.status(401).json({ error: 'Wrong password' });
      }

      const crypto = await import('crypto');
      const token = crypto.randomBytes(32).toString('hex');
      await redis.set(`session:${token}`, JSON.stringify({ userId: user.userId, email: user.email }), 'EX', 60 * 60 * 24 * 30);

      await redis.disconnect();

      return res.status(200).json({
        message: 'Login successful!',
        token,
        userId: user.userId,
        email: user.email
      });
    }

    if (action === 'check') {
      const { token } = req.body;
      if (!token) {
        await redis.disconnect();
        return res.status(400).json({ error: 'No token provided' });
      }

      const raw = await redis.get(`session:${token}`);
      if (!raw) {
        await redis.disconnect();
        return res.status(401).json({ error: 'Session expired. Please login again.' });
      }

      const session = JSON.parse(raw);
      await redis.disconnect();

      return res.status(200).json({ valid: true, userId: session.userId, email: session.email });
    }

    if (action === 'forgot') {
      const { userId, email } = req.body;
      if (!userId || !email) {
        await redis.disconnect();
        return res.status(400).json({ error: 'Both User ID and Email are required' });
      }

      const raw = await redis.get(`user:${userId.toLowerCase()}`);
      if (!raw) {
        await redis.disconnect();
        return res.status(404).json({ error: 'No account found with this User ID' });
      }

      const user = JSON.parse(raw);
      if (user.email !== email.toLowerCase()) {
        await redis.disconnect();
        return res.status(404).json({ error: 'Email does not match this User ID' });
      }

      await redis.disconnect();
      return res.status(200).json({ message: 'Account found!', password: user.password, userId: user.userId, email: user.email });
    }

    if (action === 'logout') {
      const { token } = req.body;
      if (token) {
        await redis.del(`session:${token}`);
      }
      await redis.disconnect();
      return res.status(200).json({ message: 'Logged out successfully' });
    }

    await redis.disconnect();
    return res.status(400).json({ error: 'Invalid action' });

  } catch (err) {
    console.error('Auth API error:', err);
    await redis.disconnect();
    return res.status(500).json({ error: 'Server error. Please try again.' });
  }
}
