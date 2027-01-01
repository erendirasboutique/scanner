'use client';
import { useEffect, useRef, useState } from 'react';
import { expandUpcE } from '@/lib/rules';
type Props = { paused: boolean; onCode: (c: string) => void; onFail: (m: string) => void };
export default function Camera({ paused, onCode, onFail }: Props) {
  const video = useRef<HTMLVideoElement>(null), track = useRef<MediaStreamTrack | null>(null);
  const live = useRef({ paused, onCode, onFail }); live.current = { paused, onCode, onFail };
  const [torch, setTorch] = useState<boolean | null>(null);
  useEffect(() => {
    let stop = false, stream: MediaStream | undefined, timer: ReturnType<typeof setTimeout>;
    (async () => {
      try {
        if (!navigator.mediaDevices) throw new Error('insecure');
        stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } });
        if (stop) return stream.getTracks().forEach(t => t.stop());
        track.current = stream.getVideoTracks()[0];
        const caps = track.current.getCapabilities?.() as { torch?: boolean } | undefined;
        if (caps?.torch) setTorch(false);
        const v = video.current!; v.srcObject = stream; await v.play();
        const { BarcodeDetector, prepareZXingModule } = await import('barcode-detector/ponyfill');
        prepareZXingModule({ overrides: { locateFile: (p: string, pre: string) => (p.endsWith('.wasm') ? '/vendor/zxing_reader.wasm' : pre + p) } });
        const det = new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] });
        let last = '', seen = 0; // the same barcode must leave the frame for 1.5s before it counts again
        const tick = async () => {
          if (stop) return;
          if (live.current.paused) seen = Date.now();
          if (!live.current.paused && !document.hidden && v.readyState >= 2) {
            const [hit] = await det.detect(v);
            if (stop) return;
            if (hit && !live.current.paused) {
              const repeat = hit.rawValue === last && Date.now() - seen < 1500;
              last = hit.rawValue; seen = Date.now();
              if (!repeat) { navigator.vibrate?.(60); live.current.onCode(hit.format === 'upc_e' ? expandUpcE(hit.rawValue) : hit.rawValue); }
            }
          }
          timer = setTimeout(tick, 180);
        };
        await tick();
      } catch (e) {
        if (stop) return;
        stream?.getTracks().forEach(t => t.stop());
        const n = (e as Error).name;
        live.current.onFail(n === 'NotAllowedError' ? 'Camera access is off. Allow it for this site in your browser settings, then try again.' : n === 'NotFoundError' ? 'No camera found on this device.' : 'The scanner could not start. Try again, or use a label photo or search.');
      }
    })();
    return () => { stop = true; clearTimeout(timer); stream?.getTracks().forEach(t => t.stop()); };
  }, []);
  const flip = async () => { try { await track.current?.applyConstraints({ advanced: [{ torch: !torch } as MediaTrackConstraintSet] }); setTorch(!torch); } catch { setTorch(null); } };
  return <><video ref={video} playsInline muted className="video" />{torch !== null && <button className="torch" aria-pressed={torch} onClick={flip}>{torch ? 'Light on' : 'Light off'}</button>}</>;
}
