import { useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, X } from 'lucide-react';

type DetectedBarcode = { rawValue?: string };
type NativeBarcodeDetector = {
  detect: (source: HTMLVideoElement) => Promise<DetectedBarcode[]>;
};
type BarcodeDetectorConstructor = {
  new (options?: { formats?: string[] }): NativeBarcodeDetector;
  getSupportedFormats?: () => Promise<string[]>;
};

declare global {
  interface Window {
    BarcodeDetector?: BarcodeDetectorConstructor;
  }
}

interface BarcodeCameraScannerProps {
  onDetected: (value: string) => void;
  onClose: () => void;
}

/** Camera scanning uses the browser Barcode Detection API; keyboard-wedge scanners work in the adjacent text fields. */
export function BarcodeCameraScanner({ onDetected, onClose }: BarcodeCameraScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const activeRef = useRef(true);
  const [message, setMessage] = useState('Starting camera…');

  useEffect(() => {
    activeRef.current = true;
    let frame = 0;
    let detector: NativeBarcodeDetector | null = null;

    const stop = () => {
      activeRef.current = false;
      cancelAnimationFrame(frame);
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };

    const start = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setMessage('Camera access requires HTTPS and a supported browser. You can still use a USB/Bluetooth scanner.');
        return;
      }
      if (!window.BarcodeDetector) {
        setMessage('This browser does not support camera barcode detection. Try the latest Chrome, or use a USB/Bluetooth scanner.');
        return;
      }
      try {
        const Detector = window.BarcodeDetector;
        const supportedFormats = await Detector.getSupportedFormats?.();
        const requestedFormats = ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'itf', 'qr_code'];
        const formats = supportedFormats
          ? requestedFormats.filter((format) => supportedFormats.includes(format))
          : undefined;
        if (formats && formats.length === 0) {
          setMessage('This browser does not support the common product barcode formats. Try Chrome or use a USB/Bluetooth scanner.');
          return;
        }
        detector = new Detector(formats ? { formats } : undefined);
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: 'environment' } },
        });
        if (!activeRef.current) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setMessage('Point the camera at a product barcode.');
        const scan = async () => {
          if (!activeRef.current || !videoRef.current || !detector) return;
          try {
            const results = await detector.detect(videoRef.current);
            const value = results.find((item) => item.rawValue?.trim())?.rawValue?.trim();
            if (value) {
              stop();
              onDetected(value);
              return;
            }
          } catch {
            // Continue scanning; a frame may be temporarily unreadable.
          }
          if (activeRef.current) frame = requestAnimationFrame(scan);
        };
        frame = requestAnimationFrame(scan);
      } catch (error) {
        const name = error instanceof DOMException ? error.name : '';
        setMessage(name === 'NotAllowedError'
          ? 'Camera permission was denied. Allow camera access in your browser settings.'
          : name === 'NotSupportedError'
            ? 'This browser cannot detect the requested barcode formats. Try Chrome or use a USB/Bluetooth scanner.'
            : 'Could not start the camera. Check that it is available and not being used by another app.');
      }
    };

    void start();
    return stop;
  }, [onDetected]);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/70 p-4" role="dialog" aria-modal="true" aria-label="Scan product barcode">
      <div className="w-full max-w-lg overflow-hidden rounded-xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900"><Camera className="h-4 w-4" /> Scan barcode</div>
          <button type="button" onClick={onClose} aria-label="Close scanner" className="rounded-md p-2 text-slate-500 hover:bg-slate-100"><X className="h-4 w-4" /></button>
        </div>
        <div className="space-y-3 p-4">
          <div className="relative aspect-video overflow-hidden rounded-lg bg-slate-950">
            <video ref={videoRef} className="h-full w-full object-cover" playsInline muted />
            <div className="pointer-events-none absolute inset-x-[12%] top-[35%] h-[30%] rounded-lg border-2 border-emerald-400 shadow-[0_0_0_999px_rgba(0,0,0,0.22)]" />
          </div>
          <p className="text-xs text-slate-600" role="status">{message}</p>
          <p className="text-[11px] text-slate-500">Camera access is used only while this scanner is open. No video is uploaded.</p>
        </div>
        <div className="flex justify-end border-t border-slate-200 px-4 py-3">
          <button type="button" onClick={onClose} className="inline-flex items-center gap-2 rounded-md border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"><CameraOff className="h-3.5 w-3.5" /> Close</button>
        </div>
      </div>
    </div>
  );
}
