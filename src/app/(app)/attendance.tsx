import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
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

type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE';

interface SessionItem {
  id: string;
  name: string;
  isActive?: boolean;
}

interface ClassItem {
  id: string;
  nameEn: string;
  nameBn?: string;
}

interface BatchItem {
  id: string;
  nameEn: string;
  nameBn?: string;
}

interface StudentItem {
  id: string;
  studentCode?: string;
  nameEn?: string;
  nameBn?: string;
  rollNumber?: number | string;
}

function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function AttendanceScreen() {
  const user = useAuthStore((s) => s.user);
  const hasPerm = useAuthStore((s) => s.hasTeacherPermission);
  const canAccess = user?.role === 'ADMIN' || hasPerm('canTakeAttendance');

  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [batches, setBatches] = useState<BatchItem[]>([]);

  const [sessionId, setSessionId] = useState('');
  const [classId, setClassId] = useState('');
  const [batchId, setBatchId] = useState('');
  const [date, setDate] = useState(todayIsoDate);
  const [sendAutoSms, setSendAutoSms] = useState(true);

  const [students, setStudents] = useState<StudentItem[]>([]);
  const [statusMap, setStatusMap] = useState<Record<string, AttendanceStatus>>({});

  const [loadingStudents, setLoadingStudents] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const loadMeta = useCallback(async () => {
    if (!canAccess) return;
    try {
      const [sRes, cRes] = await Promise.all([
        apiClient.get('/academic/sessions'),
        apiClient.get('/academic/classes'),
      ]);
      const sRaw = sRes.data?.data;
      const sList: SessionItem[] = Array.isArray(sRaw)
        ? sRaw
        : Array.isArray(sRaw?.sessions)
          ? sRaw.sessions
          : [];
      const cRaw = cRes.data?.data;
      const cList: ClassItem[] = Array.isArray(cRaw)
        ? cRaw
        : Array.isArray(cRaw?.classes)
          ? cRaw.classes
          : [];

      setSessions(sList);
      setClasses(cList);

      const activeS = sList.find((x) => x.isActive) ?? sList[0];
      if (activeS && !sessionId) setSessionId(activeS.id);
      if (cList[0] && !classId) setClassId(cList[0].id);
    } catch {
      // ম্যানুয়াল ইনপুট সক্রিয় থাকবে
    }
  }, [canAccess, sessionId, classId]);

  const loadBatches = useCallback(async () => {
    if (!canAccess) return;
    try {
      const params: Record<string, string> = {};
      if (classId.trim()) params.classId = classId.trim();
      if (sessionId.trim()) params.sessionId = sessionId.trim();
      const bRes = await apiClient.get('/academic/batches', { params });
      const bRaw = bRes.data?.data;
      const bList: BatchItem[] = Array.isArray(bRaw)
        ? bRaw
        : Array.isArray(bRaw?.batches)
          ? bRaw.batches
          : [];
      setBatches(bList);
      if (bList.length > 0 && !bList.some((b) => b.id === batchId)) {
        setBatchId(bList[0].id);
      } else if (bList.length === 0) {
        setBatchId('');
      }
    } catch {
      setBatches([]);
    }
  }, [canAccess, classId, sessionId, batchId]);

  useEffect(() => {
    void loadMeta();
  }, [loadMeta]);

  useEffect(() => {
    void loadBatches();
  }, [loadBatches]);

  const handleLoadStudents = async () => {
    if (!sessionId.trim() || !classId.trim()) {
      setFeedback({ type: 'error', text: 'Session এবং Class নির্বাচন করুন।' });
      return;
    }

    setLoadingStudents(true);
    setFeedback(null);

    try {
      const params: Record<string, string> = {
        sessionId: sessionId.trim(),
        classId: classId.trim(),
      };
      if (batchId.trim()) params.batchId = batchId.trim();

      const res = await apiClient.get('/students', { params });
      const raw = res.data?.data;
      const list: StudentItem[] = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.students)
          ? raw.students
          : [];

      setStudents(list);
      const nextMap: Record<string, AttendanceStatus> = {};
      for (const st of list) {
        nextMap[st.id] = 'PRESENT';
      }
      setStatusMap(nextMap);

      if (list.length === 0) {
        setFeedback({ type: 'error', text: 'এই ফিল্টারে কোনো শিক্ষার্থী পাওয়া যায়নি।' });
      }
    } catch (err) {
      setStudents([]);
      setFeedback({
        type: 'error',
        text: isAxiosError(err)
          ? (err.response?.data as { message?: string } | undefined)?.message ??
            'শিক্ষার্থীর তালিকা লোড করা যায়নি।'
          : 'নেটওয়ার্ক ত্রুটি: শিক্ষার্থী লোড হয়নি।',
      });
    } finally {
      setLoadingStudents(false);
    }
  };

  const setStudentStatus = (studentId: string, status: AttendanceStatus) => {
    setStatusMap((prev) => ({ ...prev, [studentId]: status }));
  };

  const markAllPresent = () => {
    const nextMap: Record<string, AttendanceStatus> = {};
    for (const st of students) {
      nextMap[st.id] = 'PRESENT';
    }
    setStatusMap(nextMap);
  };

  const handleSubmitAttendance = async () => {
    if (students.length === 0) {
      setFeedback({ type: 'error', text: 'আগে শিক্ষার্থী লোড করুন।' });
      return;
    }

    setSubmitting(true);
    setFeedback(null);

    const records = students.map((st) => ({
      studentId: st.id,
      status: statusMap[st.id] ?? 'PRESENT',
    }));

    try {
      const res = await apiClient.post('/attendance/bulk', {
        date: date.trim(),
        sessionId: sessionId.trim(),
        classId: classId.trim(),
        batchId: batchId.trim() || undefined,
        sendAutoSms,
        records,
      });

      const d = res.data?.data ?? {};
      const sentInfo =
        typeof d.sentCount === 'number' || typeof d.skippedDuplicateCount === 'number'
          ? ` (SMS পাঠানো হয়েছে: ${d.sentCount ?? 0}, ডুপ্লিকেট এড়ানো হয়েছে: ${d.skippedDuplicateCount ?? 0})`
          : '';

      setFeedback({
        type: 'success',
        text: `${records.length} জন শিক্ষার্থীর হাজিরা সংরক্ষণ হয়েছে${sentInfo}।`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: isAxiosError(err)
          ? (err.response?.data as { message?: string } | undefined)?.message ??
            'হাজিরা সংরক্ষণ ব্যর্থ হয়েছে।'
          : 'নেটওয়ার্ক ত্রুটি: হাজিরা সংরক্ষণ হয়নি।',
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (!canAccess) {
    return (
      <View style={styles.lockedContainer}>
        <View style={styles.card}>
          <Text style={styles.lockedTitle}>অনুমতি প্রয়োজন / Access Denied</Text>
          <Text style={styles.helperText}>
            হাজিরা নেওয়ার জন্য Admin রোল অথবা `canTakeAttendance` অনুমতি প্রয়োজন।
          </Text>
        </View>
      </View>
    );
  }

  const presentCount = students.filter((s) => (statusMap[s.id] ?? 'PRESENT') === 'PRESENT').length;
  const absentCount = students.filter((s) => statusMap[s.id] === 'ABSENT').length;
  const lateCount = students.filter((s) => statusMap[s.id] === 'LATE').length;

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.topPanel}
        contentContainerStyle={styles.topContent}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.sectionTitle}>Session, Class, Batch ও তারিখ</Text>

        {sessions.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
            {sessions.map((s) => {
              const active = s.id === sessionId;
              return (
                <Pressable
                  key={s.id}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setSessionId(s.id)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{s.name}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : (
          <TextInput
            style={styles.input}
            placeholder="Session ID"
            placeholderTextColor={colors.textMuted}
            value={sessionId}
            onChangeText={setSessionId}
          />
        )}

        {classes.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
            {classes.map((c) => {
              const active = c.id === classId;
              return (
                <Pressable
                  key={c.id}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setClassId(c.id)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {c.nameBn || c.nameEn}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : (
          <TextInput
            style={styles.input}
            placeholder="Class ID"
            placeholderTextColor={colors.textMuted}
            value={classId}
            onChangeText={setClassId}
          />
        )}

        {batches.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
            {batches.map((b) => {
              const active = b.id === batchId;
              return (
                <Pressable
                  key={b.id}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setBatchId(b.id)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {b.nameBn || b.nameEn}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}

        <View style={styles.row}>
          <TextInput
            style={[styles.input, { flex: 1 }]}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={colors.textMuted}
            value={date}
            onChangeText={setDate}
          />
          <Pressable
            style={[styles.smsToggle, sendAutoSms && styles.smsToggleActive]}
            onPress={() => setSendAutoSms((v) => !v)}
          >
            <Text style={[styles.smsToggleText, sendAutoSms && styles.smsToggleTextActive]}>
              Auto SMS: {sendAutoSms ? 'ON' : 'OFF'}
            </Text>
          </Pressable>
        </View>

        <View style={styles.row}>
          <Pressable
            style={[styles.btn, styles.secondaryBtn, { flex: 1 }]}
            onPress={() => void handleLoadStudents()}
            disabled={loadingStudents}
          >
            {loadingStudents ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <Text style={styles.secondaryBtnText}>শিক্ষার্থী লোড করুন</Text>
            )}
          </Pressable>

          {students.length > 0 ? (
            <Pressable
              style={[styles.btn, styles.secondaryBtn]}
              onPress={markAllPresent}
            >
              <Text style={styles.secondaryBtnText}>সবাই P</Text>
            </Pressable>
          ) : null}
        </View>

        {students.length > 0 ? (
          <Text style={styles.summaryBar}>
            উপস্থিত: {presentCount} • অনুপস্থিত: {absentCount} • বিলম্ব: {lateCount}
          </Text>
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
      </ScrollView>

      <FlatList
        data={students}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => {
          const current = statusMap[item.id] ?? 'PRESENT';
          return (
            <View style={styles.studentCard}>
              <View style={{ flex: 1 }}>
                <Text style={styles.studentName}>
                  {item.nameBn || item.nameEn || item.studentCode || item.id}
                </Text>
                <Text style={styles.meta}>
                  {[
                    item.studentCode ? `ID: ${item.studentCode}` : null,
                    item.rollNumber !== undefined ? `Roll: ${item.rollNumber}` : null,
                  ]
                    .filter(Boolean)
                    .join(' • ')}
                </Text>
              </View>

              <View style={styles.statusGroup}>
                {(
                  [
                    { key: 'PRESENT', label: 'P' },
                    { key: 'ABSENT', label: 'A' },
                    { key: 'LATE', label: 'L' },
                  ] as const
                ).map((st) => {
                  const active = current === st.key;
                  return (
                    <Pressable
                      key={st.key}
                      style={[
                        styles.statusBtn,
                        active &&
                          (st.key === 'PRESENT'
                            ? styles.pActive
                            : st.key === 'ABSENT'
                              ? styles.aActive
                              : styles.lActive),
                      ]}
                      onPress={() => setStudentStatus(item.id, st.key)}
                    >
                      <Text style={[styles.statusText, active && styles.statusTextActive]}>
                        {st.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          );
        }}
        ListFooterComponent={
          students.length > 0 ? (
            <Pressable
              style={[styles.btn, styles.primaryBtn, { marginTop: 8 }, submitting && styles.disabled]}
              onPress={() => void handleSubmitAttendance()}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color={colors.textInverse} />
              ) : (
                <Text style={styles.primaryBtnText}>হাজিরা সংরক্ষণ ও SMS পাঠান</Text>
              )}
            </Pressable>
          ) : null
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  topPanel: {
    maxHeight: 295,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  topContent: { padding: spacing.md, gap: spacing.xs },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
  chipRow: { gap: spacing.xs, paddingVertical: 2 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceSubtle,
  },
  chipActive: { backgroundColor: colors.primary },
  chipText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  chipTextActive: { color: colors.textInverse },
  row: { flexDirection: 'row', gap: spacing.xs, alignItems: 'center' },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    fontSize: 13,
    color: colors.textPrimary,
  },
  smsToggle: {
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceSubtle,
  },
  smsToggleActive: { backgroundColor: colors.primarySoft },
  smsToggleText: { fontSize: 11, fontWeight: '700', color: colors.textSecondary },
  smsToggleTextActive: { color: colors.primary },
  btn: { borderRadius: radius.sm, paddingVertical: 10, paddingHorizontal: 12, alignItems: 'center' },
  primaryBtn: { backgroundColor: colors.primary },
  primaryBtnText: { color: colors.textInverse, fontSize: 13, fontWeight: '700' },
  secondaryBtn: { backgroundColor: colors.primarySoft },
  secondaryBtnText: { color: colors.primary, fontSize: 12, fontWeight: '700' },
  disabled: { opacity: 0.6 },
  summaryBar: { fontSize: 12, fontWeight: '600', color: colors.textSecondary, marginTop: 2 },
  banner: { borderRadius: radius.sm, padding: spacing.sm, marginTop: 4 },
  bannerOk: { backgroundColor: colors.successSoft },
  bannerErr: { backgroundColor: colors.dangerSoft },
  bannerText: { fontSize: 12, fontWeight: '600', lineHeight: 18 },
  textOk: { color: colors.success },
  textErr: { color: colors.danger },
  listContent: { padding: spacing.md, gap: spacing.xs, paddingBottom: 32 },
  studentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 8,
  },
  studentName: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
  meta: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  statusGroup: { flexDirection: 'row', gap: 6 },
  statusBtn: {
    width: 34,
    height: 34,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pActive: { backgroundColor: colors.success },
  aActive: { backgroundColor: colors.danger },
  lActive: { backgroundColor: colors.warning },
  statusText: { fontSize: 12, fontWeight: '700', color: colors.textSecondary },
  statusTextActive: { color: colors.textInverse },
  lockedContainer: { flex: 1, backgroundColor: colors.bg, justifyContent: 'center', padding: spacing.lg },
  lockedTitle: { fontSize: 16, fontWeight: '700', color: colors.danger },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  helperText: { fontSize: 12, color: colors.textSecondary, lineHeight: 18 },
});