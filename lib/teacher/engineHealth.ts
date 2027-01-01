/**
 * فرایند ارزشیابی — نشانگر سلامت «هوش‌ها» (کدام پله جواب داد، کدام تمام شد)
 * طراحی و توسعه: حمید عزیزی — © ۱۴۰۵
 *
 * چرا؟ همهٔ دادهٔ لازم از قبل وجود داشت ولی پراکنده بود و معلم فقط «آنلاین/آفلاین»
 * می‌دید: پاسخ `GET /api/ai/chat` فهرست `engines` را می‌دهد، وضعیت کلیدهای شخصی
 * (سهمیه‌پر/نامعتبر با زمان آزاد شدن) در aiKey/groqKey هست، و هر پاسخ هم
 * `engine`/`note` دارد. این ماژول آن‌ها را به یک تصویر روشن و فارسی تبدیل می‌کند:
 *
 *   ● Groq        : آماده
 *   ● Gemini      : سهمیه پر — ۱۲ دقیقهٔ دیگر
 *   ● Cloudflare  : کلید تنظیم نشده
 *   ● Pollinations: موتور بدون کلید (سطح آخر)
 *
 * خالص و بدون شبکه است تا در تست‌های Node سنجیده شود.
 */

export type EngineId = 'gemini' | 'groq' | 'cloudflare' | 'sambanova' | 'openrouter' | 'requesty' | 'arena' | 'openai' | 'deepseek' | 'mistral' | 'pollinations';

export type EngineTone = 'ready' | 'limited' | 'bad' | 'unconfigured' | 'keyless';

export type EngineRow = {
  id: EngineId;
  label: string;
  /** وضعیت یک‌کلمه‌ای فارسی */
  status: string;
  tone: EngineTone;
  /** توضیح کوتاه (مثلاً زمان آزاد شدن) */
  hint?: string;
  icon: string;
  color: 'success' | 'warning' | 'danger' | 'muted' | 'primary';
};

/** ورودی خام: آنچه از سرور و کلیدهای محلی می‌دانیم */
export type HealthInput = {
  /** از GET /api/ai/chat: کدام موتورها روی سرور کلید دارند */
  serverEngines?: Record<string, boolean> | null;
  /** آیا درگاه سرور در دسترس است */
  serverReachable?: boolean | null;
  /** کلید شخصی Gemini/Groq: تعداد کل و تعداد قابل‌استفاده */
  gemini?: { total: number; usable: number; nextRetrySec?: number };
  groq?: { total: number; usable: number; nextRetrySec?: number };
  /** ارائه‌دهنده‌های افزوده: کلید شخصی دارد؟ */
  extraKeys?: Partial<Record<EngineId, { total: number; usable: number }>>;
  /** آخرین موتوری که واقعاً جواب داد (از پاسخ قبلی) */
  lastEngine?: string | null;
  /** مسیر مستقیم (بی‌سرور) فعال شد؟ */
  directUsed?: boolean;
};

const LABELS: Record<EngineId, string> = {
  gemini: 'Gemini',
  groq: 'Groq',
  cloudflare: 'Cloudflare',
  sambanova: 'SambaNova',
  openrouter: 'OpenRouter',
  requesty: 'Requesty',
  arena: 'Arena',
  openai: 'OpenAI',
  deepseek: 'DeepSeek',
  mistral: 'Mistral',
  pollinations: 'Pollinations',
};

/** ترتیب نمایش: همان ترتیب زنجیرهٔ واقعی برنامه */
export const ENGINE_ORDER: EngineId[] = [
  'gemini',
  'groq',
  'cloudflare',
  'requesty',
  'openrouter',
  'arena',
  'sambanova',
  'openai',
  'deepseek',
  'mistral',
  'pollinations',
];

/** ارائه‌دهنده‌هایی که رایگان نیستند (برای برچسب صادقانه در پنل) */
export const PAID_ENGINES: EngineId[] = ['openai', 'deepseek', 'mistral', 'sambanova', 'arena'];

function faWait(sec?: number): string {
  if (!sec || sec <= 0) return '';
  const n = Math.round(sec);
  if (n < 60) return `${fa(n)} ثانیه`;
  const m = Math.ceil(n / 60);
  if (m < 60) return `${fa(m)} دقیقه`;
  const h = Math.floor(n / 3600);
  const mm = Math.round((n % 3600) / 60);
  return mm ? `${fa(h)} ساعت و ${fa(mm)} دقیقه` : `${fa(h)} ساعت`;
}

function fa(n: number): string {
  return String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
}

/** یک ردیف برای موتور کلیددار (Gemini/Groq) */
function keyedRow(
  id: EngineId,
  personal: { total: number; usable: number; nextRetrySec?: number } | undefined,
  serverHas: boolean,
): EngineRow {
  const label = LABELS[id];
  const p = personal || { total: 0, usable: 0 };
  // ۱) کلید شخصی سالم → آماده (بهترین حالت)
  if (p.usable > 0) {
    return { id, label, status: 'آماده (کلید شخصی)', tone: 'ready', icon: 'checkmark-circle', color: 'success' };
  }
  // ۲) کلید شخصی هست ولی همه نامعتبر → صادقانه
  if (p.total > 0 && p.usable === 0 && !p.nextRetrySec) {
    return { id, label, status: 'کلید شخصی نامعتبر', tone: 'bad', icon: 'close-circle', color: 'danger', hint: 'کلید را اصلاح یا حذف کن' };
  }
  // ۳) کلید شخصی سهمیه‌پر → زمان آزاد شدن
  if (p.total > 0 && p.nextRetrySec) {
    const wait = faWait(p.nextRetrySec);
    return {
      id, label,
      status: wait ? `سهمیه پر — ${wait} دیگر` : 'سهمیه پر',
      tone: 'limited', icon: 'time', color: 'warning',
      ...(wait ? { hint: 'تا آن موقع از پلهٔ بعدی استفاده می‌شود' } : {}),
    };
  }
  // ۴) بدون کلید شخصی، ولی سرور کلید پلتفرم دارد → آماده از طریق سرور
  if (serverHas) {
    return { id, label, status: 'آماده (کلید برنامه)', tone: 'ready', icon: 'checkmark-circle', color: 'success' };
  }
  // ۵) نه شخصی نه پلتفرم → تنظیم نشده
  return { id, label, status: 'کلید تنظیم نشده', tone: 'unconfigured', icon: 'ellipse-outline', color: 'muted' };
}

/** یک ردیف برای ارائه‌دهندهٔ افزوده */
function extraRow(id: EngineId, info: { total: number; usable: number } | undefined, serverHas: boolean): EngineRow {
  const label = LABELS[id];
  const paid = PAID_ENGINES.includes(id);
  const paidTag = paid ? ' · پولی' : '';
  if (info && info.usable > 0) {
    return { id, label, status: `آماده${paidTag}`, tone: 'ready', icon: 'checkmark-circle', color: 'success' };
  }
  if (info && info.total > 0) {
    return { id, label, status: `سهمیه پر یا کلید نامعتبر${paidTag}`, tone: 'limited', icon: 'time', color: 'warning' };
  }
  if (serverHas) {
    return { id, label, status: `آماده (کلید برنامه)${paidTag}`, tone: 'ready', icon: 'checkmark-circle', color: 'success' };
  }
  return { id, label, status: `کلید تنظیم نشده${paidTag}`, tone: 'unconfigured', icon: 'ellipse-outline', color: 'muted' };
}

/** ساخت فهرست کامل ردیف‌ها — همان چیزی که کارت «وضعیت هوش‌ها» نشان می‌دهد */
export function engineHealthRows(input: HealthInput): EngineRow[] {
  const srv = input.serverEngines || {};
  const rows: EngineRow[] = [];
  for (const id of ENGINE_ORDER) {
    if (id === 'gemini') { rows.push(keyedRow('gemini', input.gemini, !!srv.gemini)); continue; }
    if (id === 'groq') { rows.push(keyedRow('groq', input.groq, !!srv.groq)); continue; }
    if (id === 'pollinations') {
      rows.push({
        id: 'pollinations',
        label: LABELS.pollinations,
        status: 'موتور بدون کلید (سطح آخر)',
        tone: 'keyless',
        icon: 'cloud-offline-outline',
        color: 'primary',
        hint: 'بدون کلید و بدون ثبت‌نام؛ سهمیه‌اش بر پایهٔ IP است',
      });
      continue;
    }
    rows.push(extraRow(id, input.extraKeys?.[id], !!srv[id]));
  }
  return rows;
}

/** خلاصهٔ یک‌خطی برای بالای کارت */
export function healthSummary(input: HealthInput): { text: string; tone: EngineTone } {
  const rows = engineHealthRows(input);
  const ready = rows.filter((r) => r.tone === 'ready').length;
  const last = (input.lastEngine || '').trim();
  const lastLabel = last && (LABELS as Record<string, string>)[last] ? (LABELS as Record<string, string>)[last] : last;

  if (input.serverReachable === false) {
    return {
      text: input.directUsed
        ? 'درگاه سرور در دسترس نیست — پاسخ‌ها مستقیم از اینترنت گرفته می‌شود.'
        : 'درگاه سرور در دسترس نیست؛ اگر اینترنت باشد مسیر مستقیم استفاده می‌شود.',
      tone: 'limited',
    };
  }
  if (lastLabel) {
    return { text: `آخرین پاسخ از ${lastLabel} آمد · ${fa(ready)} موتور آماده`, tone: ready > 0 ? 'ready' : 'limited' };
  }
  if (ready === 0) {
    return { text: 'هیچ موتور کلیدداری تنظیم نشده — فقط موتور بدون کلید کار می‌کند.', tone: 'limited' };
  }
  return { text: `${fa(ready)} موتور آماده است · موتور بدون کلید همیشه در دسترس است`, tone: 'ready' };
}

/**
 * متن رویداد `note` سرور/کلاینت را به جملهٔ کوتاه فارسی تبدیل می‌کند
 * («پاسخ از موتور پشتیبان Groq ساخته شد» → «پلهٔ ۲: Groq»).
 */
export function describeAnswerPath(engine?: string | null, note?: string | null, direct?: boolean): string {
  const label = engine ? (LABELS as Record<string, string>)[engine] || engine : '';
  if (direct && label) return `مسیر مستقیم · ${label}`;
  if (!label) return '';
  const viaFallback = !!note && /پشتیبان|بدون کلید|سهمیه/.test(note);
  return viaFallback ? `پلهٔ پشتیبان · ${label}` : label;
}
