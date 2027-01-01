/**
 * فرایند ارزشیابی — دستیار هوشمند معلم
 * طراحی و توسعه: حمید عزیزی
 * © ۱۴۰۵ — کلیه حقوق محفوظ است.
 */
import React from 'react';
import { View, Pressable, ScrollView, Modal, KeyboardAvoidingView, StyleSheet, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '../../lib/icons';
import { R } from '../../lib/theme';
import { useTheme } from './hooks';
import { T } from './typography';

export function Sheet({ visible, onClose, title, children, footer }: {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  /** دکمه‌های اصلی شیت؛ بیرون از ناحیهٔ اسکرول و همیشه در دسترس می‌مانند */
  footer?: React.ReactNode;
}) {
  const theme = useTheme();
  // به‌دستور کاربر: پایین صفحه باید تمام‌صفحه و همرنگ برنامه باشد؛ پس شیت هم
  // تا پایین‌ترین نقطهٔ صفحه می‌رود (statusBarTranslucent) و دکمه‌هایش بالای نوار
  // ناوبری سیستم می‌مانند تا پشت آن پنهان نشوند.
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={onClose} accessibilityLabel={title}>
      <KeyboardAvoidingView
        style={{ flex: 1, zIndex: 9999 }}
        behavior={Platform.OS === 'ios' ? 'padding' : Platform.OS === 'android' ? 'height' : undefined}
        enabled
      >
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end', zIndex: 9998 }} onPress={onClose}>
        <Pressable style={{ backgroundColor: theme.bg, borderTopLeftRadius: R.xl, borderTopRightRadius: R.xl, maxHeight: '90%', paddingTop: 8, width: '100%', maxWidth: 680, alignSelf: 'center', elevation: 24, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 12, shadowOffset: { width: 0, height: -4 }, zIndex: 9999 }} onPress={() => {}}>
          <View style={{ alignItems: 'center', paddingVertical: 6 }}>
            <View style={{ width: 40, height: 4.5, borderRadius: 3, backgroundColor: theme.border }} />
          </View>
          <View style={{ flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 12, paddingTop: 4, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.border }}>
            <T size={18} weight="800">{title}</T>
            <Pressable onPress={onClose} hitSlop={12} style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: theme.cardAlt, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="close" size={18} color={theme.subtext} />
            </Pressable>
          </View>
          {/* flexShrink لازم است؛ وگرنه محتوای بلند از قاب شیت بیرون می‌زند و اسکرول نمی‌شود */}
          <ScrollView
            style={{ flexShrink: 1 }}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
            automaticallyAdjustKeyboardInsets
            contentContainerStyle={{ padding: 20, paddingBottom: footer ? 20 : (insets.bottom || 0) + 44 }}
          >
            {children}
          </ScrollView>
          {footer ? (
            <View style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: (insets.bottom || 0) + 20, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border, backgroundColor: theme.bg }}>
              {footer}
            </View>
          ) : null}
        </Pressable>
      </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}
