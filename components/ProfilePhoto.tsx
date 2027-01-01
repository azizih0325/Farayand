/**
 * فرایند ارزشیابی — نمایش و انتخاب عکس پروفایل معلم
 * طراحی و توسعه: حمید عزیزی
 *
 * به‌دستور کاربر، عکس‌های آمادهٔ آواتار حذف شدند و معلم عکس خودش را از گالری یا
 * دوربین انتخاب می‌کند. این فایل دو چیز می‌دهد:
 *   • `useProfilePhoto()` → ارجاع ذخیره‌شده (profile.photoRef) را به منبع قابل نمایش تبدیل می‌کند
 *   • `<ProfilePhoto />` → همان عکس را گرد نشان می‌دهد؛ اگر عکسی نبود، آیکون کاربر
 */
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '../lib/icons';
import { resolvePhotoRef } from '../lib/avatars';

/** ارجاع عکس → نشانی قابل نمایش (null = عکسی ثبت نشده یا در دسترس نیست) */
export function useProfilePhoto(ref?: string | null): string | null {
  const [uri, setUri] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    if (!ref) { setUri(null); return () => { alive = false; }; }
    resolvePhotoRef(ref)
      .then((u) => { if (alive) setUri(u); })
      .catch(() => { if (alive) setUri(null); });
    return () => { alive = false; };
  }, [ref]);
  return uri;
}

export function ProfilePhoto({
  photoRef,
  size = 64,
  radius,
  color = '#fff',
  background = 'rgba(255,255,255,0.2)',
  borderColor = 'rgba(255,255,255,0.45)',
  accessibilityLabel = 'عکس پروفایل',
}: {
  photoRef?: string | null;
  size?: number;
  radius?: number;
  color?: string;
  background?: string;
  borderColor?: string;
  accessibilityLabel?: string;
}) {
  const uri = useProfilePhoto(photoRef);
  const corner = radius ?? Math.round(size / 2.3);
  if (uri) {
    return (
      <Image
        source={{ uri }}
        style={{ width: size, height: size, borderRadius: corner, borderWidth: 2, borderColor }}
        contentFit="cover"
        transition={200}
        accessibilityLabel={accessibilityLabel}
      />
    );
  }
  return (
    <View
      accessibilityLabel={accessibilityLabel}
      style={{ width: size, height: size, borderRadius: corner, borderWidth: 2, borderColor, backgroundColor: background, alignItems: 'center', justifyContent: 'center' }}
    >
      <Ionicons name="person" size={Math.round(size * 0.52)} color={color} />
    </View>
  );
}
