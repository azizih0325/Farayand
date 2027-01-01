/**
 * فرایند ارزشیابی — عکس پروفایل معلم
 * طراحی و توسعه: حمید عزیزی
 *
 * به‌دستور کاربر، مجموعهٔ عکس‌های آمادهٔ آواتار (ده پرترهٔ فلت در assets/) کامل حذف شد.
 * اکنون معلم **عکس خودش** را از گالری یا دوربین انتخاب می‌کند و همان به‌جای آواتار
 * در سربرگ منو، تنظیمات و پروفایل دیده می‌شود. تم‌های رنگی برنامه سر جای خودشان
 * هستند (lib/theme.ts → APP_THEMES) و دیگر به هیچ عکسی گره نخورده‌اند.
 *
 * نگه‌داری عکس:
 *  • وب    → data-URI فشرده (JPEG ≤ ۵۱۲px) در کلید جداگانهٔ حافظه؛ دادهٔ اصلی سنگین نمی‌شود
 *  • گوشی  → فایل واقعی در پوشهٔ اسناد برنامه + «نشانگر کوتاه» در داده
 *            (`photo:<id>.jpg`) و مسیر کامل در کلید جداگانه، تا پشتیبان اصلی سبک بماند.
 */
import { Platform } from 'react-native';
import { loadRaw, saveRaw, removeKey } from './storage';

export const PHOTO_REF_PREFIX = 'photo:';
const PHOTO_KEY_PREFIX = 'farayand.photo.v1.';
const PHOTO_DIR = 'photos';
/** بزرگ‌ترین بُعد عکس ذخیره‌شده (پیکسل) — برای آواتار گرد کافی است */
export const PHOTO_MAX_SIZE = 512;

export type PhotoPickResult =
  | { ok: true; ref: string }
  | { ok: false; reason: 'canceled' | 'denied' | 'empty' | 'storage' | 'failed'; message?: string };

function newPhotoId(): string {
  try {
    const c: any = (globalThis as any).crypto;
    if (c?.randomUUID) return c.randomUUID().replace(/-/g, '').slice(0, 16);
  } catch {}
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

/** آیا این مقدار یک عکس انتخابی کاربر است؟ */
export function isPhotoRef(v?: string | null): boolean {
  return !!v && v.startsWith(PHOTO_REF_PREFIX);
}

/** فشرده‌سازی و کوچک‌سازی عکس به JPEG ≤ ۵۱۲px و برگرداندن data-URI */
async function toCompactDataUri(uri: string): Promise<string> {
  if (uri.startsWith('data:')) return uri;
  if (Platform.OS === 'web') {
    const res = await fetch(uri);
    const blob = await res.blob();
    return await new Promise<string>((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(String(fr.result || ''));
      fr.onerror = () => reject(new Error('read-failed'));
      fr.readAsDataURL(blob);
    });
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const ImageManipulator: any = require('expo-image-manipulator');
    const shot = await ImageManipulator.manipulateAsync(uri, [{ resize: { width: PHOTO_MAX_SIZE } }], {
      compress: 0.7,
      format: ImageManipulator.SaveFormat?.JPEG ?? 'jpeg',
      base64: true,
    });
    if (shot?.base64) return `data:image/jpeg;base64,${shot.base64}`;
    if (shot?.uri) return shot.uri;
  } catch {
    /* اگر کوچک‌سازی نشد، فایل اصلی خوانده می‌شود */
  }
  const FS: any = await import('expo-file-system/legacy');
  const b64: string = await FS.readAsStringAsync(uri, { encoding: 'base64' });
  const mime = /\.png$/i.test(uri) ? 'image/png' : 'image/jpeg';
  return `data:${mime};base64,${b64}`;
}

/**
 * ذخیرهٔ عکس انتخابی و برگرداندن «ارجاع کوتاه» برای نگه‌داشتن در profile.photoRef.
 * در صورت شکست، خطا پرتاب می‌شود تا پیام روشن به کاربر نشان داده شود.
 */
export async function saveProfilePhoto(pickedUri: string): Promise<string> {
  const dataUri = await toCompactDataUri(pickedUri);
  if (!dataUri) throw new Error('empty');
  const id = newPhotoId();

  if (Platform.OS === 'web') {
    const stored = dataUri.startsWith('data:') ? dataUri : await (async () => {
      const res = await fetch(dataUri);
      const blob = await res.blob();
      return await new Promise<string>((resolve, reject) => {
        const fr = new FileReader();
        fr.onload = () => resolve(String(fr.result || ''));
        fr.onerror = () => reject(new Error('read-failed'));
        fr.readAsDataURL(blob);
      });
    })();
    const ok = await saveRaw(PHOTO_KEY_PREFIX + id, stored);
    if (!ok) throw new Error('storage-full');
    return PHOTO_REF_PREFIX + id;
  }

  try {
    const FS: any = await import('expo-file-system/legacy');
    const dir = `${FS.documentDirectory}${PHOTO_DIR}/`;
    const info = await FS.getInfoAsync(dir);
    if (!info.exists) await FS.makeDirectoryAsync(dir, { intermediates: true });
    if (dataUri.startsWith('data:')) {
      const base64 = dataUri.split(',')[1] || '';
      const path = `${dir}${id}.jpg`;
      await FS.writeAsStringAsync(path, base64, { encoding: 'base64' });
      await saveRaw(PHOTO_KEY_PREFIX + id, path);
      return PHOTO_REF_PREFIX + id;
    }
    const ext = (dataUri.match(/\.(\w{2,5})(?:\?|$)/)?.[1] || 'jpg').toLowerCase();
    const path = `${dir}${id}.${ext}`;
    await FS.copyAsync?.({ from: dataUri, to: path });
    await saveRaw(PHOTO_KEY_PREFIX + id, path);
    return PHOTO_REF_PREFIX + id;
  } catch (err) {
    const ok = await saveRaw(PHOTO_KEY_PREFIX + id, dataUri);
    if (!ok) throw err;
    return PHOTO_REF_PREFIX + id;
  }
}

/** ارجاع ذخیره‌شده را به منبع قابل نمایش تبدیل می‌کند (null = عکس در دسترس نیست) */
export async function resolvePhotoRef(ref?: string | null): Promise<string | null> {
  if (!ref) return null;
  if (ref.startsWith('data:') || ref.startsWith('blob:')) return ref;
  if (!isPhotoRef(ref)) return null;
  const id = ref.slice(PHOTO_REF_PREFIX.length);
  const stored = await loadRaw(PHOTO_KEY_PREFIX + id);
  if (!stored) return null;
  if (stored.startsWith('data:') || stored.startsWith('file:') || stored.startsWith('content:')) return stored;
  if (Platform.OS === 'web') return stored;
  try {
    const FS: any = await import('expo-file-system/legacy');
    const info = await FS.getInfoAsync(stored);
    return info.exists ? stored : null;
  } catch {
    return null;
  }
}

/** حذف عکس (هنگام برداشتن عکس یا جایگزینی آن) */
export async function deleteProfilePhoto(ref?: string | null): Promise<void> {
  if (!ref || !isPhotoRef(ref)) return;
  const id = ref.slice(PHOTO_REF_PREFIX.length);
  const stored = await loadRaw(PHOTO_KEY_PREFIX + id);
  if (stored && Platform.OS !== 'web' && !stored.startsWith('data:')) {
    try {
      const FS: any = await import('expo-file-system/legacy');
      await FS.deleteAsync(stored, { idempotent: true });
    } catch {}
  }
  await removeKey(PHOTO_KEY_PREFIX + id);
}

export type PhotoSource = 'gallery' | 'camera';

export const PHOTO_PERMISSION_MESSAGE =
  'اجازهٔ دسترسی به عکس‌ها/دوربین داده نشد. از تنظیمات دستگاه برای برنامه «فرایند ارزشیابی» اجازه بده.';

/**
 * انتخاب عکس از گالری یا گرفتن عکس با دوربین و ذخیرهٔ آن.
 * (وب: کتابخانهٔ عکس یا ورودی فایل مرورگر؛ گوشی: expo-image-picker)
 */
export async function pickProfilePhoto(source: PhotoSource = 'gallery'): Promise<PhotoPickResult> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const ImagePicker: any = require('expo-image-picker');
    if (Platform.OS !== 'web') {
      const perm = source === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync?.()
        : await ImagePicker.requestMediaLibraryPermissionsAsync?.();
      if (perm && perm.granted === false) {
        return { ok: false, reason: 'denied', message: PHOTO_PERMISSION_MESSAGE };
      }
    }
    const options = {
      mediaTypes: ImagePicker.MediaTypeOptions?.Images ?? ImagePicker.MediaType?.Images ?? 'images',
      allowsEditing: true,
      aspect: [1, 1] as [number, number],
      quality: 0.8,
      base64: false,
    };
    const res = source === 'camera'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
    if (res?.canceled) return { ok: false, reason: 'canceled' };
    const uri: string | undefined = res?.assets?.[0]?.uri;
    if (!uri) return { ok: false, reason: 'empty' };
    const ref = await saveProfilePhoto(uri);
    return { ok: true, ref };
  } catch (err: any) {
    const msg = String(err?.message || '');
    if (msg === 'storage-full') {
      return { ok: false, reason: 'storage', message: 'فضای ذخیره‌سازی کافی نیست؛ عکس ذخیره نشد.' };
    }
    return { ok: false, reason: 'failed', message: 'گرفتن/خواندن عکس ممکن نشد. دوباره تلاش کن.' };
  }
}
