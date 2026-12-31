/**
 * فرایند ارزشیابی — دستیار هوشمند معلم
 * طراحی و توسعه: حمید عزیزی
 * © ۱۴۰۵ — کلیه حقوق محفوظ است.
 */
/**
 * پیوندهای رسمی «معلمانه‌ها» — «مرجع واحد» نشانی شبکه‌های اجتماعی.
 * هر جای برنامه (پیوندها، تنظیمات، اشتراک‌گذاری) از همین‌جا خوانده می‌شود
 * تا نشانی‌ها یک‌جا به‌روزرسانی شوند و پارامترهای ردیابی در نشانی نمانَد.
 */

export type SocialLink = {
  /** شناسهٔ پایدار (برای کلید فهرست) */
  id: 'instagram' | 'telegram' | 'rubika';
  /** نام کانال — همان‌طور که کاربر می‌بیند */
  title: string;
  /** شناسهٔ کاربری در شبکهٔ اجتماعی */
  handle: string;
  /** نشانی کامل و تمیز */
  url: string;
  /** رنگ رسمی شبکهٔ اجتماعی */
  color: string;
  /** نام آیکون Ionicons */
  icon: string;
};

export const INSTAGRAM_URL = 'https://www.instagram.com/barnameh0325';
export const TELEGRAM_URL = 'https://t.me/farayand_edu';
export const RUBIKA_URL = 'https://rubika.ir/page/barnameh0325';

export const SOCIAL_LINKS: SocialLink[] = [
  {
    id: 'instagram',
    title: 'اینستاگرام',
    handle: 'barnameh0325',
    url: INSTAGRAM_URL,
    color: '#E1306C',
    icon: 'logo-instagram',
  },
  {
    id: 'telegram',
    title: 'تلگرام معلمانه‌ها',
    handle: 'farayand_edu',
    url: TELEGRAM_URL,
    color: '#229ED9',
    icon: 'paper-plane',
  },
  {
    id: 'rubika',
    title: 'روبیکا',
    handle: 'barnameh0325',
    url: RUBIKA_URL,
    color: '#FF4569',
    icon: 'chatbubble-ellipses',
  },
];

/** نشانی ایمیل رسمی پدیدآورنده */
export const CONTACT_EMAIL = 'hamidazizi@gmail.com';
/** صفحهٔ پژوهشی پدیدآورنده در سیویلیکا */
export const CIVILICA_URL = 'https://civilica.com/p/78040/';

export type ContactLink = {
  id: 'instagram' | 'telegram' | 'rubika' | 'email' | 'civilica';
  title: string;
  subtitle: string;
  url: string;
  color: string;
  icon: string;
};

/** همهٔ راه‌های ارتباطی — «مرجع واحد» برای صفحهٔ «درباره ما» */
export const CONTACT_LINKS: ContactLink[] = [
  ...SOCIAL_LINKS.map((s) => ({ id: s.id, title: s.title, subtitle: `@${s.handle}`, url: s.url, color: s.color, icon: s.icon })),
  { id: 'email', title: 'ایمیل', subtitle: CONTACT_EMAIL, url: `mailto:${CONTACT_EMAIL}`, color: '#4F7B7E', icon: 'mail-outline' },
  { id: 'civilica', title: 'سیویلیکا', subtitle: 'civilica.com/p/78040', url: CIVILICA_URL, color: '#2E5AAC', icon: 'school-outline' },
];
