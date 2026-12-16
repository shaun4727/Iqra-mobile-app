import { StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';

export interface ExamOption {
  id: string;
  nameBn: string;
  nameEn: string;
  isPublished: boolean;
}

interface ExamSelectorBarProps {
  exams: ExamOption[];
  selectedExamId: string | null;
  onSelectExam: (examId: string) => void;
  onTogglePublish: (nextPublished: boolean) => void;
  isPublishing?: boolean;
}

export function ExamSelectorBar({
  exams,
  selectedExamId,
  onSelectExam,
  onTogglePublish,
  isPublishing = false,
}: ExamSelectorBarProps) {
  const activeExam = exams.find((e) => e.id === selectedExamId) ?? null;

  return (
    <View style={styles.container}>
      <Text style={styles.label}>পরীক্ষা নির্বাচন করুন</Text>
      <View style={styles.chipRow}>
        {exams.map((exam) => {
          const active = exam.id === selectedExamId;
          return (
            <TouchableOpacity
              key={exam.id}
              style={[styles.chip, active && styles.chipActive]}
              onPress={() => onSelectExam(exam.id)}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {exam.nameBn || exam.nameEn}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {activeExam && (
        <View style={styles.publishRow}>
          <View>
            <Text style={styles.publishTitle}>ফলাফল প্রকাশ (Publish)</Text>
            <Text style={styles.publishSub}>
              {activeExam.isPublished
                ? 'শিক্ষার্থীরা অ্যাপে ফলাফল দেখতে পাচ্ছে'
                : 'ড্রাফট অবস্থায় আছে (শিক্ষার্থীরা দেখবে না)'}
            </Text>
          </View>
          <Switch
            value={activeExam.isPublished}
            onValueChange={onTogglePublish}
            disabled={isPublishing}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 10,
  },
  label: { fontSize: 13, fontWeight: '700', color: '#0F172A' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
  },
  chipActive: { backgroundColor: '#0F766E' },
  chipText: { fontSize: 13, color: '#334155', fontWeight: '600' },
  chipTextActive: { color: '#FFFFFF' },
  publishRow: {
    marginTop: 4,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  publishTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  publishSub: { fontSize: 12, color: '#64748B', marginTop: 2 },
});