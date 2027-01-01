/**
 * فرایند ارزشیابی — دستیار هوشمند معلم
 * طراحی و توسعه: حمید عزیزی
 * © ۱۴۰۵ — کلیه حقوق محفوظ است.
 *
 * صفحهٔ «ثبت ارزشیابی» — ارزشیابی توصیفی مقطع ابتدایی
 * ------------------------------------------------------------------
 * ساختار کار از الگوی رسمی «ارزشیابی توصیفی» (آیین‌نامه و سامانهٔ سیدا) گرفته شده:
 *   ۱) انتخاب کلاس و پایه
 *   ۲) انتخاب درس از فهرست رسمی درس‌های ابتدایی
 *   ۳) برای هر دانش‌آموز، ثبت سطح عملکرد در چهار مقیاس:
 *      خیلی خوب / خوب / قابل قبول / نیاز به تلاش بیشتر
 *   ۴) «توصیف عملکرد» (بازخورد کیفی) کنار هر سطح — با بانک جملهٔ آماده
 *   ۵) فهرست ارزشیابی‌های ثبت‌شده با حذف، و کارنامهٔ کلاسی برای مرور/چاپ
 */
import React, { useEffect, useMemo, useState } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '../../lib/icons';
import { Header } from '../../components/Header';
import { T, Card, Row, Sheet, Field, Button, SelectRow, Dropdown, EmptyState, Pill, useTheme, useLayout, FlashNote, SectionHeader } from '../../components/ui';
import { useStore, uid, DESCRIPTIVE_LEVELS, type TeacherGrade } from '../../lib/store';
import { toFa, toEn, todayKeyJ, shortDateLabel } from '../../lib/persian';
import { subjectsForGrade } from '../../lib/teacher/taxonomy';
import { useTourTarget } from '../../components/tour/registry';
import { inkOn } from '../../lib/theme';

/* ------------------------------------------------------------------ */
/* قالب‌های آمادهٔ «توصیف عملکرد» بر پایهٔ چهار سطح مصوب               */
/* ------------------------------------------------------------------ */
const DESCRIPTOR_POOL: Record<(typeof DESCRIPTIVE_LEVELS)[number], string[]> = {
  'خیلی خوب': [
    'به تمامی اهداف آموزشی درس تسلط کامل دارد و مفاهیم را با دقت به کار می‌گیرد.',
    'با علاقه و کنجکاوی در فعالیت‌های کلاسی مشارکت می‌کند و پاسخ‌هایش دقیق است.',
    'مفاهیم درس را به‌خوبی به موقعیت‌های روزمره پیوند می‌زند.',
    'تکالیف و فعالیت‌ها را با کیفیت عالی و سر وقت انجام می‌دهد.',
  ],
  'خوب': [
    'به اهداف اصلی درس رسیده و در برخی موارد جزئی نیاز به تمرین دارد.',
    'در بیشتر فعالیت‌ها خوب عمل می‌کند و با راهنمایی اندک به پاسخ درست می‌رسد.',
    'مفاهیم را درک کرده است؛ تمرین بیشتر دقت او را بالا می‌برد.',
  ],
  'قابل قبول': [
    'به حداقل‌های آموزشی رسیده است و برای تثبیت یادگیری به تمرین بیشتری نیاز دارد.',
    'در برخی مباحث درس به‌خوبی عمل می‌کند؛ تمرین مستمر در خانه توصیه می‌شود.',
    'با کمک معلم تکالیف را انجام می‌دهد؛ همراهی خانواده در تمرین‌ها مؤثر است.',
  ],
  'نیاز به تلاش بیشتر': [
    'برای رسیدن به اهداف درس به آموزش جبرانی و تمرین‌های هدفمند نیاز دارد.',
    'در یادگیری مفاهیم پایهٔ این درس با چالش روبه‌روست؛ حمایت بیشتری لازم است.',
    'به راهنمایی گام‌به‌گام معلم و تمرین‌های ساده‌تر نیاز دارد تا به انتظارها برسد.',
  ],
};

const LEVEL_COLORS: Record<(typeof DESCRIPTIVE_LEVELS)[number], string> = {
  'خیلی خوب': '#0F7A38',
  'خوب': '#0F8078',
  'قابل قبول': '#A85A05',
  'نیاز به تلاش بیشتر': '#C42B31',
};

export function GradeBook({ onBack }: { onBack: () => void }) {
  const theme = useTheme();
  const tMain = useTourTarget('gradebook-main');
  const insets = useSafeAreaInsets();
  const { contentWidth, gutter } = useLayout();
  const { data, update } = useStore();
  const classes = data.classes || [];

  const [classId, setClassId] = useState(classes[0]?.id || '');
  const cls = classes.find((c) => c.id === classId) || classes[0];
  const students = cls?.students || [];
  const subjects = useMemo(() => subjectsForGrade(cls?.grade), [cls?.grade]);
  const [subject, setSubject] = useState(subjects[0] || 'فارسی');

  // شیت ثبت/ویرایش
  const [editStudentId, setEditStudentId] = useState<string | null>(null);
  const [value, setValue] = useState('');
  const [note, setNote] = useState('');
  // کارنامه کلاسی
  const [reportOpen, setReportOpen] = useState(false);
  const [msg, setMsg] = useState('');
  const today = todayKeyJ();

  useEffect(() => {
    if (cls && !subjects.includes(subject)) setSubject(subjects[0] || '');
  }, [cls?.id]); // eslint-disable-line

  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(''), 3500); };

  /** همهٔ ارزشیابی‌های توصیفی این دانش‌آموز در این درس (تازه‌ترین اول) */
  const gradesOf = (studentId: string, subj = subject) =>
    (data.grades || [])
      .filter((g) => g.studentId === studentId && g.classId === cls?.id && g.subject === subj && g.kind === 'descriptive')
      .sort((a, b) => b.dateKey.localeCompare(a.dateKey));

  /** آخرین سطح ثبت‌شدهٔ هر دانش‌آموز در درس جاری */
  const latestLevel = (studentId: string) => gradesOf(studentId)[0];

  const saveGrade = (studentId: string, val: string, nt = '') => {
    if (!cls) return;
    const v = val.trim();
    if (!v) { flash('اول سطح عملکرد را انتخاب کن'); return; }
    update((d) => {
      const rec: TeacherGrade = {
        id: uid(), studentId, classId: cls.id, subject, kind: 'descriptive',
        value: v, dateKey: today, note: nt.trim() || undefined, year: d.academicYear,
      };
      // هر دانش‌آموز در هر درس و هر روز یک رکورد دارد؛ ثبت دوباره جایگزین می‌شود
      const rest = (d.grades || []).filter((g) => !(g.studentId === studentId && g.classId === cls.id && g.subject === subject && g.kind === 'descriptive' && g.dateKey === today));
      return { ...d, grades: [...rest, rec] };
    });
    flash('ارزشیابی توصیفی ثبت شد ✓');
  };

  const removeGrade = (id: string) => update((d) => ({ ...d, grades: (d.grades || []).filter((g) => g.id !== id) }));

  const openEdit = (studentId: string) => {
    const g = latestLevel(studentId);
    setEditStudentId(studentId);
    setValue(g?.value || '');
    setNote(g?.note || '');
  };

  const editStudent = students.find((s) => s.id === editStudentId);

  /** آمار دروس این کلاس برای کارنامه: درصد هر سطح در هر درس */
  const classReport = useMemo(() => {
    const rows = subjects.map((subj) => {
      const counts: Record<string, number> = { 'خیلی خوب': 0, 'خوب': 0, 'قابل قبول': 0, 'نیاز به تلاش بیشتر': 0 };
      let done = 0;
      for (const st of students) {
        const lv = gradesOf(st.id, subj)[0]?.value;
        if (lv && counts[lv] !== undefined) { counts[lv] += 1; done += 1; }
      }
      return { subj, counts, done };
    });
    return rows;
  }, [subjects, students, data.grades, cls?.id]); // eslint-disable-line

  const doneCount = students.filter((st) => !!latestLevel(st.id)).length;

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <Header onBack={onBack} title="ثبت ارزشیابی" subtitle="ارزشیابی توصیفی مقطع ابتدایی — چهار سطح مصوب" />
      <ScrollView contentContainerStyle={{ paddingHorizontal: gutter, paddingTop: 14, paddingBottom: insets.bottom + 110, alignSelf: 'center', width: '100%', maxWidth: contentWidth }}>
        {classes.length === 0 ? (
          <EmptyState icon="ribbon-outline" title="کلاسی ثبت نشده" subtitle="اول از «کلاس‌های من» یک کلاس و دانش‌آموزانش را اضافه کن" />
        ) : (
          <>
            {/* انتخاب کلاس و درس */}
            <View ref={tMain as any} collapsable={false}>
              <T size={12} weight="800" color={theme.subtext} style={{ marginBottom: 6 }}>کلاس / پایه</T>
              <SelectRow options={classes.map((c) => ({ label: c.name, value: c.id }))} value={cls?.id || ''} onChange={setClassId} />
              <T size={12} weight="800" color={theme.subtext} style={{ marginBottom: 6, marginTop: 10 }}>درس</T>
              <Dropdown title="درس" options={subjects.map((s) => ({ label: s, value: s }))} value={subject} onChange={setSubject} />
            </View>

            {/* خلاصهٔ وضعیت درس */}
            <Card style={{ marginTop: 10, paddingVertical: 12 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <T size={12.5} weight="700" color={theme.subtext}>{`ثبت‌شده در این درس: ${toFa(doneCount)} از ${toFa(students.length)}`}</T>
                <Pressable onPress={() => setReportOpen(true)} accessibilityRole="button" accessibilityLabel="کارنامهٔ کلاسی"
                  style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 5, backgroundColor: theme.primarySoft, borderRadius: 999, paddingHorizontal: 11, paddingVertical: 7 }}>
                  <Ionicons name="document-text-outline" size={15} color={theme.primary} />
                  <T size={11.5} weight="800" color={theme.primary}>کارنامهٔ کلاسی</T>
                </Pressable>
              </Row>
              <View style={{ height: 6, borderRadius: 999, backgroundColor: theme.cardAlt, marginTop: 9, overflow: 'hidden' }}>
                <View style={{ width: `${students.length ? Math.round((doneCount / students.length) * 100) : 0}%`, height: 6, backgroundColor: theme.primary }} />
              </View>
            </Card>

            {!!msg && <FlashNote msg={msg} style={{ marginTop: 10, marginBottom: 4 }} />}

            {/* دانش‌آموزان */}
            {students.map((st) => {
              const gs = gradesOf(st.id);
              const latest = gs[0];
              const lv = latest?.value as (typeof DESCRIPTIVE_LEVELS)[number] | undefined;
              return (
                <Card key={st.id} style={{ marginTop: 10, paddingVertical: 12 }}>
                  <Row style={{ justifyContent: 'space-between' }}>
                    <Row gap={12} style={{ flex: 1 }}>
                      <View style={{ width: 40, height: 40, borderRadius: 18, backgroundColor: theme.accent + '20', alignItems: 'center', justifyContent: 'center' }}>
                        <T size={13} weight="800" color={theme.accent}>{(st.name || '?').trim().charAt(0)}</T>
                      </View>
                      <View style={{ flex: 1 }}>
                        <T weight="700" numberOfLines={1}>{st.name}</T>
                        <T size={12} color={theme.muted} style={{ marginTop: 2, lineHeight: 18 }}>
                          {latest ? `آخرین ثبت: ${shortDateLabel(latest.dateKey)}` : 'هنوز ارزشیابی‌ای ثبت نشده'}
                        </T>
                      </View>
                    </Row>
                    <Pressable onPress={() => openEdit(st.id)} hitSlop={8} accessibilityLabel={`ثبت ارزشیابی ${st.name}`}
                      style={{ minWidth: 44, minHeight: 44, marginVertical: -10, marginHorizontal: -8, alignItems: 'center', justifyContent: 'center' }}>
                      <Ionicons name="create-outline" size={20} color={theme.primary} />
                    </Pressable>
                  </Row>

                  {/* چهار سطح مصوب — با یک لمس ثبت می‌شود */}
                  <View style={{ flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 7, marginTop: 10 }}>
                    {DESCRIPTIVE_LEVELS.map((level) => {
                      const active = lv === level;
                      const tint = LEVEL_COLORS[level];
                      return (
                        <Pressable key={level} onPress={() => saveGrade(st.id, level)} accessibilityRole="button"
                          accessibilityLabel={`${st.name}: ${level}`} accessibilityState={{ selected: active }}
                          style={{ backgroundColor: active ? tint : theme.cardAlt, borderRadius: 999, paddingHorizontal: 11, paddingVertical: 7, borderWidth: 1, borderColor: active ? tint : theme.border }}>
                          <T size={11.5} weight="800" color={active ? inkOn(tint, theme) : theme.subtext}>{level}</T>
                        </Pressable>
                      );
                    })}
                  </View>

                  {/* توصیف عملکرد ثبت‌شده */}
                  {latest?.note ? (
                    <View style={{ marginTop: 9, backgroundColor: theme.cardAlt, borderRadius: 14, padding: 9 }}>
                      <T size={11.5} color={theme.subtext} style={{ lineHeight: 19 }}>{latest.note}</T>
                    </View>
                  ) : null}

                  {/* تاریخچه */}
                  {gs.length > 0 && (
                    <View style={{ marginTop: 8 }}>
                      {gs.slice(0, 3).map((g) => (
                        <Row key={g.id} style={{ justifyContent: 'space-between', paddingVertical: 2 }}>
                          <T size={11.5} color={theme.muted} style={{ flex: 1, lineHeight: 18 }}>
                            {`${shortDateLabel(g.dateKey)} — ${g.value}`}
                          </T>
                          <Pressable onPress={() => removeGrade(g.id)} hitSlop={6} accessibilityLabel="حذف ارزشیابی"
                            style={{ minWidth: 44, minHeight: 44, marginVertical: -10, marginHorizontal: -8, alignItems: 'center', justifyContent: 'center' }}>
                            <Ionicons name="trash-outline" size={15} color={theme.danger} />
                          </Pressable>
                        </Row>
                      ))}
                    </View>
                  )}
                </Card>
              );
            })}
            {students.length === 0 && <EmptyState icon="people-outline" title="دانش‌آموزی در این کلاس نیست" subtitle="از «کلاس‌های من» دانش‌آموز اضافه کن" />}
          </>
        )}
      </ScrollView>

      {/* شیت ثبت/ویرایش ارزشیابی + توصیف عملکرد */}
      <Sheet visible={!!editStudentId} onClose={() => setEditStudentId(null)} title={editStudent ? `ثبت ارزشیابی ${editStudent.name}` : 'ثبت ارزشیابی'}
        footer={<Button label={`ثبت برای امروز (${shortDateLabel(today)})`} icon="save-outline" onPress={() => { if (editStudentId) { saveGrade(editStudentId, value, note); setEditStudentId(null); } }} />}>
        <T size={12} weight="800" color={theme.subtext} style={{ marginBottom: 6 }}>{`درس: ${subject} • ${cls?.grade ? `پایهٔ ${cls.grade}` : ''}`}</T>
        <View style={{ flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
          {DESCRIPTIVE_LEVELS.map((lvl) => {
            const on = value === lvl;
            const tint = LEVEL_COLORS[lvl];
            return (
              <Pressable key={lvl} onPress={() => setValue(lvl)} accessibilityRole="button" accessibilityLabel={lvl} accessibilityState={{ selected: on }}
                style={{ backgroundColor: on ? tint : theme.cardAlt, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderColor: on ? tint : theme.border }}>
                <T size={12} weight="800" color={on ? inkOn(tint, theme) : theme.subtext}>{lvl}</T>
              </Pressable>
            );
          })}
        </View>

        {/* بانک جملهٔ آماده متناسب با سطح انتخابی */}
        {value && DESCRIPTOR_POOL[value as (typeof DESCRIPTIVE_LEVELS)[number]] ? (
          <View style={{ marginBottom: 10 }}>
            <T size={12} weight="800" color={theme.subtext} style={{ marginBottom: 6 }}>توصیف‌های آماده (لمس کن تا در کادر بنشیند)</T>
            {DESCRIPTOR_POOL[value as (typeof DESCRIPTIVE_LEVELS)[number]].map((txt, i) => (
              <Pressable key={i} onPress={() => setNote(note ? `${note} ${txt}` : txt)} accessibilityRole="button"
                style={{ backgroundColor: theme.cardAlt, borderRadius: 14, padding: 9, marginBottom: 6 }}>
                <T size={11.5} color={theme.subtext} style={{ lineHeight: 19 }}>{txt}</T>
              </Pressable>
            ))}
          </View>
        ) : null}

        <Field label="توصیف عملکرد (اختیاری)" value={note} onChangeText={setNote} placeholder="مثلاً: مفاهیم درس را درک کرده و برای تثبیت به تمرین کسرها نیاز دارد." />
      </Sheet>

      {/* کارنامهٔ کلاسی — نمای کلی هر درس */}
      <Sheet visible={reportOpen} onClose={() => setReportOpen(false)} title={`کارنامهٔ کلاسی — ${cls?.name || ''}`}>
        <T size={12} color={theme.subtext} style={{ marginBottom: 10, lineHeight: 19 }}>
          {`پایهٔ ${cls?.grade || '—'} • معلم: ${data.profile?.teacherName || '—'} • سال تحصیلی ${toFa(data.academicYear || '—')}`}
        </T>
        {classReport.map(({ subj, counts, done }) => (
          <View key={subj} style={{ marginBottom: 10 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <T size={13} weight="800">{subj}</T>
              <T size={11} color={theme.muted}>{`${toFa(done)} از ${toFa(students.length)} ثبت‌شده`}</T>
            </Row>
            <View style={{ flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 6, marginTop: 5 }}>
              {DESCRIPTIVE_LEVELS.map((lvl) => (
                <Pill key={lvl} label={`${lvl}: ${toFa(counts[lvl])}`} color={LEVEL_COLORS[lvl]} bg={theme.cardAlt} />
              ))}
            </View>
          </View>
        ))}
        {classReport.every((r) => r.done === 0) && (
          <T size={12} color={theme.muted}>هنوز ارزشیابی‌ای ثبت نشده است.</T>
        )}
      </Sheet>
    </View>
  );
}
