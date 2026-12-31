/**
 * فرایند ارزشیابی — دستیار هوشمند معلم
 * طراحی و توسعه: حمید عزیزی
 * © ۱۴۰۵ — کلیه حقوق محفوظ است.
 */
import { Platform } from 'react-native';

/**
 * مسیر توزیع برنامه — نسخهٔ مستقیم (به‌روزرسانی از میزبان رسمی).
 *
 * `direct` → نسخهٔ مستقیم/وب؛ به‌روزرسانی از سایت رسمی مجاز است.
 * این مقدار برای انتشار مستقیم استفاده می‌شود.
 */
export const DISTRIBUTION: 'direct' = 'direct';

/**
 * آیا این نسخه از فروشگاه نصب می‌شود؟ (نسخهٔ مستقیم है، نه فروشگاه)
 * روی وب همیشه «نه» است؛ نسخهٔ وب از همان میزبان به‌روز می‌شود.
 */
export const IS_STORE_APP_BUILD = false;
export const IS_STORE_BUILD = IS_STORE_APP_BUILD;

/** نام فروشگاه هدف (برای نمایش به کاربر) */
export const STORE_NAME = '';

/** صفحهٔ برنامه در فروشگاه — در نسخهٔ مستقیم نمی‌آید */
export const STORE_APP_URL = '';

/** بستهٔ برنامه */
export const ANDROID_PACKAGE = 'ir.farayand.evaluation';
