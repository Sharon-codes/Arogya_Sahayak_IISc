// Expect env vars: TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER
module.exports = async function (req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const { to, body } = req.body || {};
  if (!to || !body) {
    res.status(400).json({ error: 'Missing to or body' });
    return;
  }

  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM_NUMBER;

  if (!sid || !token || !from) {
    res.status(500).json({ error: 'SMS is not configured on the server (missing env vars).' });
    return;
  }

  try {
    const basic = Buffer.from(`${sid}:${token}`).toString('base64');
    const form = new URLSearchParams();
    form.append('To', to);
    form.append('From', from);
    form.append('Body', body);

    const twilioUrl = `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`;
    const resp = await fetch(twilioUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${basic}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: form.toString()
    });

    if (!resp.ok) {
      const text = await resp.text();
      res.status(resp.status).json({ error: 'Twilio API error', detail: text });
      return;
    }

    const data = await resp.json();
    res.status(200).json({ success: true, sid: data.sid });
  } catch (err) {
    res.status(500).json({ error: 'Failed to send SMS', detail: err && err.message ? err.message : String(err) });
  }
};


