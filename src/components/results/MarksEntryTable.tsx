import { ActivityIndicator, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

export interface SubjectItem {
  subjectId: string;
  nameBn: string;
  fullMarks: number;
}

export interface StudentMarkRow {
  studentId: string;
  rollNumber: number;
  nameBn: string;
  marksBySubjectId: Record<string, string>;
  gpa?: number;
  letterGrade?: string;
  meritRank?: number | null;
}

interface MarksEntryTableProps {
  subjects: SubjectItem[];
  rows: StudentMarkRow[];
  onChangeMark: (studentId: string, subjectId: string, value: string) => void;
  onSaveMarks: () => void;
  isSaving?: boolean;
}

export function MarksEntryTable({
  subjects,
  rows,
  onChangeMark,
  onSaveMarks,
  isSaving = false,
}: MarksEntryTableProps) {
  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>নম্বর এন্ট্রি ও ফলাফল প্রিভিউ</Text>
        <TouchableOpacity
          style={[styles.saveBtn, isSaving && styles.disabled]}
          disabled={isSaving}
          onPress={onSaveMarks}
        >
          {isSaving ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Text style={styles.saveBtnText}>নম্বর সংরক্ষণ করুন</Text>
          )}
        </TouchableOpacity>
      </View>

      {rows.map((row) => (
        <View key={row.studentId} style={styles.studentCard}>
          <View style={styles.studentTop}>
            <Text style={styles.studentName}>
              রোল {row.rollNumber} — {row.nameBn}
            </Text>
            <Text style={styles.metaBadge}>
              GPA: {(row.gpa ?? 0).toFixed(2)} | {row.letterGrade ?? '-'}
              {row.meritRank ? ` | Rank #${row.meritRank}` : ''}
            </Text>
          </View>

          <View style={styles.subjectsGrid}>
            {subjects.map((sub) => (
              <View key={sub.subjectId} style={styles.subBox}>
                <Text style={styles.subLabel} numberOfLines={1}>
                  {sub.nameBn} ({sub.fullMarks})
                </Text>
                <TextInput
                  style={styles.markInput}
                  keyboardType="numeric"
                  value={row.marksBySubjectId[sub.subjectId] ?? ''}
                  placeholder="0"
                  onChangeText={(txt) => onChangeMark(row.studentId, sub.subjectId, txt)}
                />
              </View>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 10 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  saveBtn: {
    backgroundColor: '#0F176E',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  saveBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },
  studentCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 8,
  },
  studentTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  studentName: { fontSize: 13, fontWeight: '700', color: '#0F172A' },
  metaBadge: { fontSize: 12, fontWeight: '600', color: '#334155' },
  subjectsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  subBox: { width: '47%' },
  subLabel: { fontSize: 11, color: '#475569', marginBottom: 4 },
  markInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 6,
    fontSize: 13,
    color: '#0F172A',
  },
  disabled: { opacity: 0.6 },
});