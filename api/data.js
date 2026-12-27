import { kv } from '@vercel/kv';

export default async function handler(req, res) {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { action, token } = req.body;

  try {
    // Verify session first
    if (!token) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const session = await kv.get(`session:${token}`);
    if (!session) {
      return res.status(401).json({ error: 'Session expired. Please login again.' });
    }

    const userId = session.userId;

    // ===================== SAVE CHART DATA =====================
    if (action === 'save') {
      const { chartData } = req.body;

      if (!chartData) {
        return res.status(400).json({ error: 'No chart data provided' });
      }

      await kv.set(`chart:${userId}`, chartData);

      return res.status(200).json({ message: 'Data saved successfully' });
    }

    // ===================== LOAD CHART DATA =====================
    if (action === 'load') {
      const chartData = await kv.get(`chart:${userId}`);

      return res.status(200).json({
        chartData: chartData || null
      });
    }

    // ===================== DELETE CHART DATA =====================
    if (action === 'delete') {
      await kv.del(`chart:${userId}`);

      return res.status(200).json({ message: 'Survey deleted successfully' });
    }

    return res.status(400).json({ error: 'Invalid action' });

  } catch (err) {
    console.error('Data API error:', err);
    return res.status(500).json({ error: 'Server error. Please try again.' });
  }
}
