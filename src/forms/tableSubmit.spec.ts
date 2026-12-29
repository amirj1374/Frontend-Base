import axios from 'axios';
import { expect, it, vi } from 'vitest';
import { tableSubmit } from './tableSubmit';

it('accepts only explicit success, preserves cancellation and maps server fields', async () => {
  const write = vi
    .fn()
    .mockResolvedValueOnce(true)
    .mockResolvedValueOnce(false)
    .mockRejectedValueOnce(new axios.CanceledError())
    .mockRejectedValueOnce({ isAxiosError: true, response: { status: 422, data: { errors: { name: ['required'] } } } })
    .mockRejectedValueOnce(new Error('offline'));
  const run = tableSubmit(write, ['name'], 'failed');
  expect(await run({ id: 1 }, { action: 'edit', key: 0 })).toBe(true);
  expect(write).toHaveBeenCalledWith({ id: 1 }, { action: 'edit', key: 0 });
  expect(await run({})).toMatchObject({ formError: 'failed' });
  expect(await run({})).toBe('cancelled');
  expect(await run({})).toEqual({ formError: '', fieldErrors: { name: ['required'] } });
  expect(await run({})).toMatchObject({ formError: 'offline' });
});
