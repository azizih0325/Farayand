/**
 * فرایند ارزشیابی — درگاه‌های جایگزین (آینهٔ درگاه) — اختیاری و پیش‌فرض خالی
 * طراحی و توسعه: حمید عزیزی — © ۱۴۰۵
 *
 * چرا؟ اگر درگاه خودمان (/api/ai/chat) در دسترس نباشد، برنامه دو مسیر داشت:
 * مستقیم به موتور بدون کلید، یا خطا. این لایه یک پلهٔ میانی اضافه می‌کند: اگر
 * معلم یا مدیر، نشانی یک درگاه سازگار (همان قرارداد SSE: POST با {turns} و
 * پاسخ data:{t:'delta'|'done'|'error'}) را ثبت کند، اول آن امتحان می‌شود و بعد
 * مسیر مستقیم. درخواستِ این مسیر **بی‌کلید** است (`keyless:true`) تا هیچ کلید
 * شخصی معلم به سرور ثالثی نرود.
 *
 * ⚠️ پیش‌فرض خالی است. نشانی هیچ سرور بیرونی‌ای به‌صورت پیش‌فرض در کد نیست؛
 * فقط اگر خودت ثبت کردی استفاده می‌شود. (فید کلید مشترک دیگران هم هارد‌کد نمی‌شود.)
 */
import { loadJSON, saveJSON } from '../storage';

const KEY = 'farayand.mirror.v1';

/** ذخیره‌ساز درون‌حافظه‌ای اختیاری — فقط برای تست‌ها (در برنامه مقدار null است) */
let memStore: string[] | null = null;

/** فقط تست: استفاده از حافظه به‌جای ذخیره‌ساز دستگاه (null = برگشت به حالت عادی) */
export function __setMirrorStore(list: string[] | null) {
  memStore = list === null ? null : [...list];
}

function readList(): string[] {
  if (memStore !== null) return memStore;
  const arr = loadJSON<string[]>(KEY, []);
  return Array.isArray(arr) ? arr : [];
}

function writeList(list: string[]) {
  if (memStore !== null) {
    memStore = [...list];
    return;
  }
  saveJSON(KEY, list);
}

/** فقط نشانی https با مسیر /api/… پذیرفته می‌شود (بی‌فاصله، بی‌ورودی عجیب) */
export function normalizeMirrorUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const v = raw.trim();
  if (!v || v.length > 200) return '';
  if (!/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}\//i.test(v)) return '';
  if (!/\/api\/[a-z0-9/_-]+$/i.test(v)) return '';
  if (/\s/.test(v)) return '';
  return v;
}

/** فهرست درگاه‌های ثبت‌شده (حداکثر ۳ تا، بی‌تکرار) */
export function mirrorGateways(): string[] {
  try {
    return [...new Set(readList().map(normalizeMirrorUrl).filter(Boolean))].slice(0, 3);
  } catch {
    return [];
  }
}

/** افزودن یک درگاه (خروجی: true اگر پذیرفته شد) */
export function addMirrorGateway(raw: string): boolean {
  const url = normalizeMirrorUrl(raw);
  if (!url) return false;
  const list = mirrorGateways();
  if (list.includes(url)) return true;
  if (list.length >= 3) return false;
  try {
    writeList([...list, url]);
  } catch {
    return false;
  }
  return true;
}

/** حذف یک درگاه */
export function removeMirrorGateway(url: string): boolean {
  const target = normalizeMirrorUrl(url);
  if (!target) return false;
  const list = mirrorGateways().filter((x) => x !== target);
  try {
    writeList(list);
  } catch {
    return false;
  }
  return true;
}

/** فقط برای تست‌ها */
export function clearMirrorGateways() {
  try {
    writeList([]);
  } catch {
    /* بی‌اهمیت */
  }
}
