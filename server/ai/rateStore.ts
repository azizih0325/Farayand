/**
 * فرایند ارزشیابی — انبار «سقف جهانی» نرخ درخواست (Redis / Upstash)
 * طراحی و توسعه: حمید عزیزی — © ۱۴۰۵
 *
 * چرا؟ شمارندهٔ سقف نرخ پیش از این فقط در حافظهٔ همان نمونهٔ سرورلس بود؛ روی
 * ورسل هر نمونه/region یک حافظهٔ جدا دارد، پس سقف در واقع «per-instance» بود نه
 * «جهانی». برای سقف واقعاً جهانی یک انبار مشترک لازم است.
 *
 * طراحی بی‌وابستگی:
 *  • ترجیح اول: Upstash Redis REST (بدون هیچ پکیجی) — با env
 *      UPSTASH_REDIS_REST_URL و UPSTASH_REDIS_REST_TOKEN
 *    یا نشانی سازگارِ Vercel KV: KV_REST_API_URL و KV_REST_API_TOKEN.
 *  • پشتیبان: هر سرور Redis سازگار با HTTP (مثل Redis Cloud REST) با همان دو env.
 *  • اگر هیچ‌کدام تنظیم نشده باشد، آرام و بی‌صدا به حافظهٔ نمونه برمی‌گردیم
 *    (رفتار فعلی) — هیچ‌وقت برنامه به‌خاطر نبودِ Redis خراب نمی‌شود.
 *
 * الگوریتم: پنجرهٔ لغزان با ZSET (کلید: rl:<bucket>؛ عضو: شناسهٔ یکتای درخواست؛
 * امتیاز: زمان میلی‌ثانیه). در یک رفت‌وبرگشت (pipeline) هم پاک‌سازی می‌شود، هم
 * شمرده می‌شود و هم در صورت مجاز بودن ثبت — تا race شرطی نداشته باشیم.
 */

export type WindowRule = { windowMs: number; limit: number };

export type GlobalResult =
  | { ok: true }
  | { ok: false; /** شمارهٔ پنجره‌ای که پر بود (هم‌ترتیب با ورودی) */ blockedIndex: number; retryAfterSec: number };

export type CounterStore = {
  /** نام انبار برای نمایش/تست */
  kind: 'redis' | 'memory';
  /** بررسی و ثبت هم‌زمان چند پنجره؛ اولین پنجرهٔ پرشده برگردانده می‌شود */
  hit(buckets: Array<{ key: string; rule: WindowRule }>, now: number): Promise<GlobalResult>;
};

function env(name: string): string {
  try {
    const v = (globalThis as any)?.process?.env?.[name];
    return typeof v === 'string' ? v.trim() : '';
  } catch {
    return '';
  }
}

/** تنظیمات Upstash/KV از env — خالی یعنی انبار مشترک نداریم */
export function redisConfig(): { url: string; token: string } | null {
  const url = env('UPSTASH_REDIS_REST_URL') || env('KV_REST_API_URL');
  const token = env('UPSTASH_REDIS_REST_TOKEN') || env('KV_REST_API_TOKEN');
  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ''), token };
}

/** آیا سقف جهانی (مشترک بین نمونه‌ها) فعال است؟ */
export function globalRateEnabled(): boolean {
  return redisConfig() !== null;
}

let seq = 0;
function memberId(now: number): string {
  seq = (seq + 1) % 1_000_000;
  const rand = Math.random().toString(36).slice(2, 8);
  return `${now}-${seq}-${rand}`;
}

/** فراخوانی pipeline آپستاش: آرایه‌ای از دستورها → آرایهٔ نتیجه‌ها */
async function upstashPipeline(url: string, token: string, commands: Array<Array<string | number>>): Promise<any[]> {
  const res = await fetch(`${url}/pipeline`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(commands),
    signal: AbortSignal.timeout(4000),
  });
  if (!res.ok) throw new Error(`upstash HTTP ${res.status}`);
  const json = await res.json();
  if (!Array.isArray(json)) throw new Error('upstash: پاسخ نامعتبر');
  return json.map((item: any) => (item && typeof item === 'object' && 'result' in item ? item.result : item));
}

/** انبار حافظه‌ای (رفتار پیشین) — پشتیبان وقتی Redis تنظیم نشده */
const memStore = new Map<string, number[]>();
const MEM_MAX_KEYS = 8_000;

const memoryStore: CounterStore = {
  kind: 'memory',
  async hit(buckets, now) {
    // پاک‌سازی و بررسی همهٔ پنجره‌ها پیش از ثبت (اتمیک تا حد امکان)
    const cleaned: Array<{ key: string; rule: WindowRule; list: number[] }> = [];
    for (const b of buckets) {
      let list = memStore.get(b.key);
      if (!list) {
        if (memStore.size >= MEM_MAX_KEYS) memStore.clear();
        list = [];
        memStore.set(b.key, list);
      }
      const fresh = list.filter((t) => now - t < b.rule.windowMs);
      cleaned.push({ key: b.key, rule: b.rule, list: fresh });
    }
    for (let i = 0; i < cleaned.length; i += 1) {
      const c = cleaned[i];
      if (c.list.length >= c.rule.limit) {
        const oldest = Math.min(...c.list);
        return {
          ok: false,
          blockedIndex: i,
          retryAfterSec: Math.max(1, Math.ceil((oldest + c.rule.windowMs - now) / 1000)),
        };
      }
    }
    for (const c of cleaned) {
      c.list.push(now);
      memStore.set(c.key, c.list);
    }
    return { ok: true };
  },
};

/** انبار Redis (Upstash REST) — سقف واقعاً جهانی بین همهٔ نمونه‌ها */
function redisStore(url: string, token: string): CounterStore {
  return {
    kind: 'redis',
    async hit(buckets, now) {
      const cmds: Array<Array<string | number>> = [];
      const pttlIndex: number[] = [];
      const addIndex: number[] = [];
      for (const b of buckets) {
        // ۱) پاک‌سازی اعضای کهنه ۲) شمردن ۳) ثبت درخواست تازه
        cmds.push(['ZREMRANGEBYSCORE', b.key, 0, now - b.rule.windowMs]);
        cmds.push(['ZCARD', b.key]);
        cmds.push(['ZADD', b.key, now, memberId(now)]);
        cmds.push(['PEXPIRE', b.key, b.rule.windowMs]);
        addIndex.push(cmds.length - 2);
        pttlIndex.push(cmds.length - 1);
      }
      const out = await upstashPipeline(url, token, cmds);

      // بررسی سقف‌ها با احتساب درخواست تازه‌ای که همین حالا ثبت شد
      let blockedAt = -1;
      for (let i = 0; i < buckets.length; i += 1) {
        const countBefore = Number(out[i * 4 + 1] ?? 0);
        if (countBefore + 1 > buckets[i].rule.limit) {
          blockedAt = i;
          break;
        }
      }

      if (blockedAt >= 0) {
        // درخواستِ مسدودشده نباید در شمارش بماند: آخرین عضو (که همین حالا با
        // امتیاز `now` اضافه شد) را برمی‌داریم تا شمارنده به حالت پیش برمی‌گردد.
        try {
          const last = await upstashPipeline(url, token, [['ZRANGE', buckets[blockedAt].key, -1, -1]]);
          const top = Array.isArray(last[0]) ? last[0] : [];
          const member = top.length ? String(top[0]) : '';
          if (member) await upstashPipeline(url, token, [['ZREM', buckets[blockedAt].key, member]]);
        } catch {
          /* بی‌اهمیت — حداکثر یک شمارش اضافه */
        }
        const ttl = await upstashPipeline(url, token, [['PTTL', buckets[blockedAt].key]]).catch(() => [0]);
        const ttlMs = Number(ttl[0] ?? 0);
        const retryAfterSec = ttlMs > 1000 ? Math.ceil(ttlMs / 1000) : Math.ceil(buckets[blockedAt].rule.windowMs / 1000);
        return { ok: false, blockedIndex: blockedAt, retryAfterSec };
      }
      // پنجره‌های دیگر اگر پر بودند هم در حلقهٔ بالا گرفته می‌شدند؛ پس اینجا مجاز است
      return { ok: true };
    },
  };
}

/** انبار فعال: Redis اگر تنظیم شده باشد (با کش کوتاه خطا)، وگرنه حافظهٔ نمونه */
let redisFailedAt = 0;
const REDIS_RETRY_MS = 30_000;

export function activeStore(): CounterStore {
  const cfg = redisConfig();
  if (!cfg) return memoryStore;
  if (Date.now() - redisFailedAt < REDIS_RETRY_MS) return memoryStore;
  return redisStore(cfg.url, cfg.token);
}

/** اگر Redis خطا داد، تا ۳۰ ثانیه به حافظه برمی‌گردیم و بی‌صدا ادامه می‌دهیم */
export function noteRedisFailure(): void {
  redisFailedAt = Date.now();
}

/** فقط برای تست‌ها */
export function resetRateStore() {
  memStore.clear();
  redisFailedAt = 0;
}

export const __memoryStore = memoryStore;
