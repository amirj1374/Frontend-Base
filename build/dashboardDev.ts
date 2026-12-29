import type { IncomingMessage, ServerResponse } from 'node:http';

// Only the two read-only demo charts. Never forward cookies, credentials or arbitrary paths.
const chart = /^\/__demo_dashboard\/(call-report-request|consignment-info\?timePeriod=(?:ONE_DAY|ONE_MONTH|TWO_MONTH|THREE_MONTH))$/;
export function dashboardDev(mode: string, env: Record<string, string>) {
  if (mode !== 'dev' || env.VITE_AUTH_MODE?.trim().toLowerCase() !== 'demo') return false;
  const base = (env.DASHBOARD_API_BASE_URL || env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
  return async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const path = chart.exec(req.url ?? '')?.[1];
    if (!path) return next();
    if (
      req.method !== 'GET' ||
      !['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress ?? '') ||
      !/^(?:localhost|127\.0\.0\.1)(?::\d+)?$/.test(req.headers.host ?? '') ||
      req.headers['sec-fetch-site'] !== 'same-origin'
    ) {
      res.statusCode = 403;
      res.end();
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    try {
      const upstream = await fetch(base + '/services/postservice/api/dashboard/' + path, {
        redirect: 'error',
        signal: AbortSignal.timeout(10000),
        headers: { Accept: 'application/json' }
      });
      if (!upstream.ok) {
        res.statusCode = upstream.status;
        await upstream.body?.cancel();
        res.end();
        return;
      }
      const data = await upstream.json();
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify(data));
    } catch {
      res.statusCode = 502;
      res.end();
    }
  };
}
