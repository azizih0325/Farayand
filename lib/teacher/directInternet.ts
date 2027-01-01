/**
 * فرایند ارزشیابی — مسیر جایگزین «اینترنت مستقیم» برای دستیار
 * طراحی و توسعه: حمید عزیزی — © ۱۴۰۵
 *
 * این ماژول فقط زمانی صدا زده می‌شود که درگاه سرور (/api/ai/chat) در دسترس
 * نباشد. ماژول موتورها با import پویا و «تنگ‌شده» بارگذاری می‌شود تا:
 *  • در حالت عادی هیچ دامنهٔ خارجی در مسیر باندل اولیه نباشد (سیاست CSP و تست
 *    «aiClient نباید دامنهٔ خارجی داشته باشد» دست‌نخورده بماند)
 *  • در قطعی سرور، دستیار همچنان با اینترنت کار کند: اول موتور بدون کلید
 *    (Pollinations)، بعد Gemini/Groq فقط اگر معلم کلید شخصی خودش را داده باشد.
 */
import type { ChatTurn } from './aiErrors';
import { DIRECT_FAIL_FA, type DirectAskOptions, type DirectAskOutcome } from './netFallback';

type RemoteModule = {
  askRemoteAI?: (turns: ChatTurn[], opts?: Record<string, unknown>) => Promise<DirectAskOutcome>;
  askTeacherAI?: (turns: ChatTurn[], opts?: Record<string, unknown>) => Promise<DirectAskOutcome>;
};

const clean = (list?: string[] | null): string[] =>
  (list ?? []).map((k) => (k || '').trim()).filter(Boolean);

/** آیا کلید شخصی‌ای برای موتورهای کلیددار داریم؟ */
export function hasPersonalKeys(opts: DirectAskOptions): boolean {
  return clean(opts.apiKeys).length > 0 || clean(opts.groqKeys).length > 0;
}

/**
 * درخواست مستقیم از موتورهای AI (بدون سرور پروژه).
 * خروجی همان قرارداد عمومی است؛ خطاها صادقانه و فارسی برمی‌گردند.
 */
export async function askDirectInternet(turns: ChatTurn[], opts: DirectAskOptions = {}): Promise<DirectAskOutcome> {
  let mod: RemoteModule;
  try {
    mod = (await import('./aiRemote')) as unknown as RemoteModule;
  } catch {
    return { ok: false, code: 'network', message: DIRECT_FAIL_FA };
  }

  const pass = {
    onDelta: opts.onDelta,
    signal: opts.signal,
    timeoutMs: opts.timeoutMs,
    systemPrompt: opts.systemPrompt,
  };

  // ۱) با کلید شخصی: زنجیرهٔ کامل (Gemini ← Groq ← موتور بدون کلید) یک‌جا اجرا می‌شود
  if (hasPersonalKeys(opts) && mod.askTeacherAI) {
    try {
      const r = await mod.askTeacherAI(turns, {
        ...pass,
        apiKeys: clean(opts.apiKeys),
        groqKeys: clean(opts.groqKeys),
      });
      if (r.ok) return { ok: true, text: r.text, engine: r.engine };
      return { ok: false, code: r.code, message: r.message, retryAfterSec: r.retryAfterSec, detail: r.detail };
    } catch {
      /* می‌افتیم به موتور بدون کلید */
    }
  }

  // ۲) موتور بدون کلید (Pollinations ← Cloudflare سرور) — نیازمند هیچ کلیدی نیست
  if (mod.askRemoteAI) {
    try {
      const r = await mod.askRemoteAI(turns, pass);
      if (r.ok) return { ok: true, text: r.text, engine: r.engine || 'pollinations' };
      return { ok: false, code: r.code, message: r.message, retryAfterSec: r.retryAfterSec, detail: r.detail };
    } catch {
      /* خطای شبکه/توقف */
    }
  }

  return { ok: false, code: 'network', message: DIRECT_FAIL_FA };
}
