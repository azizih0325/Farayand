/**
 * فرایند ارزشیابی — دستیار هوشمند معلم
 * طراحی و توسعه: حمید عزیزی
 * © ۱۴۰۵ — کلیه حقوق محفوظ است.
 *
 * مُهر و بازرسی فایل پشتیبان دستی (خالص و بدون وابستگی به سکو).
 * پیش‌تر در lib/autoBackup.ts بود؛ با حذف کامل پشتیبان خودکار به این‌جا منتقل شد
 * تا پشتیبان دستی همچنان نسخه/زمان/چک‌سام داشته باشد.
 */

/** نسخهٔ ساختار داده — با هر تغییر ناسازگار بالا می‌رود */
export const SCHEMA_VERSION = 4;

/** چک‌سام سبک (djb2) — برای تشخیص دستکاری/بریدگی فایل، نه امنیت رمزنگاری */
export function checksum(input: string): string {
  let h = 5381;
  for (let i = 0; i < input.length; i += 1) h = ((h << 5) + h + input.charCodeAt(i)) | 0;
  return (h >>> 0).toString(16);
}

/** افزودن مُهر نسخه/زمان/چک‌سام به پشتیبان دستی */
export function stampBackup(data: any): Record<string, any> {
  const body = JSON.stringify(data ?? {});
  return {
    ...(data || {}),
    _app: 'farayand',
    _schema: SCHEMA_VERSION,
    _savedAt: new Date().toISOString(),
    _checksum: checksum(body),
  };
}

/** بازرسی پشتیبان: checksum (اگر باشد) و نسخه */
export function inspectBackup(obj: any): { schema: number | null; tampered: boolean } {
  if (!obj || typeof obj !== 'object') return { schema: null, tampered: false };
  const schema = typeof obj._schema === 'number' ? obj._schema : null;
  if (typeof obj._checksum !== 'string') return { schema, tampered: false };
  const copy: any = { ...obj };
  delete copy._checksum;
  delete copy._savedAt;
  delete copy._schema;
  delete copy._app;
  return { schema, tampered: checksum(JSON.stringify(copy)) !== obj._checksum };
}
