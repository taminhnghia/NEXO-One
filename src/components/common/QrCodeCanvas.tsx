import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Download } from 'lucide-react';

interface QrCodeDisplayProps {
  value: string;
  size?: number;
  label?: string;
  showDownloads?: boolean;
}

export const QrCodeDisplay: React.FC<QrCodeDisplayProps> = ({
  value,
  size = 180,
  label,
  showDownloads = true,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [svgMarkup, setSvgMarkup] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const payload = value.trim() || 'https://example.com';
    let cancelled = false;

    if (canvasRef.current) {
      QRCode.toCanvas(
        canvasRef.current,
        payload,
        {
          width: size,
          margin: 2,
          color: { dark: '#081B33', light: '#FFFFFF' },
          errorCorrectionLevel: 'M',
        },
        (err) => {
          if (!cancelled) setError(err ? 'Không thể tạo mã QR cho nội dung này.' : null);
        }
      );
    }

    QRCode.toString(
      payload,
      {
        type: 'svg',
        margin: 2,
        color: { dark: '#081B33', light: '#FFFFFF' },
        errorCorrectionLevel: 'M',
      },
      (err, str) => {
        if (!cancelled && !err && str) setSvgMarkup(str);
      }
    );

    return () => {
      cancelled = true;
    };
  }, [value, size]);

  const downloadPng = () => {
    if (!canvasRef.current) return;
    const url = canvasRef.current.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexo-qr-${Date.now()}.png`;
    a.click();
  };

  const downloadSvg = () => {
    if (!svgMarkup) return;
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexo-qr-${Date.now()}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="inline-flex flex-col items-start gap-2.5">
      <div className="p-2 bg-white border border-[#E4E7EC] rounded-md inline-block">
        <canvas ref={canvasRef} aria-label={label || 'Mã QR tiêu chuẩn'} />
      </div>
      {error && <p className="text-xs text-[#DC2626]">{error}</p>}
      {label && <p className="text-xs text-[#667085]">{label}</p>}
      {showDownloads && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={downloadPng}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md"
          >
            <Download className="w-3.5 h-3.5" /> PNG
          </button>
          <button
            type="button"
            onClick={downloadSvg}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-[#E4E7EC] bg-white text-[#101828] hover:bg-[#F7F9FC] rounded-md"
          >
            <Download className="w-3.5 h-3.5" /> SVG
          </button>
        </div>
      )}
    </div>
  );
};
