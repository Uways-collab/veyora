import { useEffect, useRef, useState } from 'react';
import { BrowserMultiFormatReader } from '@zxing/browser';
import { Camera, Keyboard, ScanLine, X } from 'lucide-react';

interface BarcodeScannerProps {
  onDetected: (value: string) => void;
  onClose: () => void;
  title?: string;
}

export function BarcodeScanner({ onDetected, onClose, title = 'Scan a barcode' }: BarcodeScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const readerRef = useRef<BrowserMultiFormatReader | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualValue, setManualValue] = useState('');
  const [starting, setStarting] = useState(true);

  useEffect(() => {
    let cancelled = false;
    let controls: { stop: () => void } | undefined;
    const reader = new BrowserMultiFormatReader();
    readerRef.current = reader;
    const start = async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera access is unavailable. Use manual entry or a USB/Bluetooth scanner.');
        controls = await reader.decodeFromConstraints({ video: { facingMode: { ideal: 'environment' } } }, videoRef.current!, (result) => {
          if (result && !cancelled) {
            const value = result.getText().trim();
            if (value) {
              cancelled = true;
              controls?.stop();
              onDetected(value);
            }
          }
        });
      } catch (error) {
        if (!cancelled) setCameraError(error instanceof Error ? error.message : 'Could not start the camera.');
      } finally {
        if (!cancelled) setStarting(false);
      }
    };
    void start();
    return () => {
      cancelled = true;
      controls?.stop();
      readerRef.current = null;
    };
  }, [onDetected]);

  const submitManual = (event: React.FormEvent) => {
    event.preventDefault();
    const value = manualValue.trim();
    if (value) onDetected(value);
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/65 p-3 sm:p-5" role="dialog" aria-modal="true" aria-label={title}>
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <header className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <div className="flex items-center gap-2"><ScanLine className="h-5 w-5 text-blue-700"/><div><h2 className="text-sm font-semibold text-slate-900">{title}</h2><p className="text-xs text-slate-500">Camera, handheld scanner or manual entry</p></div></div>
          <button type="button" onClick={onClose} aria-label="Close scanner" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X className="h-4 w-4"/></button>
        </header>
        <div className="space-y-3 p-4">
          <div className="relative overflow-hidden rounded-xl bg-slate-950">
            <video ref={videoRef} className="aspect-video w-full object-cover" muted playsInline />
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center"><div className="h-24 w-[78%] rounded-lg border-2 border-emerald-400 shadow-[0_0_0_999px_rgba(2,6,23,.22)]"/></div>
          </div>
          <p className="flex items-center gap-2 text-xs text-slate-600"><Camera className="h-4 w-4"/>{starting ? 'Starting camera…' : cameraError ? cameraError : 'Hold the barcode inside the frame.'}</p>
          <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-wide text-slate-400"><span className="h-px flex-1 bg-slate-200"/><span>or use scanner / type code</span><span className="h-px flex-1 bg-slate-200"/></div>
          <form onSubmit={submitManual} className="flex gap-2">
            <label className="sr-only" htmlFor="barcode-manual-entry">Barcode number</label>
            <div className="relative min-w-0 flex-1"><Keyboard className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"/><input id="barcode-manual-entry" autoFocus value={manualValue} onChange={e=>setManualValue(e.target.value)} placeholder="Scan with handheld device or type barcode" className="w-full rounded-lg border border-slate-300 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"/></div>
            <button type="submit" disabled={!manualValue.trim()} className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50">Use code</button>
          </form>
          <p className="text-[11px] text-slate-500">Camera access requires HTTPS and permission. Most USB/Bluetooth scanners work as a keyboard and send Enter after the code.</p>
        </div>
      </div>
    </div>
  );
}
