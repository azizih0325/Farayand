/**
 * فرایند ارزشیابی — تعیین مسیر «اینترنت مستقیم» برای دستیار هوشمند
 * طراحی و توسعه: حمید عزیزی — © ۱۴۰۵
 *
 * چرا این ماژول؟
 *  • دستیار برای کار کردن به /api/ai/chat روی سرور پروژه نیاز دارد. اگر آن سرور
 *    بالا نباشد (خطای شبکه در سطح fetch، یا پاسخ ۵xx/۴۰۴ از میزبان)، دستیار در
 *    نسخهٔ فعلی هیچ راهی جز «پاسخ آفلاین محدود» نداشت — یعنی در عمل «بدون اینترنت».
 *  • این تصمیم‌گیر خالص است (بدون شبکه) تا در تست‌های Node سنجیده شود:
 *      - پاسخ‌های ۴۰۰/۴۰۱/۴۰۹/۴۲۹ پاسخِ خودِ سرور و دربارهٔ درخواست‌اند → دست نزن
 *      - خطای شبکه (TypeError: Failed to fetch / abort شبکه) یا ۵۰۲/۵۰۳/۵۰۴/۵۰۵ → مسیر مستقیم
 *      - پاسخ ۲۰۰ِ بدون بدنه/بدون رویداد SSE → مسیر مستقیم (سرور ناقص/پراکسی)
 *  • ترتیب موتورها برای مسیر مستقیم ثابت است: Pollinations (بدون کلید) ←
 *    Gemini و Groq فقط با کلید شخصی معلم.
 */
import type { EngineName } from './aiErrors';

/** حداقل اطلاعات لازم از مسیر جایگزین — بدون وابستگی به ماژول موتورها در باندل */
export type DirectAskOptions = {
  onDelta?: (full: string) => void;
  signal?: AbortSignal;
  timeoutMs?: number;
  systemPrompt?: string;
  apiKeys?: string[] | null;
  groqKeys?: string[] | null;
};

export type DirectAskOutcome = {
  ok: boolean;
  text?: string;
  /** موتور واقعی پاسخ‌دهنده — برای گزارش دلخواه به معلم */
  engine?: EngineName;
  code?: 'limit' | 'network' | 'key' | 'unknown';
  message?: string;
  retryAfterSec?: number;
  detail?: string;
};

/** آستانه‌های قابل‌سنجش: کدام کد وضعیت یعنی «سرور نیست»، نه «درخواست غلط» */
export function serverLooksDownStatus(status: number): boolean {
  return status === 404 || status === 500 || status === 502 || status === 503 || status === 504 || status === 521 || status === 522 || status === 524;
}

/** پیام ذخیره‌شده از تلاش جریانی که «هیچ رویدادی» نداشت */
export const EMPTY_STREAM_CODES = ['empty-stream', 'no-body'] as const;

/**
 * آیا خطای مسیر سرور باید مسیر مستقیم (بدون سرور) را فعال کند؟
 * @param resOk وضعیت پاسخ HTTP (false = خطای شبکه پیش از پاسخ)
 * @param status کد وضعیت HTTP (اگر پاسخی آمده)
 * @param gotStreamEvent آیا از جریان SSE چیزی رسید؟
 */
export function shouldUseDirectInternet(input: { resOk: boolean; status?: number; gotStreamEvent?: boolean }): boolean {
  if (!input.resOk) {
    // پاسخ HTTP نیامد: یا اینترنت قطع است، یا سرور در دسترس نیست.
    // در هر دو حال، امتحان مسیر مستقیم بی‌ضرر است (نتیجه‌اش صادقانه گزارش می‌شود).
    return true;
  }
  const status = input.status ?? 0;
  if (serverLooksDownStatus(status)) return true;
  if (input.gotStreamEvent === false) return true;
  return false;
}

/**
 * ترتیب تلاش‌های مسیر مستقیم: اول موتور بدون کلید (سریع‌ترین و بی‌نیاز از کلید)،
 * بعد Gemini و Groq فقط اگر کلید شخصی معلم موجود باشد.
 */
export function directEngineOrder(hasGeminiKey: boolean, hasGroqKey: boolean): Array<'pollinations' | 'gemini' | 'groq'> {
  return ['pollinations', ...(hasGeminiKey ? (['gemini'] as const) : []), ...(hasGroqKey ? (['groq'] as const) : [])] as Array<'pollinations' | 'gemini' | 'groq'>;
}

/** یادداشت صادقانهٔ فعال‌بودن مسیر مستقیم — به معلم نشان داده می‌شود */
export const DIRECT_NOTE_FA = 'مسیر سرور در دسترس نبود؛ پاسخ مستقیم از اینترنت گرفته شد.';

/** یادداشت صادقانه وقتی پاسخ از یک درگاه جایگزین (نه سرور خودمان) آمد */
export const MIRROR_NOTE_FA = 'درگاه سرور خودمان در دسترس نبود؛ پاسخ از درگاه جایگزین آمد.';

/** یادداشت صادقانه برای خطای شبکه در هر دو مسیر */
export const DIRECT_FAIL_FA = 'اتصال اینترنت برقرار نشد؛ اینترنت را بررسی کن و دوباره تلاش کن.';
