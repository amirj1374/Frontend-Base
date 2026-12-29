import type { IncomingMessage, ServerResponse } from 'node:http';
import { afterEach, expect, it, vi } from 'vitest';
import { dashboardDev } from '../../build/dashboardDev';
const env = { VITE_AUTH_MODE: 'demo', VITE_API_BASE_URL: 'https://api.example.test/' };
const path = '/__demo_dashboard/call-report-request';
afterEach(() => vi.unstubAllGlobals());
it('keeps production and Keycloak requests on the configured API', () => {
  expect(dashboardDev('live', env)).toBe(false);
  expect(dashboardDev('dev', { ...env, VITE_AUTH_MODE: 'keycloak' })).toBe(false);
});
async function run(url = path, method = 'GET', site = 'same-origin', ip = '127.0.0.1', base = '') {
  const handle = dashboardDev('dev', { ...env, DASHBOARD_API_BASE_URL: base });
  if (!handle) throw Error('Missing charts handler');
  const end = vi.fn(),
    next = vi.fn();
  const response = { end, setHeader: vi.fn(), statusCode: 200 };
  const request = {
    url,
    method,
    headers: { host: '127.0.0.1:2001', 'sec-fetch-site': site, cookie: 'local', authorization: 'local' },
    socket: { remoteAddress: ip }
  };
  await handle(request as unknown as IncomingMessage, response as unknown as ServerResponse, next);
  return { end, next, status: response.statusCode };
}
it('limits routing to local same-origin reads of the two chart resources', async () => {
  const get = vi.fn();
  vi.stubGlobal('fetch', get);
  expect((await run(path, 'POST')).status).toBe(403);
  expect((await run(path, 'GET', 'cross-site')).status).toBe(403);
  expect((await run(path, 'GET', 'same-origin', '192.0.2.1')).status).toBe(403);
  for (const other of ['/api/other', path + '?url=other', '/__demo_dashboard/consignment-info?timePeriod=INVALID'])
    expect((await run(other)).next).toHaveBeenCalledOnce();
  expect(get).not.toHaveBeenCalled();
});
it('forwards only chart JSON and does not send local credentials', async () => {
  const get = vi.fn(async () => new Response('[1]'));
  vi.stubGlobal('fetch', get);
  const result = await run();
  expect(result.end).toHaveBeenCalledWith('[1]');
  expect(get).toHaveBeenCalledWith(
    'https://api.example.test/services/postservice/api/dashboard/call-report-request',
    expect.objectContaining({ headers: { Accept: 'application/json' }, redirect: 'error' })
  );
});
it('preserves the period, configured prefix and missing-service status, rejects invalid JSON and network failures', async () => {
  const get = vi
    .fn()
    .mockResolvedValueOnce(new Response('missing', { status: 404 }))
    .mockResolvedValueOnce(new Response('html'))
    .mockRejectedValueOnce(new Error('offline'));
  vi.stubGlobal('fetch', get);
  const period = 'consignment-info?timePeriod=ONE_DAY';
  const result = await run('/__demo_dashboard/' + period, 'GET', 'same-origin', '::1', 'https://charts.example.test/base/');
  expect(get.mock.calls[0][0]).toBe('https://charts.example.test/base/services/postservice/api/dashboard/' + period);
  expect(result.status).toBe(404);
  expect(result.end).toHaveBeenCalledWith();
  expect((await run()).status).toBe(502);
  expect((await run()).status).toBe(502);
});
