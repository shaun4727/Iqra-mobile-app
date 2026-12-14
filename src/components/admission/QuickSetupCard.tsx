import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { isAxiosError } from 'axios';
import { apiClient } from '../../api/client';
import { colors, radius, spacing } from '../../theme/tokens';

interface QuickSetupCardProps {
  selectedSessionId: string;
  selectedSessionLabel?: string;
  selectedClassId: string;
  selectedClassLabel?: string;
  nextClassOrder: number;
  onSessionCreated: (id: string) => Promise<void>;
  onClassCreated: (id: string) => Promise<void>;
  onBatchCreated: (id: string) => Promise<void>;
}

export function QuickSetupCard({
  selectedSessionId,
  selectedSessionLabel,
  selectedClassId,
  selectedClassLabel,
  nextClassOrder,
  onSessionCreated,
  onClassCreated,
  onBatchCreated,
}: QuickSetupCardProps) {
  const [sessionName, setSessionName] = useState('2026');
  const [classNameEn, setClassNameEn] = useState('Class 6');
  const [classNameBn, setClassNameBn] = useState('ষষ্ঠ শ্রেণি');
  const [admissionFee, setAdmissionFee] = useState('1500');
  const [monthlyFee, setMonthlyFee] = useState('800');
  const [batchNameEn, setBatchNameEn] = useState('Morning Batch');
  const [batchNameBn, setBatchNameBn] = useState('সকালের ব্যাচ');
  const [schedule, setSchedule] = useState('Sat-Thu 08:30 AM - 10:30 AM');

  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; msg: string } | null>(null);

  const extractErr = (err: unknown, fallback: string) =>
    isAxiosError(err)
      ? (err.response?.data as { message?: string } | undefined)?.message ?? fallback
      : fallback;

  const saveSession = async () => {
    if (!sessionName.trim()) return;
    setBusy(true);
    setStatus(null);
    try {
      const res = await apiClient.post('/academic/sessions', {
        name: sessionName.trim(),
        isActive: true,
      });
      const id = res.data?.data?.id as string | undefined;
      await onSessionCreated(id ?? '');
      setStatus({ ok: true, msg: `✓ সেশন "${sessionName.trim()}" সংরক্ষিত হয়েছে।` });
    } catch (err) {
      setStatus({ ok: false, msg: extractErr(err, 'সেশন সংরক্ষণ করা যায়নি।') });
    } finally {
      setBusy(false);
    }
  };

  const saveClass = async () => {
    if (!classNameEn.trim()) return;
    setBusy(true);
    setStatus(null);
    try {
      const res = await apiClient.post('/academic/classes', {
        nameEn: classNameEn.trim(),
        nameBn: classNameBn.trim() || classNameEn.trim(),
        admissionFee: Number(admissionFee) || 0,
        monthlyFee: Number(monthlyFee) || 0,
        orderIndex: nextClassOrder,
      });
      const id = res.data?.data?.id as string | undefined;
      await onClassCreated(id ?? '');
      setStatus({ ok: true, msg: `✓ শ্রেণি "${classNameBn || classNameEn}" সংরক্ষিত হয়েছে।` });
    } catch (err) {
      setStatus({ ok: false, msg: extractErr(err, 'শ্রেণি সংরক্ষণ করা যায়নি।') });
    } finally {
      setBusy(false);
    }
  };

  const saveBatch = async () => {
    if (!selectedSessionId || !selectedClassId) {
      setStatus({ ok: false, msg: 'ব্যাচ সেভ করার আগে নিচে থেকে Session ও Class নির্বাচন করুন।' });
      return;
    }
    if (!batchNameEn.trim()) return;
    setBusy(true);
    setStatus(null);
    try {
      const res = await apiClient.post('/academic/batches', {
        sessionId: selectedSessionId,
        classId: selectedClassId,
        nameEn: batchNameEn.trim(),
        nameBn: batchNameBn.trim() || batchNameEn.trim(),
        scheduleSummary: schedule.trim() || undefined,
      });
      const id = res.data?.data?.id as string | undefined;
      await onBatchCreated(id ?? '');
      setStatus({ ok: true, msg: `✓ ব্যাচ "${batchNameBn || batchNameEn}" সংরক্ষিত হয়েছে।` });
    } catch (err) {
      setStatus({ ok: false, msg: extractErr(err, 'ব্যাচ সংরক্ষণ করা যায়নি।') });
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title}>অ্যাকাডেমিক সেটআপ</Text>
        <Text style={styles.badge}>Admin</Text>
      </View>

      {status ? (
        <View style={[styles.notice, status.ok ? styles.noticeOk : styles.noticeErr]}>
          <Text style={[styles.noticeText, status.ok ? styles.textOk : styles.textErr]}>
            {status.msg}
          </Text>
        </View>
      ) : null}

      {busy ? <ActivityIndicator color={colors.primary} /> : null}

      <View style={styles.block}>
        <Text style={styles.label}>১. নতুন সেশন যোগ করুন</Text>
        <View style={styles.row}>
          <TextInput
            style={[styles.input, { flex: 1 }]}
            placeholder="যেমন: 2026"
            placeholderTextColor={colors.textMuted}
            value={sessionName}
            onChangeText={setSessionName}
          />
          <Pressable style={styles.saveBtn} onPress={() => void saveSession()} disabled={busy}>
            <Text style={styles.saveBtnText}>সেশন সেভ</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.block}>
        <Text style={styles.label}>২. নতুন শ্রেণি ও ফি যোগ করুন</Text>
        <View style={styles.row}>
          <TextInput
            style={[styles.input, { flex: 1 }]}
            placeholder="Class 6"
            placeholderTextColor={colors.textMuted}
            value={classNameEn}
            onChangeText={setClassNameEn}
          />
          <TextInput
            style={[styles.input, { flex: 1 }]}
            placeholder="ষষ্ঠ শ্রেণি"
            placeholderTextColor={colors.textMuted}
            value={classNameBn}
            onChangeText={setClassNameBn}
          />
        </View>
        <View style={styles.row}>
          <TextInput
            style={[styles.input, { flex: 1 }]}
            placeholder="ভর্তি ফি"
            placeholderTextColor={colors.textMuted}
            keyboardType="numeric"
            value={admissionFee}
            onChangeText={setAdmissionFee}
          />
          <TextInput
            style={[styles.input, { flex: 1 }]}
            placeholder="মাসিক ফি"
            placeholderTextColor={colors.textMuted}
            keyboardType="numeric"
            value={monthlyFee}
            onChangeText={setMonthlyFee}
          />
          <Pressable style={styles.saveBtn} onPress={() => void saveClass()} disabled={busy}>
            <Text style={styles.saveBtnText}>শ্রেণি সেভ</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.block}>
        <Text style={styles.label}>
          ৩. নতুন ব্যাচ ({selectedSessionLabel || 'সেশন নেই'} • {selectedClassLabel || 'শ্রেণি নেই'})
        </Text>
        <View style={styles.row}>
          <TextInput
            style={[styles.input, { flex: 1 }]}
            placeholder="Morning Batch"
            placeholderTextColor={colors.textMuted}
            value={batchNameEn}
            onChangeText={setBatchNameEn}
          />
          <TextInput
            style={[styles.input, { flex: 1 }]}
            placeholder="সকালের ব্যাচ"
            placeholderTextColor={colors.textMuted}
            value={batchNameBn}
            onChangeText={setBatchNameBn}
          />
        </View>
        <View style={styles.row}>
          <TextInput
            style={[styles.input, { flex: 1 }]}
            placeholder="Sat-Thu 08:30 AM - 10:30 AM"
            placeholderTextColor={colors.textMuted}
            value={schedule}
            onChangeText={setSchedule}
          />
          <Pressable style={styles.saveBtn} onPress={() => void saveBatch()} disabled={busy}>
            <Text style={styles.saveBtnText}>ব্যাচ সেভ</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.md + 2,
    gap: spacing.sm,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
  badge: {
    backgroundColor: colors.primarySoft,
    color: colors.primaryDark,
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  notice: { borderRadius: radius.md, padding: spacing.sm },
  noticeOk: { backgroundColor: colors.successSoft },
  noticeErr: { backgroundColor: colors.dangerSoft },
  noticeText: { fontSize: 12, fontWeight: '600', lineHeight: 17 },
  textOk: { color: colors.success },
  textErr: { color: colors.danger },
  block: {
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.sm,
    gap: spacing.xs + 2,
  },
  label: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  row: { flexDirection: 'row', gap: spacing.xs + 2, alignItems: 'center' },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 9,
    fontSize: 13,
    color: colors.textPrimary,
  },
  saveBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  saveBtnText: { color: colors.textInverse, fontSize: 12, fontWeight: '700' },
});