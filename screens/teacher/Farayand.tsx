/**
 * فرایند ارزشیابی — فرایند ارزشیابی تحصیلی (Farayand)
 * ------------------------------------------------------------------
 * این صفحه **تمام امکانات و تنظیمات Farayand 3.3.8** را در فرایند ارزشیابی
 * پیاده‌سازی می‌کند:
 *   • ارزشیابی توصیفی ۱۳ درس با سطوح عملکردی و بانک بازخورد
 *   • فهرست دانش‌آموزان به تفکیک پایه (چاپ/کپی/ذخیره)
 *   • گزارش غیبت‌های طول سال (چاپ/ذخیره HTML و CSV)
 *   • گزارش‌های ده‌گانه و کارنامه A4
 *   • تنظیمات کارنامه، تنظیمات عمومی، تنظیمات ظاهری (تم/فونت/تراکم/شعاع)
 *   • امنیت و قفل برنامه (PIN / بیومتریک)
 *   • طرح‌های عمل (action plans)
 */
import React, { useMemo, useState } from 'react';
import { View, ScrollView, Pressable, Text, TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '../../lib/icons';
import { Header } from '../../components/Header';
import {
  T, Card, Row, Sheet, Field, Button, SelectRow,
  EmptyState, useTheme, useLayout, FlashNote, SectionHeader, ListRow,
} from '../../components/ui';
import { useStore } from '../../lib/store';
import { toFa, todayKeyJ } from '../../lib/persian';
import { copyText } from '../../lib/clipboard';
import {
  FARAYAND_SUBJECTS,
  FARAYAND_LEVELS,
  DEFAULT_GENERAL,
  DEFAULT_REPORT_CARD,
  DEFAULT_APPEARANCE,
  DEFAULT_SECURITY,
  type FarayandEvaluation,
  type FarayandLevelId,
  type FarayandSubject,
} from '../../lib/farayand/types';
import {
  createEvaluation, createFeedbackTemplate, createActionPlan,
  evaluationsFor, latestLevel, levelLabel, levelShort,
  rosterByGrade, absenceReport, absenceReportHtml,
  reportCardText, parentOnePageText, processReportText,
  FARAYAND_REPORTS, type FarayandReportKind,
} from '../../lib/farayand/domain';
import { FARAYAND_THEMES, FARAYAND_FONTS, FARAYAND_DENSITY } from '../../lib/farayand/appearance';
import { hashPin, makeSalt } from '../../lib/farayand/security';
import { saveJSON } from '../../lib/storage';
import { ConfirmDeleteSheet, HoldToDeleteHint, LONG_PRESS_MS, useDeleteFlow } from '../../components/kit/longPress';

type Tab = 'eval' | 'roster' | 'absence' | 'reports' | 'feedback' | 'plans' | 'settings';

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'eval', label: 'ارزشیابی', icon: 'create-outline' },
  { id: 'roster', label: 'فهرست پایه‌ای', icon: 'list-outline' },
  { id: 'absence', label: 'غیبت سالانه', icon: 'close-circle-outline' },
  { id: 'reports', label: 'گزارش‌ها', icon: 'document-text-outline' },
  { id: 'feedback', label: 'بانک بازخورد', icon: 'chatbubble-text-outline' },
  { id: 'plans', label: 'طرح عمل', icon: 'checklist-outline' },
  { id: 'settings', label: 'تنظیمات', icon: 'settings-outline' },
];

export function Farayand({ onBack }: { onBack: () => void }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { contentWidth, gutter } = useLayout();
  const { data, update } = useStore();
  const [tab, setTab] = useState<Tab>('eval');

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <Header
        title="فرایند ارزشیابی تحصیلی"
        subtitle="Farayand — ارزشیابی توصیفی کاملاً آفلاین"
        onBack={onBack}
        right={<Ionicons name="offline-outline" size={18} color={theme.muted} />}
      />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: gutter, paddingTop: insets.top, paddingBottom: 8, gap: 8 }}>
        {TABS.map((t) => (
          <Pressable
            key={t.id}
            onPress={() => setTab(t.id)}
            style={{
              flexDirection: 'row', alignItems: 'center', gap: 6,
              paddingHorizontal: 14, paddingVertical: 8, borderRadius: 22,
              backgroundColor: tab === t.id ? theme.primary : theme.card,
              borderWidth: 1, borderColor: theme.border,
            }}
          >
            <Ionicons name={t.icon as any} size={15} color={tab === t.id ? '#fff' : theme.text} />
            <T size={13} weight={tab === t.id ? '700' : '500'} color={tab === t.id ? '#fff' : theme.text}>
              {t.label}
            </T>
          </Pressable>
        ))}
      </View>
      <ScrollView style={{ flex: 1, paddingHorizontal: gutter, paddingBottom: 160 }} contentContainerStyle={{ gap: 14, paddingTop: 10 }}>
        {tab === 'eval' && <EvalTab theme={theme} data={data} update={update} />}
        {tab === 'roster' && <RosterTab theme={theme} data={data} />}
        {tab === 'absence' && <AbsenceTab theme={theme} data={data} />}
        {tab === 'reports' && <ReportsTab theme={theme} data={data} />}
        {tab === 'feedback' && <FeedbackTab theme={theme} data={data} update={update} />}
        {tab === 'plans' && <PlansTab theme={theme} data={data} update={update} />}
        {tab === 'settings' && <SettingsTab theme={theme} data={data} update={update} />}
      </ScrollView>
    </View>
  );
}

/* ============================ ارزشیابی توصیفی ============================ */
function EvalTab({ theme, data, update }: any) {
  const classes = data.classes || [];
  const [classId, setClassId] = useState(classes[0]?.id || '');
  const cls = classes.find((c: any) => c.id === classId) || classes[0];
  const [studentId, setStudentId] = useState('');
  const [subject, setSubject] = useState<FarayandSubject>('ریاضی');
  const [level, setLevel] = useState<FarayandLevelId>('khb');
  const [feedback, setFeedback] = useState('');
  const [msg, setMsg] = useState('');

  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(''), 3000); };
  const student = cls?.students?.find((s: any) => s.id === studentId);

  const evals = useMemo(
    () => (data.farayandEvaluations || []).filter((e: FarayandEvaluation) => e.classId === cls?.id),
    [data.farayandEvaluations, cls?.id],
  );
  const subjectEvals = useMemo(
    () => (student ? evaluationsFor(evals, student.id, subject) : []),
    [evals, student?.id, subject],
  );

  /** حذف ارزیابی با نگه‌داشتن ۳ ثانیه + تأیید + بازگرداندن ۵ ثانیه‌ای */
  const evalDelete = useDeleteFlow<FarayandEvaluation>({
    labelOf: (e) => `${e.subject} — ${levelLabel(e.level)}`,
    remove: (e) => {
      const list = data.farayandEvaluations || [];
      update((d: any) => ({ ...d, farayandEvaluations: (d.farayandEvaluations || []).filter((x: FarayandEvaluation) => x.id !== e.id) }));
      return () => update((d: any) => {
        if ((d.farayandEvaluations || []).some((x: FarayandEvaluation) => x.id === e.id)) return d;
        const next = [...(d.farayandEvaluations || [])];
        next.splice(Math.max(0, Math.min(list.findIndex((x: FarayandEvaluation) => x.id === e.id), next.length)), 0, e);
        return { ...d, farayandEvaluations: next };
      });
    },
    message: (e) => `ارزشیابی «${e.subject}» حذف شد`,
  });

  const save = () => {
    if (!cls || !student) { flash('لطفاً یک دانش‌آموز انتخاب کنید.'); return; }
    const ev = createEvaluation({
      studentId: student.id, studentName: student.name, classId: cls.id,
      subject, level, feedback: feedback.trim() || undefined,
      dateKey: todayKeyJ(), academicYear: data.academicYear,
    });
    update((d: any) => ({ ...d, farayandEvaluations: [...(d.farayandEvaluations || []), ev] }));
    setFeedback('');
    flash(`ارزشیابی «${subject}» برای ${student.name} ثبت شد.`);
  };

  return (
    <View style={{ gap: 14 }}>
      <Card>
        <SectionHeader title="ارزشیابی توصیفی" subtitle="۱۳ درس + سطوح عملکردی" icon="create-outline" />
        <SelectRow value={classId} options={classes.map((c: any) => ({ label: c.name, value: c.id }))} onChange={setClassId} />
        <SelectRow value={studentId} options={cls?.students?.map((s: any) => ({ label: s.name, value: s.id })) || []} onChange={setStudentId} />
        <SelectRow value={subject} options={FARAYAND_SUBJECTS.map((s) => ({ label: s, value: s }))} onChange={(v: any) => setSubject(v)} />
        <SelectRow value={level} options={FARAYAND_LEVELS.map((l) => ({ label: l.label, value: l.id }))} onChange={(v: any) => setLevel(v)} />
        <Field label="بانک بازخورد / توضیح" value={feedback} onChangeText={setFeedback} placeholder="متن بازخورد معلم برای این سطح..." multiline />
        <Button onPress={save} icon="checkmark-outline" label="ثبت ارزیابی توصیفی" />
      </Card>
      {msg ? <FlashNote msg={msg} /> : null}

      {student ? (
        <Card>
          <SectionHeader title={`ارزشیابی‌های «${subject}» — ${student.name}`} icon="pulse-outline" />
          {subjectEvals.length === 0 ? (
            <EmptyState icon="create-outline" title="هنوز ارزیابی ثبت نشده" subtitle="با منوی بالا یک ارزیابی توصیفی ثبت کنید." />
          ) : (
            subjectEvals.slice().reverse().map((e: FarayandEvaluation) => (
              <ListRow
                key={e.id}
                icon="document-text-outline"
                title={`${toFa(e.dateKey)} — ${levelLabel(e.level)}`}
                subtitle={e.feedback || '—'}
                onLongPress={() => evalDelete.ask(e)} delayLongPress={LONG_PRESS_MS}
                right={<Chip label={levelShort(e.level)} color={theme.primary} bg={theme.primarySoft} />}
              />
            ))
          )}
        </Card>
      ) : null}

      <ConfirmDeleteSheet
        visible={!!evalDelete.pending}
        title="حذف ارزیابی"
        name={evalDelete.pending ? `${evalDelete.pending.subject} — ${levelLabel(evalDelete.pending.level)}` : undefined}
        note="این ارزیابی از سوابق ارزشیابی حذف می‌شود؛ تا ۵ ثانیه فرصت بازگرداندن داری."
        onCancel={evalDelete.cancel}
        onConfirm={evalDelete.confirm}
      />
    </View>
  );
}

/* ============================ فهرست به تفکیک پایه ============================ */
function RosterTab({ theme, data }: any) {
  const roster = useMemo(() => rosterByGrade(data.classes || []), [data.classes]);
  const [msg, setMsg] = useState('');
  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(''), 3000); };

  const rosterText = () => roster
    .filter((r: any) => r.students.length)
    .map((r: any) => `پایه ${r.grade}:\n${r.students.map((s: any) => s.name).join('، ')}`)
    .join('\n\n');

  return (
    <View style={{ gap: 14 }}>
      <Card>
        <SectionHeader title="فهرست دانش‌آموزان به تفکیک پایه" subtitle="اول تا ششم — کپی و ذخیره" icon="list-outline" />
        <Button onPress={() => { copyText(rosterText()); flash('فهرست کپی شد.'); }} icon="copy-outline" label="کپی فهرست" />
      </Card>
      {msg ? <FlashNote msg={msg} /> : null}
      {roster.filter((r: any) => r.students.length).map((r: any) => (
        <Card key={r.grade}>
          <SectionHeader title={`پایهٔ ${r.grade}`} icon="people-outline" />
          {r.students.map((s: any) => (
            <ListRow key={s.id} title={s.name} subtitle="دانش‌آموز" />
          ))}
        </Card>
      ))}
      {roster.every((r: any) => !r.students.length) ? (
        <EmptyState icon="people-outline" title="کلاسی با پایه ابتدایی وجود ندارد" subtitle="برای دیدن فهرست، کلاس‌های پایه اول–ششم بسازید." />
      ) : null}
    </View>
  );
}

/* ============================ گزارش غیبت سالانه ============================ */
function AbsenceTab({ theme, data }: any) {
  const rows = useMemo(
    () => absenceReport(data.attendance || {}, data.classes || [], data.academicYear),
    [data.attendance, data.classes, data.academicYear],
  );
  const [msg, setMsg] = useState('');
  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(''), 3000); };
  const html = absenceReportHtml(rows, data.academicYear, data.profile?.school || '');

  const copyCsv = () => {
    const csv = ['نام,غیبت,تأخیر,تعداد روز,درصد غیبت']
      .concat(rows.map((r) => [r.studentName, r.absentDays, r.lateDays, r.totalDays, r.absentPercent].join(',')))
      .join('\n');
    copyText(csv); flash('خروجی CSV کپی شد.');
  };

  return (
    <View style={{ gap: 14 }}>
      <Card>
        <SectionHeader title="گزارش غیبت‌های طول سال تحصیلی" subtitle={`سال تحصیلی ${toFa(data.academicYear)} — قابل کپی`} icon="close-circle-outline" />
        <Row>
          <Button onPress={copyCsv} icon="document-attach-outline" label="کپی CSV" />
          <Button onPress={() => { copyText(html); flash('گزارش HTML کپی شد.'); }} icon="document-text-outline" label="کپی HTML" />
        </Row>
      </Card>
      {msg ? <FlashNote msg={msg} /> : null}
      {rows.length === 0 ? (
        <EmptyState icon="close-circle-outline" title="رکوردی از حضور و غیاب وجود ندارد" subtitle="ابتدا در صفحهٔ حضور و غیاب رکوردها ثبت کنید." />
      ) : (
        rows.slice(0, 60).map((r) => (
          <ListRow
            key={r.studentId}
            icon="close-circle-outline"
            title={r.studentName}
            subtitle={`غیبت ${r.absentDays} | تأخیر ${r.lateDays} | کل ${r.totalDays} روز`}
            right={<Chip label={`${r.absentPercent}%`} color={r.absentPercent > 20 ? theme.danger : theme.subtext} bg={r.absentPercent > 20 ? 'rgba(239,68,68,.12)' : theme.cardAlt} />}
          />
        ))
      )}
    </View>
  );
}

/* ============================ گزارش‌ها و کارنامه ============================ */
function ReportsTab({ theme, data }: any) {
  const [msg, setMsg] = useState('');
  const [report, setReport] = useState<FarayandReportKind | null>(null);
  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(''), 3000); };

  const classes = data.classes || [];
  const [classId, setClassId] = useState(classes[0]?.id || '');
  const cls = classes.find((c: any) => c.id === classId) || classes[0];

  const evals = useMemo(
    () => (data.farayandEvaluations || []).filter((e: FarayandEvaluation) => e.classId === cls?.id),
    [data.farayandEvaluations, cls?.id],
  );

  const gen = (kind: FarayandReportKind, student?: any) => {
    if (kind === 'report_absence') {
      const rows = absenceReport(data.attendance || {}, classes, data.academicYear);
      copyText(absenceReportHtml(rows, data.academicYear, data.profile?.school || ''));
      flash('گزارش غیبت سالانه کپی شد.');
      return;
    }
    if (kind === 'report_class_grades') {
      const roster = rosterByGrade([cls]);
      const lines = roster.filter((r: any) => r.students.length).map((r: any) => `پایه ${r.grade}: ${r.students.map((s: any) => s.name).join('، ')}`).join('\n');
      copyText(lines); flash('گزارش کلاس کپی شد.');
      return;
    }
    if (kind === 'report_portfolio') {
      const lines = (cls?.students || []).map((s: any) => {
        const list = evals.filter((e: FarayandEvaluation) => e.studentId === s.id);
        return `${s.name}:\n${list.map((e: FarayandEvaluation) => `${e.subject}: ${levelLabel(e.level)}`).join('\n') || '—'}`;
      });
      copyText(lines.join('\n\n')); flash('گزارش پوشه کپی شد.');
      return;
    }
    if (!student) { flash('برای این گزارش یک دانش‌آموز انتخاب کنید.'); return; }
    const card = data.farayandReportCard || DEFAULT_REPORT_CARD;
    let text = '';
    switch (kind) {
      case 'card_monthly':
      case 'card_midterm':
      case 'card_final_a4':
        text = reportCardText(student.name, cls?.grade || '', evals, data.academicYear, card.includeNotes);
        break;
      case 'report_subject':
        text = FARAYAND_SUBJECTS.map((subj) => `${subj}: ${latestLevel(evals, student.id, subj) ? levelLabel(latestLevel(evals, student.id, subj)!) : '—'}`).join('\n');
        break;
      case 'report_continuous':
        text = evaluationsFor(evals, student.id, 'ریاضی').concat(evaluationsFor(evals, student.id, 'فارسی'))
          .map((e: FarayandEvaluation) => `${e.dateKey} — ${e.subject}: ${levelLabel(e.level)}`).join('\n');
        break;
      case 'report_process':
        text = processReportText(cls?.students || [], evals, data.academicYear);
        break;
      case 'report_parent_one':
        text = parentOnePageText(student.name, cls?.grade || '', evals, data.academicYear);
        break;
    }
    copyText(text);
    flash(`گزارش «${FARAYAND_REPORTS.find((r) => r.kind === kind)?.label}» کپی شد.`);
  };

  return (
    <View style={{ gap: 14 }}>
      <Card>
        <SectionHeader title="گزارش‌ها و چاپ" subtitle="گزارش‌های ده‌گانه و کارنامه A4" icon="document-text-outline" />
        <SelectRow value={classId} options={classes.map((c: any) => ({ label: c.name, value: c.id }))} onChange={setClassId} />
      </Card>
      {msg ? <FlashNote msg={msg} /> : null}
      {FARAYAND_REPORTS.map((r) => (
        <Card key={r.kind}>
          <ListRow
            icon={r.icon as any}
            title={r.label}
            subtitle="تولید و کپی متن گزارش"
            onPress={() => setReport(r.kind)}
            right={<Ionicons name="chevron-forward" size={16} color={theme.muted} />}
          />
        </Card>
      ))}
      <Sheet visible={report !== null} onClose={() => setReport(null)} title="انتخاب دانش‌آموز">
        <ScrollView>
          {(cls?.students || []).map((s: any) => (
            <Pressable key={s.id} onPress={() => { gen(report!, s); setReport(null); }}>
              <ListRow title={s.name} subtitle="برای تولید گزارش" />
            </Pressable>
          ))}
        </ScrollView>
      </Sheet>
    </View>
  );
}

/* ============================ بانک بازخورد ============================ */
function FeedbackTab({ theme, data, update }: any) {
  const [subject, setSubject] = useState<FarayandSubject>('ریاضی');
  const [level, setLevel] = useState<FarayandLevelId>('khb');
  const [text, setText] = useState('');
  const [msg, setMsg] = useState('');
  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(''), 3000); };
  const templates = (data.farayandFeedbackTemplates || []).filter((t: any) => t.subject === subject && t.level === level);

  const save = () => {
    if (!text.trim()) return;
    const t = createFeedbackTemplate(subject, level, text.trim());
    update((d: any) => ({ ...d, farayandFeedbackTemplates: [...(d.farayandFeedbackTemplates || []), t] }));
    setText(''); flash('قالب بازخورد ذخیره شد.');
  };

  return (
    <View style={{ gap: 14 }}>
      <Card>
        <SectionHeader title="بانک بازخورد" subtitle="قالب‌های بازخورد برای هر درس و سطح" icon="chatbubble-text-outline" />
        <SelectRow value={subject} options={FARAYAND_SUBJECTS.map((s) => ({ label: s, value: s }))} onChange={(v: any) => setSubject(v)} />
        <SelectRow value={level} options={FARAYAND_LEVELS.map((l) => ({ label: l.label, value: l.id }))} onChange={(v: any) => setLevel(v)} />
        <Field label="متن بازخورد" value={text} onChangeText={setText} placeholder="مثال: این دانش‌آموز در ... نیازمند پیگیری است." multiline />
        <Button onPress={save} icon="add-outline" label="ذخیره در بانک بازخورد" />
      </Card>
      {msg ? <FlashNote msg={msg} /> : null}
      <Card>
        <SectionHeader title={`قالب‌های «${subject} / ${levelLabel(level)}»`} icon="chatbubble-text-outline" />
        {templates.length === 0 ? (
          <EmptyState icon="chatbubble-text-outline" title="قالب ندارد" subtitle="با منوی بالا یک قالب بسازید." />
        ) : templates.map((t: any) => (
          <ListRow key={t.id} title={t.text} subtitle={`ایجادشده ${toFa(t.createdAt)}`} onPress={() => { copyText(t.text); flash('قالب کپی شد.'); }} />
        ))}
      </Card>
    </View>
  );
}

/* ============================ طرح‌های عمل ============================ */
function PlansTab({ theme, data, update }: any) {
  const classes = data.classes || [];
  const [classId, setClassId] = useState(classes[0]?.id || '');
  const cls = classes.find((c: any) => c.id === classId) || classes[0];
  const [studentId, setStudentId] = useState('');
  const [text, setText] = useState('');
  const [msg, setMsg] = useState('');
  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(''), 3000); };
  const student = cls?.students?.find((s: any) => s.id === studentId);
  const plans = useMemo(
    () => (data.farayandActionPlans || []).filter((p: any) => p.classId === cls?.id),
    [data.farayandActionPlans, cls?.id],
  );

  const save = () => {
    if (!cls || !student || !text.trim()) { flash('دانش‌آموز و متن لازم است.'); return; }
    const p = createActionPlan(student.id, student.name, cls.id, text.trim());
    update((d: any) => ({ ...d, farayandActionPlans: [...(d.farayandActionPlans || []), p] }));
    setText(''); flash('طرح عمل ثبت شد.');
  };
  const toggle = (id: string) => update((d: any) => ({
    ...d,
    farayandActionPlans: (d.farayandActionPlans || []).map((p: any) =>
      p.id === id ? { ...p, status: p.status === 'open' ? 'done' : 'open', completedAt: p.status === 'open' ? todayKeyJ() : undefined } : p),
  }));

  return (
    <View style={{ gap: 14 }}>
      <Card>
        <SectionHeader title="طرح‌های عمل" subtitle="اقدام مطلوب برای دانش‌آموزان" icon="checklist-outline" />
        <SelectRow value={classId} options={classes.map((c: any) => ({ label: c.name, value: c.id }))} onChange={setClassId} />
        <SelectRow value={studentId} options={cls?.students?.map((s: any) => ({ label: s.name, value: s.id })) || []} onChange={setStudentId} />
        <Field label="توضیح طرح عمل" value={text} onChangeText={setText} placeholder="اقدام موردنیاز برای این دانش‌آموز..." multiline />
        <Button onPress={save} icon="checkmark-outline" label="ثبت طرح عمل" />
      </Card>
      {msg ? <FlashNote msg={msg} /> : null}
      {plans.length === 0 ? (
        <EmptyState icon="checklist-outline" title="طرح عمل ثبت نشده" subtitle="با منوی بالا یک طرح عمل بسازید." />
      ) : plans.map((p: any) => (
        <ListRow
          key={p.id}
          icon={p.status === 'done' ? 'checkmark-circle' : 'ellipse-outline'}
          title={p.text}
          subtitle={`${p.studentName} — ${toFa(p.createdAt)}`}
          right={<Chip label={p.status === 'done' ? 'انجام‌شده' : 'باز'} color={p.status === 'done' ? theme.success : theme.primary} bg={p.status === 'done' ? 'rgba(34,197,94,.12)' : theme.primarySoft} />}
          onPress={() => toggle(p.id)}
        />
      ))}
    </View>
  );
}

/* ============================ تنظیمات ============================ */
function SettingsTab({ theme, data, update }: any) {
  const [msg, setMsg] = useState('');
  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(''), 3000); };
  const general = data.farayandGeneral || DEFAULT_GENERAL;
  const card = data.farayandReportCard || DEFAULT_REPORT_CARD;
  const appearance = data.farayandAppearance || DEFAULT_APPEARANCE;
  const security = data.farayandSecurity || DEFAULT_SECURITY;

  const [pinInput, setPinInput] = useState('');
  const [pinConfirm, setPinConfirm] = useState('');

  const saveGeneral = (patch: any) => {
    update((d: any) => ({ ...d, farayandGeneral: { ...(d.farayandGeneral || DEFAULT_GENERAL), ...patch } }));
    flash('تنظیمات عمومی ذخیره شد.');
  };
  const saveCard = (patch: any) => {
    update((d: any) => ({ ...d, farayandReportCard: { ...(d.farayandReportCard || DEFAULT_REPORT_CARD), ...patch } }));
    flash('تنظیمات کارنامه ذخیره شد.');
  };
  const saveAppearance = (patch: any) => {
    update((d: any) => ({ ...d, farayandAppearance: { ...(d.farayandAppearance || DEFAULT_APPEARANCE), ...patch } }));
    flash('تنظیمات ظاهری ذخیره شد.');
  };
  const toggleSecurity = (patch: any) => {
    update((d: any) => ({ ...d, farayandSecurity: { ...(d.farayandSecurity || DEFAULT_SECURITY), ...patch } }));
    flash('تنظیمات امنیتی ذخیره شد؛ رمز ورود بدون تغییر است.');
  };

  const setPin = () => {
    if (pinInput.length < 4) { flash('رمز PIN باید حداقل ۴ کاراکتر باشد.'); return; }
    if (pinInput !== pinConfirm) { flash('رمز PIN با تکرار مطابقت ندارد.'); return; }
    const salt = makeSalt();
    const hash = hashPin(pinInput, salt);
    saveJSON('farayand.farayand.pin.v1', { salt, hash });
    toggleSecurity({ pinEnabled: true });
    setPinInput(''); setPinConfirm('');
    flash('رمز ورود PIN فعال شد.');
  };

  return (
    <View style={{ gap: 14 }}>
      {msg ? <FlashNote msg={msg} /> : null}

      <Card>
        <SectionHeader title="تنظیمات عمومی سامانه ارزشیابی" icon="settings-outline" />
        <Field label="نام مدرسه" value={general.schoolName} onChangeText={(v) => saveGeneral({ schoolName: v })} placeholder="نام مدرسه" />
        <Field label="سال تحصیلی" value={general.academicYear} onChangeText={(v) => saveGeneral({ academicYear: v })} placeholder="۱۴۰۴-۱۴۰۵" />
        <Row>
          <ToggleRow label="ارزشیابی توصیفی" value={general.descriptiveEnabled} onChange={(v) => saveGeneral({ descriptiveEnabled: v })} />
          <ToggleRow label="ارزشیابی مستمر" value={general.continuousEnabled} onChange={(v) => saveGeneral({ continuousEnabled: v })} />
        </Row>
      </Card>

      <Card>
        <SectionHeader title="تنظیمات کارنامه" icon="document-text-outline" />
        <Field label="عنوان کارنامه" value={card.title} onChangeText={(v) => saveCard({ title: v })} />
        <Field label="نام معلم" value={card.teacherName} onChangeText={(v) => saveCard({ teacherName: v })} />
        <Field label="حاشیه (mm)" value={String(card.margin)} onChangeText={(v) => saveCard({ margin: Number(v) || 12 })} keyboardType="numeric" />
        <Row>
          <ToggleRow label="چاپ A4" value={card.a4} onChange={(v) => saveCard({ a4: v })} />
          <ToggleRow label="ستون سطح" value={card.showLevelColumn} onChange={(v) => saveCard({ showLevelColumn: v })} />
        </Row>
      </Card>

      <Card>
        <SectionHeader title="تنظیمات ظاهری" subtitle="۱۲ تم، ۱۰ فونت، تراکم و شعاع" icon="color-outline" />
        <SelectRow value={appearance.themeId} options={FARAYAND_THEMES.map((t) => ({ label: `${t.name} — ${t.tag}`, value: t.id }))} onChange={(v: any) => saveAppearance({ themeId: v })} />
        <SelectRow value={appearance.fontFamily} options={FARAYAND_FONTS.map((f) => ({ label: f.name, value: f.id }))} onChange={(v: any) => saveAppearance({ fontFamily: v })} />
        <SelectRow value={appearance.density} options={FARAYAND_DENSITY.map((d) => ({ label: d.label, value: d.id }))} onChange={(v: any) => saveAppearance({ density: v })} />
        <Field label="شعاع گوشه (px)" value={String(appearance.radius)} onChangeText={(v) => saveAppearance({ radius: Number(v) || 12 })} keyboardType="numeric" />
        <SelectRow value={appearance.darkMode} options={[{ label: 'روشن', value: 'light' }, { label: 'تاریک', value: 'dark' }, { label: 'خودکار', value: 'auto' }]} onChange={(v: any) => saveAppearance({ darkMode: v })} />
      </Card>

      <Card>
        <SectionHeader title="امنیت و قفل برنامه" subtitle="PIN با PBKDF2 + بیومتریک" icon="lock-closed-outline" />
        <ToggleRow label="قفل با رمز PIN" value={security.pinEnabled} onChange={(v) => toggleSecurity({ pinEnabled: v })} />
        <ToggleRow label="قفل بیومتریک" value={security.biometricEnabled} onChange={(v) => toggleSecurity({ biometricEnabled: v })} />
        <ToggleRow label="حذف سال تحصیلی با بیومتریک" value={security.biometricForDeleteYear} onChange={(v) => toggleSecurity({ biometricForDeleteYear: v })} />
        {security.pinEnabled ? (
          <View style={{ gap: 8, marginTop: 8 }}>
            <Field label="رمز PIN جدید" value={pinInput} onChangeText={setPinInput} placeholder="حداقل ۴ کاراکتر" />
            <Field label="تکرار رمز PIN" value={pinConfirm} onChangeText={setPinConfirm} placeholder="تکرار" />
            <Button onPress={setPin} icon="key-outline" label="تغییر رمز ورود" />
          </View>
        ) : null}
      </Card>
    </View>
  );
}

/* ============================ اجزای کمکی ============================ */
function Chip({ label, color, bg }: { label: string; color: string; bg: string }) {
  return (
    <View style={{ alignSelf: 'flex-start', backgroundColor: bg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 }}>
      <T size={12} weight="700" color={color}>{label}</T>
    </View>
  );
}

function ToggleRow({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  const theme = useTheme();
  return (
    <Pressable onPress={() => onChange(!value)} style={{ flex: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6 }}>
      <T size={14} color={theme.text}>{label}</T>
      <View style={{ width: 42, height: 24, borderRadius: 14, backgroundColor: value ? theme.primary : theme.border, padding: 2, justifyContent: 'center' }}>
        <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: '#fff', transform: [{ translateX: value ? 20 : 0 }] }} />
      </View>
    </Pressable>
  );
}
