import React, { useEffect, useRef, useState } from 'react';
import { Barcode, Camera, RefreshCw, X, Zap } from 'lucide-react';

interface MobileCameraScannerModalProps {
  open: boolean;
  onClose: () => void;
  onDetected: (barcode: string) => void;
  title?: string;
  quickDemoTags?: Array<{ label: string; barcode: string }>;
}

export const MobileCameraScannerModal: React.FC<MobileCameraScannerModalProps> = ({
  open,
  onClose,
  onDetected,
  title = 'Mobile Camera & Laser Barcode Scanner',
  quickDemoTags = [],
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [manualCode, setManualCode] = useState('');
  const [nativeSupported, setNativeSupported] = useState<boolean>(true);
  const [isScanning, setIsScanning] = useState<boolean>(false);

  useEffect(() => {
    if (!open) return;

    let stream: MediaStream | null = null;
    let rafId: number | null = null;
    let active = true;

    const startCameraAndDetect = async () => {
      setCameraError(null);
      setIsScanning(true);
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });

        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }

        // Check for native BarcodeDetector API (supported in Android Chrome / Edge / modern mobile browsers)
        const Win = window as unknown as {
          BarcodeDetector?: new (opts?: { formats: string[] }) => {
            detect: (
              source: HTMLVideoElement
            ) => Promise<Array<{ rawValue: string; format?: string }>>;
          };
        };

        if (!Win.BarcodeDetector) {
          setNativeSupported(false);
          return;
        }

        setNativeSupported(true);
        const detector = new Win.BarcodeDetector({
          formats: [
            'ean_13',
            'ean_8',
            'code_128',
            'code_39',
            'qr_code',
            'upc_a',
            'upc_e',
            'itf',
          ],
        });

        const scanFrame = async () => {
          if (!active) return;
          if (videoRef.current && videoRef.current.readyState >= 2) {
            try {
              const results = await detector.detect(videoRef.current);
              if (results && results.length > 0 && results[0].rawValue) {
                const raw = results[0].rawValue.trim();
                if (raw) {
                  // Play subtle beep if Web Audio available
                  try {
                    const ctx = new (window.AudioContext ||
                      (window as unknown as { webkitAudioContext: typeof AudioContext })
                        .webkitAudioContext)();
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.frequency.value = 1250;
                    gain.gain.value = 0.08;
                    osc.connect(gain);
                    gain.connect(ctx.destination);
                    osc.start();
                    osc.stop(ctx.currentTime + 0.09);
                  } catch {
                    // ignore audio errors
                  }
                  onDetected(raw);
                  onClose();
                  return;
                }
              }
            } catch {
              // ignore transient frame error
            }
          }
          rafId = requestAnimationFrame(scanFrame);
        };

        rafId = requestAnimationFrame(scanFrame);
      } catch (err) {
        setCameraError(
          err instanceof Error
            ? `Camera permission needed (${err.message}). Allow camera access or use USB/Bluetooth scanner.`
            : 'Camera permission needed. Allow camera access in your mobile browser.'
        );
        setIsScanning(false);
      }
    };

    startCameraAndDetect();

    return () => {
      active = false;
      if (rafId) cancelAnimationFrame(rafId);
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [open, facingMode, onDetected, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 text-white shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-slate-950">
          <div className="flex items-center gap-2">
            <Camera className="w-4 h-4 text-emerald-400" />
            <h3 className="text-xs sm:text-sm font-bold">{title}</h3>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))
              }
              className="inline-flex items-center gap-1 rounded-md bg-slate-800 hover:bg-slate-700 px-2.5 py-1 text-[11px] font-medium text-slate-200 cursor-pointer"
              title="Switch Back / Front Camera"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Flip Cam</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Live Mobile Camera Viewport */}
        <div className="relative bg-black aspect-video flex items-center justify-center overflow-hidden">
          <video
            ref={videoRef}
            playsInline
            muted
            autoPlay
            className="w-full h-full object-cover"
          />

          {/* Laser Reticle Overlay */}
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center p-6">
            <div className="w-64 h-32 rounded-xl border-2 border-emerald-400/90 shadow-[0_0_25px_rgba(16,185,129,0.35)] relative flex items-center justify-center">
              <div className="w-full h-0.5 bg-red-500 shadow-[0_0_8px_#ef4444] animate-pulse" />
            </div>
            <p className="mt-2 text-[11px] font-medium bg-slate-950/80 px-3 py-1 rounded-full text-emerald-300">
              {isScanning
                ? 'Point mobile camera at garment barcode / QR tag'
                : 'Waiting for mobile camera permission...'}
            </p>
          </div>

          {cameraError && (
            <div className="absolute inset-0 bg-slate-950/90 p-5 flex flex-col items-center justify-center text-center">
              <Barcode className="w-8 h-8 text-amber-400 mb-2" />
              <p className="text-xs text-amber-200 leading-relaxed">{cameraError}</p>
            </div>
          )}
        </div>

        {/* Manual / USB Gun Entry + Quick Demo Tag Taps */}
        <div className="p-4 space-y-3 text-xs bg-slate-900">
          {!nativeSupported && !cameraError && (
            <p className="text-[11px] text-amber-300 bg-amber-950/50 border border-amber-800/60 rounded-lg px-3 py-1.5">
              Tip: On Android Chrome, live camera auto-detects EAN/Code128 barcodes. You can also type or use any USB/Bluetooth gun below:
            </p>
          )}

          <div className="flex gap-2">
            <input
              type="text"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && manualCode.trim()) {
                  onDetected(manualCode.trim());
                  onClose();
                }
              }}
              placeholder="Scan with USB/Bluetooth gun or type barcode..."
              className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-mono text-white placeholder:text-slate-500"
            />
            <button
              type="button"
              onClick={() => {
                if (!manualCode.trim()) return;
                onDetected(manualCode.trim());
                onClose();
              }}
              className="rounded-lg bg-emerald-600 hover:bg-emerald-500 px-3.5 py-2 font-semibold text-white cursor-pointer"
            >
              Use Code
            </button>
          </div>

          {quickDemoTags.length > 0 && (
            <div className="space-y-1.5 pt-1 border-t border-slate-800">
              <p className="text-[11px] text-slate-400 flex items-center gap-1">
                <Zap className="w-3 h-3 text-amber-400" />
                <span>Instant Test Tags (Tap to scan immediately):</span>
              </p>
              <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
                {quickDemoTags.map((tag, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      onDetected(tag.barcode);
                      onClose();
                    }}
                    className="w-full text-left rounded-lg border border-slate-800 bg-slate-950/70 hover:bg-slate-800 px-3 py-1.5 flex items-center justify-between cursor-pointer"
                  >
                    <span className="truncate pr-2 text-slate-200">{tag.label}</span>
                    <span className="font-mono text-[11px] text-emerald-400 shrink-0">
                      {tag.barcode}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
