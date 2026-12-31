import { UILocale } from '../types/cv';
import { triggerBlobDownload } from './documentConverter';

export interface ShareRealFileOptions {
  title?: string;
  text?: string;
  locale: UILocale;
  /** On browsers without Web Share Level 2 file support (most desktop browsers), open WhatsApp Web after downloading the real file */
  openWhatsAppOnDesktop?: boolean;
}

export interface ShareRealFileResult {
  method: 'native-file-share' | 'cancelled' | 'downloaded-for-whatsapp';
  message: string;
}

export function canShareFilesNatively(file: File): boolean {
  if (typeof navigator === 'undefined') return false;
  if (typeof navigator.share !== 'function' || typeof navigator.canShare !== 'function') {
    return false;
  }
  try {
    return navigator.canShare({ files: [file] });
  } catch {
    return false;
  }
}

/**
 * Shares an ACTUAL binary file (.pdf, .docx, .jpg, .png) — never plain text — to WhatsApp
 * and other apps via Web Share API Level 2 on phones/supported browsers.
 * On desktop browsers that don't support native file sharing, downloads the real file cleanly
 * and optionally opens WhatsApp Web so the user can attach/drop the real document directly.
 */
export async function shareRealFile(
  blob: Blob,
  fileName: string,
  opts: ShareRealFileOptions
): Promise<ShareRealFileResult> {
  const isFr = opts.locale === 'fr';
  const safeName = fileName.trim() || 'sweeto-document.pdf';
  const file = new File([blob], safeName, {
    type: blob.type || 'application/octet-stream',
  });

  if (canShareFilesNatively(file)) {
    try {
      await navigator.share({
        files: [file],
        title: opts.title || safeName,
        ...(opts.text ? { text: opts.text } : {}),
      });
      return {
        method: 'native-file-share',
        message: isFr
          ? `Fichier « ${safeName} » partagé avec succès`
          : `Shared file "${safeName}" successfully`,
      };
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return { method: 'cancelled', message: '' };
      }
      // Fall through to clean download fallback if OS share failed
    }
  }

  // Clean fallback for desktop browsers: always give the user the REAL file (never raw text)
  triggerBlobDownload(blob, safeName);
  if (opts.openWhatsAppOnDesktop !== false && typeof window !== 'undefined') {
    window.open('https://web.whatsapp.com/', '_blank', 'noopener,noreferrer');
  }

  return {
    method: 'downloaded-for-whatsapp',
    message: isFr
      ? `Fichier « ${safeName} » téléchargé — glissez-le dans votre discussion WhatsApp pour l’envoyer en vrai document.`
      : `Downloaded real file "${safeName}" — drop it straight into your WhatsApp chat to send as a document.`,
  };
}
