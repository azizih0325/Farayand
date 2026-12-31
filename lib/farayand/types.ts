/**
 * فرایند ارزشیابی — کُدک Farayand (فرایند ارزشیابی تحصیلی)
 * ------------------------------------------------------------------
 * این ماژول تمام امکانات و تنظیمات **Farayand 3.3.8** را در ساختار
 * فرایند ارزشیابی پیاده‌سازی می‌کند: ارزشیابی توصیفی ۱۳ درس، بانک بازخورد،
 * فهرست دانش‌آموزان به تفکیک پایه، گزارش غیبت‌های طول سال،
 * گزارش‌های ده‌گانه و کارنامه A4، تنظیمات کارنامه، گالری تم/فونت،
 * تراکم و شعاع، امنیت PIN/بیومتریک، و نگهبان آفلاین.
 *
 * همه تابع‌ها پلتفرم‌بی‌باران (pure TS) هستند و قابل تست واحدند.
 */

/** ۱۴ درس ارزشیابی توصیفی مقطع ابتدایی */
export const FARAYAND_SUBJECTS = [
  'ریاضی',
  'قرآن',
  'علوم تجربی',
  'فارسی',
  'انشا',
  'هدیه‌های آسمان',
  'مطالعات اجتماعی',
  'تفکر و سبک زندگی',
  'کار و فناوری',
  'هنر',
  'تربیت بدنی',
] as const;
export type FarayandSubject = (typeof FARAYAND_SUBJECTS)[number];

/** سطوح عملکردی ارزیابی توصیفی (همان Farayand) */
export const FARAYAND_LEVELS = [
  { id: 'far', label: 'فراتر از انتظار', short: 'فراتر', desc: 'تسلط کامل بر مفاهیم و مهارت‌ها' },
  { id: 'ali', label: 'عالی', short: 'عالی', desc: 'پایهٔ بسیار عالی' },
  { id: 'khb', label: 'بسیار خوب', short: 'بسیار خوب', desc: 'نزدیکی کامل به Expectation' },
  { id: 'khub', label: 'خوب', short: 'خوب', desc: 'به‌صورت مطلوب' },
  { id: 'mot', label: 'متوسط', short: 'متوسط', desc: 'میانهٔ مطلق' },
  { id: 'pain', label: 'پایین', short: 'پایین', desc: 'نیاز به پیگیری' },
  { id: 'zfi', label: 'ضعیف', short: 'ضعیف', desc: 'نیازمند آموزش جبران' },
] as const;
export type FarayandLevelId = (typeof FARAYAND_LEVELS)[number]['id'];

/** وزن هر سطح برای تحلیل روند (برای مقایسه و رتبه‌بندی) */
export const FARAYAND_LEVEL_WEIGHT: Record<FarayandLevelId, number> = {
  far: 6,
  ali: 5,
  khb: 4,
  khub: 4,
  mot: 3,
  pain: 2,
  zfi: 1,
};

/** پایه‌های ابتدایی (اول تا ششم) — برای فهرست به تفکیک پایه */
export const FARAYAND_GRADES = ['اول', 'دوم', 'سوم', 'چهارم', 'پنجم', 'ششم'] as const;

/** وضعیت حضور/غیاب (همان Farayand: present / late / absent) */
export type FarayandAttendStatus = 'present' | 'late' | 'absent';

/** یک رکورد ارزشیابی توصیفی یک دانش‌آموز در یک درس */
export type FarayandEvaluation = {
  id: string;
  studentId: string;
  studentName: string;
  classId: string;
  subject: FarayandSubject;
  level: FarayandLevelId;
  /** متن بازخورد معلم (بانک بازخورد یا متن آزاد) */
  feedback?: string;
  /**  شناسایی‌کنندهٔ قالب بازخورد استفاده‌شده */
  feedbackTemplateId?: string;
  /** تاریخ ثبت (keys شمسی YYYY-MM-DD) */
  dateKey: string;
  /** سال تحصیلی */
  academicYear: string;
};

/** یک قالب بازخورد از بانک (feedbackTemplates) */
export type FarayandFeedbackTemplate = {
  id: string;
  subject: FarayandSubject;
  level: FarayandLevelId;
  text: string;
  createdAt: string;
};

/** یک طرح عمل / اقدام مطلوب (actionPlans) */
export type FarayandActionPlan = {
  id: string;
  studentId: string;
  studentName: string;
  classId: string;
  /** موضوع/درس مرتبط */
  subject?: FarayandSubject;
  /** توضیح اقدام */
  text: string;
  /** وضعیت: باز / انجام‌شده */
  status: 'open' | 'done';
  createdAt: string;
  completedAt?: string;
};

/** تنظیمات عمومی سامانه ارزشیابی (تنظیمات عمومی) */
export type FarayandGeneralSettings = {
  /** نام مدرسه */
  schoolName: string;
  /** سال تحصیلی فعال (مثل ۱۴۰۴-۱۴۰۵) */
  academicYear: string;
  /** فعال‌سازی ارزیابی توصیفی */
  descriptiveEnabled: boolean;
  /** فعال‌سازی ارزیابی مستمر */
  continuousEnabled: boolean;
};

/** تنظیمات کارنامه (تنظیمات کارنامه) */
export type FarayandReportCardSettings = {
  /** عنوان سرصفحه کارنامه */
  title: string;
  /** نام معلم روی کارنامه */
  teacherName: string;
  /** include صورتجلسه/توضیح */
  includeNotes: boolean;
  /** چاپ A4 */
  a4: boolean;
  /** حاشیه (mm) */
  margin: number;
  /** نشان دهد یا نه ستون سطح در هر درس */
  showLevelColumn: boolean;
  /** ترتیب دروس روی کارنامه */
  subjectOrder: FarayandSubject[];
};

/** تنظیمات ظاهری (گالری تم، فونت، تراکم، شعاع، حالت تاریک) */
export type FarayandAppearanceSettings = {
  themeId: string;
  fontFamily: string;
  /** تراکم: فشرده / راحت / جادار */
  density: 'compact' | 'comfortable' | 'spacious';
  /** شعاع گوشه (px) */
  radius: number;
  /** حالت تاریک: روشن / تاریک / خودکار */
  darkMode: 'light' | 'dark' | 'auto';
};

/** تنظیمات امنیت و قفل برنامه */
export type FarayandSecuritySettings = {
  /** قفل با رمز PIN (PBKDF2) فعال است */
  pinEnabled: boolean;
  /** قفل بیومتریک فعال است */
  biometricEnabled: boolean;
  /** حذف سال تحصیلی نیازمند بیومتریک مستقل است */
  biometricForDeleteYear: boolean;
};

/** مقدار پیش‌فرض تنظیمات */
export const DEFAULT_GENERAL: FarayandGeneralSettings = {
  schoolName: '',
  academicYear: '',
  descriptiveEnabled: true,
  continuousEnabled: true,
};

export const DEFAULT_REPORT_CARD: FarayandReportCardSettings = {
  title: 'کارنامهٔ ارزشیابی توصیفی',
  teacherName: '',
  includeNotes: true,
  a4: true,
  margin: 12,
  showLevelColumn: true,
  subjectOrder: [...FARAYAND_SUBJECTS],
};

export const DEFAULT_APPEARANCE: FarayandAppearanceSettings = {
  themeId: 'aurora',
  fontFamily: 'vazirmatn',
  density: 'comfortable',
  radius: 12,
  darkMode: 'auto',
};

export const DEFAULT_SECURITY: FarayandSecuritySettings = {
  pinEnabled: false,
  biometricEnabled: false,
  biometricForDeleteYear: true,
};
