import React, { useEffect, useRef } from 'react';
import { View, Pressable, Modal, ScrollView, StyleSheet, Animated, Platform } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Stagger } from './motion';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '../lib/icons';
import { T, useTheme } from './ui';
import { primaryGradient } from '../lib/theme';
import { useStore } from '../lib/store';
import { ProfilePhoto } from './ProfilePhoto';
import { useTourTarget } from './tour/registry';

export type DrawerAction =
  | { kind: 'tab'; index: number }
  | { kind: 'screen'; name: string }
  | { kind: 'about' };

export type DrawerItem = { label: string; icon: string; action: DrawerAction };
export type DrawerGroup = { title: string; tone: 'primary' | 'accent' | 'subtext'; items: DrawerItem[] };

/**
 * منوی همبرگری — به‌دستور کاربر همهٔ گزینه‌های صفحهٔ «بیشتر» به همین منو منتقل شدند
 * و خودِ صفحهٔ «بیشتر» (تب پنجم) کامل حذف شد.
 *
 * فهرست نهایی (بدون هیچ مورد تکراری): هر مقصد دقیقاً یک‌بار در منو هست و همان
 * گروه‌بندی سه‌بخشی پیشین صفحهٔ بیشتر را نگه داشته است:
 *   ۱) کلاس و تدریس      ۲) برنامه و پرونده      ۳) برنامه و پشتیبانی
 *
 * نکته: مقصدهای اصلی نوار پایین (خانه، کلاس‌ها، ابزارها، دستیار) در منو تکرار
 * نشده‌اند؛ از نوار پایین و جست‌وجوی سراسری در دسترس‌اند.
 *
 * ضمناً پاپ‌شیت «چینش سایر امکانات» (که فقط برای بخش حذف‌شدهٔ «سایر امکانات» بود)
 * کامل برداشته شده است.
 *
 * ادغام (به‌دستور کاربر): گزینهٔ «سوابق ارزشیابی و کارنامه» حذف و کامل در
 * «گزارش‌ها» ادغام شد — هر دو یک صفحه‌اند (`Reports`) و کارنامهٔ ماهانه/سالانه و
 * آرشیو ارزشیابی‌ها همان‌جا با بخش‌های تحلیلی گزارش در یک صفحهٔ یکپارچه آمده‌اند.
 */
export const MENU_GROUPS: DrawerGroup[] = [
  {
    title: 'کلاس و تدریس',
    tone: 'primary',
    items: [
      { label: 'پروفایل معلم', icon: 'person-outline', action: { kind: 'screen', name: 'Profile' } },
      { label: 'مدیریت سال تحصیلی', icon: 'calendar-number-outline', action: { kind: 'screen', name: 'SchoolYear' } },
      { label: 'برنامه هفتگی', icon: 'calendar-outline', action: { kind: 'screen', name: 'TeacherSchedule' } },
    ],
  },
  {
    title: 'برنامه و پرونده',
    tone: 'accent',
    items: [
      { label: 'برنامه‌ریز شخصی', icon: 'list-outline', action: { kind: 'screen', name: 'Planner' } },
      { label: 'تقویم آموزشی', icon: 'today-outline', action: { kind: 'screen', name: 'Calendar' } },
      { label: 'گزارش‌ها و کارنامه', icon: 'analytics-outline', action: { kind: 'screen', name: 'Reports' } },
    ],
  },
  {
    title: 'برنامه و پشتیبانی',
    tone: 'subtext',
    items: [
      { label: 'تنظیمات و پشتیبانی', icon: 'settings-outline', action: { kind: 'screen', name: 'Settings' } },
      { label: 'درباره ما', icon: 'information-circle-outline', action: { kind: 'about' } },
    ],
  },
];

export function Drawer({ visible, onClose, onTab, onScreen, activeTab, activeScreen }: { visible: boolean; onClose: () => void; onTab: (i: number) => void; onScreen: (name: string, params?: any) => void; activeTab?: number; activeScreen?: string }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { data } = useStore();
  const slide = useRef(new Animated.Value(0)).current;
  // هدف راهنمای تصویری (فقط هدف اصلی منو؛ بخش «سایر امکانات» حذف شده)
  const tMain = useTourTarget('drawer-main');

  useEffect(() => {
    if (!visible) { slide.setValue(0); return; }
    Animated.spring(slide, {
      toValue: 1,
      useNativeDriver: Platform.OS !== 'web',
      speed: 16,
      bounciness: 4,
    }).start();
  }, [visible, slide]);

  const run = (a: DrawerAction) => {
    onClose();
    if (a.kind === 'tab') onTab(a.index);
    else if (a.kind === 'about') onScreen('About');
    else onScreen(a.name);
  };

  const isActive = (action: DrawerAction) => action.kind === 'tab'
    ? !activeScreen && activeTab === action.index
    : action.kind === 'screen' && activeScreen === action.name;

  const toneOf = (tone: DrawerGroup['tone']) =>
    tone === 'primary' ? theme.primary : tone === 'accent' ? theme.accent : theme.subtext;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, flexDirection: 'row-reverse' }}>
        <Animated.View
          style={{
            width: '82%',
            maxWidth: 344,
            backgroundColor: theme.bg,
            paddingTop: insets.top,
            transform: [{ translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [46, 0] }) }],
            opacity: slide,
          }}
        >
          <LinearGradient
            colors={primaryGradient(theme)}
            start={{ x: 1, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={{ paddingHorizontal: 20, paddingTop: 18, paddingBottom: 22, borderBottomLeftRadius: 24, overflow: 'hidden' }}
          >
            <View style={{ alignItems: 'center', justifyContent: 'center', width: '100%' }}>
              <Image
                source={require('../assets/logo-transparent.png')}
                style={{ width: 112, height: 74, marginTop: 2, marginBottom: 10 }}
                contentFit="contain"
                transition={200}
                accessibilityLabel="فرایند ارزشیابی"
              />
            </View>
            <Pressable
              onPress={() => { onClose(); onScreen('Profile'); }}
              accessibilityRole="button"
              accessibilityLabel="پروفایل معلم"
              style={({ pressed }) => ({ flexDirection: 'row-reverse', alignItems: 'center', gap: 12, opacity: pressed ? 0.85 : 1 })}
            >
              <ProfilePhoto photoRef={(data.profile as any).photoRef} size={64} borderColor="rgba(255,255,255,0.5)" background="rgba(255,255,255,0.22)" />
              <View style={{ flex: 1 }}>
                <T size={17} weight="800" color="#fff">{data.profile.teacherName}</T>
                <T size={13} color="rgba(255,255,255,0.85)" style={{ marginTop: 2 }}>{(data.profile.schools && data.profile.schools[0]) || data.profile.school || data.profile.teachingGrades || 'معلم'}</T>
              </View>
              <Ionicons name="chevron-back" size={18} color="rgba(255,255,255,0.8)" />
            </Pressable>
          </LinearGradient>

          <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: insets.bottom + 20 }}>
            <View ref={tMain} collapsable={false} style={{ marginBottom: 6 }}>
              <T size={12} weight="800" color={theme.muted} style={{ marginBottom: 6, marginTop: 2, paddingHorizontal: 6 }}>منو</T>
              {MENU_GROUPS.map((group, gi) => {
                const tone = toneOf(group.tone);
                return (
                  <View key={group.title} style={{ marginBottom: 8 }}>
                    <T size={11.5} weight="700" color={theme.muted} style={{ marginBottom: 6, marginTop: gi === 0 ? 0 : 4, paddingHorizontal: 6 }}>{group.title}</T>
                    {group.items.map((it, ii) => {
                      const active = isActive(it.action);
                      return (
                        <Stagger key={it.label} index={ii} step={18} offset={8}>
                          <Pressable
                            onPress={() => run(it.action)}
                            accessibilityRole="button"
                            accessibilityLabel={it.label}
                            accessibilityState={{ selected: active }}
                            style={({ pressed }) => ({
                              flexDirection: 'row-reverse', alignItems: 'center', gap: 11,
                              paddingVertical: 11, paddingHorizontal: 11, borderRadius: 14, marginBottom: 4,
                              backgroundColor: active ? theme.primarySoft : pressed ? theme.cardAlt : theme.card,
                              borderWidth: 1, borderColor: active ? theme.primary + '55' : 'transparent',
                              minHeight: 54,
                            })}
                          >
                            <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: tone + '16', alignItems: 'center', justifyContent: 'center' }}>
                              <Ionicons name={it.icon as any} size={19} color={tone} />
                            </View>
                            <T weight={active ? '800' : '600'} size={14.5} color={active ? theme.primary : theme.text} style={{ flex: 1 }} numberOfLines={1}>{it.label}</T>
                            <Ionicons name="chevron-back" size={17} color={active ? theme.primary : theme.muted} />
                          </Pressable>
                        </Stagger>
                      );
                    })}
                  </View>
                );
              })}
            </View>

            <View style={{ alignItems: 'center', marginTop: 6, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border }}>
              <T size={11.5} color={theme.muted}>فرایند ارزشیابی — دستیار هوشمند معلمان ایران</T>
              <T size={11.5} color={theme.muted} style={{ marginTop: 3 }}>طراحی و توسعه: حمید عزیزی</T>
              <T size={11.5} color={theme.muted} style={{ marginTop: 3 }}>© تمامی حقوق محفوظ است</T>
            </View>
          </ScrollView>
        </Animated.View>
        <Pressable
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)' }}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="بستن منو"
        />
      </View>
    </Modal>
  );
}
