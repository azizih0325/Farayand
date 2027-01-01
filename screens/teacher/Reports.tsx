/**
 * فرایند ارزشیابی — دستیار هوشمند معلم
 * طراحی و توسعه: حمید عزیزی
 * © ۱۴۰۵ — کلیه حقوق محفوظ است.
 *
 * «گزارش‌ها» — صفحهٔ یکپارچهٔ گزارش، کارنامه و سوابق ارزشیابی
 * ------------------------------------------------------------------
 * به‌دستور کاربر، گزینهٔ «سوابق ارزشیابی و کارنامه» از منوی همبرگری حذف و کامل
 * در همین صفحه ادغام شد؛ چون هر دو مقصد یک کار مشترک داشتند: دیدن داده‌های
 * ثبت‌شدهٔ کلاس و ساختن کارنامه/گزارش از آن‌ها. این صفحه سه نمای یکپارچه دارد:
 *
 *   ۱) کارنامهٔ ماهانه و سالانه — همان کارنامهٔ رسمی ارزشیابی توصیفی
 *      (۹ ماه مهر تا خرداد + نوبت اول/دوم، خروجی PDF و تصویر و کارنامهٔ گروهی)
 *   ۲) سوابق ارزشیابی — آرشیو کامل ثبت‌های توصیفی دانش‌آموز با حذف تک‌تک
 *   ۳) تحلیل عملکرد — خلاصهٔ حضور و غیاب، تکالیف، مباحث نیازمند تقویت و خروجی‌ها
 *
 * تمرکز پیش‌فرض روی «کارنامهٔ ماهانه و سالانه» است تا گزینهٔ حذف‌شدهٔ سوابق،
 * بی‌درنگ همان‌جا در دسترس باشد؛ دو نمای دیگر با یک ضربه عوض می‌شوند.
 */
import React, { useMemo, useRef, useState } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '../../lib/icons';
import { Header } from '../../components/Header';
import {
  T, Card, Row, Button, Pill, EmptyState, useTheme, useLayout,
  FlashNote, SectionHeader, SelectRow, Dropdown,
} from '../../components/ui';
import { useStore } from '../../lib/store';
import { toFa, todayKeyJ, shortDateLabel } from '../../lib/persian';
import { useTourTarget } from '../../components/tour/registry';
import {
  LEVEL_COLORS, LEVELS_BEST_FIRST, faDateLabel, buildStudentReport, buildRosterReport,
  studentReportHtml, rosterReportHtml, studentReportSvg, reportFileName,
  filterGrades, sortNewestFirst, reportMonthsForYear, TERMS,
  type StudentReport, type ReportMeta, type TermFilter,
} from '../../lib/teacher/gradeRecords';
import { exportReportCardPdf, exportReportCardImage } from '../../lib/teacher/reportCardExport';
import { weakSubjects, homeworkDeliveredCount, descriptiveGradesFor } from '../../lib/domain/teacher';
import { countStatuses } from '../../lib/domain/attendance';
import { copyText } from '../../lib/clipboard';
import { shareText } from '../../lib/share';
import { APP_NAME, APP_FOOTER } from '../../lib/brand';
import { exportReportPdf, exportReportXlsx, type ReportExportPayload } from '../../lib/reportExport';

type RangeMode = 'month' | 'year';
type ReportView = 'reportcard' | 'records' | 'analysis';

const VIEWS: { key: ReportView; label: string; icon: string }[] = [
  { key: 'reportcard', label: 'کارنامه', icon: 'ribbon-outline' },
  { key: 'records', label: 'سوابق ارزشیابی', icon: 'archive-outline' },
  { key: 'analysis', label: 'تحلیل عملکرد', icon: 'analytics-outline' },
];

export function Reports({ onBack, navigate }: { onBack: () => void; navigate: (n: string, p?: any) => void }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { contentWidth, gutter } = useLayout();
  const { data, update } = useStore();
  const tMain = useTourTarget('graderecords-main');

  const classes = data.classes || [];
  const [classId, setClassId] = useState(classes[0]?.id || '');
  const cls = classes.find((c) => c.id === classId) || classes[0];
  const students = cls?.students || [];

  const [studentId, setStudentId] = useState(students[0]?.id || '');
  const student = students.find((s) => s.id === studentId) || students[0];

  const [view, setView] = useState<ReportView>('reportcard');
  const [mode, setMode] = useState<RangeMode>('month');
  const [monthKey, setMonthKey] = useState('');
  const [term, setTerm] = useState<TermFilter>('term1');
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [reportPeriod, setReportPeriod] = useState<'کوتاه' | 'نیم‌سال' | 'پایان سال'>('کوتاه');

  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState('');
  const previewRef = useRef<any>(null);

  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(''), 4000); };

  /* ---------------- کارنامهٔ ماهانه و سالانه (ادغام‌شده از سوابق ارزشیابی) ---------------- */

  /** ۹ ماه کارنامهٔ سال تحصیلی: مهر تا خرداد (با نام، نوبت و تعداد ثبت) */
  const months = useMemo(
    () => reportMonthsForYear(data.grades, data.academicYear, { studentId: student?.id }),
    [data.grades, data.academicYear, student?.id],
  );
  /** ماه پیش‌فرض: نخستین ماهی که ثبت دارد، وگرنه مهر */
  const defaultMonth = useMemo(() => (months.find((m) => m.count > 0) || months[0])?.key || '', [months]);
  const activeMonthKey = months.some((m) => m.key === monthKey) ? monthKey : defaultMonth;
  const activeMonth = months.find((m) => m.key === activeMonthKey);

  /** درس‌های ثبت‌شدهٔ این دانش‌آموز — ترتیب پایدار برای کارنامه */
  const subjectsOfStudent = useMemo(
    () => [...new Set(filterGrades(data.grades, { studentId: student?.id }).map((g) => g.subject))],
    [data.grades, student?.id],
  );

  const metaBase = (title: string, rangeLabel: string): ReportMeta => ({
    title,
    rangeLabel,
    schoolName: data.profile?.school || (data.profile?.schools || [])[0] || '',
    teacherName: data.profile?.teacherName || '',
    year: data.academicYear || '',
  });

  const report: StudentReport | null = useMemo(() => {
    if (!student) return null;
    return buildStudentReport({
      student,
      className: cls?.name,
      grade: cls?.grade,
      grades: data.grades,
      subjects: subjectsOfStudent,
      monthKey: mode === 'month' ? activeMonthKey : undefined,
      term: mode === 'year' ? term : undefined,
      year: data.academicYear,
    });
  }, [student, cls, data.grades, data.academicYear, subjectsOfStudent, mode, activeMonthKey, term]);

  const archive = useMemo(
    () => sortNewestFirst(filterGrades(data.grades, { studentId: student?.id })),
    [data.grades, student?.id],
  );

  const activeTerm = TERMS.find((t) => t.id === term)!;
  const rangeLabel = mode === 'month'
    ? (activeMonth ? activeMonth.label : '—')
    : `${activeTerm.label} (${activeTerm.note})`;
  const reportTitle = mode === 'month' ? 'کارنامهٔ ماهانه' : 'کارنامهٔ سالانه';
  const fileRange = mode === 'month' ? activeMonthKey : `${activeTerm.label}`;

  const doPdf = async () => {
    if (!report) return;
    setBusy('pdf');
    const html = studentReportHtml(report, metaBase(reportTitle, rangeLabel));
    const name = reportFileName([reportTitle, report.studentName, fileRange], 'pdf');
    const res = await exportReportCardPdf(html, name);
    setBusy('');
    flash(res === 'printed' ? 'پنجرهٔ چاپ باز شد؛ «ذخیره به‌صورت PDF» را بزن' : res === 'saved' ? 'PDF ذخیره شد ✓' : res === 'shared' ? 'PDF آمادهٔ اشتراک‌گذاری است ✓' : 'ذخیرهٔ PDF انجام نشد');
  };

  const doImage = async () => {
    if (!report) return;
    setBusy('png');
    const svg = studentReportSvg(report, metaBase(reportTitle, rangeLabel));
    const name = reportFileName([reportTitle, report.studentName, fileRange], 'png');
    const res = await exportReportCardImage({ ref: previewRef.current, svg }, name);
    setBusy('');
    flash(res === 'saved' ? 'تصویر کارنامه ذخیره شد ✓' : res === 'shared' ? 'تصویر آمادهٔ اشتراک‌گذاری است ✓' : 'ذخیرهٔ تصویر انجام نشد');
  };

  const doRosterPdf = async () => {
    if (!cls) return;
    setBusy('roster');
    const roster = buildRosterReport({
      cls, grades: data.grades,
      monthKey: mode === 'month' ? activeMonthKey : undefined,
      term: mode === 'year' ? term : undefined,
      year: data.academicYear,
    });
    const html = rosterReportHtml(roster, metaBase(
      mode === 'month' ? 'کارنامهٔ گروهی ماهانه' : 'کارنامهٔ گروهی سالانه',
      rangeLabel,
    ));
    const name = reportFileName(['کارنامه-گروهی', cls.name, fileRange], 'pdf');
    const res = await exportReportCardPdf(html, name);
    setBusy('');
    flash(res === 'printed' ? 'پنجرهٔ چاپ باز شد' : res === 'saved' ? 'کارنامهٔ گروهی ذخیره شد ✓' : res === 'shared' ? 'آمادهٔ اشتراک‌گذاری ✓' : 'ذخیره انجام نشد');
  };

  const removeRecord = (id: string) => {
    update((d) => ({ ...d, grades: (d.grades || []).filter((g) => g.id !== id) }));
    flash('رکورد حذف شد');
  };

  /* ---------------- تحلیل عملکرد (بخش پیشین گزارش‌ها) ---------------- */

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
    setBusy('rpdf');
    const res = await exportReportPdf(payload);
    setBusy('');
    flash(res === 'failed' ? 'ساخت PDF گزارش ممکن نشد.' : res === 'printed' ? 'صفحهٔ چاپ گزارش آماده شد؛ «ذخیره به‌صورت PDF» را انتخاب کنید.' : 'گزارش PDF آمادهٔ اشتراک‌گذاری شد.');
  };

  const exportXlsx = async () => {
    const payload = reportPayload();
    if (!payload) return;
    setBusy('rxlsx');
    const res = await exportReportXlsx(payload);
    setBusy('');
    flash(res === 'failed' ? 'ساخت فایل Excel ممکن نشد.' : 'فایل Excel گزارش آمادهٔ ذخیره یا اشتراک‌گذاری شد.');
  };

  /* ---------------- نمایش ---------------- */

  const classPicker = (
    <>
      <T size={12} weight="800" color={theme.subtext} style={{ marginBottom: 6 }}>کلاس / پایه</T>
      <SelectRow
        options={classes.map((c) => ({ label: c.name, value: c.id }))}
        value={cls?.id || ''}
        onChange={(v) => { setClassId(v); setStudentId(''); }}
      />
      <T size={12} weight="800" color={theme.subtext} style={{ marginBottom: 6, marginTop: 10 }}>دانش‌آموز</T>
      {students.length
        ? <Dropdown title="دانش‌آموز" options={students.map((s) => ({ label: s.name, value: s.id }))} value={student?.id || ''} onChange={setStudentId} />
        : <T size={12} color={theme.muted}>در این کلاس دانش‌آموزی ثبت نشده است.</T>}
    </>
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <Header onBack={onBack} title="گزارش‌ها و کارنامه" subtitle="کارنامهٔ ماهانه و سالانه، سوابق ارزشیابی و تحلیل عملکرد" />
      <ScrollView contentContainerStyle={{ paddingHorizontal: gutter, paddingTop: 14, paddingBottom: insets.bottom + 150, alignSelf: 'center', width: '100%', maxWidth: contentWidth }}>
        {classes.length === 0 ? (
          <EmptyState icon="school-outline" title="کلاسی ثبت نشده" subtitle="برای دیدن گزارش و کارنامه، اول در «کلاس‌های من» کلاس بساز" />
        ) : (
          <>
            {/* انتخاب کلاس و دانش‌آموز — مشترک میان هر سه نما */}
            <View ref={tMain as any} collapsable={false}>{classPicker}</View>

            {/* نمای یکپارچه: کارنامه | سوابق ارزشیابی | تحلیل عملکرد */}
            <View style={{ flexDirection: 'row-reverse', gap: 7, marginTop: 12 }}>
              {VIEWS.map((v) => {
                const on = view === v.key;
                return (
                  <Pressable
                    key={v.key}
                    onPress={() => setView(v.key)}
                    accessibilityRole="tab"
                    accessibilityLabel={v.label}
                    accessibilityState={{ selected: on }}
                    style={{
                      flex: 1, minHeight: 46, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 6,
                      paddingVertical: 10, paddingHorizontal: 6, borderRadius: 14,
                      backgroundColor: on ? theme.primary : theme.cardAlt,
                      borderWidth: 1, borderColor: on ? theme.primary : theme.border,
                    }}
                  >
                    <Ionicons name={v.icon as any} size={16} color={on ? '#fff' : theme.subtext} />
                    <T size={11.5} weight="800" color={on ? '#fff' : theme.subtext} numberOfLines={1}>{v.label}</T>
                  </Pressable>
                );
              })}
            </View>

            {!!msg && <FlashNote msg={msg} style={{ marginTop: 10, marginBottom: 2 }} />}

            {/* ------------------------------------------------------------------ */}
            {/* ۱) کارنامهٔ ماهانه و سالانه                                          */}
            {/* ------------------------------------------------------------------ */}
            {view === 'reportcard' && (
              !student ? (
                <EmptyState icon="person-outline" title="دانش‌آموزی انتخاب نشده" subtitle="از فهرست بالا یک دانش‌آموز انتخاب کن" />
              ) : (
                <>
                  <SectionHeader icon="calendar-outline" title="بازهٔ کارنامه" subtitle={`سال تحصیلی ${toFa(data.academicYear || '—')}`} />
                  <Card>
                    {/* ماهانه / سالانه */}
                    <Row gap={8}>
                      {([['month', 'ماهانه', 'calendar-outline'], ['year', 'سالانه', 'calendar-number-outline']] as const).map(([m, label, icon]) => {
                        const on = mode === m;
                        return (
                          <Pressable key={m} onPress={() => setMode(m as RangeMode)} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: on }}
                            style={{ flex: 1, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 7, paddingVertical: 11, borderRadius: 14, backgroundColor: on ? theme.primary : theme.cardAlt, borderWidth: 1, borderColor: on ? theme.primary : theme.border }}>
                            <Ionicons name={icon as any} size={17} color={on ? '#fff' : theme.subtext} />
                            <T size={13} weight="800" color={on ? '#fff' : theme.subtext}>{label}</T>
                          </Pressable>
                        );
                      })}
                    </Row>

                    {/* کارنامهٔ ماهانه: مهر تا خرداد */}
                    {mode === 'month' && (
                      <>
                        <T size={11.5} weight="700" color={theme.subtext} style={{ marginTop: 12, marginBottom: 7 }}>ماه را انتخاب کن (مهر تا خرداد)</T>
                        <View style={{ flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 7 }}>
                          {months.map((m) => {
                            const on = m.key === activeMonthKey;
                            return (
                              <Pressable key={m.key} onPress={() => setMonthKey(m.key)} accessibilityRole="button"
                                accessibilityLabel={`${m.label}${m.count ? `، ${m.count} ثبت` : '، بدون ثبت'}`} accessibilityState={{ selected: on }}
                                style={{ backgroundColor: on ? theme.primary : theme.cardAlt, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderColor: on ? theme.primary : (m.count ? theme.primary + '55' : theme.border) }}>
                                <T size={11.5} weight="800" color={on ? '#fff' : (m.count ? theme.text : theme.muted)}>
                                  {`${m.name}${m.count ? ` • ${toFa(m.count)}` : ''}`}
                                </T>
                              </Pressable>
                            );
                          })}
                        </View>
                        <T size={11} color={theme.muted} style={{ marginTop: 9, lineHeight: 18 }}>
                          {activeMonth ? `${activeMonth.label} • ${activeMonth.term === 1 ? 'نوبت اول' : 'نوبت دوم'} — عدد کنار نام ماه، تعداد ثبت‌های همان ماه است.` : ''}
                        </T>
                      </>
                    )}

                    {/* کارنامهٔ سالانه: نوبت اول و دوم */}
                    {mode === 'year' && (
                      <>
                        <T size={11.5} weight="700" color={theme.subtext} style={{ marginTop: 12, marginBottom: 7 }}>نوبت تحصیلی</T>
                        <Row gap={8}>
                          {TERMS.map((t) => {
                            const on = t.id === term;
                            return (
                              <Pressable key={t.id} onPress={() => setTerm(t.id)} accessibilityRole="button"
                                accessibilityLabel={`${t.label} — ${t.note}`} accessibilityState={{ selected: on }}
                                style={{ flex: 1, paddingVertical: 10, paddingHorizontal: 10, borderRadius: 14, backgroundColor: on ? theme.primarySoft : theme.cardAlt, borderWidth: 1, borderColor: on ? theme.primary : theme.border, alignItems: 'center' }}>
                                <T size={13} weight="800" color={on ? theme.primary : theme.text}>{t.label}</T>
                                <T size={10.5} color={on ? theme.primary : theme.muted} style={{ marginTop: 3 }}>{t.note}</T>
                              </Pressable>
                            );
                          })}
                        </Row>
                        <T size={11} color={theme.muted} style={{ marginTop: 9, lineHeight: 18 }}>
                          {`میانگین وزن ماه‌های ${activeTerm.note} در همین کارنامه برای ${activeTerm.label} ثبت می‌شود؛ سطح هر درس هم میانگین همان ماه‌ها است.`}
                        </T>
                      </>
                    )}
                  </Card>

                  {/* کارنامه */}
                  {report && (
                    <View ref={previewRef as any} collapsable={false}>
                      <SectionHeader icon="document-text-outline" title={`${reportTitle} — ${student.name}`} subtitle={`${rangeLabel} • ${cls?.name || ''}${cls?.grade ? ` • پایهٔ ${cls.grade}` : ''}`} />
                      <Card>
                        <View style={{ flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 7 }}>
                          {LEVELS_BEST_FIRST.map((lvl) => (
                            <Pill key={lvl} label={`${lvl}: ${toFa(report.counts[lvl])}`} color={LEVEL_COLORS[lvl]} bg={theme.cardAlt} />
                          ))}
                        </View>
                        <T size={12} color={theme.subtext} style={{ marginTop: 9, lineHeight: 20 }}>
                          {`ثبت‌ها در این بازه: ${toFa(report.totalRecords)} • میانگین وزن: ${toFa(Math.round(report.averageWeight * 10) / 10)} از ۴`}
                        </T>

                        {report.rows.length === 0 ? (
                          <T size={12} color={theme.muted} style={{ marginTop: 12 }}>
                            {mode === 'month' ? 'در این ماه ارزشیابی‌ای ثبت نشده است.' : `در ${activeTerm.label} ارزشیابی‌ای ثبت نشده است.`}
                          </T>
                        ) : (
                          <View style={{ marginTop: 12 }}>
                            {report.rows.map((row) => (
                              <View key={row.subject} style={{ backgroundColor: theme.cardAlt, borderRadius: 14, padding: 11, marginBottom: 8 }}>
                                <Row style={{ justifyContent: 'space-between' }}>
                                  <T size={13.5} weight="800" style={{ flex: 1 }} numberOfLines={1}>{row.subject}</T>
                                  {row.level ? (
                                    <View style={{ backgroundColor: LEVEL_COLORS[row.level], borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}>
                                      <T size={11} weight="800" color="#fff">{row.level}</T>
                                    </View>
                                  ) : (
                                    <T size={11} color={theme.muted}>ثبت نشده</T>
                                  )}
                                </Row>
                                {!!row.note && (
                                  <T size={11.5} color={theme.subtext} style={{ marginTop: 6, lineHeight: 19 }}>{row.note}</T>
                                )}
                                <Row style={{ justifyContent: 'space-between', marginTop: 6 }}>
                                  <T size={10.5} color={theme.muted}>{row.dateKey ? faDateLabel(row.dateKey) : ''}</T>
                                  <T size={10.5} color={row.trend > 0 ? '#0F7A38' : row.trend < 0 ? '#C42B31' : theme.muted}>
                                    {row.trend > 0 ? `▲ ${toFa(row.trend)}` : row.trend < 0 ? `▼ ${toFa(Math.abs(row.trend))}` : `${toFa(row.count)} ثبت`}
                                  </T>
                                </Row>
                              </View>
                            ))}
                          </View>
                        )}

                        <View style={{ backgroundColor: theme.primarySoft, borderRadius: 14, padding: 11, marginTop: 4 }}>
                          <T size={12} weight="700" color={theme.primary} style={{ lineHeight: 20 }}>{report.summary}</T>
                          {report.needsHelp.length > 0 && (
                            <T size={11.5} color={theme.primary} style={{ marginTop: 5, lineHeight: 19 }}>{`نیازمند تلاش بیشتر در: ${report.needsHelp.join('، ')}`}</T>
                          )}
                        </View>
                      </Card>
                    </View>
                  )}

                  {/* خروجی‌های کارنامه */}
                  <SectionHeader icon="download-outline" title="ذخیره و ارسال کارنامه" subtitle="PDF یا تصویر کارنامه" />
                  <Card>
                    <Row gap={8}>
                      <Button label={busy === 'pdf' ? 'در حال ساخت…' : 'ذخیره PDF'} icon="document-text-outline" disabled={!!busy} onPress={() => void doPdf()} style={{ flex: 1 }} />
                      <Button label={busy === 'png' ? 'در حال ساخت…' : 'ذخیره تصویر'} icon="image-outline" variant="soft" disabled={!!busy} onPress={() => void doImage()} style={{ flex: 1 }} />
                    </Row>
                    <Row gap={8} style={{ marginTop: 8 }}>
                      <Button label={busy === 'roster' ? 'در حال ساخت…' : 'کارنامهٔ گروهی کلاس (PDF)'} icon="albums-outline" variant="soft" disabled={!!busy} onPress={() => void doRosterPdf()} style={{ flex: 1 }} />
                    </Row>
                    <T size={11} color={theme.muted} style={{ marginTop: 9, lineHeight: 18 }}>
                      کارنامهٔ گروهی همهٔ دانش‌آموزان این کلاس را در یک برگه (یک ستون برای هر درس) نگه می‌دارد؛ برای مرور سریع یا ارائه به مدیر مناسب است.
                    </T>
                    <T size={11} color={theme.muted} style={{ marginTop: 9, lineHeight: 18 }}>
                      {`کارنامه‌ها با نام «${APP_NAME}» و نام معلم و مدرسهٔ ثبت‌شده در «مدیریت سال تحصیلی» ساخته می‌شوند.`}
                    </T>
                  </Card>
                </>
              )
            )}

            {/* ------------------------------------------------------------------ */}
            {/* ۲) سوابق ارزشیابی — آرشیو کامل ثبت‌ها                                */}
            {/* ------------------------------------------------------------------ */}
            {view === 'records' && (
              !student ? (
                <EmptyState icon="person-outline" title="دانش‌آموزی انتخاب نشده" subtitle="از فهرست بالا یک دانش‌آموز انتخاب کن" />
              ) : (
                <>
                  <SectionHeader icon="archive-outline" title="آرشیو کامل ارزشیابی‌ها" subtitle={`${toFa(archive.length)} ثبت برای ${student.name}`} />
                  <Card>
                    {archive.length === 0 ? (
                      <T size={12} color={theme.muted}>هنوز ارزشیابی‌ای برای این دانش‌آموز ثبت نشده است.</T>
                    ) : (
                      <>
                        {(archiveOpen ? archive : archive.slice(0, 6)).map((g) => (
                          <Row key={g.id} style={{ justifyContent: 'space-between', paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: theme.border }}>
                            <View style={{ flex: 1 }}>
                              <Row gap={7}>
                                <T size={12.5} weight="800">{g.subject}</T>
                                <View style={{ backgroundColor: (LEVEL_COLORS as any)[g.value] || theme.muted, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 }}>
                                  <T size={10.5} weight="800" color="#fff">{g.value}</T>
                                </View>
                              </Row>
                              <T size={10.5} color={theme.muted} style={{ marginTop: 3 }}>{`${faDateLabel(g.dateKey)} • ${shortDateLabel(g.dateKey)}`}</T>
                              {!!g.note && <T size={11} color={theme.subtext} style={{ marginTop: 4, lineHeight: 18 }}>{g.note}</T>}
                            </View>
                            <Pressable onPress={() => removeRecord(g.id)} hitSlop={8} accessibilityRole="button" accessibilityLabel="حذف این ثبت"
                              style={{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}>
                              <Ionicons name="trash-outline" size={16} color={theme.danger} />
                            </Pressable>
                          </Row>
                        ))}
                        {archive.length > 6 && (
                          <Button label={archiveOpen ? 'بستن فهرست' : `نمایش همهٔ ${toFa(archive.length)} ثبت`} icon={archiveOpen ? 'chevron-up-outline' : 'chevron-down-outline'}
                            variant="ghost" onPress={() => setArchiveOpen((v) => !v)} style={{ marginTop: 8 }} />
                        )}
                      </>
                    )}
                  </Card>

                  <Button
                    label="دیدن کارنامهٔ همین دانش‌آموز"
                    icon="ribbon-outline"
                    variant="soft"
                    onPress={() => setView('reportcard')}
                    style={{ marginTop: 12 }}
                  />
                </>
              )
            )}

            {/* ------------------------------------------------------------------ */}
            {/* ۳) تحلیل عملکرد کلاس (بخش پیشین گزارش‌ها)                            */}
            {/* ------------------------------------------------------------------ */}
            {view === 'analysis' && (
              <>
                <SectionHeader icon="analytics-outline" title="بازهٔ گزارش" subtitle="بازهٔ خروجی‌های تحلیلی را انتخاب کن" />
                <View style={{ flexDirection: 'row-reverse', gap: 8, marginBottom: 10 }}>
                  {(['کوتاه', 'نیم‌سال', 'پایان سال'] as const).map((period) => (
                    <Pressable key={period} onPress={() => setReportPeriod(period)} accessibilityRole="button" accessibilityLabel={`گزارش ${period}`}
                      style={{ flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 40, borderRadius: 10, borderWidth: 1, borderColor: reportPeriod === period ? theme.primary : theme.border, backgroundColor: reportPeriod === period ? theme.primary : theme.card, paddingVertical: 9 }}>
                      <T size={11.5} weight="800" color={reportPeriod === period ? (theme.dark ? theme.bg : '#fff') : theme.subtext}>{period}</T>
                    </Pressable>
                  ))}
                </View>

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

                <SectionHeader icon="ribbon-outline" title="ارزشیابی توصیفی دانش‌آموزان" subtitle="تعداد ارزشیابی‌های توصیفی ثبت‌شده برای هر دانش‌آموز" />
                {studentsDesc.length === 0 ? (
                  <EmptyState icon="document-text-outline" title="ارزشیابی ثبت نشده" subtitle="در صفحهٔ «ثبت ارزشیابی» برای دانش‌آموزان سطح عملکرد ثبت کن تا گزارش ساخته شود" />
                ) : studentsDesc.map(({ s, count }) => (
                  <Card key={s.id} style={{ marginBottom: 9, paddingVertical: 11 }} onPress={() => navigate('People', { classId: cls?.id, studentId: s.id })}>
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
                  <Button label={busy === 'rpdf' ? 'در حال ساخت گزارش…' : 'خروجی PDF چاپی'} icon="document-outline" variant="soft" disabled={!!busy} onPress={exportPdf} />
                  <Button label={busy === 'rxlsx' ? 'در حال ساخت گزارش…' : 'خروجی Excel'} icon="grid-outline" variant="soft" disabled={!!busy} onPress={exportXlsx} />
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
          </>
        )}
      </ScrollView>
    </View>
  );
}
