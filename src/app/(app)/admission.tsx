import React, { useCallback, useEffect, useState } from 'react';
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
import {
  AdmissionSlipCard,
  type AdmissionSlipData,
} from '../../components/admission/AdmissionSlipCard';
import { QuickSetupCard } from '../../components/admission/QuickSetupCard';
import { PickerModal, type PickerOption } from '../../components/ui/PickerModal';
import { SelectField } from '../../components/ui/SelectField';
import { useAuthStore } from '../../store/auth.store';
import { colors, radius, spacing } from '../../theme/tokens';

interface SessionItem {
  id: string;
  name: string;
  isActive?: boolean;
}

interface ClassItem {
  id: string;
  nameEn: string;
  nameBn?: string;
  admissionFee?: number | string;
  monthlyFee?: number | string;
}

interface BatchItem {
  id: string;
  nameEn: string;
  nameBn?: string;
  scheduleSummary?: string;
}

type PickerTarget = 'SESSION' | 'CLASS' | 'BATCH' | null;

export default function AdmissionScreen() {
  const user = useAuthStore((s) => s.user);
  const hasPerm = useAuthStore((s) => s.hasTeacherPermission);
  const canAccess = user?.role === 'ADMIN' || hasPerm('canCollectFee');

  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [batches, setBatches] = useState<BatchItem[]>([]);
  const [loadingMeta, setLoadingMeta] = useState(false);

  const [sessionId, setSessionId] = useState('');
  const [classId, setClassId] = useState('');
  const [batchId, setBatchId] = useState('');
  const [pickerTarget, setPickerTarget] = useState<PickerTarget>(null);
  const [showSetup, setShowSetup] = useState(false);

  // Student form
  const [nameEn, setNameEn] = useState('');
  const [nameBn, setNameBn] = useState('');
  const [guardianNameEn, setGuardianNameEn] = useState('');
  const [guardianNameBn, setGuardianNameBn] = useState('');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [addressBn, setAddressBn] = useState('চাঁদপুর সদর, চাঁদপুর');
  const [addressEn, setAddressEn] = useState('Chandpur Sadar, Chandpur');
  const [billingMonth, setBillingMonth] = useState('2026-12');
  const [initialAmount, setInitialAmount] = useState('1500');
  const [method, setMethod] = useState<'CASH' | 'BKASH' | 'NAGAD' | 'BANK'>('CASH');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [slip, setSlip] = useState<AdmissionSlipData | null>(null);

  const loadMeta = useCallback(async () => {
    if (!canAccess) return;
    setLoadingMeta(true);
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

      const defaultSession = sList.find((x) => x.isActive) ?? sList[0];
      if (!sessionId && defaultSession) setSessionId(defaultSession.id);
      if (!classId && cList[0]) setClassId(cList[0].id);
    } catch {
      // ফর্ম সচল থাকবে
    } finally {
      setLoadingMeta(false);
    }
  }, [canAccess, sessionId, classId]);

  const loadBatches = useCallback(async () => {
    if (!canAccess) return;
    try {
      const params: Record<string, string> = {};
      if (classId) params.classId = classId;
      if (sessionId) params.sessionId = sessionId;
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

  const activeSession = sessions.find((s) => s.id === sessionId);
  const activeClass = classes.find((c) => c.id === classId);
  const activeBatch = batches.find((b) => b.id === batchId);

  const handleAdmit = async () => {
    if (!sessionId || !classId || !nameEn.trim() || !guardianNameEn.trim() || !guardianPhone.trim()) {
      setErrorMsg('Session, Class, শিক্ষার্থীর নাম (EN), অভিভাবকের নাম (EN) এবং ফোন নম্বর আবশ্যক।');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    setSlip(null);

    const parsedAmount = Number(initialAmount);
    const payload: Record<string, unknown> = {
      nameEn: nameEn.trim(),
      nameBn: nameBn.trim() || nameEn.trim(),
      guardianNameEn: guardianNameEn.trim(),
      guardianNameBn: guardianNameBn.trim() || guardianNameEn.trim(),
      guardianPhone: guardianPhone.trim(),
      addressBn: addressBn.trim() || undefined,
      addressEn: addressEn.trim() || undefined,
      sessionId,
      classId,
      batchId: batchId || undefined,
      billingMonth: billingMonth.trim() || undefined,
    };

    if (Number.isFinite(parsedAmount) && parsedAmount > 0) {
      payload.initialPayment = {
        amount: parsedAmount,
        method,
        note: 'Admission initial payment',
      };
    }

    try {
      const res = await apiClient.post('/admissions', payload);
      const data = res.data?.data ?? {};
      const student = data.student ?? {};
      const slips = data.slips ?? {};

      setSlip({
        studentCode: student.studentCode ?? data.studentCode,
        initialPassword:
          slips.loginCredentials?.credentials?.initialPassword ??
          data.initialPassword ??
          student.initialPassword,
        studentName: student.nameBn || student.nameEn || nameEn.trim(),
        receiptNo: slips.paymentReceipt?.receiptNo ?? data.payment?.receiptNo,
        invoiceNo: data.invoice?.invoiceNo ?? slips.paymentReceipt?.invoiceNo,
      });

      setNameEn('');
      setNameBn('');
      setGuardianNameEn('');
      setGuardianNameBn('');
      setGuardianPhone('');
    } catch (err) {
      setErrorMsg(
        isAxiosError(err)
          ? (err.response?.data as { message?: string } | undefined)?.message ??
              'ভর্তি সম্পন্ন করা যায়নি।'
          : 'নেটওয়ার্ক ত্রুটি: ভর্তি সম্পন্ন করা যায়নি।'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!canAccess) {
    return (
      <View style={styles.lockedWrap}>
        <View style={styles.card}>
          <Text style={styles.lockedTitle}>অনুমতি প্রয়োজন / Access Denied</Text>
          <Text style={styles.helperText}>
            ভর্তি ও সেটআপের জন্য Admin রোল অথবা `canCollectFee` অনুমতি প্রয়োজন।
          </Text>
        </View>
      </View>
    );
  }

  const pickerOptions: PickerOption[] =
    pickerTarget === 'SESSION'
      ? sessions.map((s) => ({
          id: s.id,
          title: s.name,
          subtitle: s.isActive ? 'Active Session' : undefined,
        }))
      : pickerTarget === 'CLASS'
        ? classes.map((c) => ({
            id: c.id,
            title: c.nameBn || c.nameEn,
            subtitle: `ভর্তি: ৳${c.admissionFee ?? 0} • মাসিক: ৳${c.monthlyFee ?? 0}`,
          }))
        : [
            { id: '', title: 'কোনো Batch নয় (General)' },
            ...batches.map((b) => ({
              id: b.id,
              title: b.nameBn || b.nameEn,
              subtitle: b.scheduleSummary,
            })),
          ];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.hero}>
        <View style={{ flex: 1 }}>
          <Text style={styles.eyebrow}>DIGITAL ADMISSION</Text>
          <Text style={styles.title}>শিক্ষার্থী ভর্তি ও সেটআপ</Text>
        </View>
        {user?.role === 'ADMIN' ? (
          <Pressable
            style={[styles.setupBtn, showSetup && styles.setupBtnActive]}
            onPress={() => setShowSetup((v) => !v)}
          >
            <Text style={[styles.setupBtnText, showSetup && styles.setupBtnTextActive]}>
              {showSetup ? 'বন্ধ করুন' : '+ সেটআপ'}
            </Text>
          </Pressable>
        ) : null}
      </View>

      {user?.role === 'ADMIN' && showSetup ? (
        <QuickSetupCard
          selectedSessionId={sessionId}
          selectedSessionLabel={activeSession?.name}
          selectedClassId={classId}
          selectedClassLabel={activeClass?.nameBn || activeClass?.nameEn}
          nextClassOrder={classes.length + 1}
          onSessionCreated={async (id) => {
            await loadMeta();
            if (id) setSessionId(id);
          }}
          onClassCreated={async (id) => {
            await loadMeta();
            if (id) setClassId(id);
          }}
          onBatchCreated={async (id) => {
            await loadBatches();
            if (id) setBatchId(id);
          }}
        />
      ) : null}

      <View style={styles.card}>
        <View style={styles.cardHead}>
          <Text style={styles.cardTitle}>১. Session, Class ও Batch</Text>
          {loadingMeta ? <ActivityIndicator size="small" color={colors.primary} /> : null}
        </View>

        <SelectField
          label="Session *"
          value={activeSession ? activeSession.name : 'Session নির্বাচন করুন'}
          onPress={() => setPickerTarget('SESSION')}
        />
        <SelectField
          label="Class *"
          value={
            activeClass ? activeClass.nameBn || activeClass.nameEn : 'Class নির্বাচন করুন'
          }
          meta={
            activeClass
              ? `ভর্তি ফি: ৳${activeClass.admissionFee ?? 0} • মাসিক ফি: ৳${activeClass.monthlyFee ?? 0}`
              : undefined
          }
          onPress={() => setPickerTarget('CLASS')}
        />
        <SelectField
          label="Batch (ঐচ্ছিক)"
          value={
            activeBatch
              ? activeBatch.nameBn || activeBatch.nameEn
              : 'কোনো Batch নয় (ঐচ্ছিক)'
          }
          meta={activeBatch?.scheduleSummary}
          onPress={() => setPickerTarget('BATCH')}
        />
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>২. শিক্ষার্থী ও অভিভাবকের তথ্য</Text>

        <TextInput
          style={styles.input}
          placeholder="শিক্ষার্থীর নাম (English) *"
          placeholderTextColor={colors.textMuted}
          value={nameEn}
          onChangeText={setNameEn}
        />
        <TextInput
          style={styles.input}
          placeholder="শিক্ষার্থীর নাম (বাংলা)"
          placeholderTextColor={colors.textMuted}
          value={nameBn}
          onChangeText={setNameBn}
        />
        <TextInput
          style={styles.input}
          placeholder="অভিভাবকের নাম (English) *"
          placeholderTextColor={colors.textMuted}
          value={guardianNameEn}
          onChangeText={setGuardianNameEn}
        />
        <TextInput
          style={styles.input}
          placeholder="অভিভাবকের নাম (বাংলা)"
          placeholderTextColor={colors.textMuted}
          value={guardianNameBn}
          onChangeText={setGuardianNameBn}
        />
        <TextInput
          style={styles.input}
          placeholder="অভিভাবকের মোবাইল নম্বর (01XXXXXXXXX) *"
          placeholderTextColor={colors.textMuted}
          keyboardType="phone-pad"
          value={guardianPhone}
          onChangeText={setGuardianPhone}
        />
        <TextInput
          style={styles.input}
          placeholder="ঠিকানা (বাংলা)"
          placeholderTextColor={colors.textMuted}
          value={addressBn}
          onChangeText={setAddressBn}
        />
        <TextInput
          style={styles.input}
          placeholder="Address (English)"
          placeholderTextColor={colors.textMuted}
          value={addressEn}
          onChangeText={setAddressEn}
        />

        <View style={styles.row}>
          <TextInput
            style={[styles.input, { flex: 1 }]}
            placeholder="Month (2026-12)"
            placeholderTextColor={colors.textMuted}
            value={billingMonth}
            onChangeText={setBillingMonth}
          />
          <TextInput
            style={[styles.input, { flex: 1 }]}
            placeholder="প্রাথমিক জমা (৳)"
            placeholderTextColor={colors.textMuted}
            keyboardType="numeric"
            value={initialAmount}
            onChangeText={setInitialAmount}
          />
        </View>

        <View style={styles.row}>
          {(['CASH', 'BKASH', 'NAGAD', 'BANK'] as const).map((m) => {
            const active = method === m;
            return (
              <Pressable
                key={m}
                style={[styles.methodChip, active && styles.methodChipActive]}
                onPress={() => setMethod(m)}
              >
                <Text style={[styles.methodText, active && styles.methodTextActive]}>
                  {m}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Pressable
          style={[styles.submitBtn, submitting && styles.disabled]}
          onPress={() => void handleAdmit()}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color={colors.textInverse} />
          ) : (
            <Text style={styles.submitBtnText}>ভর্তি সম্পন্ন করুন</Text>
          )}
        </Pressable>

        {errorMsg ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        ) : null}

        {slip ? <AdmissionSlipCard slip={slip} /> : null}
      </View>

      <PickerModal
        visible={pickerTarget !== null}
        title={
          pickerTarget === 'SESSION'
            ? 'Session নির্বাচন করুন'
            : pickerTarget === 'CLASS'
              ? 'Class নির্বাচন করুন'
              : 'Batch নির্বাচন করুন'
        }
        options={pickerOptions}
        selectedId={
          pickerTarget === 'SESSION'
            ? sessionId
            : pickerTarget === 'CLASS'
              ? classId
              : batchId
        }
        emptyText='কোনো আইটেম নেই। উপরে "+ সেটআপ" থেকে তৈরি করুন।'
        onSelect={(id) => {
          if (pickerTarget === 'SESSION') setSessionId(id);
          else if (pickerTarget === 'CLASS') setClassId(id);
          else setBatchId(id);
        }}
        onClose={() => setPickerTarget(null)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: 40 },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.md + 2,
    gap: spacing.sm,
  },
  eyebrow: { fontSize: 10, fontWeight: '800', letterSpacing: 0.8, color: colors.primary },
  title: { fontSize: 18, fontWeight: '700', color: colors.textPrimary, marginTop: 2 },
  setupBtn: {
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  setupBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  setupBtnText: { fontSize: 12, fontWeight: '700', color: colors.primaryDark },
  setupBtnTextActive: { color: colors.textInverse },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.md + 2,
    gap: spacing.sm,
  },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: 13,
    color: colors.textPrimary,
  },
  row: { flexDirection: 'row', gap: spacing.xs + 2 },
  methodChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  methodChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  methodText: { fontSize: 11, fontWeight: '700', color: colors.textSecondary },
  methodTextActive: { color: colors.textInverse },
  submitBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 4,
  },
  submitBtnText: { color: colors.textInverse, fontSize: 14, fontWeight: '700' },
  disabled: { opacity: 0.65 },
  errorBox: { backgroundColor: colors.dangerSoft, borderRadius: radius.md, padding: spacing.sm + 2 },
  errorText: { color: colors.danger, fontSize: 12, fontWeight: '600', lineHeight: 18 },
  lockedWrap: { flex: 1, backgroundColor: colors.bg, justifyContent: 'center', padding: spacing.lg },
  lockedTitle: { fontSize: 16, fontWeight: '700', color: colors.danger },
  helperText: { fontSize: 12, color: colors.textMuted, lineHeight: 18 },
});