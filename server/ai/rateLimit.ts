/**
 * فرایند ارزشیابی — محدودیت نرخ درخواست‌های AI سمت سرور
 * طراحی و توسعه: حمید عزیزی — © ۱۴۰۵
 *
 * چرا سقف «هوشمند» شد؟ (تصمیم معلم، ۱۱ دی ۱۴۰۵)
 *  • سقف قدیمی فقط بر پایهٔ IP بود: ۱۲ درخواست در دقیقه و ۲۰۰ در روز برای هر IP.
 *    مشکل واقعی: در یک مدرسه ۳۰ معلم پشت **یک وای‌فای و یک IP** هستند؛ یعنی آن
 *    ۳۰ نفر روی هم ۲۰۰ درخواست در روز داشتند و معلم اول که کار می‌کرد بقیه ۴۲۹
 *    می‌گرفتند. سقف، مدرسه را جریمه می‌کرد نه سوءاستفاده‌گر را.
 *  • حالا دو لایه شمارش داریم:
 *      ۱) «دستگاه» (شناسهٔ نصبی که خودِ برنامه می‌فرستد: x-farayand-device)
 *      ۲) IP (ترمز پشتیبان ضد سوءاستفاده برای درخواست‌های بی‌شناسه یا انبوه)
 *    سقف دستگاه بالاتر و منصفانه‌تر است؛ سقف IP جمع همهٔ دستگاه‌های یک شبکه را
 *    می‌گیرد ولی با حاشیهٔ کافی تا یک مدرسهٔ معمولی اذیت نشود.
 *  • سه دستهٔ جدا: «چت» (سبک)، «سنگین» (تحلیل سند/ورود فهرست/تصویر — گران) و
 *    «تصویر» که سقف مستقل و کمتر دارد.
 *  • همهٔ سقف‌ها با env قابل تنظیم‌اند تا بدون تغییر کد بشود آن‌ها را جابه‌جا کرد.
 *  • پاسخ ۴۲۹ همیشه می‌گوید کدام سقف (دقیقه‌ای/روزانه) و کِی باز می‌شود — با
 *    متن فارسی روشن، نه «سهمیه پر است» مبهم.
 *  • «سقف جهانی» (تصمیم معلم، ۱۱ دی ۱۴۰۵): شمارندهٔ حافظه‌ای روی سرورلس فقط برای
 *    همان نمونه است (هر region/instance حافظهٔ خودش را دارد). اگر Upstash/Vercel KV
 *    با env تنظیم شود، سقف‌ها واقعاً مشترک بین همهٔ نمونه‌ها می‌شوند؛ وگرنه رفتار
 *    قبلی (حافظهٔ نمونه) بی‌صدا ادامه می‌یابد — نبودِ Redis هرگز برنامه را نمی‌شکند.
 */
import { activeStore, noteRedisFailure, globalRateEnabled, type WindowRule } from './rateStore';

/** ---- پیش‌فرض‌های قابل تنظیم با env -------------------------------------- */
export type RateScope = 'chat' | 'heavy' | 'image';

export type RateLimits = {
  devicePerMinute: number;
  devicePerDay: number;
  ipPerMinute: number;
  ipPerDay: number;
  heavyDevicePerDay: number;
  heavyIpPerDay: number;
  imagePerMinute: number;
  imagePerDay: number;
};

const DEFAULTS: RateLimits = {
  // «چت»: هر دستگاه ۲۰ در دقیقه و ۶۰۰ در روز — برای مصرف واقعی یک معلم کافی است
  devicePerMinute: 20,
  devicePerDay: 600,
  // IP: جمع همهٔ دستگاه‌های یک شبکه (مدرسه) — با حاشیهٔ کافی
  ipPerMinute: 40,
  ipPerDay: 3_000,
  // «سنگین»: تحلیل سند / ورود فهرست — گران‌تر، پس سقف کمتر (فقط روزانه)
  heavyDevicePerDay: 60,
  heavyIpPerDay: 300,
  // «تصویر»: ساخت تصویر — سقف مستقل
  imagePerMinute: 8,
  imagePerDay: 120,
};

/** خواندن عدد از env با اعتبارسنجی (عدد نامعتبر یا صفر = پیش‌فرض) */
function envNum(name: string, fallback: number): number {
  let raw = '';
  try {
    const v = (globalThis as any)?.process?.env?.[name];
    raw = typeof v === 'string' ? v.trim() : '';
  } catch {
    raw = '';
  }
  if (!raw) return fallback;
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return Math.floor(n);
}

/** سقف‌های فعال (از env یا پیش‌فرض) */
export function rateLimits(): RateLimits {
  return {
    devicePerMinute: envNum('RATE_LIMIT_DEVICE_MINUTE', DEFAULTS.devicePerMinute),
    devicePerDay: envNum('RATE_LIMIT_DEVICE_DAY', DEFAULTS.devicePerDay),
    ipPerMinute: envNum('RATE_LIMIT_IP_MINUTE', DEFAULTS.ipPerMinute),
    ipPerDay: envNum('RATE_LIMIT_IP_DAY', DEFAULTS.ipPerDay),
    heavyDevicePerDay: envNum('RATE_LIMIT_HEAVY_DEVICE_DAY', DEFAULTS.heavyDevicePerDay),
    heavyIpPerDay: envNum('RATE_LIMIT_HEAVY_IP_DAY', DEFAULTS.heavyIpPerDay),
    imagePerMinute: envNum('RATE_LIMIT_IMAGE_MINUTE', DEFAULTS.imagePerMinute),
    imagePerDay: envNum('RATE_LIMIT_IMAGE_DAY', DEFAULTS.imagePerDay),
  };
}

const MIN_WINDOW_MS = 60_000;
const DAY_WINDOW_MS = 24 * 60 * 60 * 1000;
const MAX_TRACKED_KEYS = 8_000;

type Bucket = { min: number[]; day: number[] };
const store = new Map<string, Bucket>();

export type RateResult =
  | { ok: true }
  | {
      ok: false;
      /** کدام سقف خورد: دقیقه‌ای یا روزانه */
      scope: 'minute' | 'day';
      /** کدام لایه: خودِ دستگاه یا کل شبکه (IP) */
      layer: 'device' | 'ip';
      /** ثانیه تا باز شدن سقف */
      retryAfterSec: number;
      /** پیام فارسی روشن برای نمایش به معلم */
      message: string;
    };

/** اعتبارسنجی شناسهٔ دستگاه — هر چیز مشکوک/بی‌شناسه = بدون شناسه (فقط IP می‌ماند) */
export function normalizeDeviceId(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const v = raw.trim().toLowerCase();
  if (!/^[a-z0-9_-]{8,64}$/.test(v)) return '';
  return v;
}

function prune(times: number[], now: number, window: number): number[] {
  return times.filter((t) => now - t < window);
}

function bucketOf(key: string): Bucket {
  let b = store.get(key);
  if (!b) {
    if (store.size >= MAX_TRACKED_KEYS) store.clear(); // سقف ایمنی در برابر تخریب حافظه
    b = { min: [], day: [] };
    store.set(key, b);
  }
  return b;
}

/** پیام فارسی صریح: کدام سقف، چه زمانی باز می‌شود */
function limitMessage(scope: 'minute' | 'day', layer: 'device' | 'ip', retryAfterSec: number): string {
  if (scope === 'minute') {
    const sec = Math.max(1, Math.ceil(retryAfterSec));
    return `تعداد درخواست‌ها در یک دقیقه زیاد شد؛ ${faSec(sec)} دیگر دوباره تلاش کن.`;
  }
  const hours = Math.floor(retryAfterSec / 3600);
  const mins = Math.ceil((retryAfterSec % 3600) / 60);
  const when = hours > 0 ? `${faSec(hours * 3600)}` : `${faSec(mins * 60)}`;
  return layer === 'device'
    ? `سقف روزانهٔ این دستگاه پر شد؛ حدود ${when} دیگر باز می‌شود.`
    : `سقف روزانهٔ این شبکه (همهٔ دستگاه‌های یک اینترنت) پر شد؛ حدود ${when} دیگر باز می‌شود.`;
}

function faSec(sec: number): string {
  const n = Math.max(1, Math.round(sec));
  if (n < 60) return `${toFaInt(n)} ثانیه`;
  const m = Math.ceil(n / 60);
  if (m < 60) return `${toFaInt(m)} دقیقه`;
  const h = Math.floor(n / 3600);
  const mm = Math.round((n % 3600) / 60);
  return mm ? `${toFaInt(h)} ساعت و ${toFaInt(mm)} دقیقه` : `${toFaInt(h)} ساعت`;
}

function toFaInt(n: number): string {
  return String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
}

/** یک لایه را بررسی و (در صورت مجاز بودن) ثبت می‌کند */
function checkLayer(
  key: string,
  perMinute: number,
  perDay: number,
  layer: 'device' | 'ip',
  now: number,
): RateResult {
  const b = bucketOf(key);
  b.min = prune(b.min, now, MIN_WINDOW_MS);
  b.day = prune(b.day, now, DAY_WINDOW_MS);

  if (b.min.length >= perMinute) {
    const oldest = Math.min(...b.min);
    const retryAfterSec = Math.max(1, Math.ceil((oldest + MIN_WINDOW_MS - now) / 1000));
    return { ok: false, scope: 'minute', layer, retryAfterSec, message: limitMessage('minute', layer, retryAfterSec) };
  }
  if (b.day.length >= perDay) {
    const oldest = Math.min(...b.day);
    const retryAfterSec = Math.max(1, Math.ceil((oldest + DAY_WINDOW_MS - now) / 1000));
    return { ok: false, scope: 'day', layer, retryAfterSec, message: limitMessage('day', layer, retryAfterSec) };
  }
  return { ok: true };
}

/** ثبت یک درخواست مجاز در هر دو لایه */
function record(key: string, now: number): void {
  const b = bucketOf(key);
  b.min.push(now);
  b.day.push(now);
}

/**
 * بررسی سقف نرخ برای یک درخواست.
 * @param ip آدرس IP (لایهٔ شبکه)
 * @param deviceId شناسهٔ دستگاه (اختیاری — اگر نباشد فقط IP شمرده می‌شود)
 * @param scope دستهٔ درخواست: chat (پیش‌فرض) | heavy | image
 */
export function rateLimit(ip: string, deviceId?: string | null, scope: RateScope = 'chat', now: number = Date.now()): RateResult {
  const L = rateLimits();
  const ipKey = `ip:${scope === 'chat' ? '' : scope + ':'}${ip || 'unknown'}`;
  const dev = normalizeDeviceId(deviceId);
  const devKey = dev ? `dev:${scope === 'chat' ? '' : scope + ':'}${dev}` : '';

  // سقف‌های این دسته
  let devMin: number;
  let devDay: number;
  let ipMin: number;
  let ipDay: number;
  if (scope === 'heavy') {
    devMin = L.devicePerMinute;
    devDay = L.heavyDevicePerDay;
    ipMin = L.ipPerMinute;
    ipDay = L.heavyIpPerDay;
  } else if (scope === 'image') {
    devMin = L.imagePerMinute;
    devDay = L.imagePerDay;
    ipMin = L.imagePerMinute;
    ipDay = L.imagePerDay;
  } else {
    devMin = L.devicePerMinute;
    devDay = L.devicePerDay;
    ipMin = L.ipPerMinute;
    ipDay = L.ipPerDay;
  }

  // ۱) لایهٔ دستگاه (منصفانه‌ترین: هر معلم سهم خودش)
  if (devKey) {
    const d = checkLayer(devKey, devMin, devDay, 'device', now);
    if (!d.ok) return d;
  }
  // ۲) لایهٔ شبکه (ترمز ضد سوءاستفاده؛ جمع همهٔ دستگاه‌های یک IP)
  const n = checkLayer(ipKey, ipMin, ipDay, 'ip', now);
  if (!n.ok) return n;

  // مجاز → ثبت در هر دو
  if (devKey) record(devKey, now);
  record(ipKey, now);
  return { ok: true };
}

/**
 * بررسی سقف نرخ با انبار مشترک (اگر Redis/KV تنظیم شده باشد) — سقف واقعاً جهانی.
 * خروجی: null یعنی انبار مشترک در دسترس نیست و باید مسیر حافظه‌ای (rateLimit) برود.
 */
export async function rateLimitGlobal(
  ip: string,
  deviceId?: string | null,
  scope: RateScope = 'chat',
  now: number = Date.now(),
): Promise<RateResult | null> {
  if (!globalRateEnabled()) return null;
  const store = activeStore();
  if (store.kind !== 'redis') return null;

  const L = rateLimits();
  const dev = normalizeDeviceId(deviceId);
  const suffix = scope === 'chat' ? '' : `${scope}:`;
  let devMin: number;
  let devDay: number;
  let ipMin: number;
  let ipDay: number;
  if (scope === 'heavy') {
    devMin = L.devicePerMinute; devDay = L.heavyDevicePerDay;
    ipMin = L.ipPerMinute; ipDay = L.heavyIpPerDay;
  } else if (scope === 'image') {
    devMin = L.imagePerMinute; devDay = L.imagePerDay;
    ipMin = L.imagePerMinute; ipDay = L.imagePerDay;
  } else {
    devMin = L.devicePerMinute; devDay = L.devicePerDay;
    ipMin = L.ipPerMinute; ipDay = L.ipPerDay;
  }

  type Bucket = { key: string; rule: WindowRule; layer: 'device' | 'ip'; scope: 'minute' | 'day' };
  const buckets: Bucket[] = [];
  if (dev) {
    buckets.push({ key: `rl:dev:${suffix}${dev}:min`, rule: { windowMs: MIN_WINDOW_MS, limit: devMin }, layer: 'device', scope: 'minute' });
    buckets.push({ key: `rl:dev:${suffix}${dev}:day`, rule: { windowMs: DAY_WINDOW_MS, limit: devDay }, layer: 'device', scope: 'day' });
  }
  buckets.push({ key: `rl:ip:${suffix}${ip || 'unknown'}:min`, rule: { windowMs: MIN_WINDOW_MS, limit: ipMin }, layer: 'ip', scope: 'minute' });
  buckets.push({ key: `rl:ip:${suffix}${ip || 'unknown'}:day`, rule: { windowMs: DAY_WINDOW_MS, limit: ipDay }, layer: 'ip', scope: 'day' });

  try {
    const res = await store.hit(buckets, now);
    if (res.ok) return { ok: true };
    const hit = buckets[res.blockedIndex] || buckets[buckets.length - 1];
    return {
      ok: false,
      scope: hit.scope,
      layer: hit.layer,
      retryAfterSec: res.retryAfterSec,
      message: limitMessage(hit.scope, hit.layer, res.retryAfterSec),
    };
  } catch {
    noteRedisFailure();
    return null; // بی‌صدا به حافظهٔ نمونه برمی‌گردیم
  }
}

/** وضعیت فعلی مصرف (برای نشانگر سلامت و تست‌ها) */
export function rateStatus(ip: string, deviceId?: string | null, scope: RateScope = 'chat', now: number = Date.now()): {
  device: { minuteUsed: number; dayUsed: number } | null;
  ip: { minuteUsed: number; dayUsed: number };
} {
  const dev = normalizeDeviceId(deviceId);
  const ipKey = `ip:${scope === 'chat' ? '' : scope + ':'}${ip || 'unknown'}`;
  const ib = bucketOf(ipKey);
  const ipUsed = {
    minuteUsed: prune(ib.min, now, MIN_WINDOW_MS).length,
    dayUsed: prune(ib.day, now, DAY_WINDOW_MS).length,
  };
  if (!dev) return { device: null, ip: ipUsed };
  const db = bucketOf(`dev:${scope === 'chat' ? '' : scope + ':'}${dev}`);
  return {
    device: {
      minuteUsed: prune(db.min, now, MIN_WINDOW_MS).length,
      dayUsed: prune(db.day, now, DAY_WINDOW_MS).length,
    },
    ip: ipUsed,
  };
}

/** فقط برای تست‌ها */
export function resetRateLimit() {
  store.clear();
}

/** برای تست‌ها: پیش‌فرض‌های کامپایل‌شده */
export const RATE_DEFAULTS = DEFAULTS;
