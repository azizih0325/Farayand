/**
 * فرایند ارزشیابی — دستیار هوشمند معلم
 * طراحی و توسعه: حمید عزیزی
 * © ۱۴۰۵ — کلیه حقوق محفوظ است.
 *
 * سوابق ارزشیابی، کارنامهٔ ماهانه/سالانه و خروجی PDF/تصویر
 * ------------------------------------------------------------------
 * همهٔ توابع این فایل **خالص** (pure) هستند: داده می‌گیرند و داده می‌دهند؛
 * نه به React و نه به ذخیره‌سازی وابسته‌اند و در تست‌های واحد مستقیم استفاده می‌شوند.
 *
 * ساختار کارنامه از الگوی رسمی ارزشیابی توصیفی گرفته شده:
 *   مواد درسی | سطوح عملکردی | توصیف عملکرد معلم | پیشنهادها
 * چهار سطح مصوب: خیلی خوب / خوب / قابل قبول / نیاز به تلاش بیشتر
 */
import { DESCRIPTIVE_LEVELS, type TeacherGrade } from '../model/types';
import { toFa, jMonths, parseKey } from '../persian';
import { APP_NAME, APP_TAGLINE, APP_DESIGNER, APP_COPYRIGHT } from '../brand';

export type DescriptiveLevel = (typeof DESCRIPTIVE_LEVELS)[number];

/** رنگ رسمی هر سطح — یک منبع حقیقت برای صفحه و خروجی‌ها */
export const LEVEL_COLORS: Record<DescriptiveLevel, string> = {
  'خیلی خوب': '#0F7A38',
  'خوب': '#0F8078',
  'قابل قبول': '#A85A05',
  'نیاز به تلاش بیشتر': '#C42B31',
};

/** وزن عددی هر سطح برای تحلیل روند (۴ = بالاترین) */
export const LEVEL_WEIGHT: Record<DescriptiveLevel, number> = {
  'خیلی خوب': 4,
  'خوب': 3,
  'قابل قبول': 2,
  'نیاز به تلاش بیشتر': 1,
};

/** سطح‌ها از بهترین به ضعیف‌ترین برای مرتب‌سازی و نمایش */
export const LEVELS_BEST_FIRST: DescriptiveLevel[] = [...DESCRIPTIVE_LEVELS].reverse();

/** پیشنهادهای آمادهٔ معلم برای هر سطح (ستون «پیشنهادها» در کارنامه) */
export const LEVEL_SUGGESTIONS: Record<DescriptiveLevel, string> = {
  'خیلی خوب': 'با فعالیت‌های غنی‌سازی و مسئولیت‌پذیری در کلاس، این سطح حفظ شود.',
  'خوب': 'با تمرین‌های هدفمند و بازخورد مستمر، به سطح خیلی خوب می‌رسد.',
  'قابل قبول': 'تمرین منظم در خانه و پیگیری هفتگی معلم توصیه می‌شود.',
  'نیاز به تلاش بیشتر': 'آموزش جبرانی، تمرین گام‌به‌گام و همراهی خانواده لازم است.',
};

export type StudentLike = { id: string; name: string };
export type ClassLike = { id: string; name: string; grade?: string; students?: StudentLike[] };

const LEVEL_SET = new Set<string>(DESCRIPTIVE_LEVELS);

export function isDescriptiveLevel(value: string): value is DescriptiveLevel {
  return LEVEL_SET.has(value);
}

/** ماه‌های کارنامهٔ تحصیلی ایران (مهر تا خرداد) — ترتیب رسمی */
export const REPORT_MONTHS = [7, 8, 9, 10, 11, 12, 1, 2, 3] as const;

/** نوبت اول: مهر تا پایان دی (ماه‌های ۷ تا ۱۰) */
export const TERM1_MONTHS: readonly number[] = [7, 8, 9, 10];
/** نوبت دوم: بهمن تا پایان خرداد (ماه‌های ۱۱، ۱۲ و ۱ تا ۳) */
export const TERM2_MONTHS: readonly number[] = [11, 12, 1, 2, 3];

export type TermId = 1 | 2;
export type TermFilter = 'term1' | 'term2';

export const TERMS: { id: TermFilter; label: string; months: readonly number[]; note: string }[] = [
  { id: 'term1', label: 'نوبت اول', months: TERM1_MONTHS, note: 'مهر تا پایان دی' },
  { id: 'term2', label: 'نوبت دوم', months: TERM2_MONTHS, note: 'بهمن تا پایان خرداد' },
];

/** نوبت هر ماه شمسی: ۱ مهر–دی · ۲ بهمن–خرداد · صفر برای تیر و شهریور */
export function termOfMonth(month: number): TermId | 0 {
  if ((TERM1_MONTHS as readonly number[]).includes(month)) return 1;
  if ((TERM2_MONTHS as readonly number[]).includes(month)) return 2;
  return 0;
}

/** ماه‌های مجاز هر نوبت */
export function monthsOfTerm(term: TermFilter): readonly number[] {
  return term === 'term1' ? TERM1_MONTHS : TERM2_MONTHS;
}

/** آیا این ماه در این نوبت است؟ (ماه از کلید «1405-09» یا از خود ماه) */
export function inTerm(monthKey: string, term: TermFilter): boolean {
  const m = Number(String(monthKey).split('-')[1] || 0);
  return monthsOfTerm(term).includes(m);
}

/** تاریخ (ماه) در نوبت دوم سال تحصیلی هست؟ (بهمن به بعد و فروردین تا خرداد) */
export function isSecondTermMonth(month: number): boolean {
  return (TERM2_MONTHS as readonly number[]).includes(month);
}

/** شناسهٔ ماه شمسی از کلید تاریخ: «۱۴۰۵/۰۹/۱۲» یا «2026-12-03» → «1405-09» */
export function monthKeyOf(dateKey: string): string {
  const raw = String(dateKey || '').trim();
  const digits = raw
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
  const parts = digits.split(/[\/\-.]/).filter(Boolean);
  if (parts.length < 2) return '';
  const y = Number(parts[0]);
  const m = Number(parts[1]);
  if (!Number.isFinite(y) || !Number.isFinite(m) || m < 1 || m > 12) return '';
  return `${y}-${String(m).padStart(2, '0')}`;
}

/** برچسب فارسی یک ماه شمسی: «1405-09» → «آذر ۱۴۰۵» */
export function monthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-');
  const name = jMonths[Number(m) - 1];
  if (!name || !y) return monthKey;
  return `${name} ${toFa(y)}`;
}

/** برچسب کوتاه تاریخ شمسی برای متون خروجی */
export function faDateLabel(dateKey: string): string {
  const [jy, jm, jd] = parseKey(dateKey);
  const name = jMonths[jm - 1] || '';
  return `${toFa(jd)} ${name} ${toFa(jy)}`.trim();
}

export type GradeFilter = {
  classId?: string;
  studentId?: string;
  subject?: string;
  /** «1405-09» — فقط رکوردهای همان ماه شمسی */
  monthKey?: string;
  /** نوبت تحصیلی: term1 = مهر تا دی · term2 = بهمن تا خرداد */
  term?: TermFilter;
  /** «1405-1406» */
  year?: string;
};

/** فیلتر یکدست روی رکوردهای ارزشیابی توصیفی */
export function filterGrades(grades: TeacherGrade[] | undefined, filter: GradeFilter): TeacherGrade[] {
  return (grades || []).filter((g) => {
    if (g.kind !== 'descriptive') return false;
    if (filter.classId && g.classId !== filter.classId) return false;
    if (filter.studentId && g.studentId !== filter.studentId) return false;
    if (filter.subject && g.subject !== filter.subject) return false;
    if (filter.year && g.year && g.year !== filter.year) return false;
    if (filter.monthKey && monthKeyOf(g.dateKey) !== filter.monthKey) return false;
    if (filter.term && !inTerm(monthKeyOf(g.dateKey), filter.term)) return false;
    return true;
  });
}

/** مرتب‌سازی نزولی بر پایهٔ تاریخ (تازه‌ترین اول) */
export function sortNewestFirst(list: TeacherGrade[]): TeacherGrade[] {
  return [...list].sort((a, b) => String(b.dateKey).localeCompare(String(a.dateKey)));
}

export type StudentSubjectRow = {
  subject: string;
  /** آخرین سطح ثبت‌شده در بازهٔ انتخابی */
  level: DescriptiveLevel | null;
  /** توصیف عملکرد آخرین ثبت */
  note: string;
  /** تاریخ آخرین ثبت */
  dateKey: string;
  /** تعداد ثبت‌ها در بازه */
  count: number;
  /** روند: تفاضل وزن آخرین ثبت با نخستین ثبت بازه */
  trend: number;
};

export type StudentReport = {
  studentId: string;
  studentName: string;
  className: string;
  grade: string;
  rows: StudentSubjectRow[];
  /** شمارش سطوح در همهٔ دروس (برای نمودار و خلاصه) */
  counts: Record<DescriptiveLevel, number>;
  /** جمع وزن‌دار همهٔ ثبت‌ها */
  totalRecords: number;
  /** میانگین وزن (۱ تا ۴) — صفر یعنی چیزی ثبت نشده */
  averageWeight: number;
  /** دروس نیازمند تلاش بیشتر */
  needsHelp: string[];
  /** جمع‌بندی خودکار وضعیت */
  summary: string;
};

/**
 * کارنامهٔ یک دانش‌آموز در یک بازه (ماه، کل سال، یا هر چیزی که در فیلتر بدهی).
 * درس‌ها به ترتیب الفبای فهرست `subjects` می‌آیند و اگر خالی باشد از خود داده استخراج می‌شود.
 */
export function buildStudentReport(input: {
  student: StudentLike;
  className?: string;
  grade?: string;
  grades: TeacherGrade[] | undefined;
  subjects?: string[];
  monthKey?: string;
  term?: TermFilter;
  year?: string;
}): StudentReport {
  const { student, grades, monthKey, term, year } = input;
  const list = sortNewestFirst(
    filterGrades(grades, { studentId: student.id, monthKey, term, year }),
  );
  const subjectOrder = input.subjects?.length
    ? input.subjects
    : [...new Set(list.map((g) => g.subject))];

  const counts: Record<DescriptiveLevel, number> = {
    'خیلی خوب': 0, 'خوب': 0, 'قابل قبول': 0, 'نیاز به تلاش بیشتر': 0,
  };

  const rows: StudentSubjectRow[] = subjectOrder.map((subject) => {
    const items = list.filter((g) => g.subject === subject);
    const latest = items[0];
    const earliest = items[items.length - 1];
    const level = latest && isDescriptiveLevel(latest.value) ? latest.value : null;
    if (level) counts[level] += 1;
    const trend = latest && earliest && isDescriptiveLevel(latest.value) && isDescriptiveLevel(earliest.value)
      ? LEVEL_WEIGHT[latest.value] - LEVEL_WEIGHT[earliest.value]
      : 0;
    return {
      subject,
      level,
      note: latest?.note || '',
      dateKey: latest?.dateKey || '',
      count: items.length,
      trend,
    };
  });

  const graded = rows.filter((r) => r.level);
  const averageWeight = graded.length
    ? graded.reduce((sum, r) => sum + LEVEL_WEIGHT[r.level as DescriptiveLevel], 0) / graded.length
    : 0;
  const needsHelp = rows.filter((r) => r.level === 'نیاز به تلاش بیشتر').map((r) => r.subject);

  let summary: string;
  if (!graded.length) summary = 'در این بازه ارزشیابی‌ای ثبت نشده است.';
  else if (averageWeight >= 3.5) summary = 'عملکرد کلی در حد «خیلی خوب» است؛ این روند حفظ شود.';
  else if (averageWeight >= 2.5) summary = 'عملکرد کلی «خوب» است؛ با تمرین بیشتر به سطح بالاتر می‌رسد.';
  else if (averageWeight >= 1.5) summary = 'عملکرد کلی «قابل قبول» است؛ در برخی دروس به تمرین نیاز دارد.';
  else summary = 'در چند درس به آموزش جبرانی و همراهی خانواده نیاز است.';

  return {
    studentId: student.id,
    studentName: student.name,
    className: input.className || '',
    grade: input.grade || '',
    rows,
    counts,
    totalRecords: list.length,
    averageWeight,
    needsHelp,
    summary,
  };
}

export type RosterRow = {
  studentId: string;
  studentName: string;
  /** آخرین سطح هر دانش‌آموز در هر درس (کلید: نام درس) */
  levels: Record<string, DescriptiveLevel | null>;
  /** تعداد دروس ثبت‌شده */
  done: number;
  /** میانگین وزن — صفر = ثبت‌نشده */
  averageWeight: number;
};

export type RosterReport = {
  className: string;
  grade: string;
  subjects: string[];
  rows: RosterRow[];
  /** شمارش هر سطح در کل کلاس (هر رکورد آخرِ درس‌ها یک بار) */
  counts: Record<DescriptiveLevel, number>;
  monthKey?: string;
  term?: TermFilter;
};

/** نمای کلاسی: هر دانش‌آموز × هر درس (آخرین سطح در بازه) — برای کارنامهٔ گروهی و خروجی PDF */
export function buildRosterReport(input: {
  cls: ClassLike;
  grades: TeacherGrade[] | undefined;
  subjects?: string[];
  monthKey?: string;
  term?: TermFilter;
  year?: string;
}): RosterReport {
  const { cls, grades, monthKey, term, year } = input;
  const students = cls.students || [];
  const inClass = filterGrades(grades, { classId: cls.id, monthKey, term, year });
  const subjectOrder = input.subjects?.length
    ? input.subjects
    : [...new Set(inClass.map((g) => g.subject))];

  const counts: Record<DescriptiveLevel, number> = {
    'خیلی خوب': 0, 'خوب': 0, 'قابل قبول': 0, 'نیاز به تلاش بیشتر': 0,
  };

  const rows: RosterRow[] = students.map((st) => {
    const levels: Record<string, DescriptiveLevel | null> = {};
    let done = 0;
    let sum = 0;
    for (const subject of subjectOrder) {
      const latest = sortNewestFirst(
        inClass.filter((g) => g.studentId === st.id && g.subject === subject),
      )[0];
      const level = latest && isDescriptiveLevel(latest.value) ? latest.value : null;
      levels[subject] = level;
      if (level) { done += 1; sum += LEVEL_WEIGHT[level]; counts[level] += 1; }
    }
    return {
      studentId: st.id,
      studentName: st.name,
      levels,
      done,
      averageWeight: done ? sum / done : 0,
    };
  });

  return {
    className: cls.name,
    grade: cls.grade || '',
    subjects: subjectOrder,
    rows,
    counts,
    monthKey,
    term,
  };
}

export type ReportMonthOption = {
  /** «1405-09» */
  key: string;
  /** «آذر» */
  name: string;
  /** «آذر ۱۴۰۵» */
  label: string;
  /** نوبت ۱ یا ۲ */
  term: TermId;
  /** تعداد ثبت‌های موجود در این ماه (صفر = خالی) */
  count: number;
};

/**
 * ماه‌های کارنامهٔ یک سال تحصیلی: مهر تا خرداد (۹ ماه) با نام و نوبت.
 * سال تحصیلی «1405-1406» → مهر تا اسفند ۱۴۰۵ و فروردین تا خرداد ۱۴۰۶.
 * اگر سال تحصیلی خالی باشد، از خودِ داده‌ها سال را حدس می‌زند.
 */
export function reportMonthsForYear(
  grades: TeacherGrade[] | undefined,
  year: string | undefined,
  opts?: { studentId?: string; classId?: string },
): ReportMonthOption[] {
  const years = String(year || '').split('-').map((y) => Number(y.trim()));
  const [startYear, endYear] = years.length === 2 && Number.isFinite(years[0]) && Number.isFinite(years[1])
    ? [years[0], years[1]]
    : fallbackYearRange(grades, opts);
  const list = filterGrades(grades, { studentId: opts?.studentId, classId: opts?.classId });
  const counts = new Map<string, number>();
  for (const g of list) {
    const k = monthKeyOf(g.dateKey);
    if (k) counts.set(k, (counts.get(k) || 0) + 1);
  }
  return REPORT_MONTHS.map((m) => {
    const jy = m >= 7 ? startYear : endYear;
    const key = `${jy}-${String(m).padStart(2, '0')}`;
    return {
      key,
      name: jMonths[m - 1],
      label: `${jMonths[m - 1]} ${toFa(jy)}`,
      term: (termOfMonth(m) || 1) as TermId,
      count: counts.get(key) || 0,
    };
  });
}

/** سال تحصیلی را از رکوردها حدس می‌زند: مهر تا اسفند → سال اول، فروردین تا شهریور → سال دوم */
function fallbackYearRange(
  grades: TeacherGrade[] | undefined,
  opts?: { studentId?: string; classId?: string },
): [number, number] {
  const keys = filterGrades(grades, { studentId: opts?.studentId, classId: opts?.classId })
    .map((g) => monthKeyOf(g.dateKey))
    .filter(Boolean)
    .sort((a, b) => b.localeCompare(a));
  if (!keys.length) {
    const [jy, jm] = parseKey(new Date().toISOString().slice(0, 10));
    const start = jm >= 7 ? jy : jy - 1;
    return [start, start + 1];
  }
  const [yStr, mStr] = keys[0].split('-');
  const jy = Number(yStr);
  const jm = Number(mStr);
  const start = jm >= 7 ? jy : jy - 1;
  return [start, start + 1];
}

/** همهٔ ماه‌های شمسی که در رکوردها ارزشیابی دارند (تازه‌ترین اول) */
export function monthsWithData(grades: TeacherGrade[] | undefined, opts?: { classId?: string; studentId?: string }): string[] {
  const keys = new Set<string>();
  for (const g of filterGrades(grades, { classId: opts?.classId, studentId: opts?.studentId })) {
    const k = monthKeyOf(g.dateKey);
    if (k) keys.add(k);
  }
  return [...keys].sort((a, b) => b.localeCompare(a));
}

/* ------------------------------------------------------------------ */
/* خروجی‌ها: HTML کارنامه (برای PDF) و SVG کارنامه (برای تصویر)        */
/* ------------------------------------------------------------------ */

const esc = (v: unknown) => String(v ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#039;');

export type ReportMeta = {
  /** عنوان کارنامه: «کارنامهٔ ماهانه» یا «کارنامهٔ سالانه» */
  title: string;
  schoolName?: string;
  teacherName?: string;
  year?: string;
  /** برچسب بازه: «آذر ۱۴۰۵» یا «سال تحصیلی ۱۴۰۵-۱۴۰۶» */
  rangeLabel: string;
};

function brandFooter(meta: ReportMeta): string {
  const parts = [APP_NAME, meta.teacherName ? `معلم: ${meta.teacherName}` : '', meta.schoolName || ''].filter(Boolean);
  return `${parts.join(' • ')} — ${APP_DESIGNER} • ${APP_COPYRIGHT}`;
}

/** کارنامهٔ یک دانش‌آموز (ماهانه یا سالانه) به‌صورت HTML راست‌به‌چپ و آمادهٔ PDF */
export function studentReportHtml(report: StudentReport, meta: ReportMeta): string {
  const rowsHtml = report.rows.map((r) => {
    const color = r.level ? LEVEL_COLORS[r.level] : '#6B7280';
    const level = r.level
      ? `<span class="lvl" style="background:${color}">${esc(r.level)}</span>`
      : '<span class="none">ثبت نشده</span>';
    const trend = r.trend > 0 ? `<span class="up">▲ ${toFa(r.trend)}</span>`
      : r.trend < 0 ? `<span class="down">▼ ${toFa(Math.abs(r.trend))}</span>` : '';
    const suggestion = r.level ? LEVEL_SUGGESTIONS[r.level] : '—';
    return `<tr>
      <td class="subject">${esc(r.subject)}</td>
      <td class="center">${level} ${trend}</td>
      <td class="note">${esc(r.note || '—')}</td>
      <td class="note">${esc(suggestion)}</td>
    </tr>`;
  }).join('');

  const countChips = LEVELS_BEST_FIRST.map((lvl) =>
    `<span class="chip" style="border-color:${LEVEL_COLORS[lvl]};color:${LEVEL_COLORS[lvl]}">${esc(lvl)}: ${toFa(report.counts[lvl])}</span>`,
  ).join('');

  return `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><title>${esc(meta.title)} — ${esc(report.studentName)}</title>
<style>
  @page { size: A4 portrait; margin: 12mm; }
  * { box-sizing: border-box; }
  body { font-family: 'Vazirmatn','Iranian Sans','Noto Naskh Arabic',Tahoma,Arial,sans-serif; color:#14292B; margin:0; background:#fff; }
  .hero { background:linear-gradient(135deg,#12615E,#17837D); color:#fff; border-radius:18px; padding:16px 18px; }
  .hero h1 { margin:0; font-size:20px; }
  .hero .sub { font-size:12px; opacity:.9; margin-top:4px; }
  .meta { display:flex; flex-wrap:wrap; gap:8px; margin-top:12px; font-size:12px; }
  .meta div { background:#F1F7F6; border:1px solid #DCEAE8; border-radius:10px; padding:6px 10px; }
  .meta b { color:#12615E; }
  h2 { font-size:14px; margin:16px 0 8px; color:#12615E; }
  table { width:100%; border-collapse:collapse; font-size:12px; }
  th, td { border:1px solid #DCEAE8; padding:7px 8px; text-align:right; vertical-align:top; }
  th { background:#F1F7F6; color:#12615E; font-weight:700; }
  td.center { text-align:center; white-space:nowrap; }
  td.subject { font-weight:700; width:96px; }
  td.note { color:#3B4A4C; line-height:19px; }
  .lvl { color:#fff; border-radius:999px; padding:3px 9px; font-size:11px; font-weight:700; display:inline-block; }
  .none { color:#8A9799; font-size:11px; }
  .up { color:#0F7A38; font-size:10.5px; } .down { color:#C42B31; font-size:10.5px; }
  .chips { display:flex; flex-wrap:wrap; gap:6px; }
  .chip { border:1px solid; border-radius:999px; padding:4px 10px; font-size:11px; }
  .summary { background:#F7FBFA; border:1px solid #DCEAE8; border-right:4px solid #17837D; border-radius:12px; padding:10px 12px; font-size:12.5px; line-height:21px; }
  .footer { margin-top:16px; border-top:1px dashed #C9DAD8; padding-top:8px; font-size:10.5px; color:#6B7A7C; display:flex; justify-content:space-between; gap:10px; }
</style></head><body>
  <div class="hero"><h1>${esc(meta.title)}</h1><div class="sub">${esc(APP_NAME)} — ${esc(APP_TAGLINE)}</div></div>
  <div class="meta">
    <div><b>دانش‌آموز:</b> ${esc(report.studentName)}</div>
    <div><b>کلاس:</b> ${esc(report.className || '—')}</div>
    <div><b>پایه:</b> ${esc(report.grade || '—')}</div>
    <div><b>بازه:</b> ${esc(meta.rangeLabel)}</div>
    <div><b>سال تحصیلی:</b> ${esc(meta.year || '—')}</div>
    ${meta.schoolName ? `<div><b>مدرسه:</b> ${esc(meta.schoolName)}</div>` : ''}
    ${meta.teacherName ? `<div><b>معلم:</b> ${esc(meta.teacherName)}</div>` : ''}
  </div>
  <h2>وضعیت کلی</h2>
  <div class="chips">${countChips}<span class="chip" style="border-color:#12615E;color:#12615E">میانگین وزن: ${toFa(Math.round(report.averageWeight * 10) / 10)} از ۴</span><span class="chip" style="border-color:#12615E;color:#12615E">ثبت‌ها: ${toFa(report.totalRecords)}</span></div>
  <h2>جدول ارزشیابی توصیفی</h2>
  <table><thead><tr><th>مواد درسی</th><th>سطح عملکردی</th><th>توصیف عملکرد</th><th>پیشنهاد</th></tr></thead>
  <tbody>${rowsHtml || '<tr><td colspan="4" class="none">در این بازه ارزشیابی‌ای ثبت نشده است.</td></tr>'}</tbody></table>
  <h2>جمع‌بندی</h2>
  <div class="summary">${esc(report.summary)}${report.needsHelp.length ? `<br><b>دروس نیازمند تلاش بیشتر:</b> ${esc(report.needsHelp.join('، '))}` : ''}</div>
  <div class="footer"><span>${esc(brandFooter(meta))}</span><span>تاریخ چاپ: ${toFa(faDateLabel(new Date().toISOString().slice(0, 10)))}</span></div>
</body></html>`;
}

/** کارنامهٔ گروهی کلاس به‌صورت HTML (هر دانش‌آموز یک ردیف، هر درس یک ستون) */
export function rosterReportHtml(report: RosterReport, meta: ReportMeta): string {
  const head = report.subjects.map((s) => `<th>${esc(s)}</th>`).join('');
  const body = report.rows.map((row, i) => {
    const cells = report.subjects.map((s) => {
      const lvl = row.levels[s];
      return lvl
        ? `<td class="center"><span class="lvl" style="background:${LEVEL_COLORS[lvl]}">${esc(lvl)}</span></td>`
        : '<td class="center none">—</td>';
    }).join('');
    return `<tr><td class="center idx">${toFa(i + 1)}</td><td class="subject">${esc(row.studentName)}</td>${cells}
      <td class="center">${toFa(Math.round(row.averageWeight * 10) / 10)}</td></tr>`;
  }).join('');

  return `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><title>${esc(meta.title)} — ${esc(report.className)}</title>
<style>
  @page { size: A4 landscape; margin: 10mm; }
  body { font-family:'Vazirmatn','Iranian Sans',Tahoma,Arial,sans-serif; color:#14292B; margin:0; }
  .hero { background:linear-gradient(135deg,#12615E,#17837D); color:#fff; border-radius:16px; padding:14px 16px; }
  .hero h1 { margin:0; font-size:18px; } .hero .sub { font-size:11.5px; opacity:.9; margin-top:3px; }
  table { width:100%; border-collapse:collapse; font-size:10.5px; margin-top:12px; }
  th, td { border:1px solid #DCEAE8; padding:5px 6px; text-align:center; }
  th { background:#F1F7F6; color:#12615E; }
  td.subject { text-align:right; font-weight:700; white-space:nowrap; }
  .lvl { color:#fff; border-radius:999px; padding:2px 7px; font-size:9.5px; font-weight:700; display:inline-block; }
  .none { color:#9AA7A9; }
  .footer { margin-top:12px; font-size:10px; color:#6B7A7C; display:flex; justify-content:space-between; }
</style></head><body>
  <div class="hero"><h1>${esc(meta.title)}</h1><div class="sub">${esc(report.className)}${report.grade ? ` — پایهٔ ${esc(report.grade)}` : ''} • ${esc(meta.rangeLabel)}</div></div>
  <table><thead><tr><th>#</th><th>دانش‌آموز</th>${head}<th>میانگین</th></tr></thead><tbody>${body}</tbody></table>
  <div class="footer"><span>${esc(brandFooter(meta))}</span><span>${esc(brandFooter(meta)) ? 'تاریخ چاپ: ' + toFa(faDateLabel(new Date().toISOString().slice(0, 10))) : ''}</span></div>
</body></html>`;
}

/* --------------------------- SVG برای تصویر --------------------------- */

const xml = (s: unknown) => String(s ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&apos;');

/** شکستن متن فارسی به سطرهای کوتاه برای SVG (بدون نیاز به اندازه‌گیری فونت) */
export function wrapFa(value: string, maxChars: number, maxLines = 2): string[] {
  const words = String(value || '').split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (let word of words) {
    while (word.length > maxChars) {
      if (line) { lines.push(line); line = ''; }
      lines.push(word.slice(0, maxChars));
      word = word.slice(maxChars);
    }
    const next = line ? `${line} ${word}` : word;
    if (next.length > maxChars && line) { lines.push(line); line = word; }
    else line = next;
  }
  if (line) lines.push(line);
  return lines.slice(0, maxLines);
}

export const REPORT_SVG_WIDTH = 900;
export const REPORT_SVG_ROW_HEIGHT = 86;
export const REPORT_SVG_HEADER = 232;
export const REPORT_SVG_FOOTER = 84;

export function studentReportSvgSize(rowCount: number): { width: number; height: number } {
  const rows = Math.max(1, Math.min(30, Math.floor(Number(rowCount) || 1)));
  return { width: REPORT_SVG_WIDTH, height: REPORT_SVG_HEADER + rows * REPORT_SVG_ROW_HEIGHT + REPORT_SVG_FOOTER };
}

/** کارنامهٔ تصویری (SVG) — کاملاً برداری و راست‌به‌چپ، با فونت فارسی خوانا */
export function studentReportSvg(report: StudentReport, meta: ReportMeta): string {
  const { width, height } = studentReportSvgSize(report.rows.length);
  const font = 'Vazirmatn, Tahoma, Arial, sans-serif';
  const rows = report.rows.slice(0, 30).map((row, i) => {
    const y = REPORT_SVG_HEADER + i * REPORT_SVG_ROW_HEIGHT;
    const color = row.level ? LEVEL_COLORS[row.level] : '#8A9799';
    const noteLines = wrapFa(row.note || '—', 52, 2);
    const note = noteLines.map((line, li) =>
      `<text x="640" y="${y + 40 + li * 22}" text-anchor="end" direction="rtl" unicode-bidi="plaintext" font-family="${font}" font-size="15" fill="#3B4A4C">${xml(line)}</text>`,
    ).join('');
    const subject = wrapFa(row.subject, 16, 1)[0] || row.subject;
    return `
      <rect x="46" y="${y + 6}" width="808" height="${REPORT_SVG_ROW_HEIGHT - 12}" rx="16" fill="${i % 2 ? '#FFFFFF' : '#F6FAF9'}" stroke="#DCEAE8" stroke-width="1.5"/>
      <text x="812" y="${y + 42}" text-anchor="end" direction="rtl" unicode-bidi="plaintext" font-family="${font}" font-size="19" font-weight="700" fill="#14292B">${xml(subject)}</text>
      <rect x="812" y="${y + 20}" width="6" height="46" rx="3" fill="${color}"/>
      <rect x="600" y="${y + 18}" width="150" height="34" rx="17" fill="${color}"/>
      <text x="675" y="${y + 41}" text-anchor="middle" direction="rtl" unicode-bidi="plaintext" font-family="${font}" font-size="15" font-weight="700" fill="#FFFFFF">${xml(row.level || 'ثبت نشده')}</text>
      ${note}
      ${row.trend ? `<text x="66" y="${y + 42}" text-anchor="start" font-family="${font}" font-size="14" font-weight="700" fill="${row.trend > 0 ? '#0F7A38' : '#C42B31'}">${row.trend > 0 ? '+' : '−'}${xml(toFa(Math.abs(row.trend)))}</text>` : ''}`;
  }).join('');

  const chips = LEVELS_BEST_FIRST.map((lvl, i) => {
    const x = 812 - i * 190;
    return `<rect x="${x - 172}" y="176" width="172" height="34" rx="17" fill="#FFFFFF" stroke="${LEVEL_COLORS[lvl]}" stroke-width="1.5"/>
      <text x="${x - 86}" y="198" text-anchor="middle" direction="rtl" unicode-bidi="plaintext" font-family="${font}" font-size="14" fill="${LEVEL_COLORS[lvl]}">${xml(lvl)}: ${xml(toFa(report.counts[lvl]))}</text>`;
  }).join('');

  const metaLine = wrapFa(
    [report.studentName, report.className, report.grade ? `پایهٔ ${report.grade}` : '', meta.rangeLabel, meta.schoolName || ''].filter(Boolean).join(' • '),
    68, 1,
  )[0] || '';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${xml(meta.title)} ${xml(report.studentName)}">
    <defs>
      <linearGradient id="hero" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#12615E"/><stop offset="1" stop-color="#1AA39A"/></linearGradient>
    </defs>
    <rect width="${width}" height="${height}" fill="#F5FAF9"/>
    <rect x="0" y="0" width="${width}" height="160" fill="url(#hero)"/>
    <circle cx="820" cy="30" r="130" fill="#FFFFFF" opacity="0.06"/>
    <circle cx="90" cy="150" r="110" fill="#FFFFFF" opacity="0.05"/>
    <text x="812" y="72" text-anchor="end" direction="rtl" unicode-bidi="plaintext" font-family="${font}" font-size="38" font-weight="700" fill="#FFFFFF">${xml(meta.title)}</text>
    <text x="812" y="112" text-anchor="end" direction="rtl" unicode-bidi="plaintext" font-family="${font}" font-size="17" fill="#DFF3F0">${xml(metaLine)}</text>
    <text x="812" y="140" text-anchor="end" direction="rtl" unicode-bidi="plaintext" font-family="${font}" font-size="14" fill="#C7E9E4">${xml(APP_NAME)} — ${xml(APP_TAGLINE)}</text>
    ${chips}
    <rect x="46" y="222" width="808" height="1" fill="#DCEAE8"/>
    ${rows}
    <rect x="46" y="${REPORT_SVG_HEADER + Math.max(1, report.rows.length) * REPORT_SVG_ROW_HEIGHT + 4}" width="808" height="58" rx="16" fill="#EAF5F3"/>
    <text x="812" y="${REPORT_SVG_HEADER + Math.max(1, report.rows.length) * REPORT_SVG_ROW_HEIGHT + 38}" text-anchor="end" direction="rtl" unicode-bidi="plaintext" font-family="${font}" font-size="15" fill="#12615E">${xml(wrapFa(report.summary, 78, 1)[0] || '')}</text>
    <text x="66" y="${height - 14}" text-anchor="start" font-family="${font}" font-size="12" fill="#6B7A7C">${xml(APP_DESIGNER)} • ${xml(APP_COPYRIGHT)}</text>
  </svg>`;
}

/** نام فایل امن برای خروجی‌ها */
export function reportFileName(parts: string[], extension = 'pdf'): string {
  const ext = String(extension || 'pdf').replace(/[^a-z0-9]/gi, '').toLowerCase() || 'pdf';
  const safe = parts
    .map((p) => String(p || '').normalize('NFC').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '-').replace(/\s+/g, '-').replace(/-+/g, '-').replace(/^[.-]+|[.-]+$/g, ''))
    .filter(Boolean)
    .join('-')
    .slice(0, 64);
  return `farayand-${safe || 'report-card'}.${ext}`;
}
