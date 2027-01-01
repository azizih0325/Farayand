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
 *  • صفحهٔ خانه و تب‌های اصلی (بدون بازگشت) : [همبرگری در لبهٔ راست] — عنوان — [اعلان‌ها/جست‌وجو در چپ]
 *    (کلاس‌ها، ابزارها، دستیار، بیشتر هم بدون بازگشت‌اند → همبرگری راست می‌ماند)
 *  • صفحه‌های داخلی (دارای بازگشت)          : [بازگشت در راست] — عنوان — [منو/اعلان‌ها/جست‌وجو در چپ]
 * یعنی دکمهٔ همبرگری فقط در خانه سمت راست است و در سایر صفحه‌ها به جای قبلی خود (سمت چپ) برمی‌گردد.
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
  /** فقط صفحهٔ خانه: همبرگری در لبهٔ راست و عنوان بین منو و اعلان‌ها */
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

  const showMenuRight = !!menuRight || !onBack;
  /** در صفحه‌های داخلی (دارای بازگشت) منو چپ می‌رود و جای آن بازگشت می‌نشیند */
  const innerPage = !!onBack;
  const titleBlock = (
    <View style={{ flex: 1, minWidth: 0, alignItems: showMenuRight || !onBack ? 'center' : 'flex-start' }}>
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
      {showMenuRight ? (
        /* خانه: فرزند اول این Row (row-reverse) = راست‌ترین → همبرگری در لبهٔ راست،
           بعد عنوان (روز بخیر)، بعد اعلان‌ها/جست‌وجو در سمت چپ. */
        <Row style={{ justifyContent: 'space-between' }} gap={compact ? 6 : 10}>
          {menuButton}
          {titleBlock}
          <Row gap={compact ? 6 : 10}>
            {right}
            {searchButton}
          </Row>
        </Row>
      ) : innerPage ? (
        /* صفحه‌های داخلی (دارای بازگشت): بازگشت راست‌ترین، عنوان وسط، منو در چپ. */
        <Row style={{ justifyContent: 'space-between' }}>
          <Row gap={12} style={{ flex: 1 }}>
            {backButton}
            {titleBlock}
          </Row>

          <Row gap={compact ? 6 : 10}>
            {right}
            {searchButton}
            {menuButton}
          </Row>
        </Row>
      ) : (
        /* تب‌های اصلی (کلاس‌ها، ابزارها، دستیار، بیشتر): همبرگری همیشه در لبهٔ راست. */
        <Row style={{ justifyContent: 'space-between' }}>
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
