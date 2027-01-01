/**
 * فرایند ارزشیابی — دستیار هوشمند معلم
 * طراحی و توسعه: حمید عزیزی
 * © ۱۴۰۵ — کلیه حقوق محفوظ است.
 */
import React, { useMemo, useState } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '../../lib/icons';
import { Header } from '../../components/Header';
import { T, Card, Row, Button, Dropdown, useTheme, useLayout, SectionHeader, EmptyState, Pill, FlashNote } from '../../components/ui';
import { useStore } from '../../lib/store';
import { toFa, todayKeyJ } from '../../lib/persian';
import { weakSubjects, homeworkDeliveredCount, descriptiveGradesFor } from '../../lib/domain/teacher';
import { countStatuses } from '../../lib/domain/attendance';
import { copyText } from '../../lib/clipboard';
import { shareText } from '../../lib/share';
import { APP_FOOTER } from '../../lib/brand';
import { exportReportPdf, exportReportXlsx, type ReportExportPayload } from '../../lib/reportExport';

/** ماژول ۱۲ PRD — گزارش‌ها و تحلیل عملکرد (فقط برای خودِ معلم) + ماژول ۹ پیوند برنامه‌ریز */
export function Reports({ onBack, navigate }: { onBack: () => void; navigate: (n: string, p?: any) => void }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { contentWidth, gutter } = useLayout();
  const { data } = useStore();
  const classes = data.classes || [];
  const [classId, setClassId] = useState(classes[0]?.id || '');
  const [msg, setMsg] = useState('');
  const [exportBusy, setExportBusy] = useState(false);
  const [reportPeriod, setReportPeriod] = useState<'کوتاه' | 'نیم‌سال' | 'پایان سال'>('کوتاه');
  const cls = classes.find((c) => c.id === classId) || classes[0];
  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(''), 4000); };

  const attTotals = useMemo(() => {
    const all: Record<string, any> = {};
    Object.values(data.attendance || {}).forEach((day) => {
      Object.entries(day || {}).forEach(([cid, rec]) => {
        if (cls && cid !== cls.id) return;
        Object.assign(all, rec);
      });
    });
    return countStatuses(all as any);
  }, [data.attendance, cls?.id]); // eslint-disable-line

  const weak = useMemo(() => weakSubjects((data.grades || []).filter((g) => !cls || g.classId === cls.id)), [data.grades, cls?.id]); // eslint-disable-line
  const hwRows = useMemo(
    () => (data.homework || []).filter((h) => !cls || h.classId === cls.id),
    [data.homework, cls?.id], // eslint-disable-line
  );
  const hwDone = hwRows.reduce((s, h) => s + homeworkDeliveredCount(h), 0);
  const hwTotal = hwRows.reduce((s) => s + (cls?.students.length || 0), 0);

  const buildText = () => {
    const lines = [
      `📊 گزارش عملکرد معلم — ${cls ? `کلاس ${cls.name}${cls.grade ? ` (پایهٔ ${cls.grade})` : ''}` : 'همهٔ کلاس‌ها'}`,
      `🗓 ${todayKeyJ()}`,
      '',
      `👥 دانش‌آموزان: ${toFa(cls?.students.length || 0)}`,
      `✅ حضور و غیاب (همهٔ ثبت‌ها): حاضر ${toFa(attTotals.present)} · تأخیر ${toFa(attTotals.late)} · غایب ${toFa(attTotals.absent)} · موجه ${toFa(attTotals.excused)} · غیرموجه ${toFa(attTotals.unexcused)}`,
      `📝 تکالیف: تحویل ${toFa(hwDone)} از ${toFa(hwTotal)} مورد (در ${toFa(hwRows.length)} تکلیف)`,
      `📄 آزمون‌های ساخته‌شده: ${toFa((data.teacherExams || []).length)} · بانک سؤال: ${toFa((data.questions || []).length)} سؤال`,
      `🗂 طرح درس‌های ذخیره‌شده: ${toFa((data.lessonPlans || []).length)}`,
      '',
      weak.length ? `⚠️ دروس نیازمند تقویت: ${weak.map((w) => `${w.subject} (${toFa(w.count)} مورد)`).join('، ')}` : '✅ درس ضعیفی با دادهٔ کافی دیده نمی‌شود.',
      '',
      APP_FOOTER,
    ].filter(Boolean);
    return lines.join('\n');
  };

  const studentsDesc = useMemo(
    () => (cls?.students || []).map((s) => ({
      s,
      count: descriptiveGradesFor(data.grades, s.id, cls?.id).length,
    })),
    [cls, data.grades],
  );

  const reportPayload = (): ReportExportPayload | null => {
    if (!cls) return null;
    return {
      title: reportPeriod === 'کوتاه' ? 'گزارش عملکرد معلم' : `گزارش ${reportPeriod} تحصیلی`,
      className: cls.name,
      grade: cls.grade,
      date: todayKeyJ(),
      students: studentsDesc.map((x) => ({ name: x.s.name, descriptiveCount: x.count })),
      attendance: {
        present: attTotals.present,
        late: attTotals.late,
        absent: attTotals.absent,
        excused: attTotals.excused,
        unexcused: attTotals.unexcused,
      },
      homework: { done: hwDone, total: hwTotal, count: hwRows.length },
      weakSubjects: weak,
      footer: APP_FOOTER,
    };
  };

  const exportPdf = async () => {
    const payload = reportPayload();
    if (!payload) return;
    setExportBusy(true);
    const res = await exportReportPdf(payload);
    setExportBusy(false);
    flash(res === 'failed' ? 'ساخت PDF گزارش ممکن نشد.' : res === 'printed' ? 'صفحهٔ چاپ گزارش آماده شد؛ «ذخیره به‌صورت PDF» را انتخاب کنید.' : 'گزارش PDF آمادهٔ اشتراک‌گذاری شد.');
  };

  const exportXlsx = async () => {
    const payload = reportPayload();
    if (!payload) return;
    setExportBusy(true);
    const res = await exportReportXlsx(payload);
    setExportBusy(false);
    flash(res === 'failed' ? 'ساخت فایل Excel ممکن نشد.' : 'فایل Excel گزارش آمادهٔ ذخیره یا اشتراک‌گذاری شد.');
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <Header onBack={onBack} title="گزارش‌ها" subtitle="عملکرد کلاس، دانش‌آموز، حضور، تکالیف و آزمون‌ها" />
      <ScrollView contentContainerStyle={{ paddingHorizontal: gutter, paddingTop: 14, paddingBottom: insets.bottom + 122, alignSelf: 'center', width: '100%', maxWidth: contentWidth }}>
        <T size={12} weight="800" color={theme.subtext} style={{ marginBottom: 6 }}>کلاس</T>
        <Dropdown title="کلاس" options={classes.map((c) => ({ label: c.name, value: c.id }))} value={cls?.id || ''} onChange={setClassId} />
        <T size={12} weight="800" color={theme.subtext} style={{ marginTop: 10, marginBottom: 6 }}>بازهٔ گزارش</T>
        <View style={{ flexDirection: 'row-reverse', gap: 8, marginBottom: 10 }}>
          {(['کوتاه', 'نیم‌سال', 'پایان سال'] as const).map((period) => (
            <Pressable key={period} onPress={() => setReportPeriod(period)} accessibilityRole="button" accessibilityLabel={`گزارش ${period}`}
              style={{ flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 40, borderRadius: 10, borderWidth: 1, borderColor: reportPeriod === period ? theme.primary : theme.border, backgroundColor: reportPeriod === period ? theme.primary : theme.card, paddingVertical: 9 }}>
              <T size={11.5} weight="800" color={reportPeriod === period ? (theme.dark ? theme.bg : '#fff') : theme.subtext}>{period}</T>
            </Pressable>
          ))}
        </View>
        {!!msg && <FlashNote msg={msg} style={{ marginBottom: 10 }} />}

        {!cls ? (
          <EmptyState icon="school-outline" title="کلاسی ثبت نشده" subtitle="برای دیدن گزارش، اول در «کلاس‌های من» کلاس بساز" />
        ) : (
          <>
            <SectionHeader icon="people-outline" title="خلاصهٔ حضور و غیاب" subtitle="مجموع همهٔ روزهای ثبت‌شدهٔ این کلاس" />
            <Card>
              {[
                ['حاضر', attTotals.present, theme.success], ['تأخیر', attTotals.late, theme.warning],
                ['غایب', attTotals.absent, theme.danger], ['موجه', attTotals.excused, theme.warning], ['غیرموجه', attTotals.unexcused, theme.danger],
              ].map(([label, v, c]: any) => {
                const max = Math.max(attTotals.present, attTotals.late, attTotals.absent, attTotals.excused, attTotals.unexcused, 1);
                return (
                  <Row key={label} gap={8} style={{ marginBottom: 7 }}>
                    <T size={11.5} color={theme.subtext} style={{ width: 58 }}>{label}</T>
                    <View style={{ flex: 1, height: 9, borderRadius: 999, backgroundColor: theme.cardAlt, overflow: 'hidden' }}>
                      <View style={{ width: `${Math.round((v / max) * 100)}%`, height: '100%', borderRadius: 999, backgroundColor: c }} />
                    </View>
                    <T size={12} weight="800" color={c} style={{ width: 30, textAlign: 'left' }}>{toFa(v)}</T>
                  </Row>
                );
              })}
            </Card>

            <SectionHeader icon="analytics-outline" title="ارزشیابی توصیفی دانش‌آموزان" subtitle="تعداد ارزشیابی‌های توصیفی ثبت‌شده برای هر دانش‌آموز" />
            {studentsDesc.length === 0 ? (
              <EmptyState icon="document-text-outline" title="ارزشیابی ثبت نشده" subtitle="در صفحهٔ «ثبت ارزشیابی» برای دانش‌آموزان سطح عملکرد ثبت کن تا گزارش ساخته شود" />
            ) : studentsDesc.map(({ s, count }) => (
              <Card key={s.id} style={{ marginBottom: 9, paddingVertical: 11 }} onPress={() => navigate('People', { classId: cls.id, studentId: s.id })}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <T weight="700" size={13.5}>{s.name}</T>
                  <Row gap={6}>
                    {count > 0 && <Pill label={`${toFa(count)} ارزشیابی`} color={theme.primary} bg={theme.primary + '1A'} />}
                    <T weight="800" color={theme.primary}>{count > 0 ? toFa(count) : '—'}</T>
                  </Row>
                </Row>
                <View style={{ height: 7, borderRadius: 999, backgroundColor: theme.cardAlt, marginTop: 8, overflow: 'hidden' }}>
                  <View style={{ width: `${Math.max(0, Math.min(100, (count / Math.max(1, Math.max(...studentsDesc.map((x) => x.count)))) * 100))}%`, height: '100%', borderRadius: 999, backgroundColor: count === 0 ? theme.muted : theme.success }} />
                </View>
              </Card>
            ))}

            <SectionHeader icon="book-outline" title="تکالیف" subtitle={`${toFa(hwRows.length)} تکلیف این کلاس`} />
            <Card style={{ paddingVertical: 13 }}>
              <T size={13} weight="700">تحویل تکالیف: {toFa(hwDone)} از {toFa(hwTotal)} مورد</T>
              <View style={{ height: 10, borderRadius: 5, backgroundColor: theme.cardAlt, marginTop: 10, overflow: 'hidden' }}>
                <View style={{ height: '100%', width: `${hwTotal ? Math.round((hwDone / hwTotal) * 100) : 0}%`, backgroundColor: theme.success, borderRadius: 5 }} />
              </View>
            </Card>

            <SectionHeader icon="alert-circle-outline" title="مباحث نیازمند تقویت" subtitle="دروس با تعداد ارزشیابی «نیاز به تلاش بیشتر»" />
            {weak.length === 0 ? (
              <Card style={{ paddingVertical: 13 }}><T size={13} color={theme.success} weight="700">✅ با دادهٔ موجود درس ضعیفی دیده نمی‌شود.</T></Card>
            ) : weak.map((w) => (
              <Card key={w.subject} style={{ marginBottom: 9, paddingVertical: 12 }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <T weight="700">{w.subject}</T>
                  <T color={theme.danger} weight="800">{toFa(w.count)} مورد نیازمند تقویت</T>
                </Row>
              </Card>
            ))}

            <View style={{ marginTop: 16, gap: 10 }}>
              <Button label="کپی گزارش متنی" icon="copy-outline" onPress={async () => flash((await copyText(buildText())) ? 'گزارش کپی شد.' : 'کپی ممکن نشد.')} />
              <Button label={exportBusy ? 'در حال ساخت گزارش…' : 'خروجی PDF چاپی'} icon="document-outline" variant="soft" disabled={exportBusy} onPress={exportPdf} />
              <Button label={exportBusy ? 'در حال ساخت گزارش…' : 'خروجی Excel'} icon="grid-outline" variant="soft" disabled={exportBusy} onPress={exportXlsx} />
              <Button label="اشتراک‌گذاری گزارش" icon="share-social-outline" variant="soft" onPress={async () => {
                const r = await shareText('گزارش عملکرد معلم', buildText());
                flash(r === 'copied' ? 'متن گزارش کپی شد.' : r === 'shared' ? 'آمادهٔ اشتراک‌گذاری شد.' : 'اشتراک ممکن نشد.');
              }} />
              <Button label="گزارش تفصیلی حضور و غیاب" icon="checkmark-done-outline" variant="soft" onPress={() => navigate('Attendance')} />
              <Button label="برنامه‌ریز شخصی و تقویم" icon="calendar-outline" variant="soft" onPress={() => navigate('Planner')} />
            </View>
            <T size={11.5} color={theme.muted} style={{ marginTop: 12, lineHeight: 18 }}>
              خروجی Excel حضور و غیاب از بخش حضور و غیاب («خروجی») در دسترس است؛ این صفحه خلاصهٔ تحلیلی برای خودِ معلم است و پنل گزارش‌گیری مستقلی برای مدیر یا والدین ندارد.
            </T>
          </>
        )}
      </ScrollView>
    </View>
  );
}
