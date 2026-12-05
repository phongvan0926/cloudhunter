/** g2f8e: lượt tải dữ liệu không được treo vô hạn khi máy chủ/điện thoại im lặng. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchWithin } from '../services/weatherService';
import { friendlyError } from '../services/errorText';

const hang = (_u: string, o: any) => new Promise<Response>((_, rej) => o.signal.addEventListener('abort', () => rej(o.signal.reason)));
const URL_ = 'https://api.open-meteo.com/v1/forecast';
const read = (r: Response) => r.text();

describe('fetchWithin', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('lượt đầu treo thì gọi lại và lấy được số', async () => {
    const f = vi.fn().mockImplementationOnce(hang).mockResolvedValueOnce(new Response('{"a":1}'));
    vi.stubGlobal('fetch', f);
    await expect(fetchWithin(URL_, 20, 1, read)).resolves.toMatchObject({ body: '{"a":1}' });
    expect(f).toHaveBeenCalledTimes(2);
  });

  it('treo cả hai lượt thì báo lỗi đọc được, không quay mãi', async () => {
    const f = vi.fn(hang);
    vi.stubGlobal('fetch', f);
    const msg = await fetchWithin(URL_, 20, 1, read).catch(e => e.message);
    expect(msg).toContain('không trả lời sau');
    expect(friendlyError(msg)?.kind).toBe('offline');
    expect(f).toHaveBeenCalledTimes(2);
  });

  it('lỗi HTTP không bị gọi lại', async () => {
    const f = vi.fn().mockResolvedValue(new Response('{}', { status: 429 }));
    vi.stubGlobal('fetch', f);
    expect((await fetchWithin(URL_, 20, 1, read)).res.status).toBe(429);
    expect(f).toHaveBeenCalledTimes(1);
  });
});
