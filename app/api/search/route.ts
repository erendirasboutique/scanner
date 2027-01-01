import { DBS, get } from '@/lib/facts';
export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get('q') || '').trim().slice(0, 100);
  if (q.length < 2) return Response.json({ items: [] });
  const res = await Promise.allSettled(DBS.slice(0, 2).map(async ([db, label]) => {
    const j = await get(db, `/cgi/search.pl?action=process&json=1&search_simple=1&page_size=12&fields=code,product_name,brands,image_front_small_url&search_terms=${encodeURIComponent(q)}`);
    return (Array.isArray(j?.products) ? j.products : []).filter((p: any) => p.product_name && /^\d{8,14}$/.test(p.code))
      .map((p: any) => ({ code: String(p.code), name: String(p.product_name), brand: String(p.brands || '').split(',')[0], image: /^https:\/\//.test(p.image_front_small_url) ? p.image_front_small_url : undefined, source: label }));
  }));
  if (res.every(r => r.status === 'rejected')) return Response.json({ error: 'unavailable' }, { status: 502 });
  return Response.json({ items: res.flatMap(r => (r.status === 'fulfilled' ? r.value : [])) });
}
