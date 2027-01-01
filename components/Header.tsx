import React from 'react';
import { View, Pressable, StatusBar, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '../lib/icons';
import { T, useTheme, Row } from './ui';
import { useNav } from '../lib/nav';
import { useTourTarget } from './tour/registry';
import { R, primaryGradient } from '../lib/theme';

/**
 * سربرگ همهٔ صفحه‌ها.
 *
 * چیدمان بر پایهٔ RTL است: در `Row` (که `row-reverse` دارد) فرزند اول در **راست** می‌نشیند.
 * در **همهٔ صفحه‌ها** همبرگری در لبهٔ راست می‌ماند:
 *  • صفحه‌های بدون بازگشت (خانه، کلاس‌ها، ابزارها، دستیار، بیشتر):
 *      [همبرگری راست] — عنوان — [اعلان‌ها/جست‌وجو در چپ]
 *  • صفحه‌های داخلی (دارای بازگشت):
 *      [همبرگری راست] — [عنوان] — [اعلان‌ها/جست‌وجو/بازگشت در چپ]
 * (به‌دستور کاربر: همبرگری در **همهٔ صفحه‌ها** سمت راست است — از جمله «بیشتر» و مقاله‌های داخلی.)
 *
 * دکمهٔ علامت سؤال (راهنما) کامل حذف شده است؛ props `help`/`helpLabel` فقط برای سازگاری
 * با فراخوانی‌های موجود نگه داشته شده‌اند و هیچ دکمه‌ای رندر نمی‌کنند.
 */
export function Header({ title, subtitle, onBack, right, hideSearch, menuRight }: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: React.ReactNode;
  /** برای سازگاری با فراخوانی‌های موجود؛ دکمهٔ علامت سؤال کامل حذف شده است */
  help?: string;
  hideSearch?: boolean;
  helpLabel?: string;
  /** سازگاری با فراخوانی‌های موجود — همبرگری الان در همهٔ صفحه‌ها راست است */
  menuRight?: boolean;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const compact = width < 390;
  const actionSize = compact ? 40 : 46;
  const nav = useNav();
  const tSearch = useTourTarget('search');
  const tMenu = useTourTarget('menu');

  const menuButton = nav?.openMenu ? (
    <Pressable
      ref={tMenu as any}
      onPress={nav.openMenu}
      hitSlop={16}
      accessibilityRole="button"
      accessibilityLabel="باز کردن منو"
      style={{ width: actionSize, height: actionSize, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)' }}
    >
      <Ionicons name="menu" size={compact ? 22 : 25} color="#fff" />
    </Pressable>
  ) : null;

  const searchButton = nav?.openSearch && !hideSearch ? (
    <Pressable
      ref={tSearch as any}
      onPress={nav.openSearch}
      hitSlop={16}
      accessibilityRole="button"
      accessibilityLabel="جست‌وجوی سراسری"
      style={{ width: actionSize, height: actionSize, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)' }}
    >
      <Ionicons name="search" size={compact ? 21 : 24} color="#fff" />
    </Pressable>
  ) : null;

  /**
   * دکمهٔ «خانه» — به‌دستور کاربر: فقط در صفحه‌های داخلی (همان‌هایی که دکمهٔ بازگشت
   * دارند) بالای سربرگ می‌آید و به تب «خانه» برمی‌گرداند. در چهار صفحهٔ اصلی
   * (خانه، کلاس‌ها، ابزارها، دستیار) نمایش داده نمی‌شود.
   */
  const homeButton = onBack && nav?.goTab ? (
    <Pressable
      onPress={() => nav.goTab(0)}
      hitSlop={12}
      accessibilityRole="button"
      accessibilityLabel="رفتن به خانه"
      style={{ width: 40, height: 40, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.20)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)' }}
    >
      <Ionicons name="home-outline" size={20} color="#fff" />
    </Pressable>
  ) : null;

  const backButton = onBack ? (
    <Pressable
      onPress={onBack}
      hitSlop={12}
      accessibilityRole="button"
      accessibilityLabel="بازگشت"
      style={{ width: 40, height: 40, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.20)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)' }}
    >
      <Ionicons name="chevron-forward" size={22} color="#fff" />
    </Pressable>
  ) : null;

  /** صفحه‌های داخلی (دارای بازگشت): دکمهٔ بازگشت در سمت چپ می‌نشیند؛ منو همیشه راست است */
  const innerPage = !!onBack;
  const titleBlock = (
    <View style={{ flex: 1, minWidth: 0, alignItems: 'center' }}>
      <T size={compact ? 18 : 22} weight="800" color="#fff" numberOfLines={1} accessibilityRole="header" {...({ "aria-level": 1 } as any)} style={{ lineHeight: compact ? 28 : 34 }}>{title}</T>
      {/* زیرعنوان در گوشی‌های باریک (۳۲۰–۳۹۰) نباید نصفه بریده شود */}
      {subtitle ? <T size={12.5} color="#F1FAF9" numberOfLines={2} style={{ marginTop: 1, lineHeight: 17 }}>{subtitle}</T> : null}
    </View>
  );

  return (
    <LinearGradient
      colors={primaryGradient(theme)}
      start={{ x: 1, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={{ paddingTop: insets.top + 10, paddingBottom: 18, paddingHorizontal: 18, borderBottomLeftRadius: R.xl, borderBottomRightRadius: R.xl, overflow: 'hidden' }}
    >
      <StatusBar barStyle="light-content" />
      {/* لکه‌های نورانی پس‌زمینه */}
      <View style={{ position: 'absolute', top: -60, left: -40, width: 190, height: 190, borderRadius: 95, backgroundColor: 'rgba(255,255,255,0.10)' }} />
      <View style={{ position: 'absolute', bottom: -80, right: -50, width: 170, height: 170, borderRadius: 85, backgroundColor: 'rgba(255,255,255,0.07)' }} />

      <View style={{ width: '100%', maxWidth: 820, alignSelf: 'center' }}>
      {innerPage ? (
        /* صفحه‌های داخلی: همبرگری همچنان راست‌ترین است؛ بازگشت در سمت چپ می‌نشیند. */
        <Row style={{ justifyContent: 'space-between' }} gap={compact ? 6 : 10}>
          {menuButton}
          {titleBlock}
          <Row gap={compact ? 6 : 10}>
            {right}
            {searchButton}
            {homeButton}
            {backButton}
          </Row>
        </Row>
      ) : (
        /* صفحه‌های اصلی (خانه، کلاس‌ها، ابزارها، دستیار، بیشتر):
           همبرگری در لبهٔ راست، عنوان وسط، اعلان‌ها/جست‌وجو در چپ. */
        <Row style={{ justifyContent: 'space-between' }} gap={compact ? 6 : 10}>
          {menuButton}
          {titleBlock}
          <Row gap={compact ? 6 : 10}>
            {right}
            {searchButton}
          </Row>
        </Row>
      )}
      </View>
    </LinearGradient>
  );
}
