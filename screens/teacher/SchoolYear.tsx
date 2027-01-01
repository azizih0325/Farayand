/**
 * فرایند ارزشیابی — دستیار هوشمند معلم
 * طراحی و توسعه: حمید عزیزی
 * © ۱۴۰۵ — کلیه حقوق محفوظ است.
 *
 * «مدیریت سال تحصیلی» — تعریف دستی سال تحصیلی + اطلاعات مدرسه، مدیر و معلم
 * ------------------------------------------------------------------
 * به‌دستور کاربر:
 *   • سال تحصیلی **دستی** تعریف می‌شود: معلم خودش سال را می‌نویسد (مثل
 *     ۱۴۰۵-۱۴۰۶) و با دکمهٔ «افزودن سال» به فهرست اضافه می‌شود. فهرست
 *     خودکارِ «دو سال قبل تا ده سال بعد» دیگر سال نمی‌سازد و فقط پیشنهاد
 *     تایپ می‌دهد.
 *   • هر سال فهرست‌شده یک دکمهٔ حذف دارد. حذف، **هشدار صریح** می‌دهد که همهٔ
 *     اطلاعات آن سال پاک می‌شود؛ اگر معلم تأیید کند، دادهٔ آن سال کامل پاک
 *     می‌شود (منطق خالصش در lib/model/schoolYears.ts و آزموده‌شده است).
 *
 * همهٔ این اطلاعات در دادهٔ همین دستگاه ذخیره می‌شود و در سربرگ کارنامه‌ها،
 * خروجی‌های PDF و صفحهٔ «درباره ما» به‌کار می‌رود.
 */
import React, { useMemo, useState } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '../../lib/icons';
import { Header } from '../../components/Header';
import {
  T, Card, Row, Field, Button, Sheet, useTheme, useLayout, FlashNote, SectionHeader, Pill,
} from '../../components/ui';
import {
  useStore, academicYearOptions, normalizeAcademicYear, YEAR_ERROR_FA,
  yearPurgeCounts, totalPurged, purgeAcademicYear,
} from '../../lib/store';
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
  const [msg, setMsg] = useState('');

  /** ورودی دستی سال تحصیلی + پیام اعتبارسنجی */
  const [yearInput, setYearInput] = useState('');
  const [yearErr, setYearErr] = useState('');
  /** سالی که برای حذف انتخاب شده (پاپ‌شیت هشدار) */
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  /** پیشنهاد تایپ: فقط راهنما، هیچ سالی خودکار ساخته نمی‌شود */
  const yearHints = useMemo(() => {
    const [jy] = todayJalali();
    return academicYearOptions(jy).slice(0, 8);
  }, []);

  /** سال‌های ثبت‌شده: همان‌هایی که خود معلم تعریف کرده (+ سال فعال) */
  const years = useMemo(() => {
    const list = [...new Set([...(data.academicYears || []), data.academicYear].filter(Boolean))];
    return list.sort();
  }, [data.academicYears, data.academicYear]);

  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(''), 4200); };

  /** افزودن سال تحصیلی دستی */
  const addYear = () => {
    const res = normalizeAcademicYear(yearInput);
    if (!res.ok) { setYearErr(YEAR_ERROR_FA[res.reason]); return; }
    setYearErr('');
    const y = res.value;
    if (years.includes(y)) {
      // سال تکراری: فقط فعالش کن
      update((d) => ({ ...d, academicYear: y, academicYears: [...new Set([...(d.academicYears || []), y])].sort() }));
      setYearInput('');
      flash(`سال تحصیلی ${toFa(y)} از قبل در فهرست بود؛ همین حالا فعال شد ✓`);
      return;
    }
    update((d) => ({ ...d, academicYear: y, academicYears: [...new Set([...(d.academicYears || []), y])].sort() }));
    setYearInput('');
    flash(`سال تحصیلی ${toFa(y)} تعریف و فعال شد ✓`);
  };

  /** فعال‌کردن یک سال از فهرست */
  const setActiveYear = (y: string) => {
    update((d) => ({ ...d, academicYear: y }));
    flash(`سال تحصیلی فعال: ${toFa(y)}`);
  };

  /** حذف کامل یک سال تحصیلی با همهٔ اطلاعاتش (پس از تأیید هشدار) */
  const doDeleteYear = () => {
    const y = deleteTarget;
    if (!y) return;
    const counts = yearPurgeCounts(data, y);
    update((d) => purgeAcademicYear(d, y));
    setDeleteTarget(null);
    flash(`سال تحصیلی ${toFa(y)} و ${toFa(totalPurged(counts))} رکورد از اطلاعاتش کامل پاک شد`);
  };

  /** شمارش‌های هشدار حذف برای سال انتخاب‌شده */
  const purge = useMemo(() => (deleteTarget ? yearPurgeCounts(data, deleteTarget) : null), [deleteTarget, data]);

  const save = () => {
    const nextYear = (data.academicYear || '').trim();
    update((d) => {
      const list = [...new Set([...(d.academicYears || []), nextYear].filter(Boolean))].sort();
      return {
        ...d,
        academicYear: nextYear,
        academicYears: list,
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
    flash('اطلاعات مدرسه ذخیره شد ✓');
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <Header onBack={onBack} title="مدیریت سال تحصیلی" subtitle="تعریف دستی سال تحصیلی، حذف سال و اطلاعات مدرسه" />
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

        {/* سال تحصیلی — تعریف دستی */}
        <SectionHeader icon="calendar-outline" title="سال تحصیلی" subtitle="سال تحصیلی را خودت تعریف کن؛ همهٔ ارزشیابی‌ها، تکالیف و آزمون‌ها به سال فعال می‌چسبند" />
        <Card>
          <T size={12} weight="800" color={theme.subtext} style={{ marginBottom: 6 }}>تعریف سال تحصیلی جدید</T>
          <Field
            label="سال تحصیلی (مثلاً ۱۴۰۵-۱۴۰۶)"
            value={yearInput}
            onChangeText={(v) => { setYearInput(v); if (yearErr) setYearErr(''); }}
            placeholder="۱۴۰۵-۱۴۰۶"
          />
          <Button label="افزودن سال تحصیلی" icon="add-circle-outline" onPress={addYear} style={{ marginTop: 8 }} />
          {!!yearErr && <T size={11.5} color={theme.danger} style={{ marginTop: 8, lineHeight: 19 }}>{yearErr}</T>}
          {/* پیشنهاد تایپ — هیچ سالی خودکار ساخته نمی‌شود */}
          <T size={10.5} color={theme.muted} style={{ marginTop: 10, lineHeight: 18 }}>
            نمونه‌ها (برای پرکردن سریع کادر بالا بزن): {yearHints.map((y) => toFa(y)).join(' • ')}
          </T>

          <View style={{ height: 1, backgroundColor: theme.border, marginVertical: 14 }} />

          <T size={12} weight="800" color={theme.subtext} style={{ marginBottom: 3 }}>سال‌های ثبت‌شده</T>
          {years.length === 0 ? (
            <T size={12} color={theme.muted}>هنوز سالی تعریف نشده است؛ از کادر بالا سال تحصیلی را بنویس و «افزودن» را بزن.</T>
          ) : years.map((y) => {
            const on = y === data.academicYear;
            return (
              <Row key={y} style={{ justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: theme.border }}>
                <Pressable
                  onPress={() => setActiveYear(y)}
                  accessibilityRole="button"
                  accessibilityLabel={`فعال‌کردن سال تحصیلی ${y}`}
                  accessibilityState={{ selected: on }}
                  style={{ flex: 1, flexDirection: 'row-reverse', alignItems: 'center', gap: 8, minHeight: 44 }}
                >
                  <View style={{ width: 22, height: 22, borderRadius: 14, borderWidth: 2, borderColor: on ? theme.primary : theme.border, alignItems: 'center', justifyContent: 'center' }}>
                    {on ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: theme.primary }} /> : null}
                  </View>
                  <T size={13.5} weight={on ? '800' : '600'} color={on ? theme.primary : theme.text}>{toFa(y)}</T>
                  {on ? <Pill label="فعال" color={theme.primary} bg={theme.primarySoft} /> : null}
                </Pressable>
                <Pressable
                  onPress={() => setDeleteTarget(y)}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={`حذف سال تحصیلی ${y}`}
                  style={{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}
                >
                  <Ionicons name="trash-outline" size={17} color={theme.danger} />
                </Pressable>
              </Row>
            );
          })}
          <T size={11} color={theme.muted} style={{ marginTop: 10, lineHeight: 18 }}>
            با انتخاب هر سال، آن سال «فعال» می‌شود و فهرست‌ها (امتحانات، تکالیف، گزارش‌ها و کارنامه‌ها) بر همان سال فیلتر می‌شوند.
            حذف یک سال، همهٔ اطلاعات همان سال را پاک می‌کند و پیش از حذف هشدار می‌دهد.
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
        <Button label="ذخیرهٔ اطلاعات مدرسه" icon="save-outline" onPress={save} style={{ marginTop: 12 }} />
      </ScrollView>

      {/* هشدار حذف سال تحصیلی — پاک‌شدن کامل اطلاعات همان سال */}
      <Sheet
        visible={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title={`حذف سال تحصیلی ${deleteTarget ? toFa(deleteTarget) : ''}`}
      >
        <Card style={{ marginBottom: 12, backgroundColor: theme.danger + '12', borderColor: theme.danger + '40' }}>
          <Row gap={8} style={{ alignItems: 'flex-start' }}>
            <Ionicons name="warning-outline" size={20} color={theme.danger} style={{ marginTop: 2 }} />
            <T size={12.5} color={theme.text} style={{ flex: 1, lineHeight: 22 }}>
              {'هشدار: با حذف این سال تحصیلی، '}
              <T size={12.5} weight="800" color={theme.danger}>تمام اطلاعات همان سال کامل پاک می‌شود</T>
              {' و برگشتی ندارد. اگر مطمئن نیستی، اول از «تنظیمات و پشتیبانی» یک فایل پشتیبان بگیر.'}
            </T>
          </Row>
        </Card>
        {purge && (
          <Card style={{ marginBottom: 12 }}>
            <T size={12} weight="800" color={theme.subtext} style={{ marginBottom: 6 }}>چه چیزی پاک می‌شود؟</T>
            {[
              ['ارزشیابی‌های توصیفی', purge.grades],
              ['روزهای حضور و غیاب', purge.attendanceDays],
              ['تکالیف', purge.homework],
              ['آزمون‌ها', purge.exams],
              ['جلسات اولیا', purge.meetings],
              ['رویدادهای تقویم', purge.events],
              ['کارهای برنامه‌ریز', purge.plans],
              ['طرح درس‌ها', purge.lessonPlans],
              ['بانک سؤال', purge.questions],
              ['آزمون‌های ساخته‌شده', purge.teacherExams],
              ['برنامهٔ هفتگی', purge.teacherSchedule],
              ['پروندهٔ حرفه‌ای', purge.portfolio],
            ].filter(([, n]: any) => n > 0).map(([label, n]: any) => (
              <Row key={label} style={{ justifyContent: 'space-between', paddingVertical: 5 }}>
                <T size={12} color={theme.subtext}>{label}</T>
                <T size={12} weight="800" color={theme.danger}>{toFa(n)}</T>
              </Row>
            ))}
            <View style={{ height: 1, backgroundColor: theme.border, marginVertical: 7 }} />
            <T size={11.5} color={theme.muted} style={{ lineHeight: 19 }}>
              {`جمعاً ${toFa(totalPurged(purge))} رکورد پاک می‌شود. کلاس‌ها و دانش‌آموزان (${toFa(purge.classes)} کلاس، ${toFa(purge.students)} دانش‌آموز) می‌مانند تا سال بعد دوباره واردشان نکنی.`}
            </T>
          </Card>
        )}
        <Button label="بله، همین سال را حذف کن" icon="trash-outline" variant="danger" onPress={doDeleteYear} style={{ marginBottom: 8 }} />
        <Button label="انصراف" icon="close-outline" variant="soft" onPress={() => setDeleteTarget(null)} />
      </Sheet>
    </View>
  );
}
