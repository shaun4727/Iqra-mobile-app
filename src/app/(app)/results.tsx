import { isAxiosError } from 'axios';
import * as DocumentPicker from 'expo-document-picker';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { apiClient } from '../../api/client';
import {
  SheetImportExportLeaf,
  type PickedCsvFile,
} from '../../components/results/SheetImportExportLeaf';
import { useAuthStore } from '../../store/auth.store';
import { colors, radius, spacing } from '../../theme/tokens';

interface ExamOption {
  id: string;
  nameBn?: string;
  nameEn?: string;
  isPublished?: boolean;
  subjects?: Array<{
    subjectId: string;
    fullMarks: number;
    passMarks: number;
    subject?: { id?: string; nameBn?: string; nameEn?: string };
  }>;
}

interface SubjectOption {
  subjectId: string;
  nameBn: string;
  fullMarks: number;
}

interface StudentMarkRowState {
  studentId: string;
  rollNumber: number;
  nameBn: string;
  marksBySubjectId: Record<string, string>;
  gpa?: number;
  letterGrade?: string;
  meritRank?: number | null;
}

interface SubjectMarkRow {
  subjectName?: string;
  subjectCode?: string;
  marksObtained?: number | string;
  fullMarks?: number | string;
  gradePoint?: number | string;
  letterGrade?: string;
  isPassed?: boolean;
}

interface ResultSummaryView {
  examName?: string;
  isPublished?: boolean;
  totalMarks?: number | string;
  gpa?: number | string;
  letterGrade?: string;
  isPassed?: boolean;
  meritRank?: number | string | null;
  items: SubjectMarkRow[];
}

function getApiErrorMessage(err: unknown, fallback: string): string {
  if (isAxiosError(err)) {
    const status = err.response?.status;
    const msg = (err.response?.data as { message?: string } | undefined)?.message;
    if (status === 403) return msg || 'ফলাফল এখনো প্রকাশিত হয়নি।';
    return msg || `${fallback} (${status ?? 'Error'})`;
  }
  return fallback;
}

/* ---------------- Leaf 1: Exam Lookup, Selector & Publish Switch ---------------- */
function ExamSelectorLeaf({
  examIdInput,
  onChangeExamId,
  onFetch,
  loading,
  exams,
  selectedExamId,
  onSelectExam,
  canManage,
  isPublished,
  togglingPublish,
  onTogglePublish,
}: {
  examIdInput: string;
  onChangeExamId: (val: string) => void;
  onFetch: () => void;
  loading: boolean;
  exams: ExamOption[];
  selectedExamId: string | null;
  onSelectExam: (id: string) => void;
  canManage: boolean;
  isPublished?: boolean;
  togglingPublish: boolean;
  onTogglePublish: (publish: boolean) => void;
}) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>পরীক্ষার ফলাফল দেখুন</Text>
      <TextInput
        style={styles.input}
        placeholder="Exam ID"
        placeholderTextColor={colors.textMuted}
        value={examIdInput}
        onChangeText={onChangeExamId}
        autoCapitalize="none"
      />

      {exams.length > 0 ? (
        <View style={styles.chipWrap}>
          {exams.map((ex) => {
            const active = ex.id === selectedExamId;
            return (
              <Pressable
                key={ex.id}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => onSelectExam(ex.id)}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {ex.nameBn || ex.nameEn || ex.id}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      <Pressable
        style={[styles.btn, styles.primaryBtn, loading && styles.disabled]}
        onPress={onFetch}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color={colors.textInverse} />
        ) : (
          <Text style={styles.primaryBtnText}>ফলাফল দেখুন</Text>
        )}
      </Pressable>

      {canManage && examIdInput.trim() ? (
        <View style={styles.publishRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.subjectName}>ফলাফল প্রকাশ (Publish)</Text>
            <Text style={styles.meta}>
              {isPublished ? 'শিক্ষার্থীরা দেখতে পাচ্ছে' : 'অপ্রকাশিত (Draft)'}
            </Text>
          </View>
          <Switch
            value={Boolean(isPublished)}
            onValueChange={onTogglePublish}
            disabled={togglingPublish}
          />
        </View>
      ) : null}
    </View>
  );
}

/* ---------------- Leaf 3: Manual Marks Entry (Bulk Roster + Single ID) ---------------- */
function MarksEntryLeaf({
  subjects,
  rows,
  onChangeMark,
  onSaveBulk,
  savingBulk,
  studentId,
  onChangeStudentId,
  subjectId,
  onChangeSubjectId,
  marksObtained,
  onChangeMarksObtained,
  onSaveSingle,
  savingSingle,
}: {
  subjects: SubjectOption[];
  rows: StudentMarkRowState[];
  onChangeMark: (studentId: string, subjectId: string, val: string) => void;
  onSaveBulk: () => void;
  savingBulk: boolean;
  studentId: string;
  onChangeStudentId: (val: string) => void;
  subjectId: string;
  onChangeSubjectId: (val: string) => void;
  marksObtained: string;
  onChangeMarksObtained: (val: string) => void;
  onSaveSingle: () => void;
  savingSingle: boolean;
}) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>নম্বর এন্ট্রি</Text>

      {rows.length > 0 && subjects.length > 0 ? (
        <View style={{ gap: spacing.sm }}>
          {rows.map((r) => (
            <View key={r.studentId} style={styles.studentBlock}>
              <View style={styles.subjectRow}>
                <Text style={styles.subjectName}>
                  রোল {r.rollNumber} • {r.nameBn}
                </Text>
                <Text style={styles.meta}>
                  GPA: {(r.gpa ?? 0).toFixed(2)} ({r.letterGrade ?? '-'})
                  {r.meritRank ? ` • #${r.meritRank}` : ''}
                </Text>
              </View>
              <View style={styles.gridWrap}>
                {subjects.map((sub) => (
                  <View key={sub.subjectId} style={styles.gridCell}>
                    <Text style={styles.meta} numberOfLines={1}>
                      {sub.nameBn} ({sub.fullMarks})
                    </Text>
                    <TextInput
                      style={styles.input}
                      keyboardType="numeric"
                      placeholder="0"
                      placeholderTextColor={colors.textMuted}
                      value={r.marksBySubjectId[sub.subjectId] ?? ''}
                      onChangeText={(txt) => onChangeMark(r.studentId, sub.subjectId, txt)}
                    />
                  </View>
                ))}
              </View>
            </View>
          ))}
          <Pressable
            style={[styles.btn, styles.primaryBtn, savingBulk && styles.disabled]}
            onPress={onSaveBulk}
            disabled={savingBulk}
          >
            {savingBulk ? (
              <ActivityIndicator color={colors.textInverse} />
            ) : (
              <Text style={styles.primaryBtnText}>সব নম্বর সেভ ও হিসাব করুন</Text>
            )}
          </Pressable>
        </View>
      ) : null}

      <TextInput
        style={styles.input}
        placeholder="Student ID (দ্রুত একক এন্ট্রির জন্য)"
        placeholderTextColor={colors.textMuted}
        value={studentId}
        onChangeText={onChangeStudentId}
      />
      <TextInput
        style={styles.input}
        placeholder="Subject ID"
        placeholderTextColor={colors.textMuted}
        value={subjectId}
        onChangeText={onChangeSubjectId}
      />
      <TextInput
        style={styles.input}
        placeholder="প্রাপ্ত নম্বর (যেমন: 85)"
        placeholderTextColor={colors.textMuted}
        keyboardType="numeric"
        value={marksObtained}
        onChangeText={onChangeMarksObtained}
      />

      <Pressable
        style={[styles.btn, styles.primaryBtn, savingSingle && styles.disabled]}
        onPress={onSaveSingle}
        disabled={savingSingle}
      >
        {savingSingle ? (
          <ActivityIndicator color={colors.textInverse} />
        ) : (
          <Text style={styles.primaryBtnText}>নম্বর সেভ করুন</Text>
        )}
      </Pressable>
    </View>
  );
}

/* ---------------- Leaf 4: Result Summary & Subject Breakdown ---------------- */
function ResultSummaryLeaf({ resultData }: { resultData: ResultSummaryView }) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{resultData.examName || 'ফলাফল সামারি'}</Text>
      <Text style={styles.summaryLine}>
        {[
          resultData.totalMarks !== undefined ? `মোট নম্বর: ${resultData.totalMarks}` : null,
          resultData.gpa !== undefined ? `GPA: ${resultData.gpa}` : null,
          resultData.letterGrade ? `Grade: ${resultData.letterGrade}` : null,
          resultData.meritRank !== undefined && resultData.meritRank !== null
            ? `Rank: ${resultData.meritRank}`
            : null,
        ]
          .filter(Boolean)
          .join(' • ') || 'সামারি তথ্য পাওয়া গেছে'}
      </Text>

      {typeof resultData.isPassed === 'boolean' ? (
        <Text
          style={[
            styles.passStatus,
            { color: resultData.isPassed ? colors.success : colors.danger },
          ]}
        >
          স্ট্যাটাস: {resultData.isPassed ? 'উত্তীর্ণ / PASSED' : 'অনুত্তীর্ণ / FAILED'}
        </Text>
      ) : null}

      {resultData.items.map((row, idx) => (
        <View key={`${row.subjectName}-${idx}`} style={styles.subjectRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.subjectName}>{row.subjectName}</Text>
            {row.subjectCode ? <Text style={styles.meta}>{row.subjectCode}</Text> : null}
          </View>
          <Text style={styles.scoreText}>
            {row.marksObtained}
            {row.fullMarks ? `/${row.fullMarks}` : ''}
            {row.letterGrade ? ` (${row.letterGrade})` : ''}
          </Text>
        </View>
      ))}
    </View>
  );
}

/* ---------------- Screen Container ---------------- */
export default function ResultsScreen() {
  const user = useAuthStore((s) => s.user);
  const hasPerm = useAuthStore((s) => s.hasTeacherPermission);
  const canManage = user?.role === 'ADMIN' || hasPerm('canManageResults');

  const [exams, setExams] = useState<ExamOption[]>([]);
  const [examId, setExamId] = useState('');
  const [studentId, setStudentId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [marksObtained, setMarksObtained] = useState('');

  const [subjects, setSubjects] = useState<SubjectOption[]>([]);
  const [rosterRows, setRosterRows] = useState<StudentMarkRowState[]>([]);
  const [pickedCsv, setPickedCsv] = useState<PickedCsvFile | null>(null);

  const [loadingResult, setLoadingResult] = useState(false);
  const [savingMarks, setSavingMarks] = useState(false);
  const [savingBulk, setSavingBulk] = useState(false);
  const [importingSheet, setImportingSheet] = useState(false);
  const [togglingPublish, setTogglingPublish] = useState(false);

  const [resultData, setResultData] = useState<ResultSummaryView | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    apiClient
      .get('/exams')
      .then((res) => {
        if (!active) return;
        const list: ExamOption[] = Array.isArray(res.data?.data) ? res.data.data : [];
        setExams(list);
      })
      .catch(() => {
        // Optional endpoint; manual Exam ID input still works
      });
    return () => {
      active = false;
    };
  }, []);

  const fetchExamById = useCallback(
    async (targetExamId: string) => {
      const trimmed = targetExamId.trim();
      if (!trimmed) {
        setFeedback({ type: 'error', text: 'Exam ID দিন।' });
        return;
      }

      setLoadingResult(true);
      setFeedback(null);
      setResultData(null);

      try {
        const res = await apiClient.get(`/exams/${trimmed}/results`);
        const d = res.data?.data ?? {};

        const examSubList: SubjectOption[] = (d.exam?.subjects ?? []).map(
          (es: {
            subjectId: string;
            fullMarks: number;
            subject?: { id?: string; nameBn?: string; nameEn?: string };
          }) => ({
            subjectId: es.subjectId,
            nameBn: es.subject?.nameBn ?? es.subject?.nameEn ?? 'Subject',
            fullMarks: Number(es.fullMarks ?? 100),
          }),
        );
        setSubjects(examSubList);

        const firstStudent = Array.isArray(d.results)
          ? d.results[0]
          : Array.isArray(d.students)
            ? d.students[0]
            : Array.isArray(d.summaries)
              ? d.summaries[0]
              : d;

        const rawMarks = Array.isArray(firstStudent?.marks)
          ? firstStudent.marks
          : Array.isArray(firstStudent?.subjects)
            ? firstStudent.subjects
            : Array.isArray(d.marks)
              ? d.marks
              : [];

        const items: SubjectMarkRow[] = rawMarks.map((m: Record<string, unknown>) => {
          const subj = (m.subject ?? m.examSubject ?? {}) as Record<string, unknown>;
          return {
            subjectName:
              (subj.nameBn as string | undefined) ||
              (subj.nameEn as string | undefined) ||
              (m.subjectName as string | undefined) ||
              'Subject',
            subjectCode: (subj.code as string | undefined) || (m.subjectCode as string | undefined),
            marksObtained: (m.marksObtained ?? m.marks ?? 0) as number | string,
            fullMarks: (m.fullMarks ?? subj.fullMarks ?? 100) as number | string,
            gradePoint: (m.gradePoint ?? m.gp ?? '') as number | string,
            letterGrade: (m.letterGrade ?? m.grade ?? '') as string,
            isPassed: typeof m.isPassed === 'boolean' ? m.isPassed : undefined,
          };
        });

        const publishedFlag =
          typeof d.isPublished === 'boolean'
            ? d.isPublished
            : typeof d.exam?.isPublished === 'boolean'
              ? d.exam.isPublished
              : undefined;

        setResultData({
          examName: (d.exam?.nameBn || d.exam?.nameEn || d.nameBn || d.nameEn) as
            | string
            | undefined,
          isPublished: publishedFlag,
          totalMarks: (firstStudent?.totalMarks ?? d.summary?.totalMarks ?? d.totalMarks) as
            | number
            | string
            | undefined,
          gpa: (firstStudent?.gpa ?? d.summary?.gpa ?? d.gpa) as number | string | undefined,
          letterGrade: (firstStudent?.letterGrade ?? d.summary?.letterGrade ?? d.letterGrade) as
            | string
            | undefined,
          isPassed:
            typeof firstStudent?.isPassed === 'boolean'
              ? firstStudent.isPassed
              : typeof d.summary?.isPassed === 'boolean'
                ? d.summary.isPassed
                : typeof d.isPassed === 'boolean'
                  ? d.isPassed
                  : undefined,
          meritRank: (firstStudent?.meritRank ?? d.summary?.meritRank ?? d.meritRank) as
            | number
            | string
            | null
            | undefined,
          items,
        });

        if (canManage) {
          const studentsRes = await apiClient.get('/students').catch(() => ({ data: { data: [] } }));
          const roster: Array<{
            id: string;
            nameBn?: string;
            nameEn?: string;
            enrollments?: Array<{ rollNumber: number }>;
          }> = Array.isArray(studentsRes.data?.data) ? studentsRes.data.data : [];

          const allMarks: Array<{
            studentId?: string;
            marksObtained?: number;
            subject?: { id?: string };
          }> = Array.isArray(d.marks) ? d.marks : [];

          const summaries: Array<{
            studentId: string;
            gpa?: number;
            letterGrade?: string;
            meritRank?: number | null;
          }> = Array.isArray(d.summaries) ? d.summaries : [];

          const summaryByStudent = new Map(summaries.map((s) => [s.studentId, s]));

          const nextRows: StudentMarkRowState[] = roster.map((st, idx) => {
            const marksBySubjectId: Record<string, string> = {};
            for (const sub of examSubList) {
              const found = allMarks.find(
                (m) => m.studentId === st.id && m.subject?.id === sub.subjectId,
              );
              marksBySubjectId[sub.subjectId] =
                found?.marksObtained !== undefined ? String(found.marksObtained) : '';
            }
            const sum = summaryByStudent.get(st.id);
            return {
              studentId: st.id,
              rollNumber: st.enrollments?.[0]?.rollNumber ?? idx + 1,
              nameBn: st.nameBn || st.nameEn || st.id,
              marksBySubjectId,
              gpa: sum?.gpa,
              letterGrade: sum?.letterGrade,
              meritRank: sum?.meritRank,
            };
          });
          setRosterRows(nextRows);
        }
      } catch (err) {
        setFeedback({
          type: 'error',
          text: getApiErrorMessage(err, 'ফলাফল লোড করা যায়নি।'),
        });
      } finally {
        setLoadingResult(false);
      }
    },
    [canManage],
  );

  const handleSelectExam = (id: string) => {
    setExamId(id);
    void fetchExamById(id);
  };

  const handlePickCsv = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['text/csv', 'text/comma-separated-values', 'application/csv', 'text/plain'],
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];
      setPickedCsv({
        uri: asset.uri,
        name: asset.name,
        mimeType: asset.mimeType ?? 'text/csv',
      });
      setFeedback(null);
    } catch {
      setFeedback({ type: 'error', text: 'CSV ফাইল নির্বাচন করা যায়নি।' });
    }
  };

  const handleImportCsv = async (file: PickedCsvFile) => {
    if (!canManage || !examId.trim()) return;
    setImportingSheet(true);
    setFeedback(null);

    try {
      const formData = new FormData();
      formData.append('file', {
        uri: file.uri,
        name: file.name,
        type: file.mimeType || 'text/csv',
      } as unknown as Blob);

      await apiClient.post(`/exams/${examId.trim()}/import-sheet`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setPickedCsv(null);
      setFeedback({
        type: 'success',
        text: 'CSV ফাইল থেকে নম্বর ইমপোর্ট ও ফলাফল পুনঃহিসাব সম্পন্ন হয়েছে।',
      });
      await fetchExamById(examId.trim());
    } catch (err) {
      setFeedback({
        type: 'error',
        text: getApiErrorMessage(err, 'CSV ইমপোর্ট ব্যর্থ হয়েছে।'),
      });
    } finally {
      setImportingSheet(false);
    }
  };

  const handleChangeRosterMark = (sid: string, subId: string, val: string) => {
    setRosterRows((prev) =>
      prev.map((r) =>
        r.studentId === sid
          ? { ...r, marksBySubjectId: { ...r.marksBySubjectId, [subId]: val } }
          : r,
      ),
    );
  };

  const handleSaveBulkMarks = async () => {
    if (!canManage || !examId.trim()) return;
    setSavingBulk(true);
    setFeedback(null);

    try {
      const marks = rosterRows.flatMap((r) =>
        subjects.map((sub) => {
          const parsed = Number(r.marksBySubjectId[sub.subjectId]);
          return {
            studentId: r.studentId,
            subjectId: sub.subjectId,
            marksObtained: Number.isFinite(parsed) && parsed >= 0 ? parsed : 0,
          };
        }),
      );

      await apiClient.post(`/exams/${examId.trim()}/marks`, { marks });
      setFeedback({
        type: 'success',
        text: 'সব নম্বর সংরক্ষণ হয়েছে এবং GPA, Grade ও Merit Rank পুনঃহিসাব করা হয়েছে।',
      });
      await fetchExamById(examId.trim());
    } catch (err) {
      setFeedback({
        type: 'error',
        text: getApiErrorMessage(err, 'নম্বর সংরক্ষণ ব্যর্থ হয়েছে।'),
      });
    } finally {
      setSavingBulk(false);
    }
  };

  const handleSaveMarks = async () => {
    if (!canManage) return;
    const score = Number(marksObtained);
    if (!examId.trim() || !studentId.trim() || !subjectId.trim() || !Number.isFinite(score)) {
      setFeedback({
        type: 'error',
        text: 'Exam ID, Student ID, Subject ID এবং সঠিক প্রাপ্ত নম্বর দিন।',
      });
      return;
    }

    setSavingMarks(true);
    setFeedback(null);

    try {
      await apiClient.post(`/exams/${examId.trim()}/marks`, {
        marks: [
          {
            studentId: studentId.trim(),
            subjectId: subjectId.trim(),
            marksObtained: score,
          },
        ],
      });
      setMarksObtained('');
      setFeedback({
        type: 'success',
        text: 'নম্বর সংরক্ষণ হয়েছে এবং GPA, Grade ও Merit Rank পুনঃহিসাব করা হয়েছে।',
      });
      await fetchExamById(examId.trim());
    } catch (err) {
      setFeedback({
        type: 'error',
        text: getApiErrorMessage(err, 'নম্বর সংরক্ষণ ব্যর্থ হয়েছে।'),
      });
    } finally {
      setSavingMarks(false);
    }
  };

  const handleImportGoogleSheet = async (googleSheetUrl: string, sheetName: string) => {
    if (!canManage || !examId.trim()) return;
    if (!googleSheetUrl) {
      setFeedback({ type: 'error', text: 'Google Sheet URL দিন।' });
      return;
    }

    setImportingSheet(true);
    setFeedback(null);

    try {
      await apiClient.post(`/exams/${examId.trim()}/import-sheet`, {
        googleSheetUrl,
        sheetName: sheetName || undefined,
      });
      setFeedback({
        type: 'success',
        text: 'Google Sheet থেকে নম্বর ইমপোর্ট ও ফলাফল পুনঃহিসাব সম্পন্ন হয়েছে।',
      });
      await fetchExamById(examId.trim());
    } catch (err) {
      setFeedback({
        type: 'error',
        text: getApiErrorMessage(err, 'Google Sheet ইমপোর্ট ব্যর্থ হয়েছে।'),
      });
    } finally {
      setImportingSheet(false);
    }
  };

  const handleTogglePublish = async (publish: boolean) => {
    if (!canManage || !examId.trim()) return;
    setTogglingPublish(true);
    setFeedback(null);

    try {
      await apiClient.patch(`/exams/${examId.trim()}/publish`, {
        isPublished: publish,
      });
      setFeedback({
        type: 'success',
        text: publish ? 'ফলাফল প্রকাশ করা হয়েছে।' : 'ফলাফল আনপাবলিশ করা হয়েছে।',
      });
      await fetchExamById(examId.trim());
    } catch (err) {
      setFeedback({
        type: 'error',
        text: getApiErrorMessage(err, 'প্রকাশ স্ট্যাটাস পরিবর্তন যায়নি।'),
      });
    } finally {
      setTogglingPublish(false);
    }
  };

  const handleExport = (kind: 'excel' | 'tabulation' | 'marksheet') => {
    if (!examId.trim()) return;
    const base = String(apiClient.defaults.baseURL ?? '').replace(/\/$/, '');
    const url =
      kind === 'excel'
        ? `${base}/exams/${examId.trim()}/export/excel`
        : `${base}/exams/${examId.trim()}/export/pdf?template=${kind}`;
    void Linking.openURL(url);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <ExamSelectorLeaf
        examIdInput={examId}
        onChangeExamId={setExamId}
        onFetch={() => void fetchExamById(examId)}
        loading={loadingResult}
        exams={exams}
        selectedExamId={examId || null}
        onSelectExam={handleSelectExam}
        canManage={canManage}
        isPublished={resultData?.isPublished}
        togglingPublish={togglingPublish}
        onTogglePublish={(pub) => void handleTogglePublish(pub)}
      />

      {canManage ? (
        <>
          <SheetImportExportLeaf
            importing={importingSheet}
            pickedCsv={pickedCsv}
            onPickCsv={() => void handlePickCsv()}
            onClearCsv={() => setPickedCsv(null)}
            onImportSheet={(url, tab) => void handleImportGoogleSheet(url, tab)}
            onImportCsv={(file) => void handleImportCsv(file)}
            onExport={handleExport}
            disabled={!examId.trim()}
          />

          <MarksEntryLeaf
            subjects={subjects}
            rows={rosterRows}
            onChangeMark={handleChangeRosterMark}
            onSaveBulk={() => void handleSaveBulkMarks()}
            savingBulk={savingBulk}
            studentId={studentId}
            onChangeStudentId={setStudentId}
            subjectId={subjectId}
            onChangeSubjectId={setSubjectId}
            marksObtained={marksObtained}
            onChangeMarksObtained={setMarksObtained}
            onSaveSingle={() => void handleSaveMarks()}
            savingSingle={savingMarks}
          />
        </>
      ) : null}

      {feedback ? (
        <View
          style={[
            styles.banner,
            feedback.type === 'success' ? styles.bannerOk : styles.bannerErr,
          ]}
        >
          <Text
            style={[
              styles.bannerText,
              feedback.type === 'success' ? styles.textOk : styles.textErr,
            ]}
          >
            {feedback.text}
          </Text>
        </View>
      ) : null}

      {resultData ? <ResultSummaryLeaf resultData={resultData} /> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: 32 },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm,
  },
  cardTitle: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 9,
    fontSize: 13,
    color: colors.textPrimary,
  },
  btn: { borderRadius: radius.sm, paddingVertical: 11, alignItems: 'center' },
  primaryBtn: { backgroundColor: colors.primary },
  primaryBtnText: { color: colors.textInverse, fontSize: 13, fontWeight: '700' },
  disabled: { opacity: 0.6 },
  banner: { borderRadius: radius.sm, padding: spacing.sm },
  bannerOk: { backgroundColor: colors.successSoft },
  bannerErr: { backgroundColor: colors.dangerSoft },
  bannerText: { fontSize: 12, fontWeight: '600', lineHeight: 18 },
  textOk: { color: colors.success },
  textErr: { color: colors.danger },
  summaryLine: { fontSize: 13, fontWeight: '600', color: colors.textPrimary },
  passStatus: { fontSize: 12, fontWeight: '700' },
  subjectRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  subjectName: { fontSize: 13, fontWeight: '600', color: colors.textPrimary },
  meta: { fontSize: 11, color: colors.textSecondary },
  scoreText: { fontSize: 13, fontWeight: '700', color: colors.primary },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceSubtle,
  },
  chipActive: { backgroundColor: colors.primary },
  chipText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  chipTextActive: { color: colors.textInverse },
  publishRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  studentBlock: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 6,
  },
  gridWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  gridCell: { width: '48%' },
});