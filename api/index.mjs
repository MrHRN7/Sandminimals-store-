let cachedApp = null;
let loadError = null;

async function loadApp() {
  if (cachedApp) return cachedApp;
  if (loadError) throw loadError;
  try {
    const mod = await import('./_server.mjs');
    const candidate = mod.default || mod.app;
    if (typeof candidate !== 'function') {
      throw new Error('Server bundle did not export an Express handler function.');
    }
    cachedApp = candidate;
    return cachedApp;
  } catch (err) {
    loadError = err;
    throw err;
  }
}

function sanitizeMessage(raw) {
  return String(raw || 'Unknown bootstrap error').replace(
    /postgres(?:ql)?:\/\/\S+/gi,
    'postgresql://[redacted]',
  );
}

export default async function handler(req, res) {
  try {
    const app = await loadApp();
    return app(req, res);
  } catch (err) {
    console.error('Vercel API bootstrap error:', err);
    const code = err && typeof err === 'object' && 'code' in err ? String(err.code) : undefined;
    const name = err instanceof Error ? err.name : 'Error';
    const message = sanitizeMessage(err instanceof Error ? err.message : err);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(
        JSON.stringify({
          ok: false,
          stage: 'bootstrap',
          name,
          code,
          message,
        }),
      );
    }
  }
}
