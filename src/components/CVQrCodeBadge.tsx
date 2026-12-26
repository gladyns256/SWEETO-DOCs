import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';

export function normalizeQrUrl(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  if (/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

export function inferQrLabel(rawUrl: string, customLabel?: string): string {
  if (customLabel && customLabel.trim()) return customLabel.trim();
  const lower = (rawUrl || '').toLowerCase();
  if (lower.includes('linkedin.com')) return 'LinkedIn';
  if (lower.includes('github.com')) return 'GitHub';
  if (lower.includes('behance.net')) return 'Behance';
  if (lower.includes('dribbble.com')) return 'Dribbble';
  return 'Portfolio';
}

interface CVQrCodeBadgeProps {
  url?: string;
  label?: string;
  darkSurface?: boolean;
  size?: 'sm' | 'md';
  align?: 'left' | 'center' | 'right';
}

export const CVQrCodeBadge: React.FC<CVQrCodeBadgeProps> = ({
  url,
  label,
  darkSurface = false,
  size = 'sm',
  align = 'left',
}) => {
  const normalized = normalizeQrUrl(url || '');
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    if (!normalized) {
      setDataUrl('');
      return;
    }
    let cancelled = false;
    QRCode.toDataURL(normalized, {
      width: 200,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0F172A',
        light: '#FFFFFF',
      },
    })
      .then((out) => {
        if (!cancelled) setDataUrl(out);
      })
      .catch(() => {
        if (!cancelled) setDataUrl('');
      });

    return () => {
      cancelled = true;
    };
  }, [normalized]);

  if (!normalized || !dataUrl) return null;

  const caption = inferQrLabel(normalized, label);
  const imgSize = size === 'md' ? 'w-[72px] h-[72px]' : 'w-[60px] h-[60px]';
  const alignClass =
    align === 'center'
      ? 'items-center text-center'
      : align === 'right'
      ? 'items-end text-right'
      : 'items-start text-left';

  return (
    <div className={`inline-flex flex-col ${alignClass} shrink-0`}>
      <div
        className={`p-1 bg-white rounded-md border ${
          darkSurface ? 'border-white/25 shadow-sm' : 'border-zinc-200'
        }`}
      >
        <img
          src={dataUrl}
          alt={`QR code — ${caption}`}
          className={`${imgSize} block object-contain`}
        />
      </div>
      <span
        className={`mt-1 text-[9.5px] font-medium leading-tight max-w-[82px] truncate ${
          darkSurface ? 'text-white/75' : 'text-zinc-500'
        }`}
      >
        {caption}
      </span>
    </div>
  );
};
