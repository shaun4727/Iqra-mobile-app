import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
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

type TargetMode = 'CLASS_BATCH' | 'STUDENT' | 'TEACHERS' | 'CUSTOM';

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

interface SmsLogItem {
  id: string;
  recipientPhone?: string;
  recipientType?: string;
  category?: string;
  language?: string;
  messageBody?: string;
  status?: string;
  createdAt?: string;
}

export default function SmsScreen() {
  const user = useAuthStore((s) => s.user);
  const hasPerm = useAuthStore((s) => s.hasTeacherPermission);
  const canSend = user?.role === 'ADMIN' || hasPerm('canSendSms');

  const [targetMode, setTargetMode] = useState<TargetMode>('CLASS_BATCH');
  const [language, setLanguage] = useState<'BN' | 'EN'>('BN');

  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [batches, setBatches] = useState<BatchItem[]>([]);
  const [classId, setClassId] = useState('');
  const [batchId, setBatchId] = useState('');
  const [studentId, setStudentId] = useState('');
  const [customPhonesText, setCustomPhonesText] = useState('');
  const [messageBody, setMessageBody] = useState('');

  const [sending, setSending] = useState(false);
  const [logs, setLogs] = useState<SmsLogItem[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const loadMeta = useCallback(async () => {
    if (!canSend) return;
    try {
      const cRes = await apiClient.get('/academic/classes');
      const cRaw = cRes.data?.data;
      const cList: ClassItem[] = Array.isArray(cRaw)
        ? cRaw
        : Array.isArray(cRaw?.classes)
          ? cRaw.classes
          : [];
      setClasses(cList);
      if (cList[0] && !classId) setClassId(cList[0].id);
    } catch {
      // ম্যানুয়াল ইনপুট সক্রিয় থাকবে
    }
  }, [canSend, classId]);

  const loadBatches = useCallback(async () => {
    if (!canSend || !classId.trim()) {
      setBatches([]);
      return;
    }
    try {
      const bRes = await apiClient.get('/academic/batches', {
        params: { classId: classId.trim() },
      });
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
  }, [canSend, classId, batchId]);

  const loadLogs = useCallback(async () => {
    if (!canSend) return;
    setLoadingLogs(true);
    try {
      const res = await apiClient.get('/sms/logs');
      const raw = res.data?.data;
      const list: SmsLogItem[] = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.logs)
          ? raw.logs
          : [];
      setLogs(list);
    } catch {
      setLogs([]);
    } finally {
      setLoadingLogs(false);
    }
  }, [canSend]);

  useEffect(() => {
    void loadMeta();
    void loadLogs();
  }, [loadMeta, loadLogs]);

  useEffect(() => {
    void loadBatches();
  }, [loadBatches]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadLogs();
    setRefreshing(false);
  };

  const handleSendSms = async () => {
    if (!canSend) return;
    if (!messageBody.trim()) {
      setFeedback({ type: 'error', text: 'SMS বার্তা লিখুন।' });
      return;
    }

    const payload: Record<string, unknown> = {
      targetType: targetMode,
      language,
      messageBody: messageBody.trim(),
    };

    if (targetMode === 'CLASS_BATCH') {
      if (!classId.trim()) {
        setFeedback({ type: 'error', text: 'Class নির্বাচন করুন।' });
        return;
      }
      payload.classId = classId.trim();
      if (batchId.trim()) payload.batchId = batchId.trim();
    } else if (targetMode === 'STUDENT') {
      if (!studentId.trim()) {
        setFeedback({ type: 'error', text: 'Student ID দিন।' });
        return;
      }
      payload.studentId = studentId.trim();
    } else if (targetMode === 'CUSTOM') {
      const phones = customPhonesText
        .split(/[\n,]+/)
        .map((p) => p.trim())
        .filter(Boolean);
      if (phones.length === 0) {
        setFeedback({ type: 'error', text: 'অন্তত একটি ফোন নম্বর দিন।' });
        return;
      }
      payload.phones = phones;
    }

    setSending(true);
    setFeedback(null);

    try {
      const res = await apiClient.post('/sms/send', payload);
      const d = res.data?.data ?? {};
      const sentCount = typeof d.sentCount === 'number' ? d.sentCount : undefined;
      setMessageBody('');
      setFeedback({
        type: 'success',
        text:
          sentCount !== undefined
            ? `SMS পাঠানো হয়েছে (${sentCount} প্রাপক)।`
            : 'SMS সফলভাবে পাঠানো হয়েছে।',
      });
      await loadLogs();
    } catch (err) {
      if (isAxiosError(err)) {
        const status = err.response?.status;
        const msg = (err.response?.data as { message?: string } | undefined)?.message;
        if (status === 429) {
          setFeedback({
            type: 'error',
            text: msg || 'SMS পাঠানোর সীমা (Rate Limit) অতিক্রম করেছে। কিছুক্ষণ পর আবার চেষ্টা করুন।',
          });
        } else {
          setFeedback({
            type: 'error',
            text: msg || `SMS পাঠানো যায়নি (${status ?? 'Error'})।`,
          });
        }
      } else {
        setFeedback({ type: 'error', text: 'নেটওয়ার্ক ত্রুটি: SMS পাঠানো যায়নি।' });
      }
    } finally {
      setSending(false);
    }
  };

  if (!canSend) {
    return (
      <View style={styles.lockedContainer}>
        <View style={styles.card}>
          <Text style={styles.lockedTitle}>অনুমতি প্রয়োজন / Access Denied</Text>
          <Text style={styles.helperText}>
            SMS পাঠাতে ও লগ দেখতে Admin রোল অথবা `canSendSms` অনুমতি প্রয়োজন।
          </Text>
        </View>
      </View>
    );
  }

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.content}
      data={logs}
      keyExtractor={(item) => item.id}
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      ListHeaderComponent={
        <View style={{ gap: spacing.md }}>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>SMS সেন্টার / Targeted SMS</Text>

            <View style={styles.modeRow}>
              {(
                [
                  { key: 'CLASS_BATCH', label: 'ক্লাস/ব্যাচ' },
                  { key: 'STUDENT', label: 'শিক্ষার্থী' },
                  { key: 'TEACHERS', label: 'শিক্ষকবৃন্দ' },
                  { key: 'CUSTOM', label: 'কাস্টম নম্বর' },
                ] as const
              ).map((m) => {
                const active = targetMode === m.key;
                return (
                  <Pressable
                    key={m.key}
                    style={[styles.modeChip, active && styles.modeChipActive]}
                    onPress={() => setTargetMode(m.key)}
                  >
                    <Text style={[styles.modeText, active && styles.modeTextActive]}>
                      {m.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.row}>
              {(['BN', 'EN'] as const).map((lang) => {
                const active = language === lang;
                return (
                  <Pressable
                    key={lang}
                    style={[styles.langChip, active && styles.langChipActive]}
                    onPress={() => setLanguage(lang)}
                  >
                    <Text style={[styles.langText, active && styles.langTextActive]}>
                      {lang === 'BN' ? 'বাংলা (Unicode)' : 'English'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {targetMode === 'CLASS_BATCH' ? (
              <View style={{ gap: spacing.xs }}>
                {classes.length > 0 ? (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.chipRow}
                  >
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
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.chipRow}
                  >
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
              </View>
            ) : null}

            {targetMode === 'STUDENT' ? (
              <TextInput
                style={styles.input}
                placeholder="Student ID"
                placeholderTextColor={colors.textMuted}
                value={studentId}
                onChangeText={setStudentId}
              />
            ) : null}

            {targetMode === 'CUSTOM' ? (
              <TextInput
                style={[styles.input, styles.multiline]}
                placeholder="ফোন নম্বরগুলো কমা বা নতুন লাইনে দিন (যেমন: 01711111111, 01822222222)"
                placeholderTextColor={colors.textMuted}
                multiline
                value={customPhonesText}
                onChangeText={setCustomPhonesText}
              />
            ) : null}

            <TextInput
              style={[styles.input, styles.multiline]}
              placeholder="বার্তা লিখুন..."
              placeholderTextColor={colors.textMuted}
              multiline
              value={messageBody}
              onChangeText={setMessageBody}
            />

            <Pressable
              style={[styles.sendBtn, sending && styles.disabled]}
              onPress={() => void handleSendSms()}
              disabled={sending}
            >
              {sending ? (
                <ActivityIndicator color={colors.textInverse} />
              ) : (
                <Text style={styles.sendBtnText}>SMS পাঠান</Text>
              )}
            </Pressable>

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
          </View>

          <Text style={styles.sectionTitle}>
            SMS লগ ({loadingLogs ? 'লোড হচ্ছে...' : logs.length})
          </Text>
        </View>
      }
      ListEmptyComponent={
        !loadingLogs ? <Text style={styles.empty}>কোনো SMS লগ পাওয়া যায়নি।</Text> : null
      }
      renderItem={({ item }) => (
        <View style={styles.logCard}>
          <View style={styles.logTop}>
            <Text style={styles.phone}>{item.recipientPhone || 'N/A'}</Text>
            <Text style={styles.status}>{item.status || 'LOGGED'}</Text>
          </View>
          <Text style={styles.logBody}>{item.messageBody || ''}</Text>
          <Text style={styles.meta}>
            {[item.recipientType, item.category, item.language].filter(Boolean).join(' • ')}
          </Text>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, gap: spacing.sm, paddingBottom: 32 },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm,
  },
  cardTitle: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
  modeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  modeChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceSubtle,
  },
  modeChipActive: { backgroundColor: colors.primary },
  modeText: { fontSize: 11, fontWeight: '700', color: colors.textSecondary },
  modeTextActive: { color: colors.textInverse },
  row: { flexDirection: 'row', gap: spacing.xs },
  langChip: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceSubtle,
    alignItems: 'center',
  },
  langChipActive: { backgroundColor: colors.primarySoft },
  langText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  langTextActive: { color: colors.primary, fontWeight: '700' },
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
  multiline: { minHeight: 72, textAlignVertical: 'top' },
  sendBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.sm,
    paddingVertical: 11,
    alignItems: 'center',
  },
  sendBtnText: { color: colors.textInverse, fontSize: 14, fontWeight: '700' },
  disabled: { opacity: 0.6 },
  banner: { borderRadius: radius.sm, padding: spacing.sm },
  bannerOk: { backgroundColor: colors.successSoft },
  bannerErr: { backgroundColor: colors.dangerSoft },
  bannerText: { fontSize: 12, fontWeight: '600', lineHeight: 18 },
  textOk: { color: colors.success },
  textErr: { color: colors.danger },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
  empty: { textAlign: 'center', color: colors.textMuted, marginTop: 16, fontSize: 13 },
  logCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 4,
  },
  logTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  phone: { fontSize: 13, fontWeight: '700', color: colors.textPrimary },
  status: { fontSize: 11, fontWeight: '700', color: colors.primary },
  logBody: { fontSize: 13, color: colors.textPrimary, lineHeight: 19 },
  meta: { fontSize: 11, color: colors.textSecondary },
  lockedContainer: { flex: 1, backgroundColor: colors.bg, justifyContent: 'center', padding: spacing.lg },
  lockedTitle: { fontSize: 16, fontWeight: '700', color: colors.danger },
  helperText: { fontSize: 12, color: colors.textSecondary, lineHeight: 18 },
});