/**
 * فرایند ارزشیابی — دستیار هوشمند معلم
 * طراحی و توسعه: حمید عزیزی
 * © ۱۴۰۵ — کلیه حقوق محفوظ است.
 */
/**
 * «درباره ما» — معرفی کوتاه برنامه، امکانات و توسعه‌دهنده (حمید عزیزی)
 * نسخهٔ پیشین کامل حذف و از نو ساخته شد.
 */
import React from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '../../lib/icons';
import { Header } from '../../components/Header';
import { T, Card, Row, useTheme, useLayout, Pill } from '../../components/ui';
import { APP_VERSION } from '../../lib/updates';
import { APP_NAME, APP_TAGLINE, APP_DESIGNER, APP_COPYRIGHT } from '../../lib/brand';
import { CONTACT_LINKS, CONTACT_EMAIL, CIVILICA_URL } from '../../lib/social';
import { openExternalUrl } from '../../lib/security/urls';
import { toFa } from '../../lib/persian';

/** امکانات برنامه — فهرست کوتاه و خوانا */
const FEATURES: { icon: string; title: string; note: string }[] = [
  { icon: 'ribbon-outline', title: 'ارزشیابی توصیفی', note: 'چهار سطح مصوب با توصیف عملکرد و بانک جملهٔ آماده' },
  { icon: 'archive-outline', title: 'سوابق و کارنامه', note: 'آرشیو کامل، کارنامهٔ ماهانه و سالانه، خروجی PDF و تصویر' },
  { icon: 'checkmark-done-outline', title: 'حضور و غیاب', note: 'ثبت روزانهٔ حاضر، غایب و تأخیر با سابقهٔ هر دانش‌آموز' },
  { icon: 'school-outline', title: 'کلاس‌ها و دانش‌آموزان', note: 'مدیریت چند کلاس، پروندهٔ دانش‌آموز و ورود فهرست از فایل' },
  { icon: 'book-outline', title: 'تکالیف و طرح دروس', note: 'تعیین تکلیف با مهلت، طرح درس و پیگیری تحویل' },
  { icon: 'document-text-outline', title: 'آزمون‌ساز و بانک سؤال', note: 'ساخت آزمون، بانک سؤال و تحلیل مباحث دشوار' },
  { icon: 'sparkles-outline', title: 'دستیار هوشمند معلم', note: 'کمک به نوشتن بازخورد، طرح درس و تحلیل عملکرد' },
  { icon: 'calendar-outline', title: 'برنامه و تقویم', note: 'برنامهٔ هفتگی، تقویم شمسی، برنامه‌ریز و یادآورها' },
  { icon: 'analytics-outline', title: 'گزارش‌ها', note: 'عملکرد کلاس و دانش‌آموز، حضور، تکالیف و آزمون' },
  { icon: 'business-outline', title: 'سال تحصیلی و مدرسه', note: 'سال تحصیلی فعال و اطلاعات مدرسه، مدیر و معلم' },
];

const HIGHLIGHTS = ['کاملاً آفلاین', 'بدون نیاز به ثبت‌نام', 'فارسی و راست‌به‌چپ', 'داده روی دستگاه خودت'];

/** درباره ما — برنامه، امکانات و توسعه‌دهنده */
export function About({ onBack }: { onBack: () => void }) {
  const theme = useTheme();
  const { contentWidth, gutter } = useLayout();
  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <Header onBack={onBack} title="درباره ما" subtitle={`${APP_NAME} — ${APP_TAGLINE}`} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: gutter, paddingTop: 16, paddingBottom: 140, alignSelf: 'center', width: '100%', maxWidth: contentWidth }}>

        {/* نشان برنامه */}
        <View style={{ alignItems: 'center', paddingVertical: 6 }}>
          <Image source={require('../../assets/icon-256.png')} style={{ width: 86, height: 86, borderRadius: 22 }} contentFit="cover" accessibilityLabel={APP_NAME} />
          <T size={20} weight="800" style={{ marginTop: 11 }}>{APP_NAME}</T>
          <T size={13} color={theme.subtext} style={{ marginTop: 4 }}>{APP_TAGLINE}</T>
          <View style={{ marginTop: 9 }}><Pill label={`نسخهٔ ${toFa(APP_VERSION)}`} color={theme.primary} bg={theme.primarySoft} /></View>
        </View>

        {/* معرفی کوتاه */}
        <Card style={{ marginTop: 14, paddingVertical: 14 }}>
          <T size={13} color={theme.subtext} style={{ lineHeight: 24, textAlign: 'right' }}>
            {`${APP_NAME} دستیار روزمرهٔ معلم است: ارزشیابی توصیفی، حضور و غیاب، تکالیف، طرح درس و آزمون، کارنامه و گزارش — همه روی همین دستگاه و بدون نیاز به اینترنت.`}
          </T>
          <View style={{ flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 7, marginTop: 11 }}>
            {HIGHLIGHTS.map((h) => (
              <View key={h} style={{ backgroundColor: theme.cardAlt, borderRadius: 999, paddingHorizontal: 11, paddingVertical: 6, borderWidth: 1, borderColor: theme.border }}>
                <T size={11} weight="700" color={theme.subtext}>{h}</T>
              </View>
            ))}
          </View>
        </Card>

        {/* امکانات */}
        <T size={13.5} weight="800" style={{ marginTop: 20, marginBottom: 10, textAlign: 'right' }}>امکانات برنامه</T>
        <Card style={{ paddingVertical: 4 }}>
          {FEATURES.map((f, idx) => (
            <Row key={f.title} gap={11} style={{ justifyContent: 'flex-start', paddingVertical: 11, borderBottomWidth: idx === FEATURES.length - 1 ? 0 : 1, borderBottomColor: theme.border }}>
              <View style={{ width: 38, height: 38, borderRadius: 14, backgroundColor: theme.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name={f.icon as any} size={19} color={theme.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <T size={13} weight="800">{f.title}</T>
                <T size={11.5} color={theme.muted} style={{ marginTop: 3, lineHeight: 18 }}>{f.note}</T>
              </View>
            </Row>
          ))}
        </Card>

        {/* توسعه‌دهنده */}
        <T size={13.5} weight="800" style={{ marginTop: 20, marginBottom: 10, textAlign: 'right' }}>توسعه‌دهنده</T>
        <Card style={{ alignItems: 'center', paddingVertical: 18 }}>
          <Image source={require('../../assets/avatar.png')} style={{ width: 96, height: 96, borderRadius: 999, borderWidth: 3, borderColor: theme.primary }} contentFit="cover" accessibilityLabel={`${APP_DESIGNER} — توسعه‌دهندهٔ ${APP_NAME}`} />
          <T size={18} weight="800" style={{ marginTop: 11 }}>{APP_DESIGNER}</T>
          <T size={13} weight="700" color={theme.primary} style={{ marginTop: 5 }}>{`طراح و توسعه‌دهندهٔ ${APP_NAME}`}</T>
          <T size={12} color={theme.muted} style={{ marginTop: 7, textAlign: 'center', maxWidth: 320, lineHeight: 20 }}>
            {'کارشناس علوم تربیتی و کارشناس ارشد مدیریت آموزشی'}
          </T>
        </Card>

        {/* راه‌های ارتباطی */}
        <T size={13.5} weight="800" style={{ marginTop: 20, marginBottom: 10, textAlign: 'right' }}>راه‌های ارتباطی</T>
        <Card style={{ paddingVertical: 4 }}>
          {CONTACT_LINKS.map((c, idx) => (
            <Pressable
              key={c.id}
              onPress={() => openExternalUrl(c.url, false)}
              accessibilityRole="link"
              accessibilityLabel={c.title}
              style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: idx === CONTACT_LINKS.length - 1 ? 0 : 1, borderBottomColor: theme.border }}
            >
              <View style={{ width: 40, height: 40, borderRadius: 14, backgroundColor: c.color + '18', alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name={c.icon as any} size={19} color={c.color} />
              </View>
              <View style={{ flex: 1 }}>
                <T size={13} weight="700">{c.title}</T>
                <T size={11} color={theme.muted} style={{ marginTop: 2 }}>{c.subtitle}</T>
              </View>
              <Ionicons name="open-outline" size={16} color={theme.muted} />
            </Pressable>
          ))}
        </Card>
        <T size={10.5} color={theme.muted} style={{ marginTop: 8, textAlign: 'center', lineHeight: 18 }}>
          {CONTACT_EMAIL} • {CIVILICA_URL.replace('https://', '')}
        </T>

        {/* پابرگ */}
        <T size={11} color={theme.muted} style={{ textAlign: 'center', marginTop: 20, lineHeight: 20 }}>
          {`${APP_NAME} — ${APP_TAGLINE}\nطراحی و توسعه: ${APP_DESIGNER} • ${APP_COPYRIGHT}\nنسخهٔ ${toFa(APP_VERSION)}`}
        </T>
      </ScrollView>
    </View>
  );
}
