export default async function handler(req: any, res: any) {
  const weatherKey = process.env.OPENWEATHER_API_KEY;

  if (req.method !== 'GET') {
    res.statusCode = 405;
    res.end('');
    return;
  }

  if (!weatherKey) {
    res.statusCode = 401;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'OPENWEATHER_API_KEY is missing' }));
    return;
  }

  const { q } = req.query || {};
  if (!q) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Missing query param q' }));
    return;
  }

  try {
    const owUrl = `https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(q)}&appid=${weatherKey}&units=metric&lang=vi`;
    const r = await fetch(owUrl);
    const payload = await r.json();
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(payload));
  } catch (err: any) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: err?.message || 'Internal Error' }));
  }
}
