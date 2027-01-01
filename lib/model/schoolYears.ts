/**
 * فرایند ارزشیابی — دستیار هوشمند معلم
 * طراحی و توسعه: حمید عزیزی
 * © ۱۴۰۵ — کلیه حقوق محفوظ است.
 *
 * سال تحصیلی — تعریف دستی، ویرایش و **حذف کامل داده‌های یک سال**
 * ------------------------------------------------------------------
 * به‌دستور کاربر:
 *   • سال تحصیلی دستی تعریف می‌شود (کادر تایپ آزاد + دکمهٔ افزودن)؛ فهرست
 *     خودکارِ «دو سال قبل تا ده سال بعد» دیگر سال نمی‌سازد، فقط پیشنهاد می‌دهد.
 *   • حذف سال تحصیلی فقط با هشدار صریح انجام می‌شود و در صورت تأیید، **همهٔ
 *     اطلاعات همان سال** پاک می‌شود (نه فقط نام سال).
 *
 * توابع این فایل خالص‌اند (بدون React، بدون ذخیره‌سازی) و در تست‌های واحد
 * مستقیم آزموده می‌شوند.
 */
import type { DataShape, SchoolClass, TeacherGrade } from './types';

/**
 * جداکننده‌های پذیرفته‌شده در ورودی دستی: «1405-1406»، «1405–1406»، «1405/1406»
 * و حتی «۱۴۰۵-۱۴۰۶» با ارقام فارسی. خروجی همیشه `YYYY-YYYY` با ارقام لاتین است
 * (همان قالبی که در سراسر داده استفاده می‌شود).
 */
const YEAR_SEP = /[-–—/\\،,\s]+/;

function toLatinDigits(s: string): string {
  return s
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
}

/**
 * نرمال‌سازی سال تحصیلی دستی.
 * خروجی: `{ ok: true, value: '1405-1406' }` یا `{ ok: false, reason }`
 * قاعده‌ها: دو سال چهاررقمی پشت‌سرهم که سال دوم دقیقاً یکی بیشتر از سال اول باشد
 * و سال در بازهٔ معقول (۱۳۰۰ تا ۱۵۰۰) باشد تا اشتباه تایپی وارد داده نشود.
 */
export function normalizeAcademicYear(
  input: string,
): { ok: true; value: string } | { ok: false; reason: 'empty' | 'format' | 'range' | 'sequence' } {
  const raw = toLatinDigits(String(input || '')).trim();
  if (!raw) return { ok: false, reason: 'empty' };
  const parts = raw.split(YEAR_SEP).filter(Boolean);
  // اگر کاربر فقط سال آغاز را نوشت («1405»)، سال بعدی خودش ساخته می‌شود
  const nums = parts.map((p) => Number(p));
  if (!nums.length || nums.some((n) => !Number.isInteger(n))) return { ok: false, reason: 'format' };
  if (nums.length === 1) nums.push(nums[0] + 1);
  if (nums.length !== 2) return { ok: false, reason: 'format' };
  const [a, b] = nums;
  // اول بازه بررسی می‌شود تا پیام دقیق‌تر باشد (مثلاً «۹۰۰-۹۰۱» → خارج از بازه)
  if (a < 1300 || a > 1500 || b < 1300 || b > 1500) return { ok: false, reason: 'range' };
  if (String(parts[0]).length !== 4 || (parts[1] && String(parts[1]).length !== 4)) return { ok: false, reason: 'format' };
  if (b !== a + 1) return { ok: false, reason: 'sequence' };
  return { ok: true, value: `${a}-${b}` };
}

/** پیام فارسی هر خطای اعتبارسنجی سال تحصیلی */
export const YEAR_ERROR_FA: Record<'empty' | 'format' | 'range' | 'sequence', string> = {
  empty: 'سال تحصیلی را بنویس؛ مثلاً ۱۴۰۵-۱۴۰۶',
  format: 'قالب سال تحصیلی باید مثل ۱۴۰۵-۱۴۰۶ باشد',
  range: 'سال تحصیلی باید بین ۱۳۰۰ و ۱۵۰۰ باشد',
  sequence: 'سال دوم باید یک سال بیشتر از سال اول باشد (مثلاً ۱۴۰۵-۱۴۰۶)',
};

/** سال تحصیلی یک کلید تاریخ شمسی: «1405/09/12» → «1405-1406» (مهر تا اسفند → سال اول) */
export function academicYearOfDateKey(dateKey: string): string {
  const digits = toLatinDigits(String(dateKey || '').trim());
  const parts = digits.split(/[\/\-.]/).filter(Boolean);
  const y = Number(parts[0]);
  const m = Number(parts[1]);
  if (!Number.isFinite(y) || !Number.isFinite(m)) return '';
  // ماه‌های ۷ تا ۱۲ در سال اول سال تحصیلی‌اند و ۱ تا ۶ در سال دوم
  return m >= 7 ? `${y}-${y + 1}` : `${y - 1}-${y}`;
}

/** فهرستی از سال‌های تحصیلی که در داده‌ها رکورد دارند (برای هشدار حذف) */
export function yearsInUse(data: DataShape): string[] {
  const out = new Set<string>();
  const add = (y?: string) => {
    const v = String(y || '').trim();
    if (v) out.add(v);
  };
  (data.grades || []).forEach((g) => add(g.year));
  (data.homework || []).forEach((h) => add(h.year));
  (data.exams || []).forEach((e) => add(e.year));
  (data.meetings || []).forEach((m) => add(m.year));
  (data.portfolio || []).forEach((p) => add(p.year));
  (data.lessonPlans || []).forEach((p) => add(p.year));
  (data.questions || []).forEach((q) => add(q.year));
  (data.teacherExams || []).forEach((e) => add(e.year));
  (data.teacherSchedule || []).forEach((c) => add(c.year));
  (data.farayandEvaluations || []).forEach((e) => add(e.academicYear));
  return [...out].filter(Boolean).sort();
}

export type YearPurgeCounts = {
  grades: number;
  homework: number;
  exams: number;
  meetings: number;
  events: number;
  plans: number;
  portfolio: number;
  lessonPlans: number;
  questions: number;
  teacherExams: number;
  teacherSchedule: number;
  attendanceDays: number;
  farayandEvaluations: number;
  classes: number;
  students: number;
};

/**
 * شمارش رکوردهایی که با حذف این سال پاک می‌شوند — برای نشان‌دادن هشدار دقیق
 * پیش از تأیید حذف.
 *
 * قاعده‌ها:
 *   • رکوردی که فیلد `year` ندارد، به سال فعال نسبت داده می‌شود (همان قاعدهٔ
 *     `inYear` در lib/yearFilter — دادهٔ قدیمی‌تر از نسخهٔ ۱٫۰٫۱۳ سال ندارد).
 *   • حضور و غیاب و رویدادهای تقویم با کلید تاریخشان به سال تحصیلی می‌چسبند.
 */
export function yearPurgeCounts(data: DataShape, year: string): YearPurgeCounts {
  const active = data.academicYear || '';
  const inYear = (y?: string) => (String(y || '').trim() || active) === year;
  const grades = (data.grades || []).filter((g) => inYear(g.year));
  const attendanceDays = Object.keys(data.attendance || {}).filter((day) => academicYearOfDateKey(day) === year).length;
  return {
    grades: grades.length,
    homework: (data.homework || []).filter((h) => inYear(h.year)).length,
    exams: (data.exams || []).filter((e) => inYear(e.year)).length,
    meetings: (data.meetings || []).filter((m) => inYear(m.year)).length,
    events: (data.events || []).filter((ev) => academicYearOfDateKey(ev.dateKey) === year).length,
    plans: (data.plans || []).filter((p) => inYear(academicYearOfDateKey(p.startDate || p.dueDate || '')) || inYear(academicYearOfDateKey(p.dueDate || ''))).length,
    portfolio: (data.portfolio || []).filter((p) => inYear(p.year)).length,
    lessonPlans: (data.lessonPlans || []).filter((p) => inYear(p.year)).length,
    questions: (data.questions || []).filter((q) => inYear(q.year)).length,
    teacherExams: (data.teacherExams || []).filter((e) => inYear(e.year)).length,
    teacherSchedule: (data.teacherSchedule || []).filter((c) => inYear(c.year)).length,
    attendanceDays,
    farayandEvaluations: (data.farayandEvaluations || []).filter((e) => (String(e.academicYear || '').trim() || active) === year).length,
    classes: (data.classes || []).length,
    students: (data.classes || []).reduce((s, c) => s + (c.students || []).length, 0),
  };
}

/** جمع شمارش‌ها: تعداد رکوردهایی که پاک می‌شوند (برای نمایش در هشدار) */
export function totalPurged(c: YearPurgeCounts): number {
  return c.grades + c.homework + c.exams + c.meetings + c.events + c.plans + c.portfolio
    + c.lessonPlans + c.questions + c.teacherExams + c.teacherSchedule + c.attendanceDays
    + c.farayandEvaluations;
}

function stripYear<T extends { year?: string }>(list: T[] | undefined, year: string, active: string): T[] {
  return (list || []).filter((r) => (String(r.year || '').trim() || active) !== year);
}

/**
 * حذف کامل داده‌های یک سال تحصیلی.
 *
 * چه چیزی پاک می‌شود: همهٔ رکوردهای همان سال — ارزشیابی‌ها، تکالیف، آزمون‌ها،
 * جلسات اولیا، رویدادهای تقویم، کارهای برنامه‌ریز، پروندهٔ حرفه‌ای، طرح درس‌ها،
 * بانک سؤال، آزمون‌های ساخته‌شده، برنامهٔ هفتگی، حضور و غیاب همان سال و
 * ارزیابی‌های Farayand همان سال.
 *
 * چه چیزی می‌ماند: کلاس‌ها و دانش‌آموزان (هویت ثابت سال‌ها هستند و با سال
 * دیگری قفل نشده‌اند)، تنظیمات، پروفایل معلم و تم؛ تا اگر معلم سال بعد همان
 * کلاس را دارد، لازم نباشد دوباره فهرست دانش‌آموزان را وارد کند. شمار این
 * کلاس‌ها/دانش‌آموزان در هشدار حذف به‌صراحت گفته می‌شود.
 *
 * اگر سال حذف‌شده سال فعال بود، سال فعال به اولین سال باقی‌مانده (یا خالی) می‌رود.
 */
export function purgeAcademicYear(data: DataShape, year: string): DataShape {
  const y = String(year || '').trim();
  if (!y) return data;
  const active = data.academicYear || '';
  const remainingYears = (data.academicYears || []).filter((x) => x !== y);
  const attendance: Record<string, any> = {};
  Object.entries(data.attendance || {}).forEach(([day, dayData]) => {
    if (academicYearOfDateKey(day) !== y) attendance[day] = dayData;
  });
  const nextActive = active === y ? (remainingYears[0] || '') : active;
  return {
    ...data,
    classes: (data.classes || []) as SchoolClass[],
    academicYears: remainingYears,
    academicYear: nextActive,
    grades: stripYear<TeacherGrade>(data.grades, y, active),
    homework: stripYear(data.homework as any[], y, active) as DataShape['homework'],
    exams: stripYear(data.exams as any[], y, active) as DataShape['exams'],
    meetings: stripYear(data.meetings as any[], y, active) as DataShape['meetings'],
    events: (data.events || []).filter((ev) => academicYearOfDateKey(ev.dateKey) !== y),
    plans: (data.plans || []).filter((p) => {
      // کاری که بازه‌اش به این سال نمی‌خورد می‌ماند
      const s = academicYearOfDateKey(p.startDate || p.dueDate || '');
      const d = academicYearOfDateKey(p.dueDate || p.startDate || '');
      return s !== y && d !== y;
    }),
    portfolio: stripYear(data.portfolio as any[], y, active) as DataShape['portfolio'],
    lessonPlans: stripYear(data.lessonPlans as any[], y, active) as DataShape['lessonPlans'],
    questions: stripYear(data.questions as any[], y, active) as DataShape['questions'],
    teacherExams: stripYear(data.teacherExams as any[], y, active) as DataShape['teacherExams'],
    teacherSchedule: (data.teacherSchedule || []).filter((c) => String(c.year || '').trim() !== y),
    attendance,
    farayandEvaluations: (data.farayandEvaluations || []).filter((e) => (String(e.academicYear || '').trim() || active) !== y),
    farayandGeneral: data.farayandGeneral
      ? { ...data.farayandGeneral, academicYear: data.farayandGeneral.academicYear === y ? nextActive : data.farayandGeneral.academicYear }
      : data.farayandGeneral,
  };
}
