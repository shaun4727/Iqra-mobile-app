import { isAxiosError } from 'axios';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { apiClient } from '../../api/client';
import { useAuthStore } from '../../store/auth.store';
import { colors, radius, spacing } from '../../theme/tokens';

interface ClassItem {
  id: string;
  nameEn?: string;
  nameBn?: string;
}

interface SessionItem {
  id: string;
  name: string;
  isActive?: boolean;
}

interface StudentDirectoryItem {
  id: string;
  studentCode: string;
  nameEn: string;
  nameBn: string;
  guardianNameBn?: string | null;
  guardianNameEn?: string | null;
  guardianPhone: string;
  isActive: boolean;
  enrollment?: {
    rollNumber?: number;
    session?: { id: string; name: string } | null;
    class?: { id: string; nameEn?: string; nameBn?: string } | null;
    batch?: { id: string; nameEn?: string; nameBn?: string } | null;
  } | null;
  credentials?: {
    userId?: string | null;
    loginIdentifier?: string;
    phone?: string | null;
    accountActive?: boolean;
  } | null;
}

function extractArray<T>(raw: unknown, nestedKeys: string[] = []): T[] {
  if (Array.isArray(raw)) return raw as T[];
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    for (const key of ['items', 'data', ...nestedKeys]) {
      const val = obj[key];
      if (Array.isArray(val)) return val as T[];
      if (val && typeof val === 'object') {
        const inner = val as Record<string, unknown>;
        for (const innerKey of ['items', 'classes', 'sessions', 'students']) {
          if (Array.isArray(inner[innerKey])) return inner[innerKey] as T[];
        }
      }
    }
  }
  return [];
}

export default function AdminStudentsScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);

  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [selectedSessionId, setSelectedSessionId] = useState<string>('');
  const [search, setSearch] = useState<string>('');

  const [students, setStudents] = useState<StudentDirectoryItem[]>([]);
  const [loadingMeta, setLoadingMeta] = useState<boolean>(true);
  const [loadingStudents, setLoadingStudents] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadMeta = useCallback(async () => {
    setLoadingMeta(true);
    setErrorMsg(null);
    try {
      const [clsRes, sesRes] = await Promise.all([
        apiClient.get('/academic/classes'),
        apiClient.get('/academic/sessions'),
      ]);

      const classList = extractArray<ClassItem>(
        clsRes.data?.data ?? clsRes.data,
        ['classes'],
      );
      const sessionList = extractArray<SessionItem>(
        sesRes.data?.data ?? sesRes.data,
        ['sessions'],
      );

      setClasses(classList);
      setSessions(sessionList);

      if (classList.length > 0) {
        setSelectedClassId((prev) => prev || classList[0].id);
      }

      const activeSession = sessionList.find((s) => s.isActive);
      if (activeSession) {
        setSelectedSessionId((prev) => prev || activeSession.id);
      }
    } catch (err) {
      if (isAxiosError(err)) {
        const serverMsg = (
          err.response?.data as { message?: string } | undefined
        )?.message;
        setErrorMsg(serverMsg ?? 'শ্রেণি ও সেশনের তথ্য লোড করা যায়নি।');
      } else {
        setErrorMsg('শ্রেণি ও সেশনের তথ্য লোড করতে সমস্যা হয়েছে।');
      }
    } finally {
      setLoadingMeta(false);
    }
  }, []);

  const fetchStudents = useCallback(async () => {
    if (user?.role !== 'ADMIN') return;
    if (!selectedClassId) {
      setStudents([]);
      return;
    }

    setLoadingStudents(true);
    setErrorMsg(null);
    try {
      const params: Record<string, string> = { classId: selectedClassId };
      if (selectedSessionId) params.sessionId = selectedSessionId;
      if (search.trim()) params.search = search.trim();

      const res = await apiClient.get('/students', { params });
      const payload = res.data?.data ?? res.data ?? {};
      const list = Array.isArray(payload.students)
        ? (payload.students as StudentDirectoryItem[])
        : extractArray<StudentDirectoryItem>(payload, ['students']);

      setStudents(list);
    } catch (err) {
      if (isAxiosError(err)) {
        const serverMsg = (
          err.response?.data as { message?: string } | undefined
        )?.message;
        setErrorMsg(serverMsg ?? 'শিক্ষার্থীদের তালিকা আনতে সমস্যা হয়েছে।');
      } else {
        setErrorMsg('শিক্ষার্থীদের তালিকা আনতে সমস্যা হয়েছে।');
      }
      setStudents([]);
    } finally {
      setLoadingStudents(false);
    }
  }, [user?.role, selectedClassId, selectedSessionId, search]);

  useEffect(() => {
    if (user?.role === 'ADMIN') {
      void loadMeta();
    } else {
      setLoadingMeta(false);
    }
  }, [user?.role, loadMeta]);

  useEffect(() => {
    if (user?.role === 'ADMIN' && selectedClassId) {
      void fetchStudents();
    }
  }, [user?.role, selectedClassId, selectedSessionId, fetchStudents]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchStudents();
    setRefreshing(false);
  };

  if (user?.role !== 'ADMIN') {
    return (
      <View style={styles.centerBox}>
        <Text style={styles.deniedTitle}>অনুমতি নেই (ADMIN Only)</Text>
        <Text style={styles.deniedText}>
          শুধুমাত্র অ্যাডমিন শ্রেণিভিত্তিক শিক্ষার্থী ও লগইন তথ্য দেখতে পারেন।
        </Text>
        <Pressable
          style={styles.backBtn}
          onPress={() => router.replace('/(app)')}
        >
          <Text style={styles.backBtnText}>হোমে ফিরে যান</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.headerCard}>
        <Text style={styles.title}>শিক্ষার্থী তালিকা ও লগইন তথ্য</Text>
        <Text style={styles.subtitle}>
          ভুলে যাওয়া Student ID, লগইন আইডি বা ফোন নম্বর সহজে যাচাই করুন
        </Text>
      </View>

      {loadingMeta ? (
        <View style={styles.loaderBox}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={styles.loaderText}>শ্রেণি ও সেশন লোড হচ্ছে...</Text>
        </View>
      ) : (
        <View style={styles.filterCard}>
          <Text style={styles.label}>শ্রেণি নির্বাচন করুন *</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.chipRow}
          >
            {classes.map((cls) => {
              const active = cls.id === selectedClassId;
              return (
                <Pressable
                  key={cls.id}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setSelectedClassId(cls.id)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {cls.nameBn || cls.nameEn || cls.id}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {sessions.length > 0 && (
            <>
              <Text style={[styles.label, { marginTop: spacing.sm }]}>
                সেশন ফিল্টার
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.chipRow}
              >
                <Pressable
                  style={[
                    styles.chip,
                    selectedSessionId === '' && styles.chipActive,
                  ]}
                  onPress={() => setSelectedSessionId('')}
                >
                  <Text
                    style={[
                      styles.chipText,
                      selectedSessionId === '' && styles.chipTextActive,
                    ]}
                  >
                    সব সেশন
                  </Text>
                </Pressable>
                {sessions.map((ses) => {
                  const active = ses.id === selectedSessionId;
                  return (
                    <Pressable
                      key={ses.id}
                      style={[styles.chip, active && styles.chipActive]}
                      onPress={() => setSelectedSessionId(ses.id)}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          active && styles.chipTextActive,
                        ]}
                      >
                        {ses.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </>
          )}

          <Text style={[styles.label, { marginTop: spacing.sm }]}>
            দ্রুত খুঁজুন
          </Text>
          <View style={styles.searchRow}>
            <TextInput
              style={styles.searchInput}
              placeholder="নাম, Student ID বা ফোন নম্বর..."
              placeholderTextColor={colors.textMuted}
              value={search}
              onChangeText={setSearch}
              returnKeyType="search"
              onSubmitEditing={() => void fetchStudents()}
            />
            {search.length > 0 && (
              <Pressable style={styles.clearBtn} onPress={() => setSearch('')}>
                <Text style={styles.clearBtnText}>✕</Text>
              </Pressable>
            )}
            <Pressable
              style={styles.searchBtn}
              onPress={() => void fetchStudents()}
            >
              <Text style={styles.searchBtnText}> খুঁজুন  </Text>
            </Pressable>
          </View>
        </View>
      )}

      {errorMsg ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{errorMsg}</Text>
        </View>
      ) : null}

      <View style={styles.countBar}>
        <Text style={styles.countText}>মোট শিক্ষার্থী: {students.length} জন</Text>
        <Text style={styles.hintText}>রিফ্রেশ করতে নিচে টানুন</Text>
      </View>

      {loadingStudents ? (
        <View style={styles.loaderBox}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={styles.loaderText}>শিক্ষার্থী তালিকা আনা হচ্ছে...</Text>
        </View>
      ) : students.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>কোনো শিক্ষার্থী পাওয়া যায়নি</Text>
          <Text style={styles.emptyText}>
            অন্য শ্রেণি বা সেশন নির্বাচন করে দেখুন, অথবা সার্চ কিওয়ার্ড পরিবর্তন
            করুন।
          </Text>
        </View>
      ) : (
        students.map((item) => {
          const loginId = item.credentials?.userId || item.studentCode;
          const contactPhone = item.credentials?.phone || item.guardianPhone;
          const batchLabel =
            item.enrollment?.batch?.nameBn || item.enrollment?.batch?.nameEn;
          const sessionLabel = item.enrollment?.session?.name;
          const isAccountActive =
            item.credentials?.accountActive ?? item.isActive;

          return (
            <View key={item.id} style={styles.studentCard}>
              <View style={styles.studentTop}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.studentName}>
                    {item.nameBn || item.nameEn}
                  </Text>
                  <Text style={styles.studentSub}>
                    {item.nameEn} • রোল: {item.enrollment?.rollNumber ?? '-'}
                  </Text>
                </View>
                <View style={styles.codeBadge}>
                  <Text style={styles.codeBadgeText}>{item.studentCode}</Text>
                </View>
              </View>

              <View style={styles.divider} />

              <View style={styles.infoGrid}>
                <Text style={styles.metaLine}>
                  লগইন ID: <Text style={styles.bold}>{loginId}</Text>
                </Text>
                <Text style={styles.metaLine}>
                  ফোন / অভিভাবক নম্বর:{' '}
                  <Text style={styles.bold}>{contactPhone}</Text>
                </Text>
                <Text style={styles.metaLine}>
                  সেশন: <Text style={styles.bold}>{sessionLabel || '-'}</Text> •
                  ব্যাচ: <Text style={styles.bold}>{batchLabel || 'নেই'}</Text>
                </Text>
                <Text style={styles.metaLine}>
                  অ্যাকাউন্ট স্ট্যাটাস:{' '}
                  <Text
                    style={[
                      styles.bold,
                      {
                        color: isAccountActive
                          ? colors.primary
                          : colors.danger,
                      },
                    ]}
                  >
                    {isAccountActive ? 'সক্রিয়' : 'নিষ্ক্রিয়'}
                  </Text>
                </Text>
              </View>
            </View>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: 48 },
  headerCard: {
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  title: { color: colors.textInverse, fontSize: 19, fontWeight: '700' },
  subtitle: { color: colors.primaryBorder, fontSize: 12, marginTop: 4 },
  filterCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 6,
  },
  chipRow: { flexDirection: 'row' },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    marginRight: 8,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: { fontSize: 12, color: colors.textPrimary, fontWeight: '500' },
  chipTextActive: { color: colors.textInverse, fontWeight: '700' },
  searchRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  searchInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    color: colors.textPrimary,
    backgroundColor: colors.bg,
  },
  clearBtn: {
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: radius.sm,
  },
  clearBtnText: { fontSize: 12, color: colors.textSecondary, fontWeight: '700' },
  searchBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: radius.sm,
  },
  searchBtnText: { color: colors.textInverse, fontSize: 13, fontWeight: '600' },
  countBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 2,
  },
  countText: { fontSize: 13, fontWeight: '700', color: colors.textPrimary },
  hintText: { fontSize: 11, color: colors.textSecondary },
  loaderBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: spacing.md,
  },
  loaderText: { fontSize: 12, color: colors.textSecondary },
  studentCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  studentTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  studentName: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
  studentSub: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  codeBadge: {
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.sm,
  },
  codeBadgeText: { fontSize: 11, fontWeight: '700', color: colors.primary },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: 8 },
  infoGrid: { gap: 4 },
  metaLine: { fontSize: 13, color: colors.textSecondary },
  bold: { fontWeight: '700', color: colors.textPrimary },
  emptyCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.lg,
    alignItems: 'center',
    gap: 4,
  },
  emptyTitle: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
  emptyText: { fontSize: 12, color: colors.textSecondary, textAlign: 'center' },
  errorBox: {
    backgroundColor: colors.dangerSoft,
    padding: spacing.md,
    borderRadius: radius.sm,
  },
  errorText: { color: colors.danger, fontSize: 13 },
  centerBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
    backgroundColor: colors.bg,
  },
  deniedTitle: { fontSize: 17, fontWeight: '700', color: colors.danger },
  deniedText: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 6,
    textAlign: 'center',
  },
  backBtn: {
    marginTop: spacing.md,
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: radius.sm,
  },
  backBtnText: { color: colors.textInverse, fontWeight: '600', fontSize: 13 },
});