'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { check, rules, split, tidyScan, type Product, type Verdict, type Level } from '@/lib/rules';
import Camera from './Camera';

type Saved = Product & { id: string; at: number };
type Found = { code: string; name: string; brand?: string; image?: string; source: string };
type Tab = 'scan' | 'search' | 'history' | 'guide';
type Sheet = { kind: 'busy'; text: string } | { kind: 'result'; product: Product } | { kind: 'text'; value: string; code?: string; name?: string; scanned?: boolean } | { kind: 'missing'; code: string; down?: boolean } | null;
const KEY = 'label-scanner-history';
const V: Record<Verdict, [string, string]> = {
  avoid: ['Skip this one', 'It has at least one ingredient on the avoid list.'],
  care: ['Use caution', 'Nothing on the avoid list, but something here is worth limiting.'],
  ok: ['No flags found', 'Nothing listed matches the watch list. A good sign, not a guarantee.'],
  na: ['Can’t tell yet', 'There is no complete ingredient list to check. Photograph the label to add one.'],
};
const L: Record<Level, string> = { avoid: 'Avoid', care: 'Caution', note: 'Good to know' };
const P: Record<string, string> = {
  scan: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5M8 8v8M12 8v8M16 8v8', search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M16 16l5 5',
  history: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7v5l4 2', guide: 'M5 6h14M5 12h14M5 18h9', close: 'M6 6l12 12M18 6L6 18', photo: 'M4 8h4l2-3h4l2 3h4v11H4zM12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7',
};
const Icon = ({ n }: { n: string }) => <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[n]} /></svg>;
const Thumb = ({ src, v }: { src?: string; v?: Verdict }) => <span className="thumb" data-v={v}>{src ? <img src={src} alt="" loading="lazy" /> : <Icon n="scan" />}</span>;

export default function App() {
  const [tab, setTab] = useState<Tab>('scan'), [sheet, setSheet] = useState<Sheet>(null), [history, setHistory] = useState<Saved[]>([]);
  const [cam, setCam] = useState(false), [camErr, setCamErr] = useState(''), [toast, setToast] = useState<{ text: string; undo?: Saved } | null>(null);
  const [q, setQ] = useState(''), [hq, setHq] = useState(''), [found, setFound] = useState<Found[] | null>(null), [searching, setSearching] = useState(false), [searchErr, setSearchErr] = useState('');
  const job = useRef(0), dlg = useRef<HTMLDialogElement>(null);

  useEffect(() => { try { const h = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(h)) setHistory(h); } catch {} }, []);
  useEffect(() => { const d = dlg.current; if (!d) return; if (sheet && !d.open) d.showModal(); if (!sheet && d.open) d.close(); d.scrollTop = 0; }, [sheet]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 6000); return () => clearTimeout(t); }, [toast]);

  const store = useCallback((f: (h: Saved[]) => Saved[]) => setHistory(h => { const n = f(h).slice(0, 300); try { localStorage.setItem(KEY, JSON.stringify(n)); } catch {} return n; }), []);
  const finish = useCallback((product: Product) => {
    setSheet({ kind: 'result', product });
    if (product.ingredients.length || product.code) store(h => [{ ...product, id: crypto.randomUUID(), at: Date.now() }, ...h.filter(x => !product.code || x.code !== product.code)]);
  }, [store]);
  const close = () => { job.current++; setSheet(null); };

  const lookup = useCallback(async (code: string) => {
    const me = ++job.current; setSheet({ kind: 'busy', text: 'Looking it up…' });
    try {
      const r = await fetch('/api/product/' + code); if (me !== job.current) return;
      if (r.ok) { const p = await r.json(); if (me === job.current) finish(p); } else setSheet({ kind: 'missing', code, down: r.status !== 404 });
    } catch { if (me === job.current) setSheet({ kind: 'missing', code, down: true }); }
  }, [finish]);

  const readLabel = async (file: File | undefined, code?: string, name?: string) => {
    if (!file) return; const me = ++job.current; setSheet({ kind: 'busy', text: 'Reading the label…' });
    try {
      const bmp = await createImageBitmap(file), k = Math.min(2, 2200 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
      c.width = bmp.width * k; c.height = bmp.height * k; const g = c.getContext('2d')!; g.filter = 'grayscale(1) contrast(1.25)'; g.drawImage(bmp, 0, 0, c.width, c.height);
      const { createWorker } = await import('tesseract.js');
      const w = await createWorker(['eng', 'spa'], 1, { workerPath: '/vendor/tess/worker.min.js', corePath: '/vendor/tess', langPath: '/vendor/tess' });
      let text = ''; try { text = (await w.recognize(c)).data.text; } finally { await w.terminate(); }
      if (me === job.current) setSheet({ kind: 'text', value: tidyScan(text), code, name, scanned: true });
    } catch { if (me === job.current) { setSheet(null); setToast({ text: 'That photo couldn’t be read. Try a closer, sharper one.' }); } }
  };
  const PhotoButton = ({ label, code, name, cls = 'btn' }: { label: string; code?: string; name?: string; cls?: string }) =>
    <label className={cls}><Icon n="photo" /><span>{label}</span><input type="file" accept="image/*" onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; readLabel(f, code, name); }} /></label>;

  const search = async (e: React.FormEvent) => {
    e.preventDefault(); const t = q.trim(); if (t.length < 2) return; if (/^\d{8,14}$/.test(t)) return lookup(t);
    setSearching(true); setSearchErr(''); setFound(null);
    try { const r = await fetch('/api/search?q=' + encodeURIComponent(t)); if (!r.ok) throw 0; setFound((await r.json()).items); } catch { setSearchErr('The product database isn’t responding. Wait a minute and try again.'); }
    setSearching(false);
  };
  const go = (t: Tab) => { setTab(t); window.scrollTo(0, 0); };
  const shown = history.filter(h => `${h.brand || ''} ${h.name}`.toLowerCase().includes(hq.toLowerCase()));

  return <div className="app">
    {tab === 'scan' && <main className="scan">
      {cam && <Camera paused={!!sheet} onCode={lookup} onFail={m => { setCam(false); setCamErr(m); }} />}
      <h1>Label Scanner</h1>
      <div className="finder" data-live={cam}><i /><i /><i /><i />{!cam && <svg viewBox="0 0 200 100" aria-hidden="true">{[4, 14, 20, 34, 46, 52, 66, 74, 88, 98, 104, 118, 130, 136, 150, 160, 172, 186].map((x, i) => <rect key={x} x={x} y="6" width={[6, 3, 9, 6, 3, 9][i % 6]} height="88" />)}</svg>}</div>
      <div className="dock">
        <p role="status">{camErr || (cam ? 'Hold the barcode inside the frame' : 'Scan a barcode to see what’s in a product')}</p>
        {!cam && <button className="btn yellow" onClick={() => { setCamErr(''); setCam(true); }}>Start scanning</button>}
        <PhotoButton label="Photograph ingredients" cls="btn ghost" />
      </div>
    </main>}

    {tab === 'search' && <main className="page"><h1>Search</h1>
      <form onSubmit={search} className="bar"><input id="q" type="search" enterKeyHint="search" aria-label="Product name or barcode" placeholder="Product name or barcode" value={q} onChange={e => setQ(e.target.value)} /><button className="btn" disabled={searching}>Search</button></form>
      <div role="status">{searching && <p className="hint">Searching…</p>}{searchErr && <p className="hint">{searchErr}</p>}{found && !found.length && <p className="hint">No matches. Try fewer words, or check the ingredients yourself below.</p>}</div>
      <ul className="list">{found?.map(f => <li key={f.source + f.code}><button onClick={() => lookup(f.code)}><Thumb src={f.image} /><span><b>{f.name}</b><small>{[f.brand, f.source].filter(Boolean).join(' · ')}</small></span></button></li>)}</ul>
      <h2>Not in the database?</h2><div className="stack"><PhotoButton label="Photograph ingredients" /><button className="btn line" onClick={() => setSheet({ kind: 'text', value: '' })}>Type or paste ingredients</button></div>
    </main>}

    {tab === 'history' && <main className="page"><h1>History</h1>
      {!history.length ? <><p className="hint">Products you check show up here, saved on this device.</p><button className="btn" onClick={() => go('scan')}>Scan your first product</button></> : <>
        <input type="search" aria-label="Search history" placeholder="Search history" value={hq} onChange={e => setHq(e.target.value)} />
        {!shown.length && <p className="hint">Nothing matches that search.</p>}
        <ul className="list">{shown.map(h => { const v = check(h).verdict; return <li key={h.id}><button onClick={() => setSheet({ kind: 'result', product: h })}><Thumb src={h.image} v={v} /><span><b>{h.name}</b><small>{[h.brand, new Date(h.at).toLocaleDateString()].filter(Boolean).join(' · ')}</small><em data-v={v}>{V[v][0]}</em></span></button>
          <button className="x" aria-label={`Delete ${h.name}`} onClick={() => { store(l => l.filter(x => x.id !== h.id)); setToast({ text: 'Deleted', undo: h }); }}><Icon n="close" /></button></li>; })}</ul></>}
    </main>}

    {tab === 'guide' && <main className="page"><h1>Watch list</h1>
      <p className="hint">“Avoid” means stronger evidence of hormone disruption or another recognized hazard. “Caution” means evidence is limited, debated or depends on use.</p>
      {(['avoid', 'care', 'note'] as Level[]).map(l => <section key={l}><h2>{L[l]}</h2>{rules.filter(r => r.level === l).map(r => <details key={r.name}><summary>{r.name}</summary><p>{r.why}</p><p><b>Instead:</b> {r.instead}</p></details>)}</section>)}
      <p className="hint">Labels leave things out: can linings, and phthalates inside “fragrance”, usually go unnamed. A flag means an ingredient is present, not that the amount will harm you. This is general information, not medical advice.</p>
      <p className="hint">Product data from <a href="https://world.openfoodfacts.org">Open Food Facts</a>, <a href="https://world.openbeautyfacts.org">Open Beauty Facts</a> and <a href="https://world.openproductsfacts.org">Open Products Facts</a>, under the <a href="https://opendatacommons.org/licenses/odbl/1-0/">Open Database License</a>.</p>
    </main>}

    <nav aria-label="Main">{([['scan', 'Scan'], ['search', 'Search'], ['history', 'History'], ['guide', 'Watch list']] as [Tab, string][]).map(([t, n]) => <button key={t} aria-current={tab === t ? 'page' : undefined} onClick={() => go(t)}><Icon n={t} />{n}</button>)}</nav>
    {toast && <div className="toast" role="status">{toast.text}{toast.undo && <button onClick={() => { const u = toast.undo!; store(l => [...l, u].sort((a, b) => b.at - a.at)); setToast(null); }}>Undo</button>}</div>}

    <dialog ref={dlg} aria-label="Product check" onCancel={e => { e.preventDefault(); close(); }} onClick={e => { if (e.target === dlg.current) close(); }}>
      {sheet && <div className="sheet"><button className="shut" aria-label="Close" onClick={close}><Icon n="close" /></button>
        {sheet.kind === 'busy' && <div className="pad busy" role="status"><span className="beam" /><h2>{sheet.text}</h2></div>}
        {sheet.kind === 'missing' && <div className="pad"><h2>{sheet.down ? 'Couldn’t reach the database' : 'Not in the database yet'}</h2><p>{sheet.down ? 'Try again in a moment, or read the label directly.' : 'Photograph the ingredient list and it will be checked the same way.'}</p><p className="hint">Barcode {sheet.code}</p><div className="stack">{sheet.down && <button className="btn" onClick={() => lookup(sheet.code)}>Try again</button>}<PhotoButton label="Photograph ingredients" code={sheet.code} /><button className="btn line" onClick={() => setSheet({ kind: 'text', value: '', code: sheet.code })}>Type them instead</button></div></div>}
        {sheet.kind === 'text' && <TextForm key={sheet.value} s={sheet} onDone={(name, text) => finish({ code: sheet.code, name, ingredients: split(text), packaging: [], complete: true })} />}
        {sheet.kind === 'result' && <Result p={sheet.product} photo={<PhotoButton label="Photograph ingredients" code={sheet.product.code} name={sheet.product.name} />} onNext={() => { close(); go('scan'); }} />}
      </div>}
    </dialog>
  </div>;
}

function TextForm({ s, onDone }: { s: { value: string; name?: string; scanned?: boolean }; onDone: (n: string, t: string) => void }) {
  const [t, setT] = useState(s.value), [n, setN] = useState(s.name || '');
  return <form className="pad" onSubmit={e => { e.preventDefault(); if (t.trim()) onDone(n.trim() || 'Unnamed product', t); }}>
    <h2>{s.scanned ? (s.value ? 'Check the text' : 'No text found') : 'Enter ingredients'}</h2>
    {s.scanned && <p>{s.value ? 'Fix any misread words and delete anything that isn’t an ingredient.' : 'Try a closer photo in brighter light, or type the ingredients.'}</p>}
    <label htmlFor="pn">Product name</label><input id="pn" value={n} onChange={e => setN(e.target.value)} placeholder="Optional" />
    <label htmlFor="pi">Ingredients, separated by commas</label><textarea id="pi" rows={9} value={t} onChange={e => setT(e.target.value)} />
    <button className="btn" disabled={!t.trim()}>Check ingredients</button></form>;
}

function Result({ p, photo, onNext }: { p: Product; photo: React.ReactNode; onNext: () => void }) {
  const c = check(p);
  return <><header className="verdict" data-v={c.verdict}><div className="who"><Thumb src={p.image} /><p><b>{p.name}</b>{p.brand && <><br />{p.brand}</>}</p></div><h2>{V[c.verdict][0]}</h2><p>{V[c.verdict][1]}</p></header>
    <div className="pad">
      {c.flags.map(f => <article key={f.name}><span className="tag" data-v={f.level}>{L[f.level]}</span><h3>{f.name}</h3><small>Found: {f.hits.join(', ')}</small><p>{f.why}</p><p><b>Instead:</b> {f.instead}</p></article>)}
      {p.nutri && <div className="nutri" aria-label={`Nutri-Score ${p.nutri.toUpperCase()}`}><b>Nutri-Score</b>{'abcde'.split('').map(x => <span key={x} className={x === p.nutri!.toLowerCase() ? 'on' : ''}>{x.toUpperCase()}</span>)}</div>}
      <h3>Ingredients</h3>{c.marked.length ? <p className="ings">{c.marked.map((m, i) => <span key={i}>{m.level ? <mark data-v={m.level}>{m.text}</mark> : m.text}{i < c.marked.length - 1 && ', '}</span>)}</p> : <p>None listed for this product.</p>}
      {p.source && <p className="hint">From {p.source}, which is written by volunteers. Formulas change, so compare it with your package.</p>}
      <div className="stack">{!p.complete && photo}<button className={p.complete ? 'btn' : 'btn line'} onClick={onNext}>Scan another</button></div>
    </div></>;
}
