/**
 * فرایند ارزشیابی — پایش سلامت و چرخش خودکار کلیدهای هوش مصنوعی
 * طراحی و توسعه: حمید عزیزی — © ۱۴۰۵
 *
 * سرور هنگام گفتگو کلیدهای نامعتبر (۴۰۱/۴۰۳) و کلیدهای با سهمیهٔ تمام (۴۲۹)
 * را در گزارش کوتاه (فقط ۴ نویسهٔ آخر) برمی‌گرداند؛ این ماژول همان گزارش را
 * روی کلیدهای شخصی همین دستگاه اعمال می‌کند تا کلید خراب یا پرشده خودکار
 * کنار برود و کلید سالم بعدی در چرخش بیاید. گزارش سلامت هم از همین وضعیت‌ها
 * ساخته می‌شود.
 */
import {
  EXTRA_PROVIDER_IDS, getExtraKeys, getGeminiKeys, geminiKeyState, keyTail,
  markGeminiKeyBad, markGeminiKeyLimit, extraKeyState, markExtraKeyBad, markExtraKeyLimit,
  type KeyHealthUpdate,
} from './aiKey';
import {
  getGroqKeys, groqKeyState, markGroqKeyBad, markGroqKeyLimit,
} from './groqKey';

function effectiveStatus(st: { status: string; retryAt?: number }): 'ok' | 'limit' | 'bad' {
  if (st.status === 'bad') return 'bad';
  if (st.status === 'limit' && st.retryAt && Date.now() < st.retryAt) return 'limit';
  return 'ok';
}

/** اعمال گزارش سلامت سرور روی کلیدهای شخصی این دستگاه؛ تعداد کلیدهای به‌روزشده را برمی‌گرداند */
export function applyKeyHealth(updates: KeyHealthUpdate[] | undefined | null): number {
  if (!Array.isArray(updates) || !updates.length) return 0;
  let changed = 0;
  for (const u of updates) {
    if (!u || typeof u.tail !== 'string' || !u.tail) continue;
    if (u.provider === 'gemini') {
      const key = getGeminiKeys().find((k) => keyTail(k) === u.tail);
      if (!key) continue;
      if (u.status === 'bad') markGeminiKeyBad(key);
      else markGeminiKeyLimit(key, u.retryAfterSec);
      changed += 1;
    } else if (u.provider === 'groq') {
      const key = getGroqKeys().find((k) => keyTail(k) === u.tail);
      if (!key) continue;
      if (u.status === 'bad') markGroqKeyBad(key);
      else markGroqKeyLimit(key, u.retryAfterSec);
      changed += 1;
    } else if (u.provider === 'extra' && u.id && EXTRA_PROVIDER_IDS.includes(u.id as any)) {
      const key = getExtraKeys(u.id).find((k) => keyTail(k) === u.tail);
      if (!key) continue;
      if (u.status === 'bad') markExtraKeyBad(u.id, key);
      else markExtraKeyLimit(u.id, key, u.retryAfterSec);
      changed += 1;
    }
  }
  return changed;
}

export type KeyHealthSummary = { total: number; ok: number; limit: number; bad: number };

/** گزارش سلامت کلیدهای شخصی این دستگاه (Gemini، Groq و هوش‌های دیگر) */
export function keyHealthSummary(): KeyHealthSummary {
  const sum: KeyHealthSummary = { total: 0, ok: 0, limit: 0, bad: 0 };
  const add = (st: { status: string; retryAt?: number }) => {
    sum.total += 1;
    sum[effectiveStatus(st)] += 1;
  };
  for (const k of getGeminiKeys()) add(geminiKeyState(k));
  for (const k of getGroqKeys()) add(groqKeyState(k));
  for (const id of EXTRA_PROVIDER_IDS) {
    for (const k of getExtraKeys(id)) add(extraKeyState(id, k));
  }
  return sum;
}

/**
 * جمع‌بندی سلامت به‌ازای هر موتور + کلیدهای سرور — برای کارت «وضعیت هوش‌ها».
 * خروجی خالص و آماده برای engineHealth() است.
 */
export function healthSnapshot(): {
  gemini: { total: number; usable: number; nextRetrySec?: number };
  groq: { total: number; usable: number; nextRetrySec?: number };
  extraKeys: Record<string, { total: number; usable: number }>;
} {
  const now = Date.now();
  const pack = (states: Array<{ status: string; retryAt?: number }>) => {
    let usable = 0;
    let nextRetryAt = 0;
    for (const st of states) {
      const eff = effectiveStatus(st);
      if (eff === 'ok') usable += 1;
      else if (eff === 'limit' && st.retryAt && (nextRetryAt === 0 || st.retryAt < nextRetryAt)) nextRetryAt = st.retryAt;
    }
    const nextRetrySec = nextRetryAt > now ? Math.ceil((nextRetryAt - now) / 1000) : undefined;
    return { total: states.length, usable, ...(nextRetrySec ? { nextRetrySec } : {}) };
  };

  const gemini = pack(getGeminiKeys().map((k) => geminiKeyState(k)));
  const groq = pack(getGroqKeys().map((k) => groqKeyState(k)));
  const extraKeys: Record<string, { total: number; usable: number }> = {};
  for (const id of EXTRA_PROVIDER_IDS) {
    const states = getExtraKeys(id).map((k) => extraKeyState(id, k));
    if (!states.length) continue;
    const p = pack(states);
    extraKeys[id] = { total: p.total, usable: p.usable };
  }
  return { gemini, groq, extraKeys };
}
