import { createHash, timingSafeEqual } from 'node:crypto';
import Anthropic from '@anthropic-ai/sdk';
import { research } from '@/lib/agent';
export const maxDuration = 120;
const hash = (s: string) => createHash('sha256').update(s).digest();
const clip = (v: unknown, n: number) => (typeof v === 'string' ? v.trim().slice(0, n) : '') || undefined;
const fail = (error: string, status: number) => Response.json({ error }, { status });
const zone = (z?: string) => { try { return z && new Intl.DateTimeFormat('en', { timeZone: z }) ? z : undefined; } catch { return undefined; } };

export async function POST(req: Request) {
  // Each search costs money and the site is public, so it stays off until both values are set.
  const code = process.env.ACCESS_CODE;
  if (!process.env.ANTHROPIC_API_KEY || !code) return fail('not_configured', 503);
  let sent = ''; try { sent = decodeURIComponent(req.headers.get('x-access-code') || ''); } catch {}
  if (!timingSafeEqual(hash(sent), hash(code.trim()))) return fail('access', 401);
  const b = await req.json().catch(() => null);
  const ask = { code: /^\d{8,14}$/.test(b?.code) ? String(b.code) : undefined, name: clip(b?.name, 160), brand: clip(b?.brand, 80), timeZone: zone(clip(b?.timeZone, 60)) };
  if (!ask.code && !ask.name) return fail('empty', 400);
  try {
    const p = await research(ask, req.signal);
    return p ? Response.json(p) : fail('not_found', 404);
  } catch (e) {
    console.error('research failed', e instanceof Anthropic.APIError ? `${e.status} ${e.message}` : e);
    return fail(e instanceof Anthropic.APIError && (e.status === 401 || e.status === 403) ? 'bad_key' : 'unavailable', 502);
  }
}
