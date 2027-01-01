/**
 * فرایند ارزشیابی — دستیار هوشمند معلم
 * طراحی و توسعه: حمید عزیزی
 * © ۱۴۰۵ — کلیه حقوق محفوظ است.
 *
 * «مدیریت سال تحصیلی» — سال تحصیلی فعال + ثبت اطلاعات مدرسه (نام، مدیر، معلم و …)
 * ------------------------------------------------------------------
 * همهٔ این اطلاعات در دادهٔ همین دستگاه ذخیره می‌شود و در سربرگ کارنامه‌ها،
 * خروجی‌های PDF و صفحهٔ «درباره ما» به‌کار می‌رود.
 */
import React, { useMemo, useState } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '../../lib/icons';
import { Header } from '../../components/Header';
import {
  T, Card, Row, Field, Button, SelectRow, useTheme, useLayout, FlashNote, SectionHeader, Pill,
} from '../../components/ui';
import { useStore, academicYearOptions } from '../../lib/store';
import { toFa, todayJalali } from '../../lib/persian';

export function SchoolYear({ onBack }: { onBack: () => void }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { contentWidth, gutter } = useLayout();
  const { data, update } = useStore();
  const p: any = data.profile || {};

  const [school, setSchool] = useState<string>(p.school || (p.schools || [])[0] || '');
  const [principal, setPrincipal] = useState<string>(p.principalName || '');
  const [teacherName, setTeacherName] = useState<string>(p.teacherName || '');
  const [phone, setPhone] = useState<string>(p.phone || '');
  const [province, setProvince] = useState<string>(p.province || '');
  const [city, setCity] = useState<string>(p.city || '');
  const [year, setYear] = useState<string>(data.academicYear || '');
  const [msg, setMsg] = useState('');

  const yearOptions = useMemo(() => {
    const [jy] = todayJalali();
    const opts = academicYearOptions(jy);
    if (data.academicYear && !opts.includes(data.academicYear)) opts.unshift(data.academicYear);
    if (year && !opts.includes(year)) opts.unshift(year);
    return opts;
  }, [data.academicYear, year]);

  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(''), 3800); };

  const save = () => {
    const nextYear = (year || data.academicYear || '').trim();
    update((d) => {
      const years = [...new Set([...(d.academicYears || []), nextYear].filter(Boolean))].sort();
      return {
        ...d,
        academicYear: nextYear,
        academicYears: years,
        profile: {
          ...(d.profile as any),
          school: school.trim(),
          schools: school.trim() ? [school.trim()] : [],
          principalName: principal.trim(),
          teacherName: teacherName.trim() || (d.profile as any).teacherName,
          phone: phone.trim(),
          province: province.trim(),
          city: city.trim(),
        },
      };
    });
    flash('اطلاعات مدرسه و سال تحصیلی ذخیره شد ✓');
  };

  const Field2 = ({ label, node }: { label: string; node: React.ReactNode }) => (
    <Row style={{ justifyContent: 'space-between', paddingVertical: 6 }}>
      <T size={11.5} color={theme.muted}>{label}</T>
      <T size={12} weight="700" numberOfLines={1} style={{ flex: 1, textAlign: 'left' }}>{node}</T>
    </Row>
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <Header onBack={onBack} title="مدیریت سال تحصیلی" subtitle="سال تحصیلی فعال و اطلاعات مدرسه، مدیر و معلم" />
      <ScrollView contentContainerStyle={{ paddingHorizontal: gutter, paddingTop: 14, paddingBottom: insets.bottom + 150, alignSelf: 'center', width: '100%', maxWidth: contentWidth }}>

        {/* خلاصهٔ وضعیت فعلی */}
        <Card style={{ paddingVertical: 13 }}>
          <Row gap={10}>
            <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: theme.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="calendar-number-outline" size={22} color={theme.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <T size={13} weight="800">{`سال تحصیلی فعال: ${toFa(data.academicYear || '—')}`}</T>
              <T size={11.5} color={theme.subtext} style={{ marginTop: 3 }}>
                {p.school ? `مدرسه: ${p.school}` : 'نام مدرسه ثبت نشده است'}
              </T>
            </View>
          </Row>
          <View style={{ flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 7, marginTop: 11 }}>
            <Pill label={`مدیر: ${p.principalName || '—'}`} color={theme.primary} bg={theme.cardAlt} />
            <Pill label={`معلم: ${p.teacherName || '—'}`} color={theme.accent} bg={theme.cardAlt} />
            <Pill label={`کلاس‌ها: ${toFa((data.classes || []).length)}`} color={theme.subtext} bg={theme.cardAlt} />
            <Pill label={`ثبت ارزشیابی: ${toFa((data.grades || []).length)}`} color={theme.subtext} bg={theme.cardAlt} />
          </View>
        </Card>

        {/* سال تحصیلی */}
        <SectionHeader icon="calendar-outline" title="سال تحصیلی" subtitle="همهٔ ارزشیابی‌ها، تکالیف و آزمون‌ها به همین سال می‌چسبند" />
        <Card>
          <T size={12} weight="800" color={theme.subtext} style={{ marginBottom: 3 }}>سال‌های ثبت‌شده</T>
          <View style={{ flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 7, marginBottom: 12 }}>
            {(data.academicYears || []).map((y) => {
              const on = y === (year || data.academicYear);
              return (
                <Pressable key={y} onPress={() => setYear(y)} accessibilityRole="button" accessibilityLabel={`سال تحصیلی ${y}`} accessibilityState={{ selected: on }}
                  style={{ backgroundColor: on ? theme.primary : theme.cardAlt, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderColor: on ? theme.primary : theme.border }}>
                  <T size={11.5} weight="800" color={on ? '#fff' : theme.subtext}>{toFa(y)}</T>
                </Pressable>
              );
            })}
          </View>
          <T size={12} weight="800" color={theme.subtext} style={{ marginBottom: 6 }}>انتخاب یا افزودن سال تحصیلی</T>
          <SelectRow options={yearOptions.map((y) => ({ label: toFa(y), value: y }))} value={year || data.academicYear} onChange={setYear} />
          <T size={11} color={theme.muted} style={{ marginTop: 9, lineHeight: 18 }}>
            با تغییر سال، فهرست‌های برنامه (امتحانات، تکالیف، گزارش‌ها و کارنامه‌ها) بر همان سال فیلتر می‌شوند؛ دادهٔ سال‌های قبل پاک نمی‌شود.
          </T>
        </Card>

        {/* اطلاعات مدرسه */}
        <SectionHeader icon="business-outline" title="اطلاعات مدرسه" subtitle="روی سربرگ کارنامه‌ها و خروجی‌های PDF چاپ می‌شود" />
        <Card>
          <Field label="نام مدرسه" value={school} onChangeText={setSchool} placeholder="مثلاً دبستان شهید رجایی" />
          <Field label="نام مدیر مدرسه" value={principal} onChangeText={setPrincipal} placeholder="مثلاً آقای محمدی" />
          <Row gap={10} style={{ alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}><Field label="استان" value={province} onChangeText={setProvince} placeholder="استان" /></View>
            <View style={{ flex: 1 }}><Field label="شهرستان / شهر" value={city} onChangeText={setCity} placeholder="شهر" /></View>
          </Row>
          <Field label="تلفن مدرسه یا همراه مدیر" value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="09xxxxxxxxx" />
        </Card>

        {/* اطلاعات معلم */}
        <SectionHeader icon="person-outline" title="اطلاعات معلم" subtitle="نام معلم در کارنامه و خروجی‌ها می‌آید" />
        <Card>
          <Field label="نام و نام خانوادگی معلم" value={teacherName} onChangeText={setTeacherName} placeholder="مثلاً حمید عزیزی" />
          <T size={11} color={theme.muted} style={{ lineHeight: 18, marginTop: 4 }}>
            پایه‌ها و دروس تدریسی و اطلاعات تحصیلی را در «پروفایل معلم» تکمیل کن.
          </T>
        </Card>

        {!!msg && <FlashNote msg={msg} style={{ marginTop: 12 }} />}
        <Button label="ذخیرهٔ اطلاعات مدرسه و سال تحصیلی" icon="save-outline" onPress={save} style={{ marginTop: 12 }} />
      </ScrollView>
    </View>
  );
}
