import { DBS, get, toProduct } from '@/lib/facts';
const FIELDS = 'product_name,product_name_en,product_name_es,brands,lang,ingredients_text,ingredients_text_en,ingredients_text_es,packaging,additives_tags,nutriscore_grade,nova_group,image_front_small_url';
export async function GET(_: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!/^\d{8,14}$/.test(code)) return Response.json({ error: 'bad_code' }, { status: 400 });
  const res = await Promise.allSettled(DBS.map(async ([db, label]) => {
    const j = await get(db, `/api/v2/product/${code}.json?fields=${FIELDS}`);
    return j?.product && j.status !== 0 ? toProduct(j.product, code, label) : null;
  }));
  const found = res.flatMap(r => (r.status === 'fulfilled' && r.value ? [r.value] : []));
  const best = found.find(p => p.ingredients.length) || found[0];
  if (best) return Response.json(best);
  const failed = res.some(r => r.status === 'rejected');
  return Response.json({ error: failed ? 'unavailable' : 'not_found' }, { status: failed ? 502 : 404 });
}
