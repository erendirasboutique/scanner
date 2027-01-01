// The watch list. Edit or add entries here; every entry is tested against one ingredient at a time.
export type Level = 'avoid' | 'care' | 'note';
export type Verdict = 'avoid' | 'care' | 'ok' | 'na';
export type Rule = { name: string; level: Level; re: RegExp; not?: RegExp; pack?: boolean; why: string; instead: string };
export type Flag = { name: string; level: Level; why: string; instead: string; hits: string[] };
export type Product = {
  code?: string; name: string; brand?: string; image?: string; ingredients: string[]; packaging: string[];
  additives?: string[]; complete: boolean; nutri?: string; nova?: number; source?: string;
  /** Set by the web search agent. */
  sources?: string[]; exact?: boolean; fullList?: boolean; versions?: string[];
};

export const rules: Rule[] = [
{name:'Propyl, butyl and other long-chain parabens',level:'avoid',re:/(propyl|butyl|pentyl|benzyl|phenyl|heptyl)[ -]?paraben|(propil|butil|bencil)parabeno|\bE ?21[67]\b/i,why:'Preservatives that weakly mimic estrogen. Longer-chain parabens are the more active ones, and the EU limits or bans several in cosmetics.',instead:'preservatives such as sodium benzoate or potassium sorbate.'},
{name:'Methyl and ethyl parabens',level:'care',re:/^(?!.*(propyl|butyl|pentyl|benzyl|phenyl|heptyl|propil|butil|bencil)).*paraben|\bE ?21[4589]\b/i,why:'Weaker hormone activity than longer-chain parabens. Regulators allow them at low levels, but they add to total exposure.',instead:'products preserved with sodium benzoate or potassium sorbate.'},
{name:'Phthalates',level:'avoid',re:/phthalate|ftalato|\b(DEHP|DBP|BBP|DEP|DINP|DIDP|DnBP)\b/i,not:/(tere|iso)phthalate|tereftalato/i,why:'Plastic softeners and scent carriers. Several lower testosterone activity in animal studies and are linked to reproductive effects in people.',instead:'fragrance-free products, and glass or steel over soft vinyl.'},
{name:'Bisphenols (BPA, BPS, BPF)',level:'avoid',re:/bisphenol|bisfenol|\bBP(A|S|F|AF)\b/i,why:'Estrogen-mimicking chemicals in hard plastic, can linings and thermal receipts. BPS and BPF act similarly to BPA.',instead:'glass, stainless steel, and fresh or frozen food over canned.'},
{name:'PFAS (“forever chemicals”)',level:'avoid',re:/perfluor|polyfluor|polytetrafluor|fluorotelomer|fluoroalcohol|\b(PTFE|PFAS|PFOA|PFOS|PFHXS|PFNA)\b|teflon/i,why:'They barely break down. Some, such as PFOA and PFOS, are linked to thyroid, immune and cancer effects. PTFE itself is less reactive, but belongs to this group.',instead:'cast iron, stainless steel or ceramic, and items labeled PFAS-free.'},
{name:'Nonstick or stain-resistant coating',level:'care',re:/non-?stick|antiadherente|stain[- ]resist|water[- ]repellent/i,why:'These coatings are often made with PFAS, even when the label does not say so.',instead:'uncoated steel or cast iron, or an explicit PFAS-free claim.'},
{name:'Triclosan and triclocarban',level:'avoid',re:/triclosan|triclocarban/i,why:'Antibacterials that affect thyroid hormones in animal studies. The FDA removed them from consumer hand soaps.',instead:'plain soap and water.'},
{name:'Oxybenzone and related benzophenones',level:'avoid',re:/oxybenzone|oxibenzona|benzophenone(-[123])?$|benzophenone-[123]\b/i,why:'UV filters that absorb through skin and show hormone activity in lab and animal studies.',instead:'mineral sunscreen with zinc oxide or titanium dioxide. Keep using sunscreen.'},
{name:'Other chemical UV filters',level:'care',re:/octinoxate|octinoxato|methoxycinnamate|homosalate|homosalato|octocrylene|octocrileno|methylbenzylidene camphor|enzacamene/i,why:'Some show hormone activity in lab studies. Evidence in people is limited, and unprotected sun is a proven risk.',instead:'zinc oxide sunscreen if you have the choice.'},
{name:'Nonylphenol and octylphenol compounds',level:'avoid',re:/nonylphenol|nonoxynol|octylphenol|octoxynol/i,why:'Detergent chemicals that break down into estrogen-mimicking compounds. The EU restricts them.',instead:'plant-based surfactants such as decyl glucoside.'},
{name:'BHA (butylated hydroxyanisole)',level:'avoid',re:/butylated hydroxyanisole|butilhidroxianisol|\bBHA\b|\bE ?320\b/i,why:'An antioxidant classed as possibly carcinogenic, with some signs of hormone activity. In skincare, “BHA” can instead mean beta hydroxy acid (salicylic acid), which is unrelated.',instead:'products using vitamin E (tocopherol) or rosemary extract.'},
{name:'BHT',level:'care',re:/butylated hydroxytoluene|butilhidroxitolueno|\bBHT\b|\bE ?321\b/i,why:'Related to BHA with weaker evidence. High doses affect the thyroid in animals.',instead:'products using tocopherol.'},
{name:'Propyl gallate',level:'care',re:/propyl gallate|galato de propilo|\bE ?310\b/i,why:'A fat preservative with limited lab evidence of estrogen activity.',instead:'products using tocopherol.'},
{name:'Fragrance (undisclosed mix)',level:'care',re:/fragrance|\bparfum\b|\bperfume\b|fragancia/i,why:'One word can cover dozens of ingredients. Brands do not have to say whether phthalates are among them.',instead:'“fragrance-free”. “Unscented” can still contain masking scent.'},
{name:'Cyclic silicones',level:'care',re:/cyclotetrasiloxane|cyclomethicone|cyclopentasiloxane|cyclohexasiloxane|ciclopentasiloxano|ciclometicona/i,why:'D4 (cyclotetrasiloxane) is treated in the EU as harmful to fertility. D5 and D6 are mainly a concern because they persist in the environment.',instead:'products without “cyclo…siloxane” names.'},
{name:'Resorcinol',level:'care',re:/^resorcin(ol)?$/i,why:'Used in hair dye and acne products. It can interfere with the thyroid at high or repeated doses.',instead:'resorcinol-free dye.'},
{name:'Flame retardants',level:'avoid',re:/polybrominated|brominated diphenyl|\bPBDE\b|\bTDCPP\b|\bTCEP\b|chlorinated tris/i,why:'They build up in the body and dust, and disrupt thyroid hormones.',instead:'furniture labeled free of added flame retardants.'},
{name:'Triphenyl phosphate',level:'care',re:/triphenyl phosphate|\bTPHP\b/i,why:'Found in some nail polish. Studies show it is absorbed and may affect hormones.',instead:'polish labeled TPHP-free.'},
{name:'Vinyl (PVC) or polycarbonate',level:'care',re:/\bPVC\b|polyvinyl chloride|policloruro de vinilo|polycarbonate|policarbonato/i,why:'Soft PVC often contains phthalates, and polycarbonate is made from BPA.',instead:'glass, steel, silicone or polypropylene, and never heat food in plastic.'},
{name:'Formaldehyde and releasers',level:'avoid',re:/^formaldehyde$|^formalin$|formaldeh[ií]do|DMDM hydantoin|quaternium-15|imidazolidinyl urea|diazolidinyl urea|bronopol|bromo-2-nitropropane/i,why:'Formaldehyde is a known human carcinogen. These preservatives slowly release small amounts and often trigger skin allergy.',instead:'products preserved with phenoxyethanol or sodium benzoate.'},
{name:'Hydroquinone or toluene',level:'avoid',re:/^hydroquinone$|^hidroquinona$|^toluene$|^tolueno$/i,why:'Hydroquinone can damage skin without medical supervision. Toluene fumes are toxic to nerves and to a developing baby.',instead:'toluene-free polish. Ask a doctor about dark-spot treatment.'},
{name:'Partially hydrogenated oil',level:'avoid',re:/partially[- ]hydrogenated|parcialmente hidrogenad/i,why:'The main source of artificial trans fat, which raises heart disease risk.',instead:'olive, avocado or canola oil.'},
{name:'Potassium bromate',level:'avoid',re:/potassium bromate|bromated flour|bromato de potasio|\bE ?924\b/i,why:'A flour additive classed as possibly carcinogenic and banned in many countries.',instead:'unbromated flour.'},
{name:'Brominated vegetable oil',level:'avoid',re:/brominated vegetable oil|aceite vegetal bromado/i,why:'The FDA withdrew approval in 2024 over thyroid effects.',instead:'drinks without it.'},
{name:'Nitrites and nitrates',level:'care',re:/(sodium|potassium) nitr[ai]te|nitr[ai]to de (sodio|potasio)|\bE ?2(49|5[012])\b/i,why:'Used to cure meat. Processed meat is a known cause of colorectal cancer, and nitrite is part of the reason.',instead:'fresh meat. “Uncured” meat often uses celery nitrite.'},
{name:'Red 3 (erythrosine)',level:'care',re:/red (no\.? ?)?3\b|erythrosine|eritrosina|\bE ?127\b/i,why:'The FDA revoked its use in food because it caused thyroid tumors in rats at high doses.',instead:'foods colored with beet or other plant colors.'},
{name:'Azodicarbonamide',level:'care',re:/azodicarbonamide|azodicarbonamida/i,why:'A dough conditioner that forms small amounts of suspect byproducts in baking. Banned in EU food.',instead:'bread with a short ingredient list.'},
{name:'Canned packaging',level:'note',re:/\bcan\b|\btin\b|\blata\b|canned/i,pack:true,why:'Many can linings are resin-based and may release small amounts of bisphenols. The label rarely says.',instead:'glass jars, frozen or fresh when practical.'},
{name:'Plastic #3, #6 or #7',level:'note',re:/(#|no\.? ?|plastic |code )[367]\b|\bPVC\b|polystyrene|polycarbonate/i,pack:true,why:'#3 is PVC, #6 is polystyrene, and #7 is a catch-all that can include polycarbonate.',instead:'glass or steel, or #2 and #5 plastic kept away from heat.'}
];

const claimFree = /[\w-]+[- ]free\b|free (of|from)\b|\bwithout\b|\bsin\b|^no (added )?(?!\d)/i;
const order = { avoid: 0, care: 1, note: 2 };

/** Turn label text into single ingredients. Keeps "1,2-hexanediol" whole. */
export function split(text: string): string[] {
  const out: string[] = [];
  let part = '';
  const s = text.replace(/^[\s\S]*?\b(ingredients?|ingredientes)\s*:/i, '');
  for (let i = 0; i < s.length; i++) {
    const c = s[i], inNumber = /\d/.test(s[i - 1] || '') && /\d/.test(s[i + 1] || '');
    if ((c === ',' && !inNumber) || /[;\n•·()[\]]/.test(c)) { out.push(part); part = ''; } else part += c;
  }
  out.push(part);
  return out.map(x => x.trim().replace(/[.*_]+$/, '').replace(/^[_*]+/, '')).filter(Boolean);
}

/** Camera text wraps mid-ingredient, so join lines when the list is comma separated. */
export function tidyScan(text: string): string {
  const t = text.replace(/-\n\s*/g, '').replace(/[|{}]/g, ' ');
  return (t.includes(',') ? t.replace(/\s*\n\s*/g, ' ') : t).replace(/[ \t]+/g, ' ').trim();
}

const hit = (r: Rule, t: string) => r.re.test(r.not ? t.replace(new RegExp(r.not.source, 'gi'), '') : t);

export function check(p: Product): { verdict: Verdict; flags: Flag[]; marked: { text: string; level?: Level }[] } {
  const found = new Map<Rule, string[]>();
  const add = (r: Rule, t: string) => found.set(r, [...(found.get(r) || []), t]);
  const scan = (t: string) => {
    let level: Level | undefined;
    if (!claimFree.test(t)) for (const r of rules) if (!r.pack && hit(r, t)) { add(r, t); if (level !== 'avoid') level = r.level; }
    return level;
  };
  const marked = p.ingredients.map(text => ({ text, level: scan(text) }));
  for (const e of p.additives || []) for (const r of rules) if (!r.pack && !found.has(r) && hit(r, e)) add(r, e);
  for (const t of p.packaging) if (!claimFree.test(t)) for (const r of rules) if (r.pack && hit(r, t)) add(r, t);
  const flags: Flag[] = [...found].map(([r, h]) => ({ name: r.name, level: r.level, why: r.why, instead: r.instead, hits: [...new Set(h)] }));
  const n = p.nutri?.toLowerCase();
  if (n === 'd' || n === 'e') flags.push({ name: 'Low nutrition score', level: 'care', hits: ['Nutri-Score ' + n.toUpperCase()], why: 'High in sugar, salt, saturated fat or calories for its type.', instead: 'a similar product scored A to C.' });
  if (p.nova === 4) flags.push({ name: 'Ultra-processed food', level: 'note', hits: ['NOVA group 4'], why: 'Diets high in ultra-processed food are linked to worse health. One product is not the issue; the overall share is.', instead: 'foods with fewer, more familiar ingredients.' });
  flags.sort((a, b) => order[a.level] - order[b.level]);
  const verdict: Verdict = flags.some(f => f.level === 'avoid') ? 'avoid' : !p.ingredients.length && !flags.some(f => f.level === 'care') ? 'na'
    : flags.some(f => f.level === 'care') ? 'care' : p.complete ? 'ok' : 'na';
  return { verdict, flags, marked };
}

/** Small packages carry a shortened UPC-E code; the databases store the full one. */
export function expandUpcE(c: string): string {
  if (!/^[01]\d{7}$/.test(c)) return c;
  const [n, a, b, d, e, f, g, k] = c;
  const mid = '012'.includes(g) ? a + b + g + '0000' + d + e + f : g === '3' ? a + b + d + '00000' + e + f
    : g === '4' ? a + b + d + e + '00000' + f : a + b + d + e + f + '0000' + g;
  return n + mid + k;
}
