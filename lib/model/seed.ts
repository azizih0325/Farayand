/**
 * فرایند ارزشیابی — دستیار هوشمند معلم
 * طراحی و توسعه: حمید عزیزی
 * © ۱۴۰۵ — کلیه حقوق محفوظ است.
 */
/* ------------------------------------------------------------------ *
 * دادهٔ نمونه (فقط برای نصب تازه) — منطق مهاجرت در migrate.ts است
 * ------------------------------------------------------------------ */
import { uid } from './ids';
import { todayKeyJ, tomorrowKeyJ, shiftKey } from '../persian';
import type { DataShape, Student } from './types';

// ---------- Seed ----------
export function seed(): DataShape {
  const YEAR = '1405-1406';
  const mkStudents = (rows: [string, string][], bdFirst = false): Student[] => rows.map(([name, parentPhone], i) => ({ id: uid(), name, parentPhone, ...(bdFirst && i === 0 ? { birthDate: bd(1390) } : {}) }));
  const TODAY = todayKeyJ();
  const TOMORROW = tomorrowKeyJ();
  const [, TM, TD] = TODAY.split('-');       // ماه و روزِ امروز برای تولد نمونه
  const bd = (year: number) => `${year}-${TM}-${TD}`;
  const shift = (n: number) => shiftKey(TODAY, n);
  const data: DataShape = {
    classes: [
      { id: 'c1', name: '۴ٰ١ الف', grade: 'چهارم', students: mkStudents([['علی رضایی','09120000001'],['محمد احمدی','09120000002'],['رضا کریمی','09120000003'],['امیر حسینی','09120000004'],['سعید مرادی','09120000005'],['مهدی نوری','09120000006'],['حسین رجبی','09120000007'],['ابوالفضل زارع','09120000008']], true) },
      { id: 'c2', name: '۵ٰ٢ ب', grade: 'پنجم', students: mkStudents([['یوسف سلیمی','09120000011'],['طاها موسوی','09120000012'],['آرمین دادی','09120000013'],['سام نجفی','09120000014'],['بنیامین راد','09120000015'],['کیان اسدی','09120000016']]) },
      { id: 'c3', name: '۴ٰ١ ب', grade: 'چهارم', students: mkStudents([['محمدجواد فرهادی','09120000021'],['علیرضا قاسمی','09120000022'],['دانیال حیدری','09120000023'],['پارسا شریفی','09120000024'],['متین عباسی','09120000025']]) },
    ],
    attendance: {},
    academicYears: ['1403-1404', '1404-1405', '1405-1406', '1406-1407'],
    academicYear: YEAR,
    schedulePeriods: {},
    teacherSchedule: [],
    teacherSchedulePeriods: 6,
    schedule: [
      { id: uid(), day: 0, period: 1, subject: 'ریاضی', className: '۴ٰ١ الف', room: '۱۰۲', teacher: 'حمید عزیزی', year: YEAR },
      { id: uid(), day: 0, period: 2, subject: 'علوم', className: '۵ٰ٢ ب', room: '۱۰۳', teacher: 'حمید عزیزی', year: YEAR },
      { id: uid(), day: 0, period: 3, subject: 'فارسی', className: '۴ٰ١ ب', room: '۲۰۱', teacher: 'حمید عزیزی', year: YEAR },
      { id: uid(), day: 1, period: 1, subject: 'قرآن', className: '۴ٰ١ الف', room: '۱۰۲', teacher: '', year: YEAR },
      { id: uid(), day: 1, period: 2, subject: 'مطالعات اجتماعی', className: '۴ٰ١ ب', room: '۲۰۱', teacher: '', year: YEAR },
      { id: uid(), day: 2, period: 1, subject: 'انشا', className: '۵ٰ٢ ب', room: '۱۰۳', teacher: 'حمید عزیزی', year: YEAR },
      { id: uid(), day: 2, period: 2, subject: 'تربیت بدنی', className: '۴ٰ١ الف', room: 'سالن', teacher: '', year: YEAR },
      { id: uid(), day: 3, period: 1, subject: 'هدیه‌های آسمان', className: '۴ٰ١ ب', room: '۲۰۱', teacher: '', year: YEAR },
    ],
    exams: [
      { id: uid(), subject: 'ریاضی', className: '۴ٰ١ الف', date: TODAY, time: '10:00', type: 'مستمر', done: false },
      { id: uid(), subject: 'علوم', className: '۵ٰ٢ ب', date: TOMORROW, time: '08:00', type: 'مستمر', done: false },
      { id: uid(), subject: 'فارسی', className: '۴ٰ١ ب', date: shift(4), time: '11:00', type: 'پایانی', done: false },
    ],
    meetings: [
      { id: uid(), parent: 'خانواده رضایی', student: 'علی رضایی', className: '۴ٰ١ الف', scope: 'student', date: '1405-09-18', time: '11:00', topic: 'پیشرفت تحصیلی', done: false },
    ],
    events: [
      { id: 'ev1', dateKey: TODAY, title: 'بررسی تکالیف کلاس ۷ٰ١ الف', type: 'event', time: '10:00' },
      { id: 'ev2', dateKey: TODAY, title: 'آماده‌سازی طرح درس فردا', type: 'event', time: '08:30' },
      { id: 'ev3', dateKey: TODAY, title: 'یادآوری ثبت حضور و غیاب امروز', type: 'alarm', time: '12:30' },
      { id: 'ev4', dateKey: TOMORROW, title: 'جلسهٔ اولیا و مربیان کلاس ۷ٰ٢ ب', type: 'event', time: '09:30' },
      { id: 'ev5', dateKey: TOMORROW, title: 'تحویل کاربرگ ریاضی', type: 'event', time: '17:00' },
      { id: 'ev6', dateKey: shift(3), title: 'مسابقهٔ قرآن و عترت', type: 'event', time: '09:00' },
    ],
    sms: [
      { id: uid(), title: 'غیبت دانش‌آموز', body: 'اولیای محترم، فرزند شما امروز در مدرسه غایب بود. لطفاً نسبت به پیگیری اقدام فرمایید. کار معلم' },
      { id: uid(), title: 'تأخیر در ورود', body: 'اولیای محترم، فرزند شما امروز با تأخیر وارد مدرسه شد. خواهشمند است در خصوص حضور به‌موقع همکاری فرمایید. کار معلم' },
      { id: uid(), title: 'دعوت جلسه اولیا', body: 'اولیای محترم، جهت شرکت در جلسه اولیا و مربیان دعوت می‌شوید.' },
      { id: uid(), title: 'تبریک موفقیت', body: 'کسب رتبه برتر فرزند عزیزتان را تبریک می‌گوییم.' },
    ],
    documents: [],
    calendarSettings: { mode: 'jalali', weekStart: 'saturday', showOccasions: true, persianDigits: true, alarmVibrate: true, alarmSound: true, dailyReminders: true },
    grades: [],
    homework: [],
    portfolio: [],
    lessonPlans: [],
    questions: [],
    teacherExams: [],
    plans: [
      { id: uid(), title: 'آماده‌سازی طرح درس هفتهٔ بعد', note: 'دستورکار: بررسی نتایج آزمون‌های مستمر و مباحث نیازمند تقویت', priority: 'high', status: 'doing', startDate: TODAY, dueDate: TOMORROW, rating: 0 },
      { id: uid(), title: 'تهیهٔ گزارش ماهانهٔ حضور و غیاب', priority: 'medium', status: 'todo', startDate: TOMORROW, dueDate: shift(5), rating: 0 },
    ],
    hiddenLibraryIds: [],
    // --- فرایند ارزشیابی Farayand (امکانات و تنظیمات Farayand 3.3.8) ---
    farayandEvaluations: [],
    farayandFeedbackTemplates: [],
    farayandActionPlans: [],
    farayandGeneral: { schoolName: '', academicYear: '1405-1406', descriptiveEnabled: true, continuousEnabled: true },
    farayandReportCard: {
      title: 'کارنامهٔ ارزشیابی توصیفی',
      teacherName: 'حمید عزیزی',
      includeNotes: true,
      a4: true,
      margin: 12,
      showLevelColumn: true,
      subjectOrder: ['ریاضی', 'قرآن', 'علوم تجربی', 'فارسی', 'انشا', 'هدیه‌های آسمان', 'مطالعات اجتماعی', 'تفکر و سبک زندگی', 'کار و فناوری', 'هنر', 'تربیت بدنی'],
    },
    farayandAppearance: { themeId: 'aurora', fontFamily: 'vazirmatn', density: 'comfortable', radius: 12, darkMode: 'auto' },
    farayandSecurity: { pinEnabled: false, biometricEnabled: false, biometricForDeleteYear: true },
    profile: { school: '', teacherName: 'حمید عزیزی', level: 'ابتدایی', gender: 'male', avatarId: 'male-happy', degreeLevel: 'کارشناسی ارشد', degreeField: 'مدیریت آموزشی', degreeOrientation: '', officialYears: '', phone: '' },
  };
  // شناسنامهٔ دادهٔ نمونه — «حذف داده‌های نمونه» فقط همین‌ها را پاک می‌کند
  // تا دانش‌آموزان/محتوایی که معلم بعداً اضافه کرده از بین نرود.
  const ids = (arr?: { id: string }[]) => (arr || []).map((x) => String(x.id));
  data.sampleIds = {
    classes: ids(data.classes),
    students: data.classes.flatMap((c) => ids(c.students)),
    schedule: ids(data.schedule),
    exams: ids(data.exams),
    meetings: ids(data.meetings),
    events: ids(data.events),
    documents: ids(data.documents),
    sms: ids(data.sms),
    plans: ids(data.plans),
  };
  return data;
}

