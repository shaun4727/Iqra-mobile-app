import { isAxiosError } from 'axios';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { apiClient } from '../../api/client';
import { useAuthStore } from '../../store/auth.store';
import { colors, radius, spacing } from '../../theme/tokens';

interface InvoiceItem {
  id: string;
  invoiceNo?: string;
  type?: string;
  billingMonth?: string | null;
  totalAmount: number | string;
  paidAmount: number | string;
  dueAmount: number | string;
  status: 'UNPAID' | 'PARTIAL' | 'PAID' | string;
  student?: {
    nameEn?: string;
    nameBn?: string;
    studentCode?: string;
  };
}

function num(v: number | string | undefined): number {
  const n = Number(v ?? 0);
  return Number.isFinite(n) ? n : 0;
}

export default function FeesScreen() {
  const user = useAuthStore((s) => s.user);
  const hasPerm = useAuthStore((s) => s.hasTeacherPermission);

  const isStudent = user?.role === 'STUDENT';
  const canCollect = user?.role === 'ADMIN' || hasPerm('canCollectFee');

  const [statusFilter, setStatusFilter] = useState<'ALL' | 'UNPAID' | 'PARTIAL' | 'PAID'>('ALL');
  const [searchText, setSearchText] = useState('');
  const [invoices, setInvoices] = useState<InvoiceItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceItem | null>(null);
  const [amountInput, setAmountInput] = useState('');
  const [method, setMethod] = useState<'CASH' | 'BKASH' | 'NAGAD' | 'BANK'>('CASH');
  const [noteInput, setNoteInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const loadInvoices = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (statusFilter !== 'ALL') params.status = statusFilter;
      const res = await apiClient.get('/invoices', { params });
      const raw = res.data?.data;
      const list: InvoiceItem[] = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.invoices)
          ? raw.invoices
          : [];
      setInvoices(list);
    } catch {
      setInvoices([]);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useFocusEffect(
    useCallback(() => {
      void loadInvoices();
    }, [loadInvoices])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadInvoices();
    setRefreshing(false);
  };

  const openPaymentModal = (inv: InvoiceItem) => {
    const due = num(inv.dueAmount);
    setSelectedInvoice(inv);
    setAmountInput(due > 0 ? String(due) : '');
    setMethod('CASH');
    setNoteInput('');
    setFeedback(null);
  };

  const handleCollectPayment = async () => {
    if (!selectedInvoice || !canCollect) return;
    const amountPaid = Number(amountInput);
    const due = num(selectedInvoice.dueAmount);

    if (!Number.isFinite(amountPaid) || amountPaid <= 0) {
      setFeedback({ type: 'error', text: 'সঠিক টাকার পরিমাণ (০-এর বেশি) লিখুন।' });
      return;
    }
    if (amountPaid > due) {
      setFeedback({
        type: 'error',
        text: `বকেয়া (৳${due})-এর চেয়ে বেশি টাকা আদায় করা যাবে না।`,
      });
      return;
    }

    setSubmitting(true);
    setFeedback(null);

    try {
      await apiClient.post('/payments', {
        invoiceId: selectedInvoice.id,
        amountPaid,
        paymentMethod: method,
        note: noteInput.trim() || undefined,
      });

      setSelectedInvoice(null);
      setAmountInput('');
      setNoteInput('');
      setFeedback({
        type: 'success',
        text: `৳${amountPaid} (${method}) ফি সফলভাবে জমা হয়েছে।`,
      });
      await loadInvoices();
    } catch (err) {
      if (isAxiosError(err)) {
        const msg = (err.response?.data as { message?: string } | undefined)?.message;
        setFeedback({
          type: 'error',
          text: msg ?? `পেমেন্ট ব্যর্থ (${err.response?.status ?? 'Error'})।`,
        });
      } else {
        setFeedback({ type: 'error', text: 'নেটওয়ার্ক ত্রুটি: পেমেন্ট সম্পন্ন হয়নি।' });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = invoices.filter((inv) => {
    if (!searchText.trim()) return true;
    const q = searchText.trim().toLowerCase();
    const sName = `${inv.student?.nameBn ?? ''} ${inv.student?.nameEn ?? ''} ${inv.student?.studentCode ?? ''} ${inv.invoiceNo ?? ''}`.toLowerCase();
    return sName.includes(q);
  });

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <TextInput
          style={styles.searchInput}
          placeholder="শিক্ষার্থীর নাম, কোড বা ইনভয়েস খুঁজুন..."
          placeholderTextColor={colors.textMuted}
          value={searchText}
          onChangeText={setSearchText}
        />

        <View style={styles.filterRow}>
          {(
            [
              { key: 'ALL', label: 'সব ' },
              { key: 'UNPAID', label: 'বকেয়া ' },
              { key: 'PARTIAL', label: 'আংশিক ' },
              { key: 'PAID', label: 'পরিশোধিত ' },
            ] as const
          ).map((f) => {
            const active = statusFilter === f.key;
            return (
              <Pressable
                key={f.key}
                style={[styles.filterChip, active && styles.filterChipActive]}
                onPress={() => setStatusFilter(f.key)}
              >
                <Text style={[styles.filterText, active && styles.filterTextActive]}>
                  {f.label}
                  
                </Text>
              </Pressable>
            );
          })}
        </View>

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

      {selectedInvoice && canCollect ? (
        <View style={styles.paymentCard}>
          <Text style={styles.cardTitle}>
            ফি আদায় — {selectedInvoice.student?.nameBn || selectedInvoice.student?.nameEn || selectedInvoice.invoiceNo}
          </Text>
          <Text style={styles.meta}>
            মোট: ৳{num(selectedInvoice.totalAmount)} • জমা: ৳{num(selectedInvoice.paidAmount)} • বকেয়া: ৳{num(selectedInvoice.dueAmount)}
          </Text>

          <TextInput
            style={styles.input}
            placeholder="জমার পরিমাণ (৳)"
            placeholderTextColor={colors.textMuted}
            keyboardType="numeric"
            value={amountInput}
            onChangeText={setAmountInput}
          />

          <View style={styles.methodRow}>
            {(['CASH', 'BKASH', 'NAGAD', 'BANK'] as const).map((m) => {
              const active = method === m;
              return (
                <Pressable
                  key={m}
                  style={[styles.methodChip, active && styles.methodChipActive]}
                  onPress={() => setMethod(m)}
                >
                  <Text style={[styles.methodText, active && styles.methodTextActive]}>{m}</Text>
                </Pressable>
              );
            })}
          </View>

          <TextInput
            style={styles.input}
            placeholder="নোট (ঐচ্ছিক)"
            placeholderTextColor={colors.textMuted}
            value={noteInput}
            onChangeText={setNoteInput}
          />

          <View style={styles.row}>
            <Pressable
              style={[styles.btn, styles.cancelBtn, { flex: 1 }]}
              onPress={() => setSelectedInvoice(null)}
              disabled={submitting}
            >
              <Text style={styles.cancelBtnText}>বাতিল</Text>
            </Pressable>
            <Pressable
              style={[styles.btn, styles.primaryBtn, { flex: 2 }, submitting && styles.disabled]}
              onPress={() => void handleCollectPayment()}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color={colors.textInverse} />
              ) : (
                <Text style={styles.primaryBtnText}>নিশ্চিত করুন</Text>
              )}
            </Pressable>
          </View>
        </View>
      ) : null}

      {loading && invoices.length === 0 ? (
        <ActivityIndicator style={{ marginTop: 24 }} color={colors.primary} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListEmptyComponent={
            <Text style={styles.empty}>কোনো ফি ইনভয়েস পাওয়া যায়নি।</Text>
          }
          renderItem={({ item }) => {
            const total = num(item.totalAmount);
            const paid = num(item.paidAmount);
            const due = num(item.dueAmount);
            const isPaid = item.status === 'PAID' || due <= 0;

            return (
              <View style={styles.invoiceCard}>
                <View style={styles.cardTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.studentName}>
                      {item.student?.nameBn || item.student?.nameEn || item.invoiceNo || item.id}
                    </Text>
                    <Text style={styles.meta}>
                      {[
                        item.student?.studentCode,
                        item.type,
                        item.billingMonth,
                      ]
                        .filter(Boolean)
                        .join(' • ')}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.badge,
                      { backgroundColor: isPaid ? colors.successSoft : colors.warningSoft },
                    ]}
                  >
                    <Text
                      style={[
                        styles.badgeText,
                        { color: isPaid ? colors.success : colors.warning },
                      ]}
                    >
                      {item.status}
                    </Text>
                  </View>
                </View>

                <Text style={styles.amounts}>
                  মোট: ৳{total} | জমা: ৳{paid} | বকেয়া: <Text style={{ color: colors.danger, fontWeight: '700' }}>৳{due}</Text>
                </Text>

                {!isStudent && canCollect && !isPaid ? (
                  <Pressable
                    style={[styles.btn, styles.primaryBtn, { marginTop: 8 }]}
                    onPress={() => openPaymentModal(item)}
                  >
                    <Text style={styles.primaryBtnText}>ফি আদায় করুন / Collect</Text>
                  </Pressable>
                ) : null}
              </View>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  topBar: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    padding: spacing.md,
    gap: spacing.sm,
  },
  searchInput: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    fontSize: 13,
    color: colors.textPrimary,
  },
  filterRow: { flexDirection: 'row', gap: 6 },
  filterChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceSubtle,
  },
  filterChipActive: { backgroundColor: colors.primary },
  filterText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  filterTextActive: { color: colors.textInverse },
  banner: { borderRadius: radius.sm, padding: spacing.sm },
  bannerOk: { backgroundColor: colors.successSoft },
  bannerErr: { backgroundColor: colors.dangerSoft },
  bannerText: { fontSize: 12, fontWeight: '600', lineHeight: 18 },
  textOk: { color: colors.success },
  textErr: { color: colors.danger },
  paymentCard: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    padding: spacing.md,
    gap: spacing.xs,
  },
  cardTitle: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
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
  methodRow: { flexDirection: 'row', gap: 6 },
  methodChip: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceSubtle,
    alignItems: 'center',
  },
  methodChipActive: { backgroundColor: colors.primary },
  methodText: { fontSize: 11, fontWeight: '700', color: colors.textSecondary },
  methodTextActive: { color: colors.textInverse },
  row: { flexDirection: 'row', gap: spacing.sm, marginTop: 4 },
  btn: { borderRadius: radius.sm, paddingVertical: 10, alignItems: 'center' },
  primaryBtn: { backgroundColor: colors.primary },
  primaryBtnText: { color: colors.textInverse, fontSize: 13, fontWeight: '700' },
  cancelBtn: { backgroundColor: colors.surfaceSubtle },
  cancelBtnText: { color: colors.textSecondary, fontSize: 13, fontWeight: '700' },
  disabled: { opacity: 0.6 },
  listContent: { padding: spacing.md, gap: spacing.sm, paddingBottom: 28 },
  empty: { textAlign: 'center', color: colors.textMuted, marginTop: 24, fontSize: 13 },
  invoiceCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 6,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  studentName: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
  meta: { fontSize: 12, color: colors.textSecondary },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill },
  badgeText: { fontSize: 11, fontWeight: '700' },
  amounts: { fontSize: 13, color: colors.textPrimary },
});