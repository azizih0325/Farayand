/**
 * فرایند ارزشیابی — دستیار هوشمند معلم
 * طراحی و توسعه: حمید عزیزی
 * © ۱۴۰۵ — کلیه حقوق محفوظ است.
 *
 * «سوابق ارزشیابی» — آرشیو کامل ارزشیابی توصیفی + کارنامهٔ ماهانه و سالانه
 * ------------------------------------------------------------------
 *  • کارنامهٔ ماهانه: مهر، آبان، آذر، دی، بهمن، اسفند، فروردین، اردیبهشت، خرداد (همه قابل انتخاب)
 *  • کارنامهٔ سالانه: نوبت اول (مهر تا پایان دی) و نوبت دوم (بهمن تا پایان خرداد)
 *    میانگین ماه‌های هر نوبت، همان‌جا برای آن نوبت ثبت می‌شود.
 *  • خروجی PDF و تصویر برای هر دانش‌آموز، و کارنامهٔ گروهی کلاس
 */
import React, { useMemo, useRef, useState } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '../../lib/icons';
import { Header } from '../../components/Header';
import {
  T, Card, Row, Sheet, Button, Pill, EmptyState, useTheme, useLayout,
  FlashNote, SectionHeader, SelectRow, Dropdown,
} from '../../components/ui';
import { useStore } from '../../lib/store';
import { toFa, shortDateLabel } from '../../lib/persian';
import { useTourTarget } from '../../components/tour/registry';
import {
  LEVEL_COLORS, LEVELS_BEST_FIRST, faDateLabel, buildStudentReport, buildRosterReport,
  studentReportHtml, rosterReportHtml, studentReportSvg, reportFileName,
  filterGrades, sortNewestFirst, reportMonthsForYear, TERMS,
  type StudentReport, type ReportMeta, type TermFilter,
} from '../../lib/teacher/gradeRecords';
import { exportReportCardPdf, exportReportCardImage } from '../../lib/teacher/reportCardExport';
import { APP_NAME } from '../../lib/brand';

type RangeMode = 'month' | 'year';

export function GradeRecords({ onBack }: { onBack: () => void }) {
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

  const [mode, setMode] = useState<RangeMode>('month');
  const [monthKey, setMonthKey] = useState('');
  const [term, setTerm] = useState<TermFilter>('term1');

  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState('');
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const previewRef = useRef<any>(null);

  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(''), 3800); };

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

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <Header onBack={onBack} title="سوابق ارزشیابی" subtitle="آرشیو کامل و کارنامهٔ ماهانه و سالانه" />
      <ScrollView contentContainerStyle={{ paddingHorizontal: gutter, paddingTop: 14, paddingBottom: insets.bottom + 150, alignSelf: 'center', width: '100%', maxWidth: contentWidth }}>
        {classes.length === 0 ? (
          <EmptyState icon="ribbon-outline" title="کلاسی ثبت نشده" subtitle="اول از «کلاس‌های من» یک کلاس و دانش‌آموزانش را اضافه کن" />
        ) : (
          <>
            {/* انتخاب پایه و دانش‌آموز */}
            <View ref={tMain as any} collapsable={false}>
              <T size={12} weight="800" color={theme.subtext} style={{ marginBottom: 6 }}>کلاس / پایه</T>
              <SelectRow options={classes.map((c) => ({ label: c.name, value: c.id }))} value={cls?.id || ''} onChange={(v) => { setClassId(v); setStudentId(''); }} />
              <T size={12} weight="800" color={theme.subtext} style={{ marginBottom: 6, marginTop: 10 }}>دانش‌آموز</T>
              {students.length
                ? <Dropdown title="دانش‌آموز" options={students.map((s) => ({ label: s.name, value: s.id }))} value={student?.id || ''} onChange={setStudentId} />
                : <T size={12} color={theme.muted}>در این کلاس دانش‌آموزی ثبت نشده است.</T>}
            </View>

            {!!student && (
              <>
                {/* بازهٔ کارنامه */}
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

                {!!msg && <FlashNote msg={msg} style={{ marginTop: 10, marginBottom: 2 }} />}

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

                {/* خروجی‌ها */}
                <SectionHeader icon="download-outline" title="ذخیره و ارسال" subtitle="PDF یا تصویر کارنامه" />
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
                </Card>

                {/* آرشیو کامل */}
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

                <Pressable onPress={() => setHelpOpen(true)} accessibilityRole="button" accessibilityLabel="راهنمای کارنامه"
                  style={{ marginTop: 16, flexDirection: 'row-reverse', alignItems: 'center', gap: 9, backgroundColor: theme.cardAlt, borderRadius: 14, padding: 12 }}>
                  <Ionicons name="information-circle-outline" size={18} color={theme.primary} />
                  <T size={11.5} color={theme.subtext} style={{ flex: 1, lineHeight: 19 }}>
                    {`کارنامه‌ها با نام «${APP_NAME}» و نام معلم و مدرسهٔ ثبت‌شده در «مدیریت سال تحصیلی» ساخته می‌شوند.`}
                  </T>
                </Pressable>
              </>
            )}
          </>
        )}
      </ScrollView>

      <Sheet visible={helpOpen} onClose={() => setHelpOpen(false)} title="کارنامه چگونه ساخته می‌شود؟">
        <T size={12.5} color={theme.subtext} style={{ lineHeight: 22, marginBottom: 10 }}>
          {'کارنامهٔ ماهانه: یکی از ۹ ماه مهر، آبان، آذر، دی، بهمن، اسفند، فروردین، اردیبهشت و خرداد را انتخاب می‌کنی و فقط ثبت‌های همان ماه دیده می‌شود.\nکارنامهٔ سالانه: نوبت اول (مهر تا پایان دی) یا نوبت دوم (بهمن تا پایان خرداد)؛ میانگین وزن ماه‌های همان نوبت در کارنامه ثبت می‌شود.\nستون‌ها: مواد درسی، سطح عملکردی، توصیف عملکرد معلم و پیشنهاد متناسب با همان سطح.\nخروجی PDF برای چاپ A4 و خروجی تصویر برای ارسال به خانواده یا نگه‌داری در پروندهٔ دانش‌آموز است.'}
        </T>
        <Button label="متوجه شدم" icon="checkmark" onPress={() => setHelpOpen(false)} />
      </Sheet>
    </View>
  );
}
