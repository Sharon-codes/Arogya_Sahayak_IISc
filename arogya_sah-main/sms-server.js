// Simple local SMS server using Twilio
// Usage: create a .env at project root with:
// TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
// TWILIO_AUTH_TOKEN=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
// TWILIO_FROM_NUMBER=+15551234567

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

// Prefer .env.local if present, otherwise fallback to .env
const envLocalPath = resolve(process.cwd(), '.env.local');
if (existsSync(envLocalPath)) {
  dotenv.config({ path: envLocalPath });
} else {
  dotenv.config();
}

const app = express();
app.use(cors());
app.use(express.json());

const { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER } = process.env;

app.post('/send-sms', async (req, res) => {
  try {
    const { to, body } = req.body || {};
    console.log('[SMS] Incoming request', { to, bodyLength: body?.length });
    if (!to || !body) {
      console.warn('[SMS] Missing params');
      return res.status(400).json({ error: 'Missing to or body' });
    }
    if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN || !TWILIO_FROM_NUMBER) {
      console.error('[SMS] Missing Twilio env vars');
      return res.status(500).json({ error: 'Missing Twilio env vars in .env.local/.env' });
    }

    const twilio = (await import('twilio')).default;
    const client = twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);
    const msg = await client.messages.create({
      to,
      from: TWILIO_FROM_NUMBER,
      body,
    });
    console.log('[SMS] Sent', { sid: msg.sid, to });
    return res.json({ success: true, sid: msg.sid });
  } catch (err) {
    console.error('[SMS] Error', err);
    return res.status(500).json({ error: 'Failed to send SMS', detail: err?.message || String(err) });
  }
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`SMS server running on http://localhost:${PORT}`);
});


