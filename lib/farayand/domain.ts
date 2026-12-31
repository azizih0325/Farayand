/**
 * فرایند ارزشیابی — منطق دامنه Farayand
 * ------------------------------------------------------------------
 * این فایل کل منطق business logic فرایند ارزشیابی تحصیلی Farayand را
 * در ساختار فرایند ارزشیابی پیاده‌سازی می‌کند: ارزیابی توصیفی، بانک بازخورد،
 * فهرست دانش‌آموزان به تفکیک پایه، گزارش غیبت‌های طول سال،
 * گزارش‌های ده‌گانه، کارنامه A4، و تحلیل روند.
 *
 * تابع‌ها stateless و PURE هستند (هیچ side-effect، ذخیره یا network).
 */
import {
  FARAYAND_SUBJECTS,
  FARAYAND_LEVELS,
  FARAYAND_LEVEL_WEIGHT as W,
  FARAYAND_GRADES,
  type FarayandEvaluation,
  type FarayandFeedbackTemplate,
  type FarayandActionPlan,
  type FarayandAttendStatus,
  type FarayandLevelId,
  type FarayandSubject,
} from './types';

/** ساختن شناسهٔ یک رکورد */
export function makeId(prefix = 'ev'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

/** Kabab year key مثل «1404-1405» — هم‌رفتار با Farayand */
export function yearKeyOf(value: string): string {
  return String(value || '')
    .replace(/[‌‍‎‏\s]+/g, '')
    .replace(/[–—−\/]/g, '-');
}

/** واحد دروس در فهرست (برای پیش‌نویس سریع) */
export function subjectsList(): FarayandSubject[] {
  return [...FARAYAND_SUBJECTS];
}

/** سطوح ارزیابی با برچسب فارسی */
export function levelsList() {
  return FARAYAND_LEVELS.map((l) => ({ ...l }));
}

/** سطح به چرای عدد (برای تحلیل روند) */
export function levelWeight(level: FarayandLevelId): number {
  return W[level] ?? 0;
}

/**
 * ارزیابی‌های یک دانش‌آموز در یک درس در طول سال
 * به‌ترتیب تاریخ
 */
export function evaluationsFor(
  evals: FarayandEvaluation[],
  studentId: string,
  subject: FarayandSubject,
): FarayandEvaluation[] {
  return evals
    .filter((e) => e.studentId === studentId && e.subject === subject)
    .sort((a, b) => (a.dateKey < b.dateKey ? -1 : a.dateKey > b.dateKey ? 1 : 0));
}

/** آخرین سطح ثبت‌شده برای یک دانش‌آموز در یک درس */
export function latestLevel(
  evals: FarayandEvaluation[],
  studentId: string,
  subject: FarayandSubject,
): FarayandLevelId | null {
  const list = evaluationsFor(evals, studentId, subject);
  return list.length ? list[list.length - 1].level : null;
}

/** سطح به زبان فارسی (برچسب کامل) */
export function levelLabel(level: FarayandLevelId): string {
  return FARAYAND_LEVELS.find((l) => l.id === level)?.label ?? level;
}

/** سطح کوتاه فارسی */
export function levelShort(level: FarayandLevelId): string {
  return FARAYAND_LEVELS.find((l) => l.id === level)?.short ?? level;
}

/** میان‌گین وزن سطوح یک دانش‌آموز بر همه دروس (برای تحلیل روند) */
export function studentTrendScore(evals: FarayandEvaluation[], studentId: string): number {
  const list = evals.filter((e) => e.studentId === studentId);
  if (!list.length) return 0;
  return list.reduce((s, e) => s + levelWeight(e.level), 0) / list.length;
}

/** دروس نیازمند توجه (پایین‌تر از «متوسط») — هشدار افت */
export function weakSubjects(evals: FarayandEvaluation[], studentId: string): FarayandSubject[] {
  return FARAYAND_SUBJECTS.filter((subj) => {
    const lvl = latestLevel(evals, studentId, subj);
    return lvl === 'pain' || lvl === 'zfi' || lvl === null;
  });
}

/**
 * فهرست دانش‌آموزان به تفکیک پایه
 * input: کلاس‌ها با دانش‌آموزان (همان ساختار فرایند ارزشیابی)
 */
export function rosterByGrade<T extends { grade?: string; students?: { id: string; name: string }[] }>(
  classes: T[],
): { grade: string; students: T['students'] }[] {
  const out: { grade: string; students: T['students'] }[] = [];
  for (const grade of FARAYAND_GRADES) {
    const students: T['students'] = [];
    for (const cls of classes) {
      if ((cls.grade || '').trim() !== grade) continue;
      for (const s of cls.students || []) students.push(s);
    }
    out.push({ grade, students });
  }
  return out;
}

/**
 * گزارش غیبت‌های طول سال تحصیلی
 * input: attendance map و سال تحصیلی
 * خروجی: برای هر دانش‌آموز تعداد/درصد غیبت و تاریخ‌ها
 */
export type AbsenceRow = {
  studentId: string;
  studentName: string;
  classId: string;
  absentDays: number;
  lateDays: number;
  totalDays: number;
  absentPercent: number;
  absenceDates: string[];
};

export function absenceReport(
  attendance: Record<string, Record<string, Record<string, FarayandAttendStatus>>>,
  classes: { id: string; name: string; students: { id: string; name: string }[] }[],
  academicYear: string,
): AbsenceRow[] {
  const rows: AbsenceRow[] = [];
  const studentMap = new Map<string, { name: string; classId: string }>();
  for (const cls of classes) {
    for (const s of cls.students) studentMap.set(s.id, { name: s.name, classId: cls.id });
  }
  for (const [studentId, meta] of studentMap) {
    let absent = 0,
      late = 0,
      total = 0;
    const absenceDates: string[] = [];
    for (const [dateKey, day] of Object.entries(attendance)) {
      const classRecs = day || {};
      const rec = classRecs[meta.classId];
      if (!rec) continue;
      const status = rec[studentId];
      if (!status) continue;
      total++;
      if (status === 'absent') {
        absent++;
        absenceDates.push(dateKey);
      } else if (status === 'late') {
        late++;
      }
    }
    rows.push({
      studentId,
      studentName: meta.name,
      classId: meta.classId,
      absentDays: absent,
      lateDays: late,
      totalDays: total,
      absentPercent: total ? Math.round((absent / total) * 100) : 0,
      absenceDates: absenceDates.filter(Boolean),
    });
  }
  return rows.sort((a, b) => b.absentDays - a.absentDays);
}

/** متن گزارش غیبت (HTML قابل چاپ) */
export function absenceReportHtml(
  rows: AbsenceRow[],
  academicYear: string,
  schoolName: string,
): string {
  const rowsHtml = rows
    .map(
      (r) => `
    <tr>
      <td>${r.studentName}</td>
      <td>${r.absentDays}</td>
      <td>${r.lateDays}</td>
      <td>${r.totalDays}</td>
      <td>${r.absentPercent}%</td>
    </tr>`,
    )
    .join('');
  return `<!DOCTYPE html>
<html lang="fa" dir="rtl"><head><meta charset="utf-8"><title>گزارش غیبت‌های سال تحصیلی</title>
<style>
  body{font-family:Vazirmatn,Tahoma,sans-serif;padding:24px;color:#111}
  h1{font-size:20px}h2{font-size:14px;color:#555}
  table{width:100%;border-collapse:collapse;margin-top:12px}
  th,td{border:1px solid #bbb;padding:8px;font-size:13px;text-align:center}
  th{background:#f1f5f9}
  @media print{body{padding:0}}
</style></head><body>
<h1>گزارش غیبت‌های طول سال تحصیلی</h1>
<h2>مدرسه: ${schoolName || '—'} | سال تحصیلی: ${academicYear || '—'}</h2>
<table><thead><tr><th>نام دانش‌آموز</th><th>غیبت</th><th>تأخیر</th><th>تعداد روز</th><th>درصد غیبت</th></tr></thead>
<tbody>${rowsHtml}</tbody></table>
</body></html>`;
}

/**
 * گزارش‌های ده‌گانه Farayand:
 * ۱) کارنامه ماهانه، ۲) کارنامه نیمسال، ۳) کارنامه نهایی A4،
 * ۴) گزارش درسی، ۵) گزارش مستمر، ۶) گزارش فرایند ارزشیابی،
 * ۷) گزارش یک‌صفحه‌ای والدین، ۸) گزارش پوشه portfolio،
 * ۹) گزارش کلاس با تفکیک پایه، ۱۰) گزارش غیبت سالانه.
 */
export type FarayandReportKind =
  | 'card_monthly'
  | 'card_midterm'
  | 'card_final_a4'
  | 'report_subject'
  | 'report_continuous'
  | 'report_process'
  | 'report_parent_one'
  | 'report_portfolio'
  | 'report_class_grades'
  | 'report_absence';

export const FARAYAND_REPORTS: { kind: FarayandReportKind; label: string; icon: string }[] = [
  { kind: 'card_monthly', label: 'کارنامهٔ ماهانه', icon: 'calendar-outline' },
  { kind: 'card_midterm', label: 'کارنامهٔ نیمسال', icon: 'albums-outline' },
  { kind: 'card_final_a4', label: 'کارنامهٔ نهایی A4', icon: 'document-text-outline' },
  { kind: 'report_subject', label: 'گزارش درسی', icon: 'book-outline' },
  { kind: 'report_continuous', label: 'گزارش مستمر', icon: 'pulse-outline' },
  { kind: 'report_process', label: 'گزارش فرایند ارزشیابی (روند یادگیری)', icon: 'trending-up-outline' },
  { kind: 'report_parent_one', label: 'گزارش یک‌صفحه‌ای والدین', icon: 'people-outline' },
  { kind: 'report_portfolio', label: 'گزارش پوشه (portfolio)', icon: 'folder-open-outline' },
  { kind: 'report_class_grades', label: 'گزارش کلاس به تفکیک پایه', icon: 'grid-outline' },
  { kind: 'report_absence', label: 'گزارش غیبت سالانه', icon: 'close-circle-outline' },
];

/** متن کارنامه توصیفی یک دانش‌آموز (A4) */
export function reportCardText(
  studentName: string,
  classGrade: string,
  evals: FarayandEvaluation[],
  year: string,
  includeNotes = true,
): string {
  const lines: string[] = [
    `کارنامهٔ ارزشیابی توصیفی`,
    `دانش‌آموز: ${studentName} — پایه: ${classGrade || '—'} — سال تحصیلی: ${year || '—'}`,
    '',
  ];
  for (const subj of FARAYAND_SUBJECTS) {
    const list = evaluationsFor(evals, studentName, subj);
    const lvl = list.length ? list[list.length - 1].level : null;
    lines.push(`${subj}: ${lvl ? levelLabel(lvl) : '—'}`);
    if (includeNotes && list.length) {
      const fb = list[list.length - 1].feedback;
      if (fb) lines.push(`  └ ${fb}`);
    }
  }
  return lines.join('\n');
}

/** متن گزارش یک‌صفحه‌ای والدین */
export function parentOnePageText(
  studentName: string,
  classGrade: string,
  evals: FarayandEvaluation[],
  year: string,
): string {
  const lines = [`گزارش یک‌صفحه‌ای برای خانواده`, `${studentName} — ${classGrade} — ${year}`, ''];
  for (const subj of FARAYAND_SUBJECTS) {
    const lvl = latestLevel(evals, studentName, subj);
    lines.push(`${subj}: ${lvl ? levelLabel(lvl) : '—'}`);
  }
  const trend = studentTrendScore(evals, studentName);
  lines.push('', `میانگین روند: ${trend.toFixed(1)}/${FARAYAND_LEVELS.length}`);
  const weak = weakSubjects(evals, studentName);
  if (weak.length) lines.push(`دروس نیازمند پیگیری: ${weak.join('، ')}`);
  return lines.join('\n');
}

/** متن گزارش تحلیل روند یادگیری */
export function processReportText(
  students: { id: string; name: string; grade?: string }[],
  evals: FarayandEvaluation[],
  year: string,
): string {
  const lines = [`گزارش تحلیل روند یادگیری — سال تحصیلی ${year}`, ''];
  const ranked = students
    .map((s) => ({ name: s.name, grade: s.grade, score: studentTrendScore(evals, s.id) }))
    .sort((a, b) => b.score - a.score);
  for (const r of ranked) {
    lines.push(`${r.name} (${r.grade || '—'}): ${r.score.toFixed(1)}/${FARAYAND_LEVELS.length}`);
  }
  return lines.join('\n');
}

/** فهرست بازخورد قابل انتخاب (بانک) */
export function feedbackFor(
  templates: FarayandFeedbackTemplate[],
  subject: FarayandSubject,
  level: FarayandLevelId,
): FarayandFeedbackTemplate[] {
  return templates.filter((t) => t.subject === subject && t.level === level);
}

/** ثبت یک ارزیابی جدید (stateless — پذیر و خروجی می‌دهد) */
export function createEvaluation(
  input: Omit<FarayandEvaluation, 'id'>,
): FarayandEvaluation {
  return { ...input, id: makeId('ev') };
}

/** ساخت یک قالب بازخورد */
export function createFeedbackTemplate(
  subject: FarayandSubject,
  level: FarayandLevelId,
  text: string,
): FarayandFeedbackTemplate {
  return { id: makeId('fb'), subject, level, text, createdAt: new Date().toISOString().slice(0, 10) };
}

/** ساخت یک طرح عمل */
export function createActionPlan(
  studentId: string,
  studentName: string,
  classId: string,
  text: string,
  subject?: FarayandSubject,
): FarayandActionPlan {
  return { id: makeId('ap'), studentId, studentName, classId, subject, text, status: 'open', createdAt: new Date().toISOString().slice(0, 10) };
}
