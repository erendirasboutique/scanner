// Server side: reads the free Open Food / Beauty / Products Facts databases.
import { split, type Product } from './rules';
export const DBS = [['openfoodfacts', 'Open Food Facts'], ['openbeautyfacts', 'Open Beauty Facts'], ['openproductsfacts', 'Open Products Facts']] as const;
const base = (db: string) => process.env.FACTS_TEST_URL ? `${process.env.FACTS_TEST_URL}/${db}` : `https://world.${db}.org`;
export async function get(db: string, path: string) {
  const r = await fetch(base(db) + path, {
    headers: { 'User-Agent': `LabelScanner/1.0 (${process.env.CONTACT_EMAIL || 'contact not set'})`, Accept: 'application/json' },
    signal: AbortSignal.timeout(9000), next: { revalidate: 86400 },
  });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`${db} ${r.status}`);
  return r.json();
}
const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const https = (v: unknown) => (/^https:\/\//.test(str(v)) ? str(v) : undefined);
export function toProduct(p: any, code: string, source: string): Product {
  const known = str(p.ingredients_text_en) || str(p.ingredients_text_es);
  const text = known || str(p.ingredients_text);
  // The watch list reads English, Spanish and INCI names. A food list in another language can't be called clear.
  const readable = !!known || source !== 'Open Food Facts' || ['en', 'es'].includes(str(p.lang));
  return {
    code, source, name: str(p.product_name_en) || str(p.product_name_es) || str(p.product_name) || 'Unnamed product', brand: str(p.brands).split(',')[0] || undefined,
    image: https(p.image_front_small_url), ingredients: text ? split(text) : [], packaging: str(p.packaging).split(',').map(s => s.trim()).filter(Boolean),
    additives: (Array.isArray(p.additives_tags) ? p.additives_tags : []).map((t: unknown) => String(t).match(/e(\d{3,4})/i)?.[1]).filter(Boolean).map((n: string) => 'E' + n),
    complete: !!text && readable, nutri: /^[a-e]$/i.test(str(p.nutriscore_grade)) ? str(p.nutriscore_grade) : undefined, nova: Number(p.nova_group) || undefined,
  };
}
