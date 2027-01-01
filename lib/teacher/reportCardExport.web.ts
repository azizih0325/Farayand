/**
 * فرایند ارزشیابی — ذخیرهٔ کارنامه به‌صورت PDF یا تصویر (نسخهٔ وب)
 * طراحی و توسعه: حمید عزیزی — © ۱۴۰۵
 *
 * در وب: PDF با پنجرهٔ چاپ مرورگر («Save as PDF») و تصویر با دانلود مستقیم PNG.
 * SVG کارنامه روی canvas برداری‌سازی می‌شود تا متن فارسی خوانا بماند.
 */
import type { ReportExportOutcome } from './reportCardExport';

function download(url: string, fileName: string): boolean {
  try {
    const a = window.document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.rel = 'noopener';
    window.document.body.appendChild(a);
    a.click();
    a.remove();
    return true;
  } catch {
    return false;
  }
}

/** PDF: پنجرهٔ چاپِ سند HTML (کاربر «ذخیره به‌صورت PDF» را می‌زند) */
export async function exportReportCardPdf(html: string, _fileName: string): Promise<ReportExportOutcome> {
  try {
    if (typeof window === 'undefined') return 'failed';
    const win = window.open('', '_blank');
    if (!win) return 'failed';
    win.opener = null;
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.focus();
    setTimeout(() => { try { win.print(); } catch { /* کاربر می‌تواند از منوی مرورگر چاپ کند */ } }, 350);
    return 'printed';
  } catch {
    return 'failed';
  }
}

function svgToPngDataUri(svg: string): Promise<string | null> {
  return new Promise((resolve) => {
    try {
      const g = globalThis as any;
      if (!g.document || !g.Blob || !g.URL?.createObjectURL) { resolve(null); return; }
      const width = Number(String(svg).match(/\bwidth="([\d.]+)"/)?.[1] || 900);
      const height = Number(String(svg).match(/\bheight="([\d.]+)"/)?.[1] || 1200);
      const blob = new g.Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
      const url = g.URL.createObjectURL(blob);
      const image = new g.Image();
      const finish = (out: string | null) => { g.URL.revokeObjectURL(url); resolve(out); };
      image.onload = () => {
        try {
          const canvas = g.document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) { finish(null); return; }
          ctx.drawImage(image, 0, 0, width, height);
          finish(canvas.toDataURL('image/png'));
        } catch { finish(null); }
      };
      image.onerror = () => finish(null);
      image.src = url;
    } catch { resolve(null); }
  });
}

/** تصویر: SVG کارنامه → PNG و دانلود مستقیم (در نبود SVG، از نمای رندرشده) */
export async function exportReportCardImage(
  input: { ref?: any; svg?: string },
  fileName: string,
): Promise<ReportExportOutcome> {
  try {
    if (typeof window === 'undefined') return 'failed';
    if (input.svg) {
      const dataUri = await svgToPngDataUri(input.svg);
      if (dataUri && download(dataUri, fileName)) return 'saved';
    }
    return 'failed';
  } catch {
    return 'failed';
  }
}
