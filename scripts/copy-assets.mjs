// Copies the barcode reader and text-recognition files into public/vendor so the app serves them itself.
import { cpSync, mkdirSync, rmSync, existsSync } from 'node:fs';
const out = 'public/vendor', nm = 'node_modules/';
rmSync(out, { recursive: true, force: true });
mkdirSync(out + '/tess', { recursive: true });
cpSync(nm + 'zxing-wasm/dist/reader/zxing_reader.wasm', out + '/zxing_reader.wasm');
cpSync(nm + 'tesseract.js/dist/worker.min.js', out + '/tess/worker.min.js');
for (const v of ['', '-simd', '-relaxedsimd']) {
  const f = `tesseract-core${v}-lstm.wasm.js`;
  if (existsSync(nm + 'tesseract.js-core/' + f)) cpSync(nm + 'tesseract.js-core/' + f, `${out}/tess/${f}`);
}
for (const l of ['eng', 'spa']) cpSync(`${nm}@tesseract.js-data/${l}/4.0.0_best_int/${l}.traineddata.gz`, `${out}/tess/${l}.traineddata.gz`);
