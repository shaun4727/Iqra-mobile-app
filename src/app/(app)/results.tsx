import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { isAxiosError } from 'axios';
import { apiClient } from '../../api/client';
import { useAuthStore } from '../../store/auth.store';
import { colors, radius, spacing } from '../../theme/tokens';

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

export default function ResultsScreen() {
  const user = useAuthStore((s) => s.user);
  const hasPerm = useAuthStore((s) => s.hasTeacherPermission);
  const canManage = user?.role === 'ADMIN' || hasPerm('canManageResults');

  const [examId, setExamId] = useState('');
  const [studentId, setStudentId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [marksObtained, setMarksObtained] = useState('');

  const [loadingResult, setLoadingResult] = useState(false);
  const [savingMarks, setSavingMarks] = useState(false);
  const [togglingPublish, setTogglingPublish] = useState(false);

  const [resultData, setResultData] = useState<ResultSummaryView | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const handleFetchResults = async () => {
    if (!examId.trim()) {
      setFeedback({ type: 'error', text: 'Exam ID দিন।' });
      return;
    }

    setLoadingResult(true);
    setFeedback(null);
    setResultData(null);

    try {
      const res = await apiClient.get(`/exams/${examId.trim()}/results`);
      const d = res.data?.data ?? {};
      const firstStudent = Array.isArray(d.results)
        ? d.results[0]
        : Array.isArray(d.students)
          ? d.students[0]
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

      setResultData({
        examName: (d.exam?.nameBn || d.exam?.nameEn || d.nameBn || d.nameEn) as
          | string
          | undefined,
        isPublished:
          typeof d.isPublished === 'boolean'
            ? d.isPublished
            : typeof d.exam?.isPublished === 'boolean'
              ? d.exam.isPublished
              : undefined,
        totalMarks: (firstStudent?.totalMarks ?? d.totalMarks) as number | string | undefined,
        gpa: (firstStudent?.gpa ?? d.gpa) as number | string | undefined,
        letterGrade: (firstStudent?.letterGrade ?? d.letterGrade) as string | undefined,
        isPassed:
          typeof firstStudent?.isPassed === 'boolean'
            ? firstStudent.isPassed
            : typeof d.isPassed === 'boolean'
              ? d.isPassed
              : undefined,
        meritRank: (firstStudent?.meritRank ?? d.meritRank) as number | string | null | undefined,
        items,
      });
    } catch (err) {
      if (isAxiosError(err)) {
        const status = err.response?.status;
        const serverMsg = (err.response?.data as { message?: string } | undefined)?.message;
        if (status === 403) {
          setFeedback({
            type: 'error',
            text: serverMsg || 'ফলাফল এখনো প্রকাশিত হয়নি।',
          });
        } else {
          setFeedback({
            type: 'error',
            text: serverMsg || `ফলাফল লোড করা যায়নি (${status ?? 'Error'})।`,
          });
        }
      } else {
        setFeedback({ type: 'error', text: 'নেটওয়ার্ক ত্রুটি: ফলাফল আনা যায়নি।' });
      }
    } finally {
      setLoadingResult(false);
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
        text: 'নম্বর সংরক্ষণ হয়েছে এবং GPA, Grade ও Merit Rank পুনঃহিসাব করা হয়েছে।',
      });
      await handleFetchResults();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: isAxiosError(err)
          ? (err.response?.data as { message?: string } | undefined)?.message ??
            'নম্বর সংরক্ষণ ব্যর্থ হয়েছে।'
          : 'নেটওয়ার্ক ত্রুটি: নম্বর সংরক্ষণ হয়নি।',
      });
    } finally {
      setSavingMarks(false);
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
        text: publish ? 'ফলাফল প্রকাশ করা হয়েছে।' : 'ফলাফল আনপাবলিশ করা হয়েছে।',
      });
      await handleFetchResults();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: isAxiosError(err)
          ? (err.response?.data as { message?: string } | undefined)?.message ??
            'প্রকাশ স্ট্যাটাস পরিবর্তন যায়নি।'
          : 'নেটওয়ার্ক ত্রুটি: প্রকাশ স্ট্যাটাস পরিবর্তন হয়নি।',
      });
    } finally {
      setTogglingPublish(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.card}>
        <Text style={styles.cardTitle}>পরীক্ষার ফলাফল দেখুন</Text>
        <TextInput
          style={styles.input}
          placeholder="Exam ID"
          placeholderTextColor={colors.textMuted}
          value={examId}
          onChangeText={setExamId}
        />

        <Pressable
          style={[styles.btn, styles.primaryBtn, loadingResult && styles.disabled]}
          onPress={() => void handleFetchResults()}
          disabled={loadingResult}
        >
          {loadingResult ? (
            <ActivityIndicator color={colors.textInverse} />
          ) : (
            <Text style={styles.primaryBtnText}>ফলাফল দেখুন</Text>
          )}
        </Pressable>
      </View>

      {canManage ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>নম্বর এন্ট্রি ও ফলাফল প্রকাশ</Text>
          <TextInput
            style={styles.input}
            placeholder="Student ID"
            placeholderTextColor={colors.textMuted}
            value={studentId}
            onChangeText={setStudentId}
          />
          <TextInput
            style={styles.input}
            placeholder="Subject ID"
            placeholderTextColor={colors.textMuted}
            value={subjectId}
            onChangeText={setSubjectId}
          />
          <TextInput
            style={styles.input}
            placeholder="প্রাপ্ত নম্বর (যেমন: 85)"
            placeholderTextColor={colors.textMuted}
            keyboardType="numeric"
            value={marksObtained}
            onChangeText={setMarksObtained}
          />

          <Pressable
            style={[styles.btn, styles.primaryBtn, savingMarks && styles.disabled]}
            onPress={() => void handleSaveMarks()}
            disabled={savingMarks}
          >
            {savingMarks ? (
              <ActivityIndicator color={colors.textInverse} />
            ) : (
              <Text style={styles.primaryBtnText}>নম্বর সেভ করুন</Text>
            )}
          </Pressable>

          <View style={styles.row}>
            <Pressable
              style={[styles.btn, styles.publishBtn, { flex: 1 }, togglingPublish && styles.disabled]}
              onPress={() => void handleTogglePublish(true)}
              disabled={togglingPublish || !examId.trim()}
            >
              <Text style={styles.publishBtnText}>ফলাফল প্রকাশ</Text>
            </Pressable>
            <Pressable
              style={[styles.btn, styles.unpublishBtn, { flex: 1 }, togglingPublish && styles.disabled]}
              onPress={() => void handleTogglePublish(false)}
              disabled={togglingPublish || !examId.trim()}
            >
              <Text style={styles.unpublishBtnText}>আনপাবলিশ</Text>
            </Pressable>
          </View>
        </View>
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

      {resultData ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            {resultData.examName || 'ফলাফল সামারি'}
          </Text>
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
              .join(' • ') || 'সামারি তথ্য পাওয়া গেছে'}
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
      ) : null}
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
  publishBtn: { backgroundColor: colors.successSoft },
  publishBtnText: { color: colors.success, fontSize: 12, fontWeight: '700' },
  unpublishBtn: { backgroundColor: colors.warningSoft },
  unpublishBtnText: { color: colors.warning, fontSize: 12, fontWeight: '700' },
  row: { flexDirection: 'row', gap: spacing.sm },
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
});