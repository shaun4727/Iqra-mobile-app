import React, { useCallback, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { apiClient } from '../../api/client';
import { useAuthStore } from '../../store/auth.store';
import { colors, radius, spacing } from '../../theme/tokens';

interface DashboardSummary {
  todayCollection: number;
  monthlyCollection: number;
  totalDue: number;
  activeStudents: number;
}

function toNumber(val: unknown): number {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string') {
    const parsed = Number(val);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  if (val && typeof val === 'object') {
    const obj = val as Record<string, unknown>;
    for (const key of ['amount', 'totalDueAmount', 'activeStudents', 'total', 'count', 'value', 'sum']) {
      if (typeof obj[key] === 'number' && Number.isFinite(obj[key] as number)) {
        return obj[key] as number;
      }
      if (typeof obj[key] === 'string') {
        const parsed = Number(obj[key]);
        if (Number.isFinite(parsed)) return parsed;
      }
    }
  }
  return 0;
}

export default function HomeScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  const [summary, setSummary] = useState<DashboardSummary>({
    todayCollection: 0,
    monthlyCollection: 0,
    totalDue: 0,
    activeStudents: 0,
  });
  const [refreshing, setRefreshing] = useState(false);

  const loadSummary = useCallback(async () => {
    if (user?.role !== 'ADMIN') return;
    try {
      const res = await apiClient.get('/dashboard/summary');
      const raw = (res.data?.data ?? {}) as Record<string, unknown>;
      const collections = (raw.collections ?? {}) as Record<string, unknown>;
      const dues = (raw.dues ?? {}) as Record<string, unknown>;
      const students = (raw.students ?? {}) as Record<string, unknown>;

      setSummary({
        todayCollection: toNumber(
          collections.today ?? raw.todayCollection ?? raw.todayCollected
        ),
        monthlyCollection: toNumber(
          collections.currentMonth ??
            raw.monthlyCollection ??
            raw.currentMonthCollection
        ),
        totalDue: toNumber(
          dues.totalDueAmount ?? dues.total ?? raw.totalDue
        ),
        activeStudents: toNumber(
          students.activeStudents ??
            students.active ??
            raw.activeStudents ??
            raw.totalActiveStudents
        ),
      });
    } catch {
      // নেটওয়ার্ক ত্রুটি হলে আগের মান ধরে রাখবে
    }
  }, [user?.role]);

  useFocusEffect(
    useCallback(() => {
      void loadSummary();
    }, [loadSummary])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadSummary();
    setRefreshing(false);
  };

  const handleLogout = async () => {
    await logout();
    router.replace('/login');
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <View style={styles.heroCard}>
        <Text style={styles.heroTitle}>
          {user?.nameBn || user?.nameEn || user?.userId || 'স্বাগতম'}
        </Text>
        <Text style={styles.heroSub}>
          Role: {user?.role} • ID: {user?.userId}
        </Text>
        <Pressable style={styles.logoutBtn} onPress={() => void handleLogout()}>
          <Text style={styles.logoutText}>লগআউট </Text>
        </Pressable>
      </View>

      {user?.role === 'ADMIN' ? (
        <View style={styles.grid}>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>আজকের কালেকশন</Text>
            <Text style={styles.statValue}>৳{summary.todayCollection}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>চলতি মাস কালেকশন</Text>
            <Text style={styles.statValue}>৳{summary.monthlyCollection}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>মোট বকেয়া</Text>
            <Text style={[styles.statValue, { color: colors.danger }]}>
              ৳{summary.totalDue}
            </Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>সক্রিয় শিক্ষার্থী</Text>
            <Text style={styles.statValue}>{summary.activeStudents}</Text>
          </View>
        </View>
      ) : (
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>দ্রুত নির্দেশিকা</Text>
          <Text style={styles.infoText}>
            নিচের ট্যাব থেকে আপনার অনুমোদিত মডিউলগুলো ব্যবহার করুন।
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, gap: spacing.md },
  heroCard: {
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  heroTitle: { color: colors.textInverse, fontSize: 20, fontWeight: '700' },
  heroSub: { color: colors.primaryBorder, fontSize: 13, marginTop: 4 },
  logoutBtn: {
    alignSelf: 'flex-start',
    marginTop: spacing.md,
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radius.sm,
  },
  logoutText: { color: colors.textInverse, fontSize: 12, fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  statCard: {
    width: '48.5%',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  statLabel: { fontSize: 12, color: colors.textSecondary },
  statValue: { fontSize: 18, fontWeight: '700', color: colors.textPrimary, marginTop: 6 },
  infoCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.lg,
  },
  infoTitle: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
  infoText: { fontSize: 13, color: colors.textSecondary, marginTop: 6, lineHeight: 20 },
});