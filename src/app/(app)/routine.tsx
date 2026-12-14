import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { apiClient } from '../../api/client';
import { colors, radius, spacing } from '../../theme/tokens';

const DAYS = [
  { code: 'SAT', label: 'শনি' },
  { code: 'SUN', label: 'রবি' },
  { code: 'MON', label: 'সোম' },
  { code: 'TUE', label: 'মঙ্গল' },
  { code: 'WED', label: 'বুধ' },
  { code: 'THU', label: 'বৃহঃ' },
  { code: 'FRI', label: 'শুক্র' },
] as const;

interface RoutineItem {
  id: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  roomNo?: string | null;
  subject?: { nameBn?: string; nameEn?: string; code?: string };
  class?: { nameBn?: string; nameEn?: string };
  batch?: { nameBn?: string; nameEn?: string };
}

export default function RoutineScreen() {
  const [selectedDay, setSelectedDay] = useState<string>('SAT');
  const [routines, setRoutines] = useState<RoutineItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchRoutines = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/routines');
      const list = Array.isArray(res.data?.data) ? res.data.data : [];
      setRoutines(list);
    } catch {
      setRoutines([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchRoutines();
  }, [fetchRoutines]);

  const filtered = routines.filter((r) => r.dayOfWeek === selectedDay);

  return (
    <View style={styles.container}>
      <View style={styles.dayRow}>
        {DAYS.map((d) => {
          const active = d.code === selectedDay;
          return (
            <Pressable
              key={d.code}
              style={[styles.dayChip, active && styles.dayChipActive]}
              onPress={() => setSelectedDay(d.code)}
            >
              <Text style={[styles.dayText, active && styles.dayTextActive]}>{d.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {loading ? (
        <ActivityIndicator style={{ marginTop: 30 }} color={colors.primary} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.sm }}
          ListEmptyComponent={
            <Text style={styles.emptyText}>এই দিনে কোনো নির্ধারিত ক্লাস রুটিন নেই।</Text>
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Text style={styles.timeText}>
                {item.startTime} - {item.endTime}
              </Text>
              <Text style={styles.subjectText}>
                {item.subject?.nameBn || item.subject?.nameEn || 'বিষয়'}
              </Text>
              <Text style={styles.metaText}>
                {[
                  item.class?.nameBn || item.class?.nameEn,
                  item.batch?.nameBn || item.batch?.nameEn,
                  item.roomNo ? `রুম: ${item.roomNo}` : null,
                ]
                  .filter(Boolean)
                  .join(' • ')}
              </Text>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  dayRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  dayChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceSubtle,
  },
  dayChipActive: { backgroundColor: colors.primary },
  dayText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  dayTextActive: { color: colors.textInverse },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 4,
  },
  timeText: { fontSize: 12, fontWeight: '700', color: colors.primaryDark },
  subjectText: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
  metaText: { fontSize: 12, color: colors.textSecondary },
  emptyText: { textAlign: 'center', color: colors.textMuted, marginTop: 24 },
});
