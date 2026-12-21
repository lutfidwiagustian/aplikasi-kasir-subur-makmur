import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, X, Keyboard, RefreshCw } from 'lucide-react';

function playBeep() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 1040;
    gain.gain.value = 0.12;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.11);
  } catch {
    // Abaikan jika audio diblokir browser
  }
}

export default function BarcodeScannerModal({ isOpen, onClose, onScan, title = 'Scan Barcode Produk' }) {
  const scannerRef = useRef(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [manualCode, setManualCode] = useState('');
  const [retryTick, setRetryTick] = useState(0);
  const regionId = 'sm-barcode-reader';

  useEffect(() => {
    if (!isOpen) return;
    let isMounted = true;
    setErrorMsg('');

    // Minta izin kamera Android runtime jika berjalan di dalam APK
    if (window.AndroidNative?.hasCameraAccess && !window.AndroidNative.hasCameraAccess()) {
      window.AndroidNative.requestCameraPermission?.();
    }

    const html5QrCode = new Html5Qrcode(regionId);
    scannerRef.current = html5QrCode;

    const onSuccess = (decodedText) => {
      if (!isMounted) return;
      playBeep();
      onScan(decodedText.trim());
      onClose();
    };

    const startWithFallback = async () => {
      try {
        const devices = await Html5Qrcode.getCameras();
        if (!isMounted) return;

        if (devices && devices.length > 0) {
          const backCam =
            devices.find((d) => /back|rear|environment/i.test(d.label)) ||
            devices[devices.length - 1];
          await html5QrCode.start(
            backCam.id,
            { fps: 10, qrbox: { width: 250, height: 140 } },
            onSuccess,
            () => {}
          );
          return;
        }
      } catch {
        // Lanjut ke fallback facingMode environment
      }

      try {
        if (!isMounted) return;
        await html5QrCode.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 250, height: 140 } },
          onSuccess,
          () => {}
        );
      } catch {
        if (isMounted) {
          setErrorMsg(
            'Akses kamera belum diizinkan atau tidak tersedia. Klik "Coba Ulang Kamera" setelah mengizinkan kamera, atau ketik/scan pakai scanner USB di bawah.'
          );
        }
      }
    };

    startWithFallback();

    return () => {
      isMounted = false;
      if (scannerRef.current) {
        try {
          if (scannerRef.current.isScanning) {
            scannerRef.current.stop().catch(() => {});
          }
          scannerRef.current.clear();
        } catch {
          // ignore cleanup error
        }
      }
    };
  }, [isOpen, onClose, onScan, retryTick]);

  if (!isOpen) return null;

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    playBeep();
    onScan(manualCode.trim());
    setManualCode('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-gray-200">
        <div className="bg-agri-900 text-white px-5 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold">
            <Camera className="w-5 h-5 text-amber-400" />
            <span>{title}</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-white/10 transition"
            aria-label="Tutup scanner"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <div className="relative bg-gray-900 rounded-xl overflow-hidden min-h-[240px] flex items-center justify-center">
            <div id={regionId} className="w-full" />
            {errorMsg && (
              <div className="absolute inset-0 bg-gray-900/95 text-white p-6 flex flex-col items-center justify-center text-center text-xs space-y-3">
                <Camera className="w-10 h-10 text-amber-400 opacity-80" />
                <p className="text-gray-200 leading-relaxed">{errorMsg}</p>
                <button
                  type="button"
                  onClick={() => {
                    window.AndroidNative?.requestCameraPermission?.();
                    setRetryTick((t) => t + 1);
                  }}
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-amber-950 font-extrabold rounded-xl inline-flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Coba Ulang Kamera
                </button>
              </div>
            )}
          </div>

          <form onSubmit={handleManualSubmit} className="space-y-2">
            <label className="text-xs font-semibold text-gray-600 flex items-center gap-1.5">
              <Keyboard className="w-4 h-4 text-agri-700" />
              Atau Ketik / Tembak Barcode Manual:
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                placeholder="Contoh: 899700100001"
                autoFocus
                className="flex-1 px-3 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-agri-500 focus:border-agri-500 outline-none"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-agri-700 hover:bg-agri-800 text-white font-semibold rounded-xl text-sm transition"
              >
                Gunakan
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
