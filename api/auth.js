import { kv } from '@vercel/kv';
import crypto from 'crypto';

export default async function handler(req, res) {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { action } = req.body;

  try {
    // ===================== REGISTER =====================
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

      // Check userId uniqueness
      const existingUser = await kv.get(`user:${userId.toLowerCase()}`);
      if (existingUser) {
        return res.status(409).json({ error: 'User ID already taken. Try another one.' });
      }

      // Check email uniqueness
      const existingEmail = await kv.get(`email:${email.toLowerCase()}`);
      if (existingEmail) {
        return res.status(409).json({ error: 'This email is already registered' });
      }

      // Create user
      const userData = {
        userId: userId.toLowerCase(),
        email: email.toLowerCase(),
        password,
        createdAt: new Date().toISOString()
      };

      await kv.set(`user:${userId.toLowerCase()}`, userData);
      await kv.set(`email:${email.toLowerCase()}`, userId.toLowerCase());

      // Auto-create session
      const token = crypto.randomBytes(32).toString('hex');
      await kv.set(`session:${token}`, { userId: userId.toLowerCase(), email: email.toLowerCase() }, { ex: 60 * 60 * 24 * 30 }); // 30 days

      return res.status(201).json({
        message: 'Registration successful!',
        token,
        userId: userId.toLowerCase(),
        email: email.toLowerCase()
      });
    }

    // ===================== LOGIN =====================
    if (action === 'login') {
      const { userId, password } = req.body;

      if (!userId || !password) {
        return res.status(400).json({ error: 'User ID and password required' });
      }

      const user = await kv.get(`user:${userId.toLowerCase()}`);
      if (!user) {
        return res.status(401).json({ error: 'User ID not found' });
      }

      if (user.password !== password) {
        return res.status(401).json({ error: 'Wrong password' });
      }

      // Create session token (30 days)
      const token = crypto.randomBytes(32).toString('hex');
      await kv.set(`session:${token}`, { userId: user.userId, email: user.email }, { ex: 60 * 60 * 24 * 30 });

      return res.status(200).json({
        message: 'Login successful!',
        token,
        userId: user.userId,
        email: user.email
      });
    }

    // ===================== CHECK SESSION =====================
    if (action === 'check') {
      const { token } = req.body;

      if (!token) {
        return res.status(400).json({ error: 'No token provided' });
      }

      const session = await kv.get(`session:${token}`);
      if (!session) {
        return res.status(401).json({ error: 'Session expired. Please login again.' });
      }

      return res.status(200).json({
        valid: true,
        userId: session.userId,
        email: session.email
      });
    }

    // ===================== FORGOT PASSWORD =====================
    if (action === 'forgot') {
      const { userId, email } = req.body;

      if (!userId || !email) {
        return res.status(400).json({ error: 'Both User ID and Email are required' });
      }

      const user = await kv.get(`user:${userId.toLowerCase()}`);
      if (!user) {
        return res.status(404).json({ error: 'No account found with this User ID' });
      }

      if (user.email !== email.toLowerCase()) {
        return res.status(404).json({ error: 'Email does not match this User ID' });
      }

      return res.status(200).json({
        message: 'Account found!',
        password: user.password,
        userId: user.userId,
        email: user.email
      });
    }

    // ===================== LOGOUT =====================
    if (action === 'logout') {
      const { token } = req.body;
      if (token) {
        await kv.del(`session:${token}`);
      }
      return res.status(200).json({ message: 'Logged out successfully' });
    }

    return res.status(400).json({ error: 'Invalid action' });

  } catch (err) {
    console.error('Auth API error:', err);
    return res.status(500).json({ error: 'Server error. Please try again.' });
  }
}
