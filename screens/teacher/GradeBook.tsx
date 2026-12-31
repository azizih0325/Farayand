/**
 * فرایند ارزشیابی — دستیار هوشمند معلم
 * طراحی و توسعه: حمید عزیزی
 * © ۱۴۰۵ — کلیه حقوق محفوظ است.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '../../lib/icons';
import { Header } from '../../components/Header';
import { T, Card, Row, Sheet, Field, Button, SelectRow, Dropdown, EmptyState, Pill, useTheme, useLayout, FlashNote } from '../../components/ui';
import { useStore, uid, DESCRIPTIVE_LEVELS, type TeacherGrade } from '../../lib/store';
import { toFa, todayKeyJ, shortDateLabel } from '../../lib/persian';
import { subjectsForGrade } from '../../lib/teacher/taxonomy';
import { descriptiveGradesFor } from '../../lib/domain/teacher';

/** دفتر نمرات معلم —价值یابی توصیفی برای مقطع ابتدایی */
import { useTourTarget } from '../../components/tour/registry';
import { inkOn } from '../../lib/theme';
export function GradeBook({ onBack }: { onBack: () => void }) {
  const theme = useTheme();
  const tMain = useTourTarget('gradebook-main');
  const insets = useSafeAreaInsets();
  const { contentWidth, gutter } = useLayout();
  const { data, update } = useStore();
  const classes = data.classes || [];
  const [classId, setClassId] = useState(classes[0]?.id || '');
  const cls = classes.find((c) => c.id === classId) || classes[0];
  const subjects = useMemo(() => subjectsForGrade(cls?.grade), [cls?.grade]);
  const [subject, setSubject] = useState(subjects[0] || 'ریاضی');
  const [editStudentId, setEditStudentId] = useState<string | null>(null);
  const [value, setValue] = useState('');
  const [note, setNote] = useState('');
  const [msg, setMsg] = useState('');
  const today = todayKeyJ();

  useEffect(() => { if (cls && !subjects.includes(subject)) setSubject(subjects[0] || ''); }, [cls?.id]); // eslint-disable-line

  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(''), 3500); };
  const gradesOf = (studentId: string) =>
    (data.grades || []).filter((g) => g.studentId === studentId && g.classId === cls?.id && g.subject === subject && g.kind === 'descriptive')
      .sort((a, b) => b.dateKey.localeCompare(a.dateKey));

  const saveGrade = (studentId: string, val: string, nt = '') => {
    if (!cls) return;
    const v = val.trim();
    if (!v) return;
    update((d) => {
      const rec: TeacherGrade = {
        id: uid(), studentId, classId: cls.id, subject, kind: 'descriptive',
        value: v,
        dateKey: today, note: nt || undefined, year: d.academicYear,
      };
      const rest = (d.grades || []).filter((g) => !(g.studentId === studentId && g.classId === cls.id && g.subject === subject && g.kind === 'descriptive' && g.dateKey === today));
      return { ...d, grades: [...rest, rec] };
    });
    flash('ارزشیابی ثبت شد ✓');
  };

  const removeGrade = (id: string) => update((d) => ({ ...d, grades: (d.grades || []).filter((g) => g.id !== id) }));

  const openEdit = (studentId: string) => {
    const g = gradesOf(studentId)[0];
    setEditStudentId(studentId);
    setValue(g?.value || '');
    setNote(g?.note || '');
  };

  const editStudent = (cls?.students || []).find((s) => s.id === editStudentId);

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <Header onBack={onBack} title="دفتر نمرات" subtitle="ارزشیابی کیفی و توصیفی مقطع ابتدایی" />
      <ScrollView contentContainerStyle={{ paddingHorizontal: gutter, paddingTop: 14, paddingBottom: insets.bottom + 110, alignSelf: 'center', width: '100%', maxWidth: contentWidth }}>
        {classes.length === 0 ? (
          <EmptyState icon="document-text-outline" title="کلاسی ثبت نشده" subtitle="اول از «کلاس من» یک کلاس و دانش‌آموزانش را اضافه کن" />
        ) : (
          <>
            <View ref={tMain as any} collapsable={false}>
            <T size={12} weight="800" color={theme.subtext} style={{ marginBottom: 6 }}>کلاس</T>
            <SelectRow options={classes.map((c) => ({ label: c.name, value: c.id }))} value={cls?.id || ''} onChange={setClassId} />
            <T size={12} weight="800" color={theme.subtext} style={{ marginBottom: 6, marginTop: 10 }}>درس</T>
            <Dropdown title="درس" options={subjects.map((s) => ({ label: s, value: s }))} value={subject} onChange={setSubject} />
            </View>
            {!!msg && <FlashNote msg={msg} style={{ marginBottom: 10 }} />}
            {(cls?.students || []).map((st) => {
              const gs = gradesOf(st.id);
              const latest = gs[0]?.value;
              return (
                <Card key={st.id} style={{ marginBottom: 10, paddingVertical: 12 }}>
                  <Row style={{ justifyContent: 'space-between' }}>
                    <Row gap={12} style={{ flex: 1 }}>
                      <View style={{ width: 40, height: 40, borderRadius: 18, backgroundColor: theme.accent + '20', alignItems: 'center', justifyContent: 'center' }}>
                        <T size={13} weight="800" color={theme.accent}>{(st.name || '?').trim().charAt(0)}</T>
                      </View>
                      <View style={{ flex: 1 }}>
                        <T weight="700" numberOfLines={1}>{st.name}</T>
                        <T size={12} color={theme.muted} style={{ marginTop: 2 }}>
                          {latest ? `آخرین: ${latest} • ${shortDateLabel(gs[0].dateKey)}` : 'هنوز ثبت نشده'}
                        </T>
                      </View>
                    </Row>
                    <Pressable onPress={() => openEdit(st.id)} hitSlop={8} accessibilityLabel={`ثبت ارزشیابی ${st.name}`} style={{ minWidth: 44, minHeight: 44, marginVertical: -10, marginHorizontal: -8, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="create-outline" size={20} color={theme.primary} />
                    </Pressable>
                  </Row>
                  <View style={{ flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 7, marginTop: 10 }}>
                    {DESCRIPTIVE_LEVELS.map((lvl) => {
                      const active = latest === lvl;
                      return (
                        <Pressable key={lvl} onPress={() => saveGrade(st.id, lvl)} accessibilityRole="button" accessibilityLabel={`${st.name}: ${lvl}`}
                          style={{ backgroundColor: active ? theme.primary : theme.cardAlt, borderRadius: 999, paddingHorizontal: 11, paddingVertical: 7 }}>
                          <T size={11.5} weight="700" color={active ? inkOn(theme.primary, theme) : theme.subtext}>{lvl}</T>
                        </Pressable>
                      );
                    })}
                  </View>
                  {gs.length > 0 && (
                    <View style={{ marginTop: 9 }}>
                      {gs.slice(0, 3).map((g) => (
                        <Row key={g.id} style={{ justifyContent: 'space-between', paddingVertical: 2 }}>
                          <T size={11.5} color={theme.muted}>{shortDateLabel(g.dateKey)} — {g.value}{g.note ? ` • ${g.note}` : ''}</T>
                          <Pressable onPress={() => removeGrade(g.id)} hitSlop={6} accessibilityLabel="حذف ارزشیابی" style={{ minWidth: 44, minHeight: 44, marginVertical: -10, marginHorizontal: -8, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="trash-outline" size={15} color={theme.danger} /></Pressable>
                        </Row>
                      ))}
                    </View>
                  )}
                </Card>
              );
            })}
            {(cls?.students.length || 0) === 0 && <EmptyState icon="people-outline" title="دانش‌آموزی در این کلاس نیست" subtitle="از «کلاس من» دانش‌آموز اضافه کن" />}
          </>
        )}
      </ScrollView>

      <Sheet visible={!!editStudentId} onClose={() => setEditStudentId(null)} title={editStudent ? `ارزشیابی ${editStudent.name}` : 'ثبت ارزشیابی'}>
        <View style={{ flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
          {DESCRIPTIVE_LEVELS.map((lvl) => (
            <Pressable key={lvl} onPress={() => setValue(lvl)} style={{ backgroundColor: value === lvl ? theme.primary : theme.cardAlt, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 }}>
              <T size={12} weight="700" color={value === lvl ? inkOn(theme.primary, theme) : theme.subtext}>{lvl}</T>
            </Pressable>
          ))}
        </View>
        <Field label="یادداشت (اختیاری)" value={note} onChangeText={setNote} placeholder="مثلاً: نیازمند تمرین در مبحث کسرها" />
        <Button label={`ثبت برای امروز (${shortDateLabel(today)})`} icon="save-outline" onPress={() => { if (editStudentId) { saveGrade(editStudentId, value, note); setEditStudentId(null); } }} />
      </Sheet>
    </View>
  );
}
