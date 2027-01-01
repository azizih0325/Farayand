/**
 * فرایند ارزشیابی — شناسهٔ نصبی دستگاه (برای سقف نرخ منصفانه)
 * طراحی و توسعه: حمید عزیزی — © ۱۴۰۵
 *
 * چرا؟ در یک مدرسه ۳۰ معلم پشت یک وای‌فای و یک IP هستند؛ اگر سقف نرخ فقط بر IP
 * باشد، آن ۳۰ نفر سهم یک نفر را دارند. این شناسه یک‌بار روی همین دستگاه ساخته
 * و ذخیره می‌شود و در هدر `x-farayand-device` به سرور می‌رود تا هر معلم سهم
 * خودش را بگیرد. هیچ اطلاعات هویتی در آن نیست — فقط یک رشتهٔ تصادفی.
 */
import { loadJSON, saveJSON } from './storage';

const KEY = 'farayand.device.v1';

let cached = '';

/** ساخت شناسهٔ تصادفی سازگار با اعتبارسنجی سرور ([a-z0-9_-]{8,64}) */
export function makeDeviceId(): string {
  const rnd = (): string => Math.random().toString(36).slice(2, 10);
  return `d${Date.now().toString(36)}${rnd()}${rnd()}`.toLowerCase().replace(/[^a-z0-9_-]/g, '');
}

/** خواندن (یا ساخت و ذخیرهٔ) شناسهٔ این دستگاه */
export function deviceId(): string {
  if (cached) return cached;
  try {
    const saved = loadJSON<string>(KEY, '');
    if (typeof saved === 'string' && /^[a-z0-9_-]{8,64}$/.test(saved)) {
      cached = saved;
      return cached;
    }
  } catch {
    /* ذخیره‌سازی در دسترس نیست — شناسهٔ موقت ساخته می‌شود */
  }
  const id = makeDeviceId();
  try { saveJSON(KEY, id); } catch { /* بی‌اهمیت */ }
  cached = id;
  return id;
}

/** فقط برای تست‌ها */
export function resetDeviceIdCache() {
  cached = '';
}
