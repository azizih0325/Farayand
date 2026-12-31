/**
 * فرایند ارزشیابی — دستیار هوشمند معلم
 * طراحی و توسعه: حمید عزیزی
 * © ۱۴۰۵ — کلیه حقوق محفوظ است.
 */
/* ------------------------------------------------------------------ *
 * طبقه‌بندی کتابخانهٔ آموزشی: پایه ← درس ← فصل/موضوع ← نوع محتوا
 * این فایل «اسکلت» ملی کتابخانه است؛ فایل‌های کتاب‌های درسی و
 * راهنمای معلم فقط از درگاه‌های رسمی منتشر می‌شوند و در این نسخه
 * پیوندشان به درگاه رسمی محدود است (بدون بازنشر غیرمجاز محتوای کتاب).
 *
 * برنامه صرفاً برای **مقطع ابتدایی** طراحی شده است؛ پایه‌ها و
 * این ساختار مختص مقطع ابتدایی است و درس‌های غیرابتدایی در آن وجود ندارد.
 * ------------------------------------------------------------------ */
export type Stage = 'ابتدایی';

export const STAGES: Stage[] = ['ابتدایی'];

export const GRADES_BY_STAGE: Record<Stage, string[]> = {
  'ابتدایی': ['اول', 'دوم', 'سوم', 'چهارم', 'پنجم', 'ششم'],
};

export const ALL_GRADES: string[] = STAGES.flatMap((s) => GRADES_BY_STAGE[s]);

export function stageOfGrade(grade: string): Stage | undefined {
  return STAGES.find((s) => GRADES_BY_STAGE[s].includes(grade));
}

/** تمام پایه‌ها ابتدایی هستند و ارزشیابی توصیفی است */
export function defaultGradeKind(_grade?: string): 'descriptive' {
  return 'descriptive';
}

/** فهرست کامل درس‌های رسمی مقطع ابتدایی */
export const SUBJECTS_BY_STAGE: Record<Stage, string[]> = {
  'ابتدایی': [
    'قرآن', 'فارسی', 'انشا', 'ریاضی', 'علوم تجربی', 'هدیه‌های آسمان',
    'مطالعات اجتماعی', 'تفکر و سبک زندگی', 'کار و فناوری', 'هنر', 'تربیت بدنی',
  ],
};

export function subjectsForGrade(grade?: string): string[] {
  const st = stageOfGrade(grade || '');
  return st ? SUBJECTS_BY_STAGE[st] : [...SUBJECTS_BY_STAGE['ابتدایی']];
}

export const RESOURCE_TYPES = [
  'کتاب درسی', 'راهنمای معلم', 'نمونه طرح درس', 'نمونه سؤال و آزمون',
  'کاربرگ قابل چاپ', 'فیلم و انیمیشن آموزشی', 'فایل صوتی', 'بازی آموزشی',
  'محتوای مناسبتی و فرهنگی', 'فعالیت پرورشی', 'اقدام‌پژوهی و تجربه موفق',
] as const;
export type ResourceType = (typeof RESOURCE_TYPES)[number];

export type ResourceItem = {
  id: string;
  title: string;
  grade: string;
  subject: string;
  topic: string;
  type: ResourceType;
  /** نام درگاه رسمی منتشرکننده — بدون بازنشر فایل کتاب درسی در برنامه */
  source: string;
  url: string;
};

/** نمونهٔ فرادادهٔ کتابخانه — درگاه رسمی به‌جای فایل کتاب */
export const SAMPLE_RESOURCES: ResourceItem[] = [
  { id: 'r1', title: 'شبکه رشد — بانک محتوای آموزشی درسی', grade: 'پنجم', subject: 'علوم تجربی', topic: 'همه موضوعات', type: 'فیلم و انیمیشن آموزشی', source: 'شبکه رشد', url: 'https://www.roshd.ir' },
  { id: 'r2', title: 'پایگاه کتاب‌های درسی وزارت آموزش و پرورش', grade: 'سوم', subject: 'ریاضی', topic: 'همه موضوعات', type: 'کتاب درسی', source: 'وزارت آموزش و پرورش', url: 'https://www.irtextbook.ir' },
  { id: 'r3', title: 'درگاه وزارت آموزش و پرورش', grade: 'اول', subject: 'فارسی', topic: 'همه موضوعات', type: 'راهنمای معلم', source: 'وزارت آموزش و پرورش', url: 'https://www.medu.ir' },
  { id: 'r4', title: 'شبکه رشد — محتوای آموزشی قرآن و هدیه‌های آسمان', grade: 'چهارم', subject: 'قرآن', topic: 'همه موضوعات', type: 'فیلم و انیمیشن آموزشی', source: 'شبکه رشد', url: 'https://www.roshd.ir' },
  { id: 'r5', title: 'پایگاه کتاب‌های درسی — علوم تجربی پایه‌های پایین', grade: 'دوم', subject: 'علوم تجربی', topic: 'همه موضوعات', type: 'کتاب درسی', source: 'وزارت آموزش و پرورش', url: 'https://www.irtextbook.ir' },
  { id: 'r6', title: 'درگاه آموزش و پرورش — ansha و نگارش پایه‌های بالا', grade: 'ششم', subject: 'فارسی', topic: 'همه موضوعات', type: 'راهنمای معلم', source: 'وزارت آموزش و پرورش', url: 'https://www.medu.ir' },
  { id: 'r7', title: 'شبکه رشد — محتوای آموزشی تفکر و سبک زندگی', grade: 'پنجم', subject: 'تفکر و سبک زندگی', topic: 'همه موضوعات', type: 'فیلم و انیمیشن آموزشی', source: 'شبکه رشد', url: 'https://www.roshd.ir' },
  { id: 'r8', title: 'پایگاه کتاب‌های درسی — مطالعات اجتماعی', grade: 'ششم', subject: 'مطالعات اجتماعی', topic: 'همه موضوعات', type: 'کتاب درسی', source: 'وزارت آموزش و پرورش', url: 'https://www.irtextbook.ir' },
  { id: 'r9', title: 'درگاه آموزش و پرورش — کار و فناوری و هنر', grade: 'چهارم', subject: 'کار و فناوری', topic: 'همه موضوعات', type: 'راهنمای معلم', source: 'وزارت آموزش و پرورش', url: 'https://www.medu.ir' },
  { id: 'r10', title: 'شبکه رشد — محتوای آموزشی تربیت بدنی', grade: 'پنجم', subject: 'تربیت بدنی', topic: 'همه موضوعات', type: 'فیلم و انیمیشن آموزشی', source: 'شبکه رشد', url: 'https://www.roshd.ir' },
  { id: 'r13', title: 'شبکه رشد — محتوای آموزشی انشا', grade: 'سوم', subject: 'انشا', topic: 'همه موضوعات', type: 'فیلم و انیمیشن آموزشی', source: 'شبکه رشد', url: 'https://www.roshd.ir' },
  { id: 'r14', title: 'پایگاه کتاب‌های درسی — هنر', grade: 'چهارم', subject: 'هنر', topic: 'همه موضوعات', type: 'کتاب درسی', source: 'وزارت آموزش و پرورش', url: 'https://www.irtextbook.ir' },
];

export type ResourceFilter = { grade?: string; subject?: string; topic?: string; type?: string; q?: string };

export function filterResources(list: ResourceItem[], f: ResourceFilter): ResourceItem[] {
  const q = (f.q || '').trim();
  return list.filter((r) =>
    (!f.grade || r.grade === f.grade) &&
    (!f.subject || r.subject === f.subject) &&
    (!f.topic || r.topic.includes(f.topic) || f.topic === 'همه موضوعات') &&
    (!f.type || r.type === f.type || f.type === 'همه انواع') &&
    (!q || `${r.title} ${r.subject} ${r.topic} ${r.type} ${r.source}`.includes(q)),
  );
}
